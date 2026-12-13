// components/brand/BamHeroMark.tsx
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatedBrandLogo } from '@/components/brand/AnimatedBrandLogo';

interface BamHeroMarkProps {
  className?: string;
}

/**
 * Hero-scale animated Barter Art Market skull mark for the Auctions header.
 * Draws in when scrolled into view (IntersectionObserver threshold 0.35, gated once per session),
 * enables #pen-ink-grit only after strokes settle, and supports click-to-replay.
 */
export function BamHeroMark({ className = '' }: BamHeroMarkProps) {
  const containerRef = useRef<HTMLButtonElement | null>(null);
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || hasEnteredView) return;

    if (typeof IntersectionObserver === 'undefined') {
      const raf = window.requestAnimationFrame(() => setHasEnteredView(true));
      return () => window.cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEnteredView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasEnteredView]);

  const handleReplay = () => {
    setHasEnteredView(true);
    setReplayKey((k) => k + 1);
  };

  return (
    <button
      ref={containerRef}
      type="button"
      onClick={handleReplay}
      aria-label="Barter Art Market emblem — Click to replay draw-in animation"
      title="Click to replay Barter Art Market emblem"
      className={`bam-hero-trigger shrink-0 ${className}`.trim()}
    >
      <AnimatedBrandLogo
        brand="bam"
        preset="hero"
        animateOnMount={hasEnteredView}
        replayKey={replayKey}
        sessionGateKey="bam_hero_intro_v7"
        decorative
        className="w-[74px] h-[93px] sm:w-[92px] sm:h-[116px]"
      />
    </button>
  );
}
