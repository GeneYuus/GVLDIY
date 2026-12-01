import type { LogoManifest, LogoStroke } from "../types";

function line(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  phase: number,
  opts?: { rev?: boolean; pairGroup?: number; microDetail?: boolean }
): LogoStroke {
  const d = opts?.rev ? `M ${x2},${y2} L ${x1},${y1}` : `M ${x1},${y1} L ${x2},${y2}`;
  return {
    d,
    width,
    phase,
    kind: "hatch",
    pairGroup: opts?.pairGroup,
    microDetail: opts?.microDetail,
  };
}

const BAM_STAR_SEGMENTS: LogoStroke[] = [
  "M 129,78 L 134,90 L 147,91",
  "M 147,91 L 136,99 L 139,112",
  "M 139,112 L 128,104 L 116,111",
  "M 116,111 L 120,98 L 111,89",
  "M 111,89 L 124,89 L 129,78",
].map((d) => ({ d, width: 4.0, phase: 1, kind: "star" }));

const BAM_JAW_TEETH: LogoStroke[] = [
  line(74, 143, 126, 143, 3.6, 2),
  ...[78, 87, 96, 104, 113, 122].map((x) => line(x, 144, x, 156, 3.2, 2)),
  line(76, 156, 124, 156, 3.6, 2),
];

const BAM_HANDWRITING: LogoStroke[] = [
  // B (tilted inward like lower-left jaw)
  { d: "M 65,157 L 55,196", width: 4.4, phase: 3, kind: "handwriting" },
  { d: "M 65,158 C 78,163 80,174 63,178 C 80,183 78,198 56,197", width: 4.3, phase: 3, kind: "handwriting" },
  // A (bold stylized hand-lettered A)
  { d: "M 82,216 C 87,201 92,188 98,176", width: 4.5, phase: 3, kind: "handwriting" },
  { d: "M 98,176 C 103,189 107,202 111,216", width: 4.5, phase: 3, kind: "handwriting" },
  { d: "M 86,201 C 94,199 101,199 109,200", width: 4.2, phase: 3, kind: "handwriting" },
  // M (tilted inward, tall right peak + base serif flick)
  { d: "M 118,215 L 121,176", width: 4.4, phase: 3, kind: "handwriting" },
  { d: "M 121,176 L 131,193 L 144,163", width: 4.4, phase: 3, kind: "handwriting" },
  { d: "M 144,163 L 140,204", width: 4.4, phase: 3, kind: "handwriting" },
  { d: "M 114,218 L 125,215", width: 3.8, phase: 3, kind: "handwriting" },
];

