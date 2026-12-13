import type { LogoStroke, LogoSvgSpec } from "../types";

type LineTuple = readonly [x1: number, y1: number, x2: number, y2: number, width: number];
type PointTuple = readonly [x: number, y: number];

interface LetterStrokeSpec {
  readonly d: string;
  readonly w: number;
  readonly letter: "B" | "A" | "M";
}

/**
 * 1:1 traced Sticky-Note Fidelity dataset from bam-logo-prototype-v7.html
 * 124 individual strokes across 5 animation phases (viewBox 0 0 220 278):
 *   Phase 0: Cranium & inner left-temple dashes (63)
 *   Phase 1: Left eye shading (10) + Star-eye background shading (15) + Cheek arc (2)
 *   Phase 2: Bold 5-point hollow star outline (5)
 *   Phase 3: Nose shading (9) + Upper/lower jaw curves (2) + Vertical teeth dividers (5)
 *   Phase 4: Calligraphic serif B · A · M (13)
 */
const STICKY_CRANIUM: readonly LineTuple[] = [
  [106.7, 15.6, 134.8, 16.0, 2.7], [87.1, 19.7, 146.8, 20.5, 2.4], [68.1, 24.9, 88.0, 26.5, 3.2],
  [145.9, 26.4, 165.2, 26.8, 3.3], [59.1, 30.0, 69.0, 31.2, 3.7], [162.4, 31.8, 177.2, 31.6, 2.8],
  [168.1, 37.4, 180.4, 37.7, 3.0], [51.0, 38.5, 58.9, 38.8, 3.0], [171.2, 43.1, 186.0, 43.0, 2.6],
  [43.3, 45.3, 51.3, 46.3, 3.0], [176.9, 48.8, 194.3, 48.9, 3.3], [36.5, 53.3, 43.1, 53.6, 2.8],
  [183.3, 55.3, 195.6, 55.6, 3.5], [32.0, 60.9, 41.9, 59.6, 3.3], [63.0, 61.6, 65.8, 61.8, 2.4],
  [186.4, 63.0, 197.5, 62.6, 2.9], [58.8, 67.3, 62.5, 67.5, 2.4], [28.2, 67.7, 33.7, 68.4, 2.9],
  [190.7, 69.7, 195.7, 69.5, 2.5], [55.1, 72.3, 59.2, 72.4, 2.4], [26.4, 74.6, 32.3, 74.6, 2.6],
  [191.6, 76.6, 196.7, 76.9, 3.2], [53.4, 79.3, 58.4, 78.9, 2.5], [191.3, 80.7, 197.6, 80.7, 3.3],
  [21.9, 83.6, 29.8, 83.3, 2.7], [191.0, 84.5, 196.0, 84.5, 3.1], [49.7, 86.9, 55.2, 86.8, 2.6],
  [20.0, 90.7, 30.4, 90.9, 3.4], [45.2, 92.3, 50.3, 92.8, 2.9], [193.2, 90.4, 195.2, 95.4, 3.8],
  [43.8, 98.9, 48.9, 99.8, 2.5], [20.0, 99.6, 29.1, 99.6, 3.0], [194.2, 107.8, 194.4, 101.7, 3.8],
  [135.6, 105.7, 140.1, 105.7, 2.4], [20.0, 108.2, 30.4, 107.7, 3.8], [43.9, 108.6, 48.9, 108.4, 3.1],
  [192.1, 115.1, 199.3, 115.2, 2.5], [42.7, 116.1, 49.4, 116.8, 2.6], [23.8, 116.8, 33.0, 117.1, 3.8],
  [193.3, 120.6, 198.8, 121.0, 2.5], [44.4, 123.2, 49.0, 123.7, 2.4], [29.4, 124.9, 35.5, 125.6, 2.4],
  [193.2, 126.3, 198.2, 126.1, 2.4], [44.4, 130.2, 48.6, 130.8, 2.6], [31.9, 130.7, 37.4, 131.4, 2.6],
  [189.1, 134.0, 196.7, 130.7, 3.8], [32.7, 138.2, 44.3, 138.0, 3.8], [177.4, 142.3, 191.9, 138.6, 2.5],
  [23.2, 144.6, 34.2, 144.3, 3.6], [181.4, 145.9, 193.7, 146.3, 3.4], [23.8, 151.3, 31.0, 151.8, 3.1],
  [185.8, 153.7, 191.8, 153.8, 3.5], [27.0, 160.2, 34.9, 159.8, 3.4], [184.5, 162.9, 191.2, 163.2, 3.4],
  [32.7, 166.8, 45.0, 166.6, 3.2], [176.9, 172.1, 188.6, 172.0, 3.3], [40.9, 173.1, 54.5, 172.2, 3.0],
  [54.8, 175.7, 62.1, 176.0, 2.4], [166.2, 177.4, 180.4, 178.5, 3.3], [64.2, 179.9, 69.7, 180.5, 2.5],
  [157.4, 182.3, 169.5, 182.3, 3.3], [149.2, 185.8, 163.8, 184.8, 3.4], [148.6, 189.6, 156.2, 188.9, 3.2],
];

