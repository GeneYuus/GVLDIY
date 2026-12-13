// components/timeline/TactilePortholeTimeline.tsx
'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { TimelineEra } from '@/types/archive';

interface TactilePortholeTimelineProps {
  eras: TimelineEra[];
}

export default function TactilePortholeTimeline({
  eras,
}: TactilePortholeTimelineProps) {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [visitedEras, setVisitedEras] = useState<Record<number, boolean>>({
    0: true,
    1: true,
  });
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const prefersReducedMotion = useReducedMotion();
  const pointerX = useMotionValue(26);
  const pointerY = useMotionValue(18);
  const sheenOpacity = useMotionValue(0.62);

  const smoothX = useSpring(pointerX, { stiffness: 220, damping: 28, mass: 0.4 });
  const smoothY = useSpring(pointerY, { stiffness: 220, damping: 28, mass: 0.4 });
  const smoothOpacity = useSpring(sheenOpacity, { stiffness: 200, damping: 30 });

  const circularSpecularBeam = useMotionTemplate`radial-gradient(180px circle at ${smoothX}% ${smoothY}%, var(--liquid-sheen-peak), transparent 70%)`;

  // Hide browser scrollbars while the chromeless analog timeline stage is mounted
  useEffect(() => {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    htmlEl.classList.add('timeline-chromeless-scroll');
    bodyEl.classList.add('timeline-chromeless-scroll');
    return () => {
      htmlEl.classList.remove('timeline-chromeless-scroll');
      bodyEl.classList.remove('timeline-chromeless-scroll');
    };
  }, []);

  // Passive requestAnimationFrame scroll tracker settling the analog portal onto the active era
  useEffect(() => {
    let rafId = 0;
    const count = Math.max(1, eras.length);

    const syncFromScroll = () => {
      rafId = 0;
      const runway = runwayRef.current;
      if (!runway) return;

      const rect = runway.getBoundingClientRect();
      const viewportH = window.innerHeight || 800;
      const totalTravel = Math.max(1, rect.height - viewportH);
      const scrolled = Math.max(0, Math.min(totalTravel, -rect.top));
      const progress = count > 1 ? scrolled / totalTravel : 0;

      const nextIdx = Math.min(
        count - 1,
        Math.max(0, Math.round(progress * (count - 1)))
      );
      setActiveIdx((prev) => {
        if (prev === nextIdx) return prev;
        setVisitedEras((v) =>
          v[nextIdx] && v[nextIdx - 1] && v[nextIdx + 1]
            ? v
            : {
                ...v,
                [Math.max(0, nextIdx - 1)]: true,
                [nextIdx]: true,
                [Math.min(count - 1, nextIdx + 1)]: true,
              }
        );
        return nextIdx;
      });
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(syncFromScroll);
      }
    };

    syncFromScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [eras.length]);

  const glideToEraIndex = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(eras.length - 1, targetIdx));
      setActiveIdx(clamped);
      setVisitedEras((v) => ({
        ...v,
        [Math.max(0, clamped - 1)]: true,
        [clamped]: true,
        [Math.min(Math.max(0, eras.length - 1), clamped + 1)]: true,
      }));

      const runway = runwayRef.current;
      if (!runway || eras.length <= 1) return;

      const rect = runway.getBoundingClientRect();
      const runwayTopDoc = window.scrollY + rect.top;
      const viewportH = window.innerHeight || 800;
      const totalTravel = Math.max(1, rect.height - viewportH);
      const targetRatio = clamped / (eras.length - 1);
      const destinationY = runwayTopDoc + targetRatio * totalTravel;

      window.scrollTo({
        top: destinationY,
        behavior: 'smooth',
      });
    },
    [eras.length]
  );

  const handleSliderKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (activeIdx < eras.length - 1) {
          glideToEraIndex(activeIdx + 1);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (activeIdx > 0) {
          glideToEraIndex(activeIdx - 1);
        }
      } else if (e.key === 'Home') {
        e.preventDefault();
        glideToEraIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        glideToEraIndex(eras.length - 1);
      }
    },
    [activeIdx, eras.length, glideToEraIndex]
  );

  // Support global keyboard arrow stepping when focus is not inside inputs or the slider itself
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      const tag = targetEl?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        targetEl?.getAttribute('role') === 'slider'
      ) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        if (activeIdx < eras.length - 1) {
          e.preventDefault();
          glideToEraIndex(activeIdx + 1);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        if (activeIdx > 0) {
          e.preventDefault();
          glideToEraIndex(activeIdx - 1);
        }
      } else if (e.key === 'Home') {
        e.preventDefault();
        glideToEraIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        glideToEraIndex(eras.length - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIdx, eras.length, glideToEraIndex]);

  const handlePortalPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const xPct = Math.max(
      0,
      Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)
    );
    const yPct = Math.max(
      0,
      Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)
    );
    pointerX.set(xPct);
    pointerY.set(yPct);
    sheenOpacity.set(0.95);
  };

  const handlePortalPointerLeave = () => {
    if (prefersReducedMotion) return;
    pointerX.set(26);
    pointerY.set(18);
    sheenOpacity.set(0.62);
  };

  if (!eras.length) return null;

  const clampedActiveIdx = Math.min(activeIdx, eras.length - 1);
  const activeEra = eras[clampedActiveIdx];

  // Smooth scroll runway with hidden scrollbars so analog trackpad/wheel/touch glides effortlessly
  const runwayHeightVh =
    eras.length <= 1 ? 100 : Math.max(220, eras.length * 68);

  return (
    <div
      ref={runwayRef}
      style={{ minHeight: `${runwayHeightVh}vh` }}
      className="timeline-runway relative w-full"
    >
      {/* Polite screen-reader live announcement on detent settlement */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Era {clampedActiveIdx + 1} of {eras.length}: {activeEra.eraRange} —{' '}
        {activeEra.title}
      </div>

      {/* Pure Two-Element Stage: Accessible Rotary Frosted Photo Portal + Centered Era Info Card */}
      <div className="timeline-knob-stage">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Archive era timeline"
          aria-valuemin={0}
          aria-valuemax={Math.max(0, eras.length - 1)}
          aria-valuenow={clampedActiveIdx}
          aria-valuetext={`${activeEra.eraRange}: ${activeEra.title}`}
          className="porthole-ring"
          onKeyDown={handleSliderKeyDown}
          onPointerMove={handlePortalPointerMove}
          onPointerLeave={handlePortalPointerLeave}
        >
          <motion.span
            aria-hidden="true"
            className="porthole-sheen"
            style={
              prefersReducedMotion
                ? undefined
                : {
                    backgroundImage: circularSpecularBeam,
                    opacity: smoothOpacity,
                  }
            }
          />
          <div className="porthole-lens">
            {eras.map((era, idx) => {
              const isCurrent = idx === clampedActiveIdx;
              const slideClass = isCurrent
                ? 'is-active'
                : idx < clampedActiveIdx
                ? 'is-past'
                : 'is-upcoming';
              const withinNeighborWindow =
                Math.abs(idx - clampedActiveIdx) <= 1 || Boolean(visitedEras[idx]);
              const showPhoto =
                withinNeighborWindow &&
                Boolean(era.portholeImageUrl) &&
                !failedImages[era.id];

              return (
                <div
                  key={era.id}
                  aria-hidden={!isCurrent}
                  className={`portal-analog-slide ${slideClass}`}
                >
                  {showPhoto ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={era.portholeImageUrl}
                      alt={era.title}
                      referrerPolicy="no-referrer"
                      loading={isCurrent ? 'eager' : 'lazy'}
                      decoding="async"
                      className="w-full h-full object-cover block select-none"
                      draggable={false}
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [era.id]: true }))
                      }
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="porthole-aperture-fallback"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 44x44px Liquid-Glass Era Stepper & Detent Bar */}
        <div
          className="timeline-controls-bar liquid-glass"
          role="group"
          aria-label="Timeline era controls"
        >
          <button
            type="button"
            className="timeline-step-btn"
            disabled={clampedActiveIdx <= 0}
            aria-label="Previous era"
            onClick={() => glideToEraIndex(clampedActiveIdx - 1)}
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Previous</span>
          </button>

          <div className="inline-flex items-center gap-3 px-2">
            {eras.map((era, idx) => {
              const isCurrent = idx === clampedActiveIdx;
              return (
                <button
                  key={era.id}
                  type="button"
                  aria-label={`Jump to ${era.eraRange}: ${era.title}`}
                  aria-pressed={isCurrent}
                  className={`timeline-detent-dot ${isCurrent ? 'active' : ''}`}
                  onClick={() => glideToEraIndex(idx)}
                />
              );
            })}
          </div>

          <button
            type="button"
            className="timeline-step-btn"
            disabled={clampedActiveIdx >= eras.length - 1}
            aria-label="Next era"
            onClick={() => glideToEraIndex(clampedActiveIdx + 1)}
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Single Centered Era Info Card Slot: Absolute Stacking, Active-Only Opacity & Inert Isolation */}
        <div className="timeline-card-slot">
          {eras.map((era, idx) => {
            const isCurrent = idx === clampedActiveIdx;
            const cardStateClass = isCurrent
              ? 'is-active'
              : idx < clampedActiveIdx
              ? 'is-past'
              : 'is-upcoming';

            return (
              <div
                key={era.id}
                aria-hidden={!isCurrent}
                inert={!isCurrent}
                className={`timeline-card-layer ${cardStateClass}`}
              >
                <article className="timeline-era-card">
                  <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-[var(--separator)]">
                    <time className="font-mono text-[11px] font-bold uppercase tracking-[0.05em] text-[var(--accent)] tabular-nums">
                      [{era.eraRange}]
                    </time>
                    <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-tertiary)] tabular-nums">
                      [ERA {String(idx + 1).padStart(2, '0')} /{' '}
                      {String(eras.length).padStart(2, '0')}]
                    </span>
                  </div>
                  <h3 className="font-display m-0 mb-2 text-lg sm:text-xl font-bold tracking-[-0.025em] text-[var(--text-primary)] text-balance">
                    {era.title}
                  </h3>
                  <p className="curatorial-prose m-0 text-[14.5px] sm:text-[15px] leading-[1.7] max-w-[65ch]">
                    {era.summary}
                  </p>
                </article>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
