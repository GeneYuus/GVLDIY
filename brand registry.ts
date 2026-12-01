import { BAM_SKULL_MANIFEST } from "./logos/bam-skull";
import { GVL_DIY_MANIFEST } from "./logos/gvl-diy";
import type { BrandId, LogoManifest } from "./types";

export const BRAND_REGISTRY: Record<BrandId, LogoManifest> = {
  gvl: GVL_DIY_MANIFEST,
  bam: BAM_SKULL_MANIFEST,
};

export function getBrandManifest(id: BrandId): LogoManifest {
  return BRAND_REGISTRY[id] ?? BRAND_REGISTRY.gvl;
}

export function resolveBrandFromContext(input: {
  tab?: string | null;
  tags?: string[] | null;
  explicitBrand?: BrandId | null;
}): BrandId {
  if (input.explicitBrand) return input.explicitBrand;
  if (input.tab === "auctions" || input.tab === "bam") return "bam";
  if (input.tags?.some((t) => t.toLowerCase() === "bam")) return "bam";
  return "gvl";
}