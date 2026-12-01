---
pass: 12
iteration: 5
title: Modular Brand Registry, Hardened AnimatedBrandLogo & Upper-Left Chrome Integration
depends_on: Passes 5-11 (Completed)
status: Ready to Execute (Core .ts brand files present)
in_scope:
  - lib/brand/types.ts
  - lib/brand/presets.ts
  - lib/brand/logos/bam-skull.ts
  - lib/brand/logos/gvl-diy.ts
  - lib/brand/registry.ts
  - components/brand/BrandInkFilterDefs.tsx
  - components/brand/AnimatedBrandLogo.tsx
  - components/brand/BrandContextProvider.tsx
  - components/brand/BrandHeaderButton.tsx
  - app/layout.tsx
  - app/globals.css
  - components/ResponsiveArchiveShell.tsx
  - components/calendar/MonthFlyerCalendar.tsx
  - components/admin/AdminManagerClient.tsx
  - scripts/export-brand-icons.mjs
  - package.json
  - lib/storage/repository.ts
out_of_scope:
  - Full CSS glass un-frosting & ultrawide grids (Pass 13)
  - Global 44px audit & rotary timeline keyboard refactor (Pass 14)
  - Five-state skeletons, Undo toast & CI lint script (Pass 15)
  - Auth, MySQL schema, CSRF, TOTP, or Hostinger runtime config (Frozen)
verification_cmds:
  - npx tsc --noEmit
  - node scripts/export-brand-icons.mjs
  - npm run build
---

# Pass 12: Modular Brand & Animated Logo Integration

## Objective

Wire the modular `lib/brand/*` and `components/brand/*` TypeScript modules into the live Next.js app—replacing plain text in the upper-left navigation header with the animated **GVL DIY** / **Barter Art Market (BAM)** emblem, placing hero/badge BAM marks on Auctions and `#FF5900` strips, and adding build-time static squircle icon export.

---

## 1. Verify Existing `lib/brand/*` & `components/brand/*` Contracts

Before wiring into routes, confirm your `.ts`/`.tsx` files satisfy these non-negotiable production requirements:

1. **Unified Artboard:** Both `bam-skull.ts` and `gvl-diy.ts` use `viewBox="0 0 200 232"` so switching brands in the navbar never shifts vertical alignment.
2. **Optical Weight & LOD (`lib/brand/presets.ts`):**
   - `mobile` (`28×34px`): `strokeWeightBoost: 1.6`, `lod: "simplified"`, `inkFilter: "off"`, `targetTotalMs: 750`, `parallelPairs: true`.
   - `navbar` (`38×42px`): `strokeWeightBoost: 1.35`, `lod: "simplified"`, `inkFilter: "off"`, `targetTotalMs: 780`, `parallelPairs: true`.
   - `badge` (`48×56px`): `strokeWeightBoost: 1.15`, `lod: "full"`, `inkFilter: "on"`, `targetTotalMs: 0`.
   - `emptyState` (`96×111px`): `strokeWeightBoost: 1.05`, `lod: "full"`, `inkFilter: "off"`, `targetTotalMs: 1100`.
   - `hero` (`144×167px`): `strokeWeightBoost: 1.0`, `lod: "full"`, `inkFilter: "after-settle"`, `targetTotalMs: 1750`.
3. **Zero-Leak WAAPI & CSP Hygiene (`AnimatedBrandLogo.tsx` & `BrandInkFilterDefs.tsx`):**
   - Declarative React JSX `<path>` nodes (no `innerHTML` or `document.createElementNS`), `stroke="currentColor"`, visible on SSR first paint.
   - Store all `Animation` instances in a ref and call `.cancel()` in `useEffect` cleanup.
   - `inkFilter: "after-settle"` toggles the `.ink-filter-on` class only after `Promise.allSettled(anims.map(a => a.finished))` resolves (eliminates WebKit frame drops).
   - `prefers-reduced-motion: reduce` swaps draw-in for a `150ms ease-out` opacity crossfade.
   - `BrandInkFilterDefs.tsx` uses `.brand-filter-defs` CSS class (zero inline `style=` attributes).