const BAM_HORIZONTAL: LogoStroke[] = [
  // Phase 0: Crown top
  line(92, 18, 110, 18, 3.6, 0, { rev: false }),
  line(78, 23, 124, 23, 3.8, 0, { rev: true }),
  line(66, 28, 136, 28, 3.8, 0, { rev: false }),
  // Symmetric L/R temple & cranium pairs (pairGroup 1..12)
  line(56, 33, 76, 33, 3.6, 0, { rev: true, pairGroup: 1 }),
  line(124, 33, 145, 33, 3.6, 0, { rev: false, pairGroup: 1 }),
  line(49, 39, 61, 39, 3.5, 0, { rev: true, pairGroup: 2 }),
  line(136, 39, 152, 39, 3.5, 0, { rev: false, pairGroup: 2 }),
  line(44, 45, 54, 45, 3.5, 0, { rev: true, pairGroup: 3 }),
  line(142, 45, 158, 45, 3.6, 0, { rev: false, pairGroup: 3 }),
  line(40, 51, 50, 51, 3.5, 0, { rev: true, pairGroup: 4 }),
  line(147, 51, 162, 51, 3.6, 0, { rev: false, pairGroup: 4 }),
  line(37, 57, 47, 57, 3.5, 0, { rev: true, pairGroup: 5 }),
  line(151, 57, 165, 57, 3.6, 0, { rev: false, pairGroup: 5 }),
  line(35, 63, 44, 63, 3.5, 0, { rev: true, pairGroup: 6 }),
  line(154, 63, 167, 63, 3.6, 0, { rev: false, pairGroup: 6 }),
  line(34, 69, 43, 69, 3.5, 0, { rev: true, pairGroup: 7 }),
  line(156, 69, 167, 69, 3.5, 0, { rev: false, pairGroup: 7 }),
  line(34, 75, 43, 75, 3.5, 0, { rev: true, pairGroup: 8 }),
  line(156, 75, 167, 75, 3.5, 0, { rev: false, pairGroup: 8 }),
  line(35, 81, 44, 81, 3.5, 0, { rev: true, pairGroup: 9 }),
  line(156, 81, 166, 81, 3.5, 0, { rev: false, pairGroup: 9 }),
  line(37, 87, 46, 87, 3.5, 0, { rev: true, pairGroup: 10 }),
  line(155, 87, 165, 87, 3.5, 0, { rev: false, pairGroup: 10 }),
  line(39, 93, 48, 93, 3.5, 0, { rev: true, pairGroup: 11 }),
  line(153, 93, 163, 93, 3.5, 0, { rev: false, pairGroup: 11 }),
  line(42, 99, 51, 99, 3.5, 0, { rev: true, pairGroup: 12 }),
  line(149, 99, 160, 99, 3.5, 0, { rev: false, pairGroup: 12 }),
  // Inner left-temple contour micro-ticks (pruned at < 48px simplified LOD)
  line(60, 54, 63, 54, 3.0, 0, { rev: true, microDetail: true }),
  line(55, 62, 59, 62, 3.0, 0, { rev: false, microDetail: true }),
  line(52, 70, 56, 70, 3.0, 0, { rev: true, microDetail: true }),
  line(50, 79, 54, 79, 3.0, 0, { rev: false, microDetail: true }),
  line(49, 88, 53, 88, 3.0, 0, { rev: true, microDetail: true }),
  // Cheekbone flare & jaw taper pairs (pairGroup 13..18)
  line(37, 106, 49, 106, 3.6, 0, { rev: false, pairGroup: 13 }),
  line(151, 106, 163, 106, 3.6, 0, { rev: true, pairGroup: 13 }),
  line(38, 112, 49, 112, 3.6, 0, { rev: false, pairGroup: 14 }),
  line(151, 112, 162, 112, 3.6, 0, { rev: true, pairGroup: 14 }),
  line(42, 118, 53, 118, 3.6, 0, { rev: false, pairGroup: 15 }),
  line(147, 118, 158, 118, 3.6, 0, { rev: true, pairGroup: 15 }),
  line(48, 124, 59, 124, 3.6, 0, { rev: false, pairGroup: 16 }),
  line(140, 124, 152, 124, 3.6, 0, { rev: true, pairGroup: 16 }),
  line(55, 130, 68, 130, 3.6, 0, { rev: false, pairGroup: 17 }),
  line(131, 130, 144, 130, 3.6, 0, { rev: true, pairGroup: 17 }),
  line(63, 136, 76, 136, 3.6, 0, { rev: false, pairGroup: 18 }),
  line(123, 136, 136, 136, 3.6, 0, { rev: true, pairGroup: 18 }),
  // Phase 1: Left eye socket (8 strokes)
  ...[
    [68, 80, 82, 80],
    [63, 85, 87, 85],
    [60, 90, 90, 90],
    [59, 95, 91, 95],
    [59, 100, 90, 100],
    [61, 105, 88, 105],
    [64, 110, 85, 110],
    [68, 115, 80, 115],
  ].map(([x1, y1, x2, y2], i) => line(x1, y1, x2, y2, 3.7, 1, { rev: i % 2 === 1 })),
  // Phase 1b: Right eye shadow accents (6 strokes)
  ...[
    [113, 84, 123, 84],
    [131, 84, 141, 84],
    [112, 95, 119, 95],
    [137, 95, 146, 95],
    [113, 106, 122, 106],
    [134, 106, 143, 106],
  ].map(([x1, y1, x2, y2]) => line(x1, y1, x2, y2, 3.0, 1, { microDetail: true })),
  // Phase 1c: 5-point hollow star
  ...BAM_STAR_SEGMENTS,
  // Phase 2: Nose cavity (8 strokes)
  ...[
    [98, 108, 102, 108],
    [96, 113, 104, 113],
    [94, 118, 106, 118],
    [92, 123, 108, 123],
    [91, 128, 98, 128],
    [102, 128, 109, 128],
    [90, 133, 95, 133],
    [105, 133, 110, 133],
  ].map(([x1, y1, x2, y2]) => line(x1, y1, x2, y2, 3.4, 2)),
  // Phase 2b: Jaw & teeth
  ...BAM_JAW_TEETH,
  // Phase 3: Handwriting B·A·M
  ...BAM_HANDWRITING,
];

