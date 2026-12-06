# Architecture Decision Log

## ADR-001 — Separate prototype repository
**Status:** Accepted  
Create this as a separate project. Do not modify the existing Stickdev agency website.

## ADR-002 — Image-led interaction instead of real-time 3D
**Status:** Accepted for POC v0.1  
Use pre-rendered images and SVG hotspots. Revisit only if the required interaction cannot be achieved with this model.

## ADR-003 — Navigation hierarchy
**Status:** Accepted  
Building → Floor → Apartment → Room → Gallery.

## ADR-004 — Local data, no backend
**Status:** Accepted for POC v0.1  
Use typed local data and local assets. No database or API is needed for the initial demonstration.

## ADR-005 — Cinematic video is introductory only
**Status:** Accepted  
Introductory clips may be generated from supplied reference images. Clickable geometry must use deterministic still images/rendered views, not generated video frames.

## ADR-006 — Floor plan reuse
**Status:** Proposed  
Where floors share the same plan, reuse the same floor/apartment visual asset while retaining unique floor and apartment IDs. Validate the data structure during implementation.

## ADR-007 — Optional 360° room viewer
**Status:** Deferred  
Add only when actual equirectangular panorama assets are supplied. Ordinary photos remain ordinary gallery images.

## ADR-008 — Stack
**Status:** Accepted for POC v0.1 (Milestone 2 CTO approval)  
React + Vite + TypeScript, SVG overlays, CSS Modules + CSS custom properties (no Tailwind), Vitest + Testing Library for unit/interaction tests, dependency-free URL hash synchronization, and GSAP deferred until M4 evaluation.

## ADR-009 — Vitest test runner wrapper for Windows sandboxed environments
**Status:** Accepted (Pre-Milestone 3)  
On Windows inside sandboxed environments, Vitest's `ensureInstalled('jsdom')` check invokes `isPackageExists` with `process.cwd()` (without a trailing slash), causing `local-pkg`/`mlly` to walk upward to `C:\Users\<user>\package.json` and fail with `EPERM`, exiting with code `1` even when `jsdom` is installed and all tests pass.  
To avoid adding extra dependencies while keeping `npm test` reliable and cross-platform, `package.json` runs `node scripts/run-vitest.mjs run` with `VITEST_SKIP_INSTALL_CHECKS=1` (`jsdom` remains explicitly declared in `devDependencies`). Direct `npx vitest run` invocations in restricted Windows sandboxes should likewise set `VITEST_SKIP_INSTALL_CHECKS=1`.

## ADR-010 — Milestone 4 Motion & Asset Pipeline Decisions
**Status:** Accepted (Milestone 4)  
- **Motion (GSAP omitted for v0.1):** Restrained CSS transitions and directional `@keyframes` level reveals (`--duration-fast` / `--duration-base`, disabled cleanly via `@media (prefers-reduced-motion: reduce)`) cover v0.1 orientation without adding GSAP to the runtime bundle (`motion-design-gsap/SKILL.md`).
- **Asset Optimization (`sharp` devDependency):** Added `sharp` strictly as a `devDependency` (0 bytes in runtime `dist/`) via `scripts/optimize-assets.mjs` to encode exact `43:24` (`2752×1536`) uncropped responsive **AVIF** and **WebP** derivatives into `public/assets/`, while preserving the supplied `reference-assets/aurelia-residence/*.png` originals unmodified.
- **Asset Truthfulness:** All 6 supplied images (`2752×1536` actual dimensions, recorded in `src/data/asset-manifest.json`) are flagged `approvalStatus: "illustrative-concept"` and keep `isSampleGeometry: true` until real architectural hotspot mapping is verified.

## ADR-011 — Hotspot Debug Gating in Production Builds
**Status:** Accepted (Milestone 5)  
- **Default Production Behavior:** Both the footer `Hotspot Debug` toggle UI and the `?debug=1` query-string activation are disabled by default when `import.meta.env.DEV` is `false`.
- **Deliberate QA-Only Alternative:** A dedicated QA review build can opt into the Hotspot Debug inspector by setting `VITE_ENABLE_HOTSPOT_DEBUG=true` at build time (`isHotspotDebugEnabledInBuild()` in `src/app/debug-config.ts`). Default public/client production builds keep `VITE_ENABLE_HOTSPOT_DEBUG` unset so debug controls and `?debug=1` remain inactive.

## ADR-012 — Source Asset Preservation and Backup Strategy
**Status:** Accepted (Milestone 5)  
- **Why Source PNGs Stay Outside Git History:** The six supplied master renders in `reference-assets/aurelia-residence/` total ~52.7 MB of binary PNGs (`2752×1536`, RGBA). Committing raw ~53 MB binary masters directly into standard Git objects bloats repository clone size indefinitely.
- **Selected Strategy:** Preserve all originals untouched on disk in `reference-assets/aurelia-residence/`, explicitly exclude `reference-assets/` from standard Git commits via `.gitignore`, and record each original's exact filename, byte size, dimensions (`2752×1536`), and **SHA-256** checksum in `src/data/asset-manifest.json` (`scripts/optimize-assets.mjs`).
- **Runtime & Backup Responsibility:** Runtime builds read only the compressed uncropped AVIF/WebP derivatives committed under `public/assets/`. Product Owner / Ops retains the master PNG archive in shared design storage (or an approved Git LFS bucket if team-wide versioned binary storage is adopted later).