4. **Reactive Accessibility (`BrandHeaderButton.tsx`):**
   - `aria-label` binds dynamically to `manifest.homeAriaLabel` (never hardcoded to BAM).
   - Minimum `44×44px` hit box (`border-radius: 9999px`).

---

## 2. CSS Support Classes (`app/globals.css`)

Add the minimal brand helper rules to `app/globals.css`:

```css
.brand-filter-defs {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
}

.logo-svg {
  display: block;
  overflow: visible;
  color: currentColor;
}

.ink-filter-on .logo-art-group {
  filter: url(#diy-ink-filter);
}
```

---

## 3. Application Wiring Checklist

1. **`app/layout.tsx`:**
   - Mount `<BrandInkFilterDefs />` **once** directly inside `<body>`.
   - Wrap `{children}` in `<BrandContextProvider>`.
2. **`components/ResponsiveArchiveShell.tsx`:**
   - Replace the upper-left plain text site title with `<BrandHeaderButton />`.
   - Sync `BrandContextProvider` whenever `activeTab` or focused item `tags` change using `resolveBrandFromContext({ tab: activeTab, tags: activeItem?.tags })` so entering `?tab=auctions` or a BAM-tagged show automatically transitions the emblem from **GVL DIY** to **BAM**.
   - Clicking `<BrandHeaderButton />` replays the logo and scrolls to top / returns to the active brand's home view without breaking `?tab=` browser history.
3. **Auctions / BAM Section Header:**
   - Mount `<AnimatedBrandLogo brand="bam" preset="hero" />` triggered via `IntersectionObserver` (`threshold: 0.35`, gated once per session) with click-to-replay.
4. **`components/calendar/MonthFlyerCalendar.tsx` & `#FF5900` Accent Strips:**
   - Render `<AnimatedBrandLogo brand={resolveBrandFromContext({ tags: item.tags })} preset="badge" animateOnMount={false} decorative />` in `#111111` ink over `#FF5900` accent strips.
5. **`components/admin/AdminManagerClient.tsx`:**
   - Render static compact `gvl` mark (`preset="navbar"`, `animateOnMount={false}`) in the `/admin` header and a static `bam` mark next to Barter Art Market lots.
6. **Static Squircle Icon Generator (`scripts/export-brand-icons.mjs` & `package.json`):**
   - Add `"brand:export-icons": "node scripts/export-brand-icons.mjs"` to `package.json`.
   - Emit `public/brand/gvl-squircle.svg`, `public/brand/bam-squircle.svg`, and `public/brand/favicon.svg` centered inside `#111114` continuous squircles with 16% safe padding.
7. **Ledger Sync (`lib/storage/repository.ts`):**
   - Add Pass 12 to `futureTasks` and mark it `Completed`.

---

## 4. Verification Gate (Must Pass Before Pass 13)

- [ ] `npx tsc --noEmit` exits `0`.
- [ ] `node scripts/export-brand-icons.mjs` emits valid SVGs in `public/brand/`.
- [ ] `npm run build` exits `0` with zero hydration warnings.
- [ ] Exactly **one** `id="diy-ink-filter"` exists in the DOM; zero inline `style=` attributes on brand `<svg>` nodes; zero CSP errors in browser console.
- [ ] Switching `?tab=videos` -> `?tab=auctions` transitions the upper-left emblem from **GVL DIY** to **BAM** in `<= 850ms` with identical baseline alignment and updated `aria-label`.
- [ ] Strokes stay crisp at `28×34px` and `38×42px` (no subpixel washout, no ink filter blur in navbar).
- [ ] `prefers-reduced-motion: reduce` swaps draw-in for a `150ms` opacity crossfade.