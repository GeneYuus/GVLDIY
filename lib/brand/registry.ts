import { BAM_SKULL_LOGO } from "./logos/bam-skull";
import type { BrandId, BrandManifest } from "./types";

/**
 * Central Brand Registry.
 *
 * - "bam": Active 124-stroke Sticky-Note Fidelity v7 animated skull emblem.
 * - "gvl": Reverted strictly to plain text ("text-only", logo: null) until a
 *   bespoke Greeneville DIY logo is developed. When ready, add
 *   `lib/brand/logos/gvl-diy.ts`, set `renderMode: "animated-logo"`, and wire
 *   `logo: GVL_DIY_LOGO` here—zero layout components require edits.
 */
export const BRAND_REGISTRY: Record<BrandId, BrandManifest> = {
  gvl: {
    id: "gvl",
    name: "Greenville DIY Archive",
    shortLabel: "GVL DIY",
    subtitle: "Regional punk, zines & show archive",
    hint: "Archive home",
    homeAriaLabel: "Greenville DIY Archive Home",
    renderMode: "text-only",
    logo: null,
  },
  bam: {
    id: "bam",
    name: "Barter Art Market",
    shortLabel: "BAM",
    subtitle: "Community art swap & auctions",
    hint: "Tap emblem to replay",
    homeAriaLabel: "Barter Art Market Home — Replay logo animation",
    renderMode: "animated-logo",
    logo: BAM_SKULL_LOGO,
  },
};

export function getBrandManifest(id: BrandId): BrandManifest {
  return BRAND_REGISTRY[id] ?? BRAND_REGISTRY.gvl;
}

export function resolveBrandFromContext(input: {
  tab?: string | null;
  tags?: string[] | null;
  explicitBrand?: BrandId | null;
}): BrandId {
  if (input.explicitBrand) return input.explicitBrand;
  const normalizedTab = input.tab?.trim().toLowerCase();
  if (
    normalizedTab === "auction" ||
    normalizedTab === "auctions" ||
    normalizedTab === "bam"
  ) {
    return "bam";
  }
  if (
    input.tags?.some((t) => {
      const clean = t.trim().replace(/^#+/, "").toLowerCase();
      return clean === "bam" || clean === "barter";
    })
  ) {
    return "bam";
  }
  return "gvl";
}
