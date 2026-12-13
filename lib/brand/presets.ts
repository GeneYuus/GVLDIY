import type { LogoPreset, LogoPresetName } from "./types";

/**
 * Optical & timing presets calibrated to the v7 Sticky-Note Fidelity BAM mark
 * (viewBox 0 0 220 278, 124 individual strokes, aspect ratio ~0.791).
 */
export const LOGO_PRESETS: Record<LogoPresetName, LogoPreset> = {
  mobile: {
    name: "mobile",
    width: 28,
    height: 36,
    strokeWeightBoost: 1.35,
    inkFilter: "off",
    speedMultiplier: 2.2,
  },
  navbar: {
    name: "navbar",
    width: 34,
    height: 42,
    strokeWeightBoost: 1.25,
    inkFilter: "off",
    speedMultiplier: 1.65,
  },
  badge: {
    name: "badge",
    width: 48,
    height: 60,
    strokeWeightBoost: 1.15,
    inkFilter: "on",
    speedMultiplier: 0,
  },
  squircle: {
    name: "squircle",
    width: 50,
    height: 63,
    strokeWeightBoost: 1.2,
    inkFilter: "off",
    speedMultiplier: 0,
  },
  emptyState: {
    name: "emptyState",
    width: 96,
    height: 121,
    strokeWeightBoost: 1.05,
    inkFilter: "off",
    speedMultiplier: 1.4,
  },
  hero: {
    name: "hero",
    width: 160,
    height: 202,
    strokeWeightBoost: 1.0,
    inkFilter: "after-settle",
    speedMultiplier: 1.0,
  },
};