const STICKY_LEFT_EYE: readonly LineTuple[] = [
  [76.3, 103.2, 86.7, 103.3, 3.1], [68.8, 108.4, 89.9, 107.4, 2.5], [65.0, 113.2, 93.7, 111.2, 2.7],
  [68.2, 118.1, 96.2, 116.5, 2.9], [63.5, 119.4, 66.1, 118.6, 2.4], [60.5, 123.5, 98.7, 122.7, 2.7],
  [60.5, 129.7, 96.8, 128.6, 2.7], [59.3, 135.4, 93.0, 135.3, 2.8], [61.8, 141.6, 86.1, 140.9, 3.0],
  [68.1, 147.3, 76.6, 146.7, 2.8],
];

const STICKY_STAR_BG_SHADING: readonly LineTuple[] = [
  [134.7, 105.1, 143.5, 105.1, 2.8], [127.7, 108.9, 143.5, 108.9, 2.9], [122.7, 112.7, 143.5, 112.7, 2.9],
  [151.8, 112.7, 159.3, 112.7, 2.8], [151.1, 117.1, 160.0, 117.1, 2.8], [125.2, 117.8, 134.0, 117.8, 2.8],
  [120.1, 124.1, 134.0, 124.1, 2.9], [156.2, 124.1, 165.7, 124.1, 2.8], [123.3, 127.9, 132.8, 127.9, 2.8],
  [154.3, 128.5, 165.7, 128.5, 2.8], [120.1, 132.3, 127.1, 132.3, 2.7], [150.5, 133.6, 162.5, 133.6, 2.9],
  [134.7, 139.9, 142.9, 139.9, 2.8], [148.6, 139.9, 161.9, 139.9, 2.9], [139.1, 145.6, 154.3, 145.6, 2.9],
];

const STICKY_STAR_CHEEK_ARC: readonly LineTuple[] = [
  [175.3, 122.6, 176.8, 117.3, 2.6], [174.2, 128.9, 177.2, 136.2, 3.7],
];

const STICKY_STAR_PTS: readonly PointTuple[] = [
  [153.0, 96.9], [151.1, 120.3], [170.7, 120.9], [151.8, 132.3], [144.8, 151.9],
  [140.4, 134.2], [118.2, 136.1], [134.0, 124.1], [123.3, 107.6], [142.9, 111.4],
];

const STICKY_NOSE: readonly LineTuple[] = [
  [107.1, 137.7, 111.7, 138.2, 2.4], [105.9, 142.2, 110.9, 142.3, 2.5], [106.0, 146.5, 112.1, 146.8, 2.8],
  [103.5, 152.1, 113.9, 152.1, 3.0], [101.6, 157.1, 114.6, 156.8, 3.0], [100.8, 162.4, 105.9, 163.1, 2.4],
  [109.9, 162.8, 115.8, 163.4, 2.5], [114.0, 167.7, 118.1, 168.4, 2.6], [97.8, 169.2, 103.3, 168.7, 2.4],
];

const STICKY_JAW_UPPER_D =
  "M 72.0,187.3 Q 77.7,197.5 85.3,198.7 L 134.0,198.7 Q 141.6,196.2 146.7,186.7";

const STICKY_JAW_LOWER_D =
  "M 80.3,200.0 Q 83.4,213.3 89.8,215.8 Q 108.7,217.7 128.3,215.2 Q 134.0,212.0 137.2,200.0";

const STICKY_TEETH_DIVIDERS: readonly LineTuple[] = [
  [90.4, 200.0, 89.1, 215.2, 2.9], [98.6, 200.0, 98.0, 216.4, 2.9], [107.5, 200.0, 108.1, 216.4, 2.9],
  [115.7, 200.0, 116.3, 216.4, 2.9], [124.6, 200.0, 125.8, 214.6, 2.9],
];

const STICKY_BAM_LETTERS: readonly LetterStrokeSpec[] = [
  { d: "M 59.4,189.2 L 63.8,193.0 C 63.2,200.6 62.6,208.9 63.2,215.8 C 64.4,224.0 66.3,232.3 67.6,238.6 L 64.4,243.0", w: 3.4, letter: "B" },
  { d: "M 63.2,215.8 Q 60.7,219.0 57.5,221.5", w: 3.2, letter: "B" },
  { d: "M 63.8,193.7 C 68.2,198.1 72.7,201.3 72.0,205.1 C 71.4,209.5 67.0,212.7 63.2,215.8", w: 3.4, letter: "B" },
  { d: "M 63.8,215.8 C 70.1,218.3 77.7,221.5 77.1,225.3 C 76.5,229.7 71.4,233.5 67.6,238.0", w: 3.4, letter: "B" },
  { d: "M 94.8,222.8 L 94.2,226.6 L 89.1,238.6 L 83.4,248.1 C 80.3,250.0 76.5,248.1 75.8,243.7 C 76.5,239.2 79.0,236.1 81.5,233.5", w: 3.5, letter: "A" },
  { d: "M 94.2,225.9 L 110.6,226.6", w: 3.8, letter: "A" },
  { d: "M 110.0,226.6 L 110.0,251.2 C 111.3,254.4 117.0,253.8 118.9,250.0 L 119.5,241.8", w: 3.5, letter: "A" },
  { d: "M 89.1,238.6 L 110.0,241.1", w: 3.3, letter: "A" },
  { d: "M 127.7,222.8 L 127.1,257.6", w: 3.6, letter: "M" },
  { d: "M 120.1,259.5 Q 128.3,258.2 135.3,255.0 L 136.6,252.5", w: 3.5, letter: "M" },
  { d: "M 127.7,223.4 L 135.3,231.0 L 149.2,201.9", w: 3.5, letter: "M" },
  { d: "M 149.2,201.9 C 150.5,213.9 151.1,225.3 149.2,232.9 Q 147.3,237.3 144.2,241.8", w: 3.5, letter: "M" },
  { d: "M 148.0,234.8 C 153.0,229.7 157.4,222.8 159.3,214.6", w: 3.4, letter: "M" },
];

