// app/api/media/preview-audio/route.ts
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const SAMPLE_RATE = 22050;
const HEADER_BYTES = 44;
const MAX_OPEN_RANGE_CHUNK = 2_097_152; // 2 MiB slice serves full 24s-36s preview WAV in 1 HTTP 206 response
const STREAM_CHUNK_BYTES = 65_536; // 64 KiB chunk size for non-Range streaming

function parseParams(req: NextRequest): {
  rootHz: number;
  variant: 'primary' | 'alt';
  durationSec: number;
  numSamples: number;
  totalBytes: number;
} {
  const sp = req.nextUrl.searchParams;
  const rawHz = Number(sp.get('hz') || 196);
  const rootHz = Number.isFinite(rawHz)
    ? Math.max(55, Math.min(880, rawHz))
    : 196;
  const variant = sp.get('variant') === 'alt' ? 'alt' : 'primary';
  const rawDur = Number(sp.get('dur') || 24);
  const durationSec = Number.isFinite(rawDur)
    ? Math.max(8, Math.min(36, Math.floor(rawDur)))
    : 24;
  const numSamples = SAMPLE_RATE * durationSec;
  const totalBytes = HEADER_BYTES + numSamples * 2;

  return { rootHz, variant, durationSec, numSamples, totalBytes };
}

function buildWavHeader(numSamples: number): Uint8Array {
  const buf = new ArrayBuffer(HEADER_BYTES);
  const view = new DataView(buf);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  return new Uint8Array(buf);
}

function computePcmInt16Sample(
  sampleIndex: number,
  rootHz: number,
  variant: 'primary' | 'alt'
): number {
  const chordRatios =
    variant === 'alt' ? [1, 1.25, 1.5, 2.0] : [1, 1.5, 2.0, 2.5];
  const mixScale = variant === 'alt' ? 0.22 : 0.28;
  const decayRate = variant === 'alt' ? 2.1 : 3.2;

  const t = sampleIndex / SAMPLE_RATE;
  const barPos = (t % 4) / 4;
  const env = Math.exp(-barPos * decayRate) * (1 - Math.exp(-barPos * 45));
  const stepShift = Math.floor(t / 4) % 2 === 0 ? 1 : 0.8909;
  const f0 = rootHz * stepShift;

  let sample = 0;
  for (let c = 0; c < chordRatios.length; c++) {
    sample += Math.sin(2 * Math.PI * f0 * chordRatios[c] * t) / chordRatios.length;
  }
  if (variant === 'alt') {
    sample = sample * 0.85 + Math.sin(2 * Math.PI * f0 * 0.5 * t) * 0.15;
  }

  const clamped = Math.max(-1, Math.min(1, sample * env * mixScale));
  return Math.round(clamped * 32767);
}

/**
 * Generates exact byte range [startByte..endByte] on the fly without allocating
 * the full audio file in Node's 512 MiB heap.
 */
function synthesizeByteSlice(
  startByte: number,
  endByte: number,
  numSamples: number,
  rootHz: number,
  variant: 'primary' | 'alt'
): Uint8Array {
  const length = endByte - startByte + 1;
  const out = new Uint8Array(length);
  const header = startByte < HEADER_BYTES ? buildWavHeader(numSamples) : null;

  let writePos = 0;
  let curByte = startByte;

  // Copy overlapping RIFF/WAVE header bytes if slice starts below byte 44
  if (header && curByte < HEADER_BYTES) {
    const headerEnd = Math.min(endByte, HEADER_BYTES - 1);
    while (curByte <= headerEnd) {
      out[writePos++] = header[curByte++];
    }
  }

  // Synthesize overlapping 16-bit little-endian PCM sample bytes
  while (curByte <= endByte) {
    const dataOffset = curByte - HEADER_BYTES;
    const sampleIdx = Math.floor(dataOffset / 2);
    const isHighByte = dataOffset % 2 === 1;
    const pcm16 = computePcmInt16Sample(sampleIdx, rootHz, variant);
    const unsigned16 = pcm16 < 0 ? pcm16 + 65536 : pcm16;

    if (isHighByte) {
      out[writePos++] = (unsigned16 >> 8) & 0xff;
      curByte += 1;
    } else if (curByte + 1 <= endByte) {
      out[writePos++] = unsigned16 & 0xff;
      out[writePos++] = (unsigned16 >> 8) & 0xff;
      curByte += 2;
    } else {
      out[writePos++] = unsigned16 & 0xff;
      curByte += 1;
    }
  }

  return out;
}

export async function HEAD(req: NextRequest) {
  const { totalBytes } = parseParams(req);
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Content-Type': 'audio/wav',
      'Content-Length': String(totalBytes),
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=86400, immutable',
    },
  });
}

export async function GET(req: NextRequest) {
  const { rootHz, variant, numSamples, totalBytes } = parseParams(req);
  const rangeHeader = req.headers.get('range');

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
    if (!match) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          'Content-Range': `bytes */${totalBytes}`,
          'Accept-Ranges': 'bytes',
        },
      });
    }

    const rawStart = match[1];
    const rawEnd = match[2];
    let start = 0;
    let end = totalBytes - 1;

    if (rawStart === '' && rawEnd !== '') {
      const suffixLen = Number(rawEnd);
      if (!Number.isFinite(suffixLen) || suffixLen <= 0) {
        return new NextResponse(null, {
          status: 416,
          headers: { 'Content-Range': `bytes */${totalBytes}` },
        });
      }
      start = Math.max(0, totalBytes - suffixLen);
    } else {
      start = Number(rawStart);
      if (rawEnd !== '') {
        end = Math.min(totalBytes - 1, Number(rawEnd));
      } else {
        // Open-ended range (e.g. bytes=0-): bound slice to 256 KiB so memory stays flat
        end = Math.min(totalBytes - 1, start + MAX_OPEN_RANGE_CHUNK - 1);
      }
    }

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      start >= totalBytes ||
      start > end
    ) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          'Content-Range': `bytes */${totalBytes}`,
          'Accept-Ranges': 'bytes',
        },
      });
    }

    // Cap any explicit oversized single range request to 512 KiB max slice
    const boundedEnd = Math.min(end, start + MAX_OPEN_RANGE_CHUNK * 2 - 1);
    const slice = synthesizeByteSlice(
      start,
      boundedEnd,
      numSamples,
      rootHz,
      variant
    );

    return new NextResponse(slice.buffer as ArrayBuffer, {
      status: 206,
      headers: {
        'Content-Type': 'audio/wav',
        'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${start}-${boundedEnd}/${totalBytes}`,
        'Content-Length': String(slice.byteLength),
        'Cache-Control': 'public, max-age=86400, immutable',
      },
    });
  }

  // Non-Range fallback: stream in small 64 KiB chunks so complete buffer is never held in RAM
  let cursor = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (cursor >= totalBytes) {
        controller.close();
        return;
      }
      const chunkEnd = Math.min(totalBytes - 1, cursor + STREAM_CHUNK_BYTES - 1);
      const chunk = synthesizeByteSlice(
        cursor,
        chunkEnd,
        numSamples,
        rootHz,
        variant
      );
      cursor = chunkEnd + 1;
      controller.enqueue(chunk);
    },
  });

  return new NextResponse(stream, {
    status: 200,
    headers: {
      'Content-Type': 'audio/wav',
      'Accept-Ranges': 'bytes',
      'Content-Length': String(totalBytes),
      'Cache-Control': 'public, max-age=86400, immutable',
    },
  });
}
