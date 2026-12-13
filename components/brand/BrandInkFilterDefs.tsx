/**
 * Mount ONCE inside `app/layout.tsx` directly inside `<body>`.
 * Uses `.brand-filter-defs` CSS class (no inline styles) for strict CSP compliance.
 *
 * Subtle felt-tip pen grit filter from bam-logo-prototype-v7.html.
 * Disabled automatically below 56px by <AnimatedBrandLogo /> presets.
 */
export function BrandInkFilterDefs() {
  return (
    <svg
      className="brand-filter-defs"
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id="pen-ink-grit" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.18"
            numOctaves="3"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="1.35"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
