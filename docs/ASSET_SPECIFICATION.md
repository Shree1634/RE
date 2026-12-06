# Asset Specification and Handoff

## 1. Asset categories

| Asset | Purpose | Required for initial POC |
|---|---|---|
| Building hero image | Main project introduction | Yes, can be placeholder |
| Building overview image | Select floors / building context | Yes |
| Floor isometric image | Shows every apartment on one floor | Yes, at least one sample floor |
| Apartment isometric image | Detailed single-apartment view | Yes, at least one sample apartment |
| Room images | Gallery after room selection | Yes, at least one room |
| Cinematic entrance clip | Gate-to-building introduction | Optional |
| Cinematic aerial clip | Building reveal | Optional |
| 360° panorama | Immersive room view | Optional |

## 2. File naming

Use stable IDs, not display labels alone.

```text
building-demo-hero.webp
building-demo-overview.webp
floor-01-overview.webp
floor-02-overview.webp
apartment-f01-a01-isometric.webp
apartment-f01-a01-room-living-01.webp
apartment-f01-a01-room-bedroom-01.webp
room-living-panorama-01.jpg
```

## 3. Image requirements

For each image, record:
- stable asset ID
- file path
- original pixel dimensions
- aspect ratio
- file size
- intended display role
- associated floor/apartment/room ID
- whether it is a placeholder or approved asset

Preserve original supplied files. Optimized derivatives should use separate filenames or directories.

### Milestone 4/5 Applied Pipeline (`reference-assets/` -> `public/assets/`)
- **Supplied Masters (`reference-assets/aurelia-residence/`):** Six RGBA PNG renders (`building-front.png`, `entrance-gate.png`, `building-aerial.png`, `floor-overview.png`, `apartment-cutaway.png`, `living-room.png`). Actual verified dimensions on disk are `2752×1536` (`43:24` aspect ratio).
- **Backup & Source Control Policy (`ADR-012`):** The `reference-assets/` directory is preserved untouched locally and excluded from Git commits via `.gitignore` to avoid ~52.7 MB binary bloat in Git history. Integrity and provenance (byte size, dimensions, SHA-256 digest, `approvalStatus`) are tracked in version control inside `src/data/asset-manifest.json`, while the Product Owner maintains the canonical PNG backup in shared asset storage (or optional Git LFS if enabled later).
- **Derivative Generation:** `npm run assets:optimize` executes `scripts/optimize-assets.mjs` (`sharp`) to generate uncropped `43:24` responsive AVIF and WebP derivatives (`688w`, `1032w`, `1376w`, `2064w`, plus `2752w` for interactive hotspot plates) into `public/assets/{building,floors,apartments,rooms}/` alongside `src/data/runtime-assets.json`.

## 4. Hotspot coordinate handoff

For each floor overview:
- confirm the exact image file and crop,
- define one polygon per apartment,
- provide apartment ID and display label,
- ensure polygons do not overlap unintentionally,
- test alignment at multiple viewport sizes.

For each apartment isometric image:
- define one polygon per room,
- provide room ID and display label,
- confirm room polygons align to the exact image version.

A simple coordinate record may look like:

```json
{
  "id": "apt-f01-a01",
  "label": "Apartment 01",
  "points": [[120, 240], [360, 190], [470, 330], [220, 410]]
}
```

The values above are illustrative only. Do not reuse them as real geometry.

## 5. Image truthfulness

AI-generated or manually composed images are demonstration assets unless validated against an approved architectural source. Never present generated imagery as a verified representation of a real property.
