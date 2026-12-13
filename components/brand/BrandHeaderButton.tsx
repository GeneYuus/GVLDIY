"use client";

import { AnimatedBrandLogo } from "./AnimatedBrandLogo";
import { useBrandContext } from "./BrandContextProvider";

export interface BrandHeaderButtonProps {
  /** Compact mobile variant (28x36px BAM mark) vs desktop navbar (34x42px) */
  compact?: boolean;
  /** Optional click hook (e.g., scroll to top or reset active item filter) */
  onHomeClick?: () => void;
  /** Optional subtitle/hint visibility */
  showHint?: boolean;
  className?: string;
}

/**
 * Upper-left Liquid Glass capsule home button.
 * - On Barter Art Market ("bam"): renders the animated 124-stroke BAM skull emblem.
 * - On Greeneville DIY ("gvl"): reverts strictly to clean plain text (zero logo graphic)
 *   until a dedicated Greeneville DIY mark is developed.
 */
export function BrandHeaderButton({
  compact = false,
  onHomeClick,
  showHint = false,
  className = "",
}: BrandHeaderButtonProps) {
  const { activeBrand, manifest, replayCounter, triggerReplay } =
    useBrandContext();

  const hasGraphicLogo =
    manifest.renderMode === "animated-logo" && manifest.logo !== null;

  const handleClick = () => {
    if (hasGraphicLogo) {
      triggerReplay();
    }
    if (onHomeClick) {
      onHomeClick();
    } else if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={manifest.homeAriaLabel}
      title={hasGraphicLogo ? manifest.hint : manifest.name}
      className={`brand-home-btn ${hasGraphicLogo ? "" : "text-only"} ${className}`.trim()}
    >
      {hasGraphicLogo && (
        <span className="brand-logo-slot" aria-hidden="true">
          <AnimatedBrandLogo
            brand={activeBrand}
            preset={compact ? "mobile" : "navbar"}
            replayKey={replayCounter}
            decorative
            sessionGateKey={`brand_intro_v7_${activeBrand}`}
          />
        </span>
      )}
      <span className="brand-text-stack">
        <span className="brand-title">{manifest.name}</span>
        {showHint && <span className="brand-hint">{manifest.hint}</span>}
      </span>
    </button>
  );
}
