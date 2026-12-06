# Stickdev Real Estate Experience POC (`v0.1`)

Image-led, client-side architectural property exploration prototype for **Aurelia Residence** (fictional demo residence):

`Building Overview -> Floor Selection -> Floor Isometric Overview -> Apartment Selection -> Apartment Cutaway View -> Room Selection -> Room Gallery`

Built with React, TypeScript, Vite, CSS Modules, and exact `viewBox`-locked SVG hotspots. No backend, database, CRM, authentication, payment, CMS, analytics tracking, or real-time 3D runtime is included in `v0.1`.

---

## Prerequisites & Quick Start

- **Node.js:** `v22+` (verified on Windows with `v22.19.0`)
- **Package Manager:** `npm`

```bash
npm install
npm run dev
```

Open the local Vite dev URL shown in the terminal. Browser Back/Forward and refresh synchronize via URL hash routes (`#/`, `#/floor/...`, `#/floor/.../apartment/...`, `#/floor/.../apartment/.../room/...`). Invalid route IDs fall back safely to the Building Overview.

---

## Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server (`Hotspot Debug` enabled via `import.meta.env.DEV`) |
| `npm run build` | Type-check (`tsc -b` / Vite build) and emit production bundle into `dist/` |
| `npm run preview` | Serve the production `dist/` bundle locally for QA |
| `npm run typecheck` | Run TypeScript compiler checks (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the repository |
| `npm test` | Run Vitest suite via `scripts/run-vitest.mjs` |
| `npm run assets:optimize` | Regenerate uncropped AVIF/WebP derivatives in `public/assets/` and update `src/data/asset-manifest.json` + `src/data/runtime-assets.json` |

### Note on Windows Sandboxed Test Execution (`ADR-009`)
`npm test` invokes `node scripts/run-vitest.mjs`, which sets `VITEST_SKIP_INSTALL_CHECKS=1` inside the child environment before spawning Vitest so Windows sandbox `EPERM` package-check errors do not interrupt test execution.

---

## Hotspot Debug Mode & QA Builds (`ADR-011`)

- **Development (`npm run dev`):** The footer **Hotspot Debug** toggle and `?debug=1` query parameter are enabled automatically when `import.meta.env.DEV` is `true`.
- **Default Production (`npm run build`):** Both the `Hotspot Debug` UI control and `?debug=1` are disabled and hidden in production builds by default (`src/app/debug-config.ts`).
- **Deliberate QA-Only Production Build:** To preview a production-bundled build with coordinate inspection enabled for hotspot mapping QA, set the build-time environment flag:

```powershell
# PowerShell
$env:VITE_ENABLE_HOTSPOT_DEBUG = "true"
npm run build
npm run preview
```

Then append `?debug=1` or click **Hotspot Debug** in the footer. Unset `VITE_ENABLE_HOTSPOT_DEBUG` (or restart the shell) before building a client/public bundle.

---

## Asset Preservation, Backup Strategy & Replacement (`ADR-012`)

### 1. Source Asset Preservation & Backup Policy
- The six master architectural renders (`2752×1536` RGBA PNGs, ~52.7 MB total) reside locally in `reference-assets/aurelia-residence/` (`building-front.png`, `entrance-gate.png`, `building-aerial.png`, `floor-overview.png`, `apartment-cutaway.png`, `living-room.png`).
- Originals are **never overwritten or cropped**.
- `reference-assets/` is explicitly excluded from standard Git commits via `.gitignore` so large binary PNGs do not bloat Git history.
- Every master asset's path, exact pixel dimensions, byte size, `approvalStatus`, and **SHA-256** digest are tracked in `src/data/asset-manifest.json`.
- Keep the master PNG folder backed up in shared team asset storage (or adopt Git LFS in a future milestone if binary Git tracking is desired). Runtime deployment serves only the compressed derivatives under `public/assets/`.

### 2. Current v0.1 Content & Truthfulness Status
- All six supplied Aurelia Residence renders (`2752×1536`, exact `43:24` aspect ratio) are flagged `approvalStatus: "illustrative-concept"`.
- Floor-to-apartment and apartment-to-room SVG polygons remain flagged `isSampleGeometry: true` because floor overview and apartment cutaway plates have not yet been CAD-verified as exact matched geometry.
- **Intro Video (`Building.introVideo`):** `src` is intentionally empty (`""`) because no `.mp4`/`.webm` video asset has been supplied for `v0.1`. `ImageStage` already supports a muted, non-autoplay, postered `<video>` element with automatic poster fallback if `introVideo.src` is populated later.

### 3. How to Replace Assets and Finalize SVG Hotspots
1. Save uncropped replacement PNG/WebP master files into `reference-assets/aurelia-residence/` (preserving original filenames or updating `scripts/optimize-assets.mjs` source entries).
2. Run `npm run assets:optimize` to regenerate responsive AVIF/WebP sets (`688w`, `1032w`, `1376w`, `2064w`, plus `2752w` for interactive plates) under `public/assets/` and refresh `src/data/asset-manifest.json` + `src/data/runtime-assets.json`.
3. Update property metadata and `svgViewBox` dimensions (matching exact master pixel width/height) in `src/data/demo-property.ts`.
4. Start `npm run dev` and open the **Hotspot Debug** overlay to click-capture or adjust normalized polygon points over the real floor and apartment images, then update the hotspot coordinates and flip `isSampleGeometry: false` / `approvalStatus: "approved"` once architecturally verified.

---

## Documentation Index

- Project rules & governance: [AGENTS.md](AGENTS.md), [docs/ENGINEERING_GOVERNANCE.md](docs/ENGINEERING_GOVERNANCE.md)
- Product & UX specs: [docs/PRODUCT_BRIEF.md](docs/PRODUCT_BRIEF.md), [docs/UX_FLOW_AND_INTERACTIONS.md](docs/UX_FLOW_AND_INTERACTIONS.md)
- Architecture, Data & Assets: [docs/TECHNICAL_ARCHITECTURE.md](docs/TECHNICAL_ARCHITECTURE.md), [docs/DATA_MODEL.md](docs/DATA_MODEL.md), [docs/ASSET_SPECIFICATION.md](docs/ASSET_SPECIFICATION.md)
- Quality & Decision Log: [docs/QUALITY_SECURITY_AND_ACCESSIBILITY.md](docs/QUALITY_SECURITY_AND_ACCESSIBILITY.md), [docs/DECISION_LOG.md](docs/DECISION_LOG.md)
