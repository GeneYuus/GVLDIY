// lib/audio/pcm-wav-preview.ts

/**
 * Returns a deterministic HTTP 206 Partial-Content byte-range streaming endpoint URL
 * when an external Google Drive API v3 or Cloudflare R2 FLAC stream URL is not yet configured.
 * Avoids allocating full-track PCM WAV ArrayBuffers/Blobs in client or Node.js memory while
 * supporting native HTML5 <audio> byte-range scrubbing, A/B mix switching, and Loudness Match.
 */
export function getPreviewWavUrl(
  rootHz = 196,
  variant: 'primary' | 'alt' = 'primary',
  durationSec = 24
): string {
  const safeHz = Number.isFinite(rootHz)
    ? Math.max(55, Math.min(880, rootHz))
    : 196;
  const clampedSec = Math.max(8, Math.min(36, Math.floor(durationSec)));
  const safeVariant = variant === 'alt' ? 'alt' : 'primary';

  return `/api/media/preview-audio?hz=${encodeURIComponent(
    safeHz.toFixed(2)
  )}&variant=${safeVariant}&dur=${clampedSec}`;
}
