---
pass: 14
iteration: 7
title: 44px Touch Ergonomics, Dynamic Type Reflow, Micro-Interactions & Rotary Timeline Hardening
depends_on: Pass 13 (Completed)
status: Ready to Execute
in_scope:
  - app/globals.css
  - components/ResponsiveArchiveShell.tsx
  - components/timeline/TactilePortholeTimeline.tsx
  - components/calendar/MonthFlyerCalendar.tsx
  - components/audio/SamplyFlacDeck.tsx
  - components/admin/AdminManagerClient.tsx
  - components/admin/panels/*
  - lib/storage/repository.ts
out_of_scope:
  - Five-state skeletons, Undo toast & CI lint script (Pass 15)
  - Brand stroke geometry (Pass 12)
  - Glass layer separation & ultrawide grids (Pass 13)
  - Auth, MySQL, CSRF, or CSP security headers (Frozen)
verification_cmds:
  - npx tsc --noEmit
  - npm run build
---

# Pass 14: 44px Touch Ergonomics, Dynamic Type Reflow & Rotary Timeline Hardening

## Objective

Bring every interactive control, typographic scale, horizontal list row, live status indicator, and `TactilePortholeTimeline.tsx` into full **WCAG 2.2 AA** and **Apple HIG ergonomic compliance**.

---

## 1. Universal `44×44px` Hit-Target Sweep

Ensure every interactive element exposes a **`>= 44×44px`** clickable/tappable hit area:

- Upgrade `.nav-seg-btn` (was `36px`), `.seg-opt` (was `38px`), and all pill tabs to `min-height: 44px; min-width: 44px;`.
- Enforce `min-height: 44px; min-width: 44px;` on `MonthFlyerCalendar.tsx` month steppers and day cells, plus `TactilePortholeTimeline.tsx` detent notches and prev/next buttons.
- For visually compact brutalist keys (`[ COPY LINK ]`, `[ EDIT ]`, `[ DELETE ]`, pagination, CSV export), expand invisible hit bounds via `.hit-target-compact`:

```css
.hit-target-44 {
  position: relative;
  min-height: 44px;
  min-width: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.hit-target-compact {
  position: relative;
}

.hit-target-compact::after {
  content: "";
  position: absolute;
  inset: max(-10px, calc((100% - 44px) / 2));
  min-width: 44px;
  min-height: 44px;
}
```

---

## 2. Typography Cleanup, Weight Floor & `@container` Row Reflow

1. **Sentence-Case Chrome:** Convert general UI labels to sentence case (`Save changes`, `Cancel`, `Copy link`, `Replay logo`, `Export audit log CSV`). Keep bracketed uppercase monospace stamps (`[1998–2003]`, `[FLAC 24-bit]`, `[SOLD]`) strictly for non-interactive metadata badges.
2. **Weight & Size Floors:** Ban `font-weight: 100 | 200 | 300` on translucent surfaces; enforce `>= 400`. Minimum readable label `0.75rem` (`12px`; caption floor `11px`). Verify `>= 4.5:1` contrast in Light & Dark modes.
3. **Dynamic Type & `@container` Reflow (`HStack` -> `VStack`):**
   - Use `rem` / `clamp()` for body and UI copy.
   - Wrap horizontal title + action rows in `SamplyFlacDeck.tsx`, Auction lots, Scene Chat, and `/admin` lists so they automatically stack vertically below `420px` container width:
     ```css
     .adaptive-row-wrap {
       container-type: inline-size;
     }
     .adaptive-row {
       display: flex;
       align-items: center;
       justify-content: space-between;
       gap: 12px;
     }
     @container (max-width: 420px) {
       .adaptive-row {
         flex-direction: column;
         align-items: stretch;
       }
     }
     ```

---

## 3. Native Micro-Interactions

1. **Press-State Scale Ladder & Focus Rings:**
   - Small buttons / calendar cells: `:active { transform: scale(0.95); }`
   - Primary pill CTAs: `:active { transform: scale(0.97); }`
   - Large clickable cards: `:active { transform: scale(0.98); }`
   - Clear `:focus-visible` ring (`outline: 2px solid var(--accent); outline-offset: 2px;`).
   - Confirm **zero** entrance keyframes animate from `scale(0)`.
2. **Tabular Numerals (`tabular-nums`):**
   - Apply `font-variant-numeric: tabular-nums;` to FLAC timers (`SamplyFlacDeck.tsx`), BAM auction prices/lot counts, calendar dates, and `/admin` pagination counters.
3. **Opacity-Only Breathing Dot:**
   - `.status-breathing-dot` (`8×8px`, `border-radius: 50%`) for live BAM auctions and IG webhook sync: animate **opacity only** (`0.55 <-> 1.0`, `1.6s ease-in-out infinite alternate`), paused under `prefers-reduced-motion: reduce`. Never scale size.
4. **Tucked-Recess Disclosure Drawers (`MonthFlyerCalendar.tsx` / Lot Specs):**
   - Inset tucked drawer beneath the card with opacity-only row reveal and a single chevron rotating `180deg` (`transition: transform 220ms var(--ease-spring)`).

---

## 4. `TactilePortholeTimeline.tsx` Accessibility & `inert` Hardening

1. **Rotary Control Keyboard Parity:**
   - Add `role="slider"`, `tabIndex={0}`, `aria-label="Archive era timeline"`, `aria-valuemin={0}`, `aria-valuemax={eras.length - 1}`, `aria-valuenow={activeIdx}`, and `aria-valuetext={activeEra.label}`.
   - Handle `ArrowRight`/`ArrowUp` (next), `ArrowLeft`/`ArrowDown` (previous), `Home` (first), `End` (last) with `e.preventDefault()`.
2. **Eliminate Invisible Focus Traps (`inert`):**
   - Set both `aria-hidden="true"` and `inert` on every off-detent stacked era card (`idx !== activeIdx`).
3. **Live Screen-Reader Announcements:**
   - Add a visually hidden `.sr-only` region with `aria-live="polite" aria-atomic="true"` announcing `"Era {activeIdx + 1} of {eras.length}: {activeEra.label}"`.
4. **Ledger Sync:** Mark Pass 14 `Completed` in `lib/storage/repository.ts`.

---

## 5. Verification Gate (Must Pass Before Pass 15)

- [ ] `npx tsc --noEmit` and `npm run build` exit `0`.
- [ ] Every clickable control measures `>= 44×44px` hit bounds in browser inspector.
- [ ] Keyboard-only Tab traversal across `TactilePortholeTimeline.tsx` steps cleanly with arrow/Home/End keys and never enters hidden off-detent cards.
- [ ] At `375px` width with 200% browser text zoom, FLAC, auction, and admin rows stack cleanly (`HStack` -> `VStack`) with zero overflow or clipped labels.
- [ ] Timers and auction counts use `tabular-nums`; breathing dots pulse opacity only and freeze under Reduce Motion.
- [ ] Zero `scale(0)` entrance keyframes remain in `app/globals.css`.