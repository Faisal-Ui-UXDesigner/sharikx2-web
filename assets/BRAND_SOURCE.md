# SharikX2 Logo v3 — source and regeneration

Approved Android reference: `SharikX2-next`, version 1.73 (105), reviewed 2026-12-02.

- `../icon.svg`: byte-for-byte copy of `docs/logo-v3/sharikx2-mark-light.svg`.
- `brand-mark-dark.svg`: byte-for-byte copy of `docs/logo-v3/sharikx2-mark-dark.svg`.
- `brand-install.svg`: byte-for-byte copy of `docs/logo-v3/play-store-512.svg`; full-bleed background for installation icons, with no baked-in platform mask.
- `entry-{sales,inventory,partners}.svg`: paths and viewports from `app/src/main/res/drawable/ic_figma_entry_{name}.xml`, retaining original geometry. Monochrome masks take the shared theme accent-text token at render time.
- Regenerate `pwa-192.png`, `pwa-512.png`, `apple-touch-icon.png` using `node scripts/generate-pwa-icons.mjs`. It rasterizes the installation SVG locally; there is no image-generation service or remote asset dependency.

Visuals: `ProjectEntryView`, `ProjectAccessView`, `ProjectSetupFieldsView`, `SetupPinInput`, and `docs/loading-v2-preview.html`. Loading matches the live v2 motion reference: 72px box, 22px radius, five 3.5px bars, right-to-left 120ms staggering, 1.2s wave and 1.8s light sweep, with reduced-motion static fallback.
