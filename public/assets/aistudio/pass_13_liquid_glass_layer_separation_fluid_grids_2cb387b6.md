---
pass: 13
iteration: 6
title: Liquid Glass Layer Separation, Concentric Geometry & Fluid Ultrawide/Mobile Chrome
depends_on: Pass 12 (Completed)
status: Ready to Execute
in_scope:
  - app/globals.css
  - components/ResponsiveArchiveShell.tsx
  - components/calendar/MonthFlyerCalendar.tsx
  - components/timeline/TactilePortholeTimeline.tsx
  - components/admin/AdminManagerClient.tsx
  - components/admin/panels/*
  - lib/storage/repository.ts
out_of_scope:
  - 44px touch-target sweep & rotary timeline keyboard/inert refactor (Pass 14)
  - Five-state skeletons, Undo toast & CI lint script (Pass 15)
  - Brand stroke geometry (Completed in Pass 12)
  - Auth, MySQL, CSRF, or CSP security headers (Frozen)
verification_cmds:
  - npx tsc --noEmit
  - npm run build
---

# Pass 13: Liquid Glass Layer Separation, Concentric Geometry & Fluid Grids

## Objective

Enforce Apple HIG Liquid Glass **2-layer material discipline** across the site while preserving the **Pure-Element Brutalist × Soft 3D iOS Frosted Glass** aesthetic. Un-frost all content cards, standardize concentric corner radii, add scroll-edge masks and accessibility fallbacks, expand desktop/ultrawide layouts to fluid grids, and add a thumb-reachable mobile bottom floating capsule tab bar.

---

## 1. Design Tokens & `.liquid-glass` Primitive (`app/globals.css`)

Standardize Light Mode and Dark Mode elevation tokens (never flat `#000000` in dark mode), concentric radius variables, and a single `.liquid-glass` primitive:

```css
:root {
  /* Content Layer — Opaque Only */
  --bg-page: #f2f2f7;
  --bg-card: #ffffff;
  --bg-elevated: #f9f9fb;

  /* Typography & Hairlines */
  --text-primary: #000000;
  --text-secondary: #3c3c43;
  --text-tertiary: #6e6e73;
  --separator: rgba(60, 60, 67, 0.16);
  --hairline-width: 0.5px;

  /* Brutalist Brand Accent (Max 1 per bar) */
  --accent: #ff5900;
  --accent-soft: rgba(255, 89, 0, 0.12);
  --destructive: #ff3b30;

  /* Functional Chrome Layer — Liquid Glass Only */
  --glass-bg: rgba(255, 255, 255, 0.68);
  --glass-bg-dense: rgba(255, 255, 255, 0.84);
  --glass-blur: 28px;
  --glass-saturate: 180%;
  --glass-shadow: 0 12px 36px rgba(0, 0, 0, 0.08), 0 2px 8px rgba(0, 0, 0, 0.04);
  --glass-rim: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.92) 0%,
    rgba(255, 255, 255, 0.22) 45%,
    rgba(255, 255, 255, 0.12) 65%,
    rgba(255, 255, 255, 0.65) 100%
  );
  --card-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);

  /* Concentric Corner Geometry */
  --radius-pill: 9999px;
  --radius-card: 22px;
  --radius-card-pad: 12px;
  --radius-card-inner: 10px;
  --radius-sheet: 20px;
  --radius-control: 12px;
  --radius-admin-shell: 8px;
  --radius-admin-key: 4px;

  /* Fluid Layout Bounds */
  --page-gutter: 24px;
  --page-max-width: 1680px;
  --mobile-tabbar-height: 56px;

  /* Sanctioned Spring Curve */
  --ease-spring: cubic-bezier(0.32, 0.72, 0, 1);
}

[data-theme="dark"] {
  --bg-page: #0a0a0c;
  --bg-card: #16161a;
  --bg-elevated: #1f1f24;

  --text-primary: #f5f5f7;
  --text-secondary: #b0b0b8;
  --text-tertiary: #8e8e93;
  --separator: rgba(255, 255, 255, 0.14);

  --glass-bg: rgba(28, 28, 34, 0.68);
  --glass-bg-dense: rgba(28, 28, 34, 0.88);
  --glass-shadow: 0 16px 40px rgba(0, 0, 0, 0.45), 0 2px 8px rgba(0, 0, 0, 0.3);
  --glass-rim: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.34) 0%,
    rgba(255, 255, 255, 0.06) 45%,
    rgba(255, 255, 255, 0.04) 65%,
    rgba(255, 255, 255, 0.22) 100%
  );
  --card-shadow: 0 4px 20px rgba(0, 0, 0, 0.35);
}

.liquid-glass {
  position: relative;
  background: var(--glass-bg);
  box-shadow: var(--glass-shadow);
  backdrop-filter: saturate(var(--glass-saturate)) blur(var(--glass-blur));
  -webkit-backdrop-filter: saturate(var(--glass-saturate)) blur(var(--glass-blur));
}

