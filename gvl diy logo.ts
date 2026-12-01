import type { LogoManifest, LogoStroke } from "../types";

const Y_OFFSET = 13.5;

function line(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  phase: number,
  opts?: { rev?: boolean; pairGroup?: number }
): LogoStroke {
  const ay1 = +(y1 + Y_OFFSET).toFixed(1);
  const ay2 = +(y2 + Y_OFFSET).toFixed(1);
  const d = opts?.rev ? `M ${x2},${ay2} L ${x1},${ay1}` : `M ${x1},${ay1} L ${x2},${ay2}`;
  return { d, width, phase, kind: "hatch", pairGroup: opts?.pairGroup };
}

const GVL_STAR: LogoStroke[] = [
  "M 118,65.5 L 122,74.5 L 132,75.5",
  "M 132,75.5 L 124,81.5 L 126,90.5",
  "M 126,90.5 L 118,85.5 L 110,90.5",
  "M 110,90.5 L 112,81.5 L 105,75.5",
  "M 105,75.5 L 114,74.5 L 118,65.5",
].map((d) => ({ d, width: 3.4, phase: 1, kind: "star" }));

const GVL_HANDWRITING: LogoStroke[] = [
  // G
  { d: "M 54,164.5 C 40,161.5 34,175.5 39,187.5 C 44,196.5 57,194.5 58,183.5 L 49,183.5", width: 4.0, phase: 2, kind: "handwriting" },
  // V
  { d: "M 66,164.5 L 75,193.5 L 85,163.5", width: 4.0, phase: 2, kind: "handwriting" },
  // L
  { d: "M 92,163.5 L 91,193.5 L 105,192.5", width: 4.0, phase: 2, kind: "handwriting" },
  // D
  { d: "M 118,163.5 L 118,193.5", width: 4.0, phase: 2, kind: "handwriting" },
  { d: "M 118,164.5 C 134,164.5 136,191.5 118,193.5", width: 4.0, phase: 2, kind: "handwriting" },
  // I
  { d: "M 143,164.5 L 143,193.5", width: 4.0, phase: 2, kind: "handwriting" },
  // Y
  { d: "M 152,164.5 L 160,178.5 L 169,163.5", width: 4.0, phase: 2, kind: "handwriting" },
  { d: "M 160,178.5 L 159,194.5", width: 4.0, phase: 2, kind: "handwriting" },
  // DIY underline flourish
  { d: "M 42,205.5 C 82,201.5 124,200.5 166,204.5", width: 3.2, phase: 2, kind: "handwriting" },
];

const GVL_HORIZONTAL: LogoStroke[] = [
  // Phase 0: Pitched roof & walls
  line(96, 22, 104, 22, 3.6, 0),
  line(88, 28, 112, 28, 3.6, 0, { rev: true }),
  line(78, 35, 92, 35, 3.6, 0, { pairGroup: 1 }),
  line(108, 35, 122, 35, 3.6, 0, { rev: true, pairGroup: 1 }),
  line(68, 42, 82, 42, 3.6, 0, { pairGroup: 2 }),
  line(118, 42, 132, 42, 3.6, 0, { rev: true, pairGroup: 2 }),
  line(58, 50, 72, 50, 3.6, 0, { pairGroup: 3 }),
  line(128, 50, 142, 50, 3.6, 0, { rev: true, pairGroup: 3 }),
  line(48, 58, 62, 58, 3.6, 0, { pairGroup: 4 }),
  line(138, 58, 152, 58, 3.6, 0, { rev: true, pairGroup: 4 }),
  ...[67, 76, 85, 94, 103, 112, 121].flatMap((y, idx) => [
    line(44, y, 56, y, 3.6, 0, { pairGroup: 5 + idx }),
    line(144, y, 156, y, 3.6, 0, { rev: true, pairGroup: 5 + idx }),
  ]),
  line(46, 130, 154, 130, 3.8, 0),
  // Phase 1: Blue Ridge horizontal mountain hatch
  ...[
    [78, 86, 86, 86, 3.3],
    [73, 93, 92, 93, 3.3],
    [68, 100, 98, 100, 3.3],
    [112, 94, 124, 94, 3.3],
    [63, 107, 131, 107, 3.4],
    [59, 114, 137, 114, 3.4],
    [57, 121, 141, 121, 3.5],
  ].map(([x1, y1, x2, y2, w], i) => line(x1, y1, x2, y2, w, 1, { rev: i % 2 === 1 })),
  ...GVL_STAR,
  // Phase 2: Handwriting GVL DIY
  ...GVL_HANDWRITING,
];

const GVL_VERTICAL: LogoStroke[] = [
  // Phase 0: Vertical house crest
  ...[
    [48, 58, 48, 130, 3.6],
    [56, 52, 56, 130, 3.2],
    [68, 43, 68, 56, 3.5],
    [82, 33, 82, 45, 3.5],
    [100, 22, 100, 34, 3.6],
    [118, 33, 118, 45, 3.5],
    [132, 43, 132, 56, 3.5],
    [144, 52, 144, 130, 3.2],
    [152, 58, 152, 130, 3.6],
    [46, 130, 154, 130, 3.8],
  ].map(([x1, y1, x2, y2, w]) => line(x1, y1, x2, y2, w, 0)),
  // Phase 1: Vertical Blue Ridge mountain hatch (fixed parity)
  ...[
    [62, 109, 62, 122, 3.3],
    [70, 98, 70, 122, 3.3],
    [78, 88, 78, 122, 3.4],
    [86, 88, 86, 122, 3.4],
    [94, 98, 94, 122, 3.3],
    [104, 106, 104, 122, 3.3],
    [114, 96, 114, 122, 3.4],
    [122, 94, 122, 122, 3.4],
    [130, 104, 130, 122, 3.3],
    [138, 113, 138, 122, 3.3],
  ].map(([x1, y1, x2, y2, w]) => line(x1, y1, x2, y2, w, 1)),
  ...GVL_STAR,
  // Phase 2: Handwriting GVL DIY
  ...GVL_HANDWRITING,
];

export const GVL_DIY_MANIFEST: LogoManifest = {
  id: "gvl",
  name: "Greeneville DIY",
  shortLabel: "GVL DIY",
  subtitle: "Regional punk, zines & show archive",
  homeAriaLabel: "Greeneville DIY Archive — Return to top and replay logo",
  viewBox: "0 0 200 232",
  defaultOrientation: "horizontal",
  phaseWeights: { 0: 0.44, 1: 0.24, 2: 0.32 },
  strokes: {
    horizontal: GVL_HORIZONTAL,
    vertical: GVL_VERTICAL,
  },
};