function buildBamV7Strokes(): LogoStroke[] {
  const strokes: LogoStroke[] = [];

  // Phase 0: Cranium contour & inner left-temple dashes (alternating L->R / R->L sweep)
  STICKY_CRANIUM.forEach(([x1, y1, x2, y2, width], i) => {
    const rev = i % 2 === 1;
    strokes.push({
      phase: 0,
      kind: "hatch",
      d: rev ? `M ${x2},${y2} L ${x1},${y1}` : `M ${x1},${y1} L ${x2},${y2}`,
      width,
    });
  });

  // Phase 1a: Left eye horizontal shading (10 strokes)
  STICKY_LEFT_EYE.forEach(([x1, y1, x2, y2, width], i) => {
    const rev = i % 2 === 1;
    strokes.push({
      phase: 1,
      kind: "shade",
      d: rev ? `M ${x2},${y2} L ${x1},${y1}` : `M ${x1},${y1} L ${x2},${y2}`,
      width,
    });
  });

  // Phase 1b: Horizontal shading behind the hollow star eye (15 strokes)
  STICKY_STAR_BG_SHADING.forEach(([x1, y1, x2, y2, width], i) => {
    const rev = i % 2 === 1;
    strokes.push({
      phase: 1,
      kind: "shade",
      d: rev ? `M ${x2},${y2} L ${x1},${y1}` : `M ${x1},${y1} L ${x2},${y2}`,
      width,
    });
  });

  // Phase 1c: Curved inner-cheek ticks on the right (2 strokes)
  STICKY_STAR_CHEEK_ARC.forEach(([x1, y1, x2, y2, width]) => {
    strokes.push({
      phase: 1,
      kind: "shade",
      d: `M ${x1},${y1} L ${x2},${y2}`,
      width,
    });
  });

  // Phase 2: Bold 5-point hollow star outline drawn cleanly over the shading (5 arms)
  for (let i = 0; i < 5; i++) {
    const a = STICKY_STAR_PTS[(i * 2) % 10];
    const b = STICKY_STAR_PTS[(i * 2 + 1) % 10];
    const c = STICKY_STAR_PTS[(i * 2 + 2) % 10];
    strokes.push({
      phase: 2,
      kind: "star",
      d: `M ${a[0]},${a[1]} L ${b[0]},${b[1]} L ${c[0]},${c[1]}`,
      width: 3.9,
    });
  }

  // Phase 3a: Nose horizontal shading (9 strokes)
  STICKY_NOSE.forEach(([x1, y1, x2, y2, width], i) => {
    const rev = i % 2 === 1;
    strokes.push({
      phase: 3,
      kind: "shade",
      d: rev ? `M ${x2},${y2} L ${x1},${y1}` : `M ${x1},${y1} L ${x2},${y2}`,
      width,
    });
  });

  // Phase 3b: Curved upper jaw, lower jaw pouch & 5 vertical tooth dividers
  strokes.push({ phase: 3, kind: "jaw", d: STICKY_JAW_UPPER_D, width: 3.6 });
  strokes.push({ phase: 3, kind: "jaw", d: STICKY_JAW_LOWER_D, width: 3.5 });
  STICKY_TEETH_DIVIDERS.forEach(([x1, y1, x2, y2, width]) => {
    strokes.push({
      phase: 3,
      kind: "tooth",
      d: `M ${x1},${y1} L ${x2},${y2}`,
      width,
    });
  });

  // Phase 4: Exact calligraphic serif B · A · M (13 strokes)
  STICKY_BAM_LETTERS.forEach((item) => {
    strokes.push({
      phase: 4,
      kind: "handwriting",
      d: item.d,
      width: item.w,
      letter: item.letter,
    });
  });

  return strokes;
}

export const BAM_SKULL_LOGO: LogoSvgSpec = {
  viewBox: "0 0 220 278",
  aspectRatio: 220 / 278,
  ariaLabel: "Barter Art Market Logo",
  filterId: "pen-ink-grit",
  phaseLabels: [
    "1. Cranium & temple",
    "2. Left eye & star shading",
    "3. Hollow star",
    "4. Nose & teeth",
    "5. Serif B·A·M",
  ],
  strokes: buildBamV7Strokes(),
};
