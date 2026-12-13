export type BrandId = "gvl" | "bam";

export type BrandRenderMode = "animated-logo" | "text-only";

export type StrokeKind =
  | "hatch"
  | "shade"
  | "star"
  | "jaw"
  | "tooth"
  | "handwriting";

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
  letter?: "B" | "A" | "M";
}

export interface LogoPreset {
  name: LogoPresetName;
  width: number;
  height: number;
  /** Scales traced pen stroke width for legibility at micro UI scales */
  strokeWeightBoost: number;
  /**
   * "off": crisp vector (required below 56px)
   * "after-settle": animate crisp at 60-120fps, then enable #pen-ink-grit once WAAPI completes
   * "on": static felt-tip ink edge immediately
   */
  inkFilter: "off" | "after-settle" | "on";
  /**
   * Relative playback speed multiplier against the v7 1.0x deliberate pace (~3.9s).
   * Set to 0 for instant static render.
   */
  speedMultiplier: number;
}

export interface LogoSvgSpec {
  viewBox: string;
  aspectRatio: number;
  ariaLabel: string;
  filterId: "pen-ink-grit";
  phaseLabels: readonly string[];
  strokes: readonly LogoStroke[];
  /** Optional static fallback image/SVG path if testing unvectorized artwork */
  staticFallbackSrc?: string;
}

export interface BrandManifest {
  id: BrandId;
  name: string;
  shortLabel: string;
  subtitle: string;
  hint: string;
  homeAriaLabel: string;
  /**
   * "animated-logo": renders <AnimatedBrandLogo /> beside or in place of text
   * "text-only": renders clean typography only (used for Greeneville DIY until its own logo is developed)
   */
  renderMode: BrandRenderMode;
  logo: LogoSvgSpec | null;
}
