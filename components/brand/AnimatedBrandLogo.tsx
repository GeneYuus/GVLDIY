"use client";

import { useEffect, useMemo, useRef } from "react";
import { LOGO_PRESETS } from "@/lib/brand/presets";
import { getBrandManifest } from "@/lib/brand/registry";
import type { BrandId, LogoPresetName, StrokeKind } from "@/lib/brand/types";

export interface AnimatedBrandLogoProps {
  brand: BrandId;
  preset: LogoPresetName;
  /** Increment to replay the draw-in animation on demand */
  replayKey?: number;
  /** Override preset playback speed multiplier (default: preset.speedMultiplier) */
  speed?: number;
  /** Override preset stroke weight multiplier (default: preset.strokeWeightBoost) */
  weightScale?: number;
  /** Override ink filter mode ("off" | "after-settle" | "on") */
  inkFilter?: "off" | "after-settle" | "on";
  /** Optional subset of phases (0..4) for zoomed detail inspections */
  filterPhases?: readonly number[];
  /** Optional custom viewBox (e.g., detail crops) */
  viewBoxOverride?: string;
  /** Set false for static instant render */
  animateOnMount?: boolean;
  /** Set true when nested inside a labeled <button> to avoid duplicate screen-reader announcements */
  decorative?: boolean;
  /** Optional sessionStorage key so initial page-load intro plays once per session */
  sessionGateKey?: string;
  className?: string;
}

function getStrokeTiming(kind: StrokeKind, length: number, speed: number) {
  const safeSpeed = Math.max(0.25, speed);
  switch (kind) {
    case "handwriting": {
      const dur = Math.max(240, Math.min(480, length * 5.8)) / safeSpeed;
      return {
        duration: dur,
        gap: dur * 0.64,
        easing: "cubic-bezier(0.32, 0.72, 0, 1)",
      };
    }
    case "star":
      return {
        duration: 220 / safeSpeed,
        gap: 120 / safeSpeed,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      };
    case "jaw":
      return {
        duration: 280 / safeSpeed,
        gap: 140 / safeSpeed,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      };
    case "tooth":
      return {
        duration: 170 / safeSpeed,
        gap: 45 / safeSpeed,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      };
    case "shade":
      return {
        duration: 185 / safeSpeed,
        gap: 26 / safeSpeed,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      };
    case "hatch":
    default:
      return {
        duration: 185 / safeSpeed,
        gap: 24 / safeSpeed,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      };
  }
}