.liquid-glass::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: var(--glass-rim);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}

@supports not (backdrop-filter: blur(20px)) {
  .liquid-glass {
    background: var(--bg-card);
    border: var(--hairline-width) solid var(--separator);
  }
  .liquid-glass::before {
    display: none;
  }
}

@media (prefers-reduced-transparency: reduce) {
  .liquid-glass {
    background: var(--bg-card);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    border: var(--hairline-width) solid var(--separator);
  }
  .liquid-glass::before {
    display: none;
  }
}
```

---

## 2. Strict 2-Layer Un-Frosting Audit

| Surface | Required Action |
| :--- | :--- |
| Video cards, FLAC rows, photo plates, artist bios | **UN-FROST.** Opaque `--bg-card`, `--radius-card`, `--card-shadow`, `0.5px` internal hairlines. |
| `MonthFlyerCalendar.tsx` day cells & month grid | **UN-FROST.** Opaque `--bg-card` / `--bg-elevated` cells. |
| `TactilePortholeTimeline.tsx` stacked era cards | **UN-FROST** era cards (`--bg-card`); **KEEP** `.liquid-glass` strictly on the centered rotary porthole lens bezel. |
| Top floating header, mobile bottom tab capsule, `/admin` inline edit drawer shell, flyer modal popover | **KEEP `.liquid-glass`** with asymmetric 1px specular rim; place inner form fields inside opaque `--bg-card` / `--bg-elevated` groups. |

---

## 3. Scroll-Edge Masks, Concentric Nesting & Single-Accent Rule

1. **Top & Bottom Scroll-Edge Masks (`ResponsiveArchiveShell.tsx`):**
   - Add fixed `pointer-events: none` `.scroll-edge-top` (`92px` tall, `z-index: 90` behind the `z-index: 100` floating header) fading smoothly from `var(--bg-page)` to `transparent`.
   - Add `.scroll-edge-bottom` (`88px` tall, mobile `< 768px` only) behind the bottom floating tab capsule.
   - Pad main scroll bottom by `calc(var(--mobile-tabbar-height) + env(safe-area-inset-bottom) + 32px)` on mobile.
2. **Concentric Nesting:**
   - Floating header capsule (`9999px`) -> all direct children strictly `9999px`.
   - Content cards (`22px` outer, `12px` pad) -> nested thumbnails/embeds `10px`.
   - Admin toolbars -> `8px` outer, `4px` pad, `4px` mechanical keys.
3. **Single-Accent Discipline:** Maximum **one** `#FF5900` CTA/active indicator per navigation bar or toolbar.

---

## 4. Ultrawide Fluid Grids & Mobile Bottom Capsule Bar

1. **Ultrawide Fluid Containers (`app/globals.css`):**
   ```css
   .archive-fluid-shell {
     width: min(100%, calc(100vw - (var(--page-gutter) * 2)));
     max-width: var(--page-max-width);
     margin-inline: auto;
   }
   .archive-fluid-grid {
     display: grid;
     grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
     gap: 20px;
   }
   ```
2. **Responsive Breakpoints (`ResponsiveArchiveShell.tsx`):**
   - **Desktop (`>= 1024px`):** Floating top `.liquid-glass` capsule with leading `<BrandHeaderButton />`, centered segmented pill tabs (5–6 max), trailing monochromatic utilities + max 1 `#FF5900` CTA.
   - **Tablet (`768px–1023px`):** Compact floating top capsule or collapsible translucent sidebar (`300px` expanded / `76px` collapsed) with extended blurred background.
   - **Mobile (`< 768px`):** Minimal top bar (`<BrandHeaderButton />` + section title + theme/share pill) + **bottom-anchored floating `.liquid-glass` capsule tab bar** (`position: fixed; bottom: calc(12px + env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%); border-radius: 9999px;`). Only the active tab icon/label takes `#FF5900`.
3. **Ledger Sync:** Mark Pass 13 `Completed` in `lib/storage/repository.ts`.

---

## 5. Verification Gate (Must Pass Before Pass 14)

- [ ] `npx tsc --noEmit` and `npm run build` exit `0`.
- [ ] Zero content-layer cards use `backdrop-filter`.
- [ ] Every `.liquid-glass` bar shows the asymmetric top-left 1px specular rim and falls back to opaque `--bg-card` + `0.5px` hairline under `prefers-reduced-transparency: reduce`.
- [ ] Dark Mode shows clear separation between `--bg-page` (`#0A0A0C`), `--bg-card` (`#16161A`), and `--bg-elevated` (`#1F1F24`).
- [ ] `1920px` and `2560px` viewports scale grid column count cleanly; `375px` mobile shows the bottom floating capsule bar clearing the safe area.
- [ ] Each navigation bar and toolbar has `<= 1` `#FF5900` accent element.