## ADR-013 — M6 Scroll-Controlled Intro Video & Option-A Five-Floor Mapping
**Status:** Accepted (Milestone 6)
- **Pinned Scroll-Scrubbed Architecture (`BuildingOverview.tsx` & `useScrollScrubVideo.ts`):** Uses a native CSS `position: sticky` runway (`--intro-scroll-span: 200svh`, no GSAP or virtual scroll hijacking) coupled with a passive `scroll` listener, `requestAnimationFrame` progress clamping, hysteresis thresholds (`>= 0.995` forward enter, `< 0.985` reverse exit), single-flight `!video.seeking` scheduler, accessible `Skip Intro`, `prefers-reduced-motion` bypass, and network/error static fallback.
- **Video Archival & Derivative Encoding:** The original `19,841,689` B MP4 master (`128`-frame GOP, `moov` at EOF, AAC audio) is archived untouched in gitignored `reference-assets/aurelia-residence/aurelia-residence-intro.mp4`. Runtime serves `public/assets/video/aurelia-residence-intro-1080p-gop4.mp4` (`14,779,739` B, `1920×1080`, `24 fps`, `7.833s` full length, `-g 4 -bf 0 -crf 25 -an -movflags +faststart`), chosen after benchmarking `GOP=4` vs `All-Intra` at CRF 21/25 (`0.9770` SSIM, `8.6 ms` avg reverse seek on both desktop `1×` and simulated `4×` CPU mobile). Both checksums and encoding flags are recorded in `src/data/asset-manifest.json`.
- **Stage Two Static Matching & Option-A 5-Floor Facade Hotspots:** Verified visually against the video's final frame (`building-aerial.png`, `2752×1536`). Ground lobby/entrance podium remains non-selectable; `floor-01` uses two separated side-wing polygons (`Hotspot.polygons`) flanking the double-height entrance atrium; `floor-02`–`floor-05` trace the four upper residential tiers cleanly across front and right facade elevations.
- **Navigation & Scroll Restoration:** Disabled global `html { scroll-behavior: smooth }`, configured `history.scrollRestoration = 'manual'`, and preserved Stage Two (`buildingEntryMode = 'stage-two'`) when returning from Floor/Apartment/Room views via Breadcrumbs, Back buttons, or Browser Back/Forward without restarting Stage One, while upward scroll past `< 0.985` cleanly reverses back into Stage One.

## ADR-014 — M6.1 Floor Hit-Area Redesign, Clean Resting Aerial & 250svh Scroll Scrub Refinement
**Status:** Accepted (Milestone 6.1)
- **Full-Storey Floor Facade Polygons (`src/data/demo-property.ts`):** Updated `floor-01`–`floor-05` SVG polygons across the `2752×1536` aerial `viewBox` to match full architectural storey height (~`101–139px` perspective taper across left wing, central limestone bays, right corner facade, and far-right cantilevered balconies) with clean `3px` dark-slab separations and zero overlap, while keeping the ground lobby/podium and double-height entrance atrium non-selectable.
- **Clean Resting Floor Hotspots (`ImageHotspotOverlay.tsx` / `ImageHotspotOverlay.module.css`):** Added `restingAppearance?: 'outlined' | 'clean'` (default `'outlined'`, keeping Floor and Apartment sample zones unchanged) so Building Aerial hotspots stay invisible at rest (`rgba(138,70,36,0)` with `pointer-events: all`), reveal a subtle translucent surface wash + thin architectural rim on hover/card sync, display a high-contrast haloed solid outline on `:focus-visible` (plus `forced-colors: active`), and reserve dashed debug strokes/vertex markers for `?debug=1`.
- **Unified Sticky Content-Box Runway & `250svh` Default (`BuildingOverview.tsx`, `BuildingOverview.module.css`, `useScrollScrubVideo.ts`):** Replaced mobile `padding-bottom` (which gave `0px` content-box sticky travel) with a unified flex column + `::after` flow spacer (`250svh` default validated across `200svh`/`250svh`/`300svh` Chrome benchmarks), moved Stage One `<h1>` to `"Architectural Approach"`, omitted redundant root `Breadcrumbs` at `#/building`, added a post-completion `↺ Replay Approach` control, refined single-flight latest-wins seek backpressure + `100ms` trailing settle seek, and added a strictly `import.meta.env.DEV`-gated `<ScrollScrubInspector />` alongside [docs/SCROLL_SCRUBBING_GUIDE.md](SCROLL_SCRUBBING_GUIDE.md).