export function AnimatedBrandLogo({
  brand,
  preset,
  replayKey = 0,
  speed,
  weightScale,
  inkFilter,
  filterPhases,
  viewBoxOverride,
  animateOnMount = true,
  decorative = false,
  sessionGateKey,
  className = "",
}: AnimatedBrandLogoProps) {
  const manifest = getBrandManifest(brand);
  const logo = manifest.logo;
  const presetCfg = LOGO_PRESETS[preset];

  const effectiveSpeed = speed ?? presetCfg.speedMultiplier;
  const effectiveWeight = weightScale ?? presetCfg.strokeWeightBoost;
  const effectiveFilterMode = inkFilter ?? presetCfg.inkFilter;

  const svgRef = useRef<SVGSVGElement | null>(null);
  const pathRefs = useRef<Array<SVGPathElement | null>>([]);
  const animsRef = useRef<Animation[]>([]);

  const activeStrokes = useMemo(() => {
    if (!logo) return [];
    if (!filterPhases || filterPhases.length === 0) return logo.strokes;
    const allowed = new Set(filterPhases);
    return logo.strokes.filter((s) => allowed.has(s.phase));
  }, [logo, filterPhases]);

  useEffect(() => {
    if (!logo) return;

    // Cancel any in-flight WAAPI animations before starting a new pass
    animsRef.current.forEach((a) => a.cancel());
    animsRef.current = [];

    const svgEl = svgRef.current;
    if (!svgEl) return;

    const shouldSkipAnimation =
      !animateOnMount || effectiveSpeed <= 0 || activeStrokes.length === 0;

    let gatedBySession = false;
    if (!shouldSkipAnimation && sessionGateKey && replayKey === 0) {
      try {
        if (window.sessionStorage.getItem(sessionGateKey) === "1") {
          gatedBySession = true;
        }
      } catch {
        // Ignore storage errors in restricted contexts
      }
    }

    if (shouldSkipAnimation || gatedBySession) {
      pathRefs.current.forEach((p) => {
        if (!p) return;
        p.style.strokeDasharray = "";
        p.style.strokeDashoffset = "";
      });
      svgEl.classList.toggle("ink-filter-on", effectiveFilterMode !== "off");
      return;
    }

    if (sessionGateKey && replayKey === 0) {
      try {
        window.sessionStorage.setItem(sessionGateKey, "1");
      } catch {
        // Ignore storage errors
      }
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let cancelled = false;

    if (prefersReduced) {
      svgEl.classList.toggle("ink-filter-on", effectiveFilterMode !== "off");
      const fade = svgEl.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 150,
        easing: "ease-out",
        fill: "both",
      });
      animsRef.current = [fade];
      return () => {
        cancelled = true;
        fade.cancel();
      };
    }

    // Keep SVG crisp during draw-in when inkFilter === "after-settle" to prevent WebKit filter jank
    svgEl.classList.toggle("ink-filter-on", effectiveFilterMode === "on");

    let cursorMs = 50;
    const anims: Animation[] = [];

    activeStrokes.forEach((stroke, idx) => {
      const node = pathRefs.current[idx];
      if (!node) return;

      const len = Math.max(node.getTotalLength(), 3);
      const dashLen = len + 1.2;
      node.style.strokeDasharray = `${dashLen}`;
      node.style.strokeDashoffset = `${dashLen}`;

      const { duration, gap, easing } = getStrokeTiming(
        stroke.kind,
        len,
        effectiveSpeed
      );

      const anim = node.animate(
        [{ strokeDashoffset: dashLen }, { strokeDashoffset: 0 }],
        {
          duration,
          delay: cursorMs,
          easing,
          fill: "both",
        }
      );

      anims.push(anim);
      cursorMs += gap;
    });

    animsRef.current = anims;

    if (effectiveFilterMode === "after-settle" && anims.length > 0) {
      Promise.allSettled(anims.map((a) => a.finished)).then(() => {
        if (!cancelled) {
          svgEl.classList.add("ink-filter-on");
        }
      });
    }

    return () => {
      cancelled = true;
      anims.forEach((a) => a.cancel());
      animsRef.current = [];
    };
  }, [
    logo,
    activeStrokes,
    animateOnMount,
    effectiveSpeed,
    effectiveFilterMode,
    replayKey,
    sessionGateKey,
  ]);

  // Text-only brands (e.g., Greeneville DIY until its own logo is developed) render zero graphic
  if (manifest.renderMode === "text-only" || !logo) {
    return null;
  }

  const initialInkClass =
    effectiveFilterMode === "on" ||
    (!animateOnMount && effectiveFilterMode !== "off")
      ? "ink-filter-on"
      : "";

  return (
    <svg
      ref={svgRef}
      viewBox={viewBoxOverride ?? logo.viewBox}
      width={presetCfg.width}
      height={presetCfg.height}
      preserveAspectRatio="xMidYMid meet"
      className={`logo-svg ${initialInkClass} ${className}`.trim()}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : logo.ariaLabel}
      aria-hidden={decorative ? "true" : undefined}
      focusable="false"
    >
      <g className="logo-art-group">
        {activeStrokes.map((stroke, idx) => (
          <path
            key={`${stroke.phase}-${idx}`}
            ref={(el) => {
              pathRefs.current[idx] = el;
            }}
            d={stroke.d}
            stroke="currentColor"
            strokeWidth={Number((stroke.width * effectiveWeight).toFixed(2))}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            className="bam-stroke"
            data-phase={stroke.phase}
            data-kind={stroke.kind}
          />
        ))}
      </g>
    </svg>
  );
}
