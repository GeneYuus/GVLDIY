export type BrandId = "gvl" | "bam";
export type HatchOrientation = "horizontal" | "vertical";
export type StrokeKind = "hatch" | "star" | "handwriting";
export type LogoPresetName =
  | "mobile"
  | "navbar"
  | "badge"
  | "emptyState"
  | "hero"
  | "squircle";

export interface LogoStroke {
  d: string;
  width: number;
  phase: number;
  kind: StrokeKind;
  /** Shared group ID allows L/R temple ticks to draw simultaneously in fast navbar mode */
  pairGroup?: number;
  /** Sub-5px micro-ticks pruned automatically when preset.lod === "simplified" */
  microDetail?: boolean;
}

export interface LogoPreset {
  name: LogoPresetName;
  width: number;
  height: number;
  strokeWeightBoost: number;
  lod: "full" | "simplified";
  inkFilter: "off" | "after-settle" | "on";
  targetTotalMs: number;
  parallelPairs: boolean;
}

export interface LogoManifest {
  id: BrandId;
  name: string;
  shortLabel: string;
  subtitle: string;
  homeAriaLabel: string;
  /** Unified optical artboard across all brands so navbar swaps never shift baseline */
  viewBox: "0 0 200 232";
  defaultOrientation: HatchOrientation;
  /** Optional drop-in static SVG URL for rapid prototyping before vectorizing strokes */
  staticFallbackSrc?: string;
  /** Phase time-budget weights summing to 1.0 (indexed by stroke.phase) */
  phaseWeights: Record<number, number>;
  strokes: Record<HatchOrientation, LogoStroke[]>;
}