const BAM_VERTICAL: LogoStroke[] = [
  // Phase 0: Vertical cranium & contour segments
  ...[
    [36, 56, 36, 90, 3.6],
    [41, 44, 41, 116, 3.5],
    [47, 36, 47, 56, 3.5],
    [47, 102, 47, 126, 3.5],
    [54, 29, 54, 44, 3.5],
    [54, 116, 54, 133, 3.5],
    [62, 24, 62, 36, 3.5],
    [62, 126, 62, 140, 3.5],
    [72, 21, 72, 31, 3.6],
    [82, 18, 82, 28, 3.6],
    [92, 16, 92, 27, 3.6],
    [102, 16, 102, 27, 3.6],
    [112, 18, 112, 28, 3.6],
    [122, 20, 122, 31, 3.6],
    [132, 24, 132, 36, 3.6],
    [142, 30, 142, 46, 3.6],
    [142, 122, 142, 136, 3.6],
    [150, 37, 150, 58, 3.6],
    [150, 106, 150, 127, 3.6],
    [157, 46, 157, 118, 3.6],
    [163, 56, 163, 102, 3.6],
  ].map(([x1, y1, x2, y2, w]) => line(x1, y1, x2, y2, w, 0)),
  // Parity inner left-temple vertical micro-ticks
  ...[
    [52, 62, 52, 74, 3.0],
    [50, 78, 50, 90, 3.0],
    [57, 52, 57, 60, 3.0],
  ].map(([x1, y1, x2, y2, w]) => line(x1, y1, x2, y2, w, 0, { microDetail: true })),
  // Phase 1: Left eye vertical bars
  ...[
    [61, 88, 61, 106],
    [66, 82, 66, 112],
    [71, 79, 71, 115],
    [76, 79, 76, 115],
    [81, 81, 81, 113],
    [86, 85, 86, 109],
    [90, 91, 90, 103],
  ].map(([x1, y1, x2, y2]) => line(x1, y1, x2, y2, 3.6, 1)),
  // Parity right-eye vertical shadow ticks
  ...[
    [114, 83, 114, 92],
    [114, 100, 114, 108],
    [143, 83, 143, 91],
    [142, 99, 142, 108],
  ].map(([x1, y1, x2, y2]) => line(x1, y1, x2, y2, 3.0, 1, { microDetail: true })),
  // Phase 1b: 5-point hollow star
  ...BAM_STAR_SEGMENTS,
  // Phase 2: Nose vertical bars
  ...[
    [92, 122, 92, 133],
    [96, 113, 96, 130],
    [100, 108, 100, 125],
    [104, 113, 104, 130],
    [108, 122, 108, 133],
  ].map(([x1, y1, x2, y2]) => line(x1, y1, x2, y2, 3.4, 2)),
  // Phase 2b: Jaw & teeth
  ...BAM_JAW_TEETH,
  // Phase 3: Handwriting B·A·M
  ...BAM_HANDWRITING,
];

export const BAM_SKULL_MANIFEST: LogoManifest = {
  id: "bam",
  name: "Barter Art Market",
  shortLabel: "BAM",
  subtitle: "Community art swap & auctions",
  homeAriaLabel: "Barter Art Market — Return to top and replay logo",
  viewBox: "0 0 200 232",
  defaultOrientation: "horizontal",
  phaseWeights: { 0: 0.42, 1: 0.2, 2: 0.13, 3: 0.25 },
  strokes: {
    horizontal: BAM_HORIZONTAL,
    vertical: BAM_VERTICAL,
  },
};