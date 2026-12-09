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

### Architectural Intro Video Pipeline (`ADR-013`, updated `ADR-015` M6.4 & `ADR-017` M6.5)
- **Archived Original Desktop Master:** `reference-assets/aurelia-residence/aurelia-residence-intro.mp4` (`19,841,689` B, `1920×1080` `avc1` + `mp4a`, `24 fps`, `7.833008s`, 2 keyframes `GOP=128`, `moov` at EOF, SHA-256 `5dcea84ba0aa9de03a591d7c887132a46b8cd24574f54fdf25e4364bdfca0449`). Preserved untouched outside `public/`.
- **Served Desktop Derivative (M6.4 Linear 720p):** `public/assets/video/aurelia-residence-intro.mp4` (`2,610,639` B, `1280×720`, `24 fps`, `7.833008s`, SHA-256 `b62967b4bbe49170ef8312b1043b9be3094d5b3449a3263fcd2955580837415c`), generated via FFmpeg `9.1` (`libx264 high@4.0 yuv420p -vf scale=1280:720:flags=lanczos -crf 23 -preset slow -maxrate 2500k -bufsize 5000k -g 48 -keyint_min 24 -bf 2 -an -map_metadata -1 -movflags +faststart`) for fast tap-triggered linear playback (`faststart` `moov` @ offset 36, `0.9284` SSIM / `31.94 dB` PSNR vs master).
- **Archived Original Mobile Portrait Master (M6.5):** `reference-assets/aurelia-residence/aurelia-residence-intro-mobile.mp4` (`10,486,955` B, `1080×1920` `9:16` `avc1` + `mp4a`, `24 fps`, `5.958333s`, 143 frames, `moov` at EOF, SHA-256 `e125cb369da9531a4971ba72381c9faeb54a6128ffaacb811552372137959d64`). Preserved untouched outside `public/`.
- **Served Mobile Portrait Derivative (M6.5):** `public/assets/video/aurelia-residence-intro-mobile.mp4` (`2,752,687` B, `1080×1920`, `24 fps`, `5.958333s`, zero audio, `faststart` `moov` near BOF), encoded with FFmpeg `9.1` (`libx264 high@4.0 yuv420p -crf 25 -preset slow -maxrate 3500k -bufsize 7000k -g 48 -keyint_min 24 -bf 2 -an -map_metadata -1 -movflags +faststart`, `0.9674` SSIM / `36.98 dB` PSNR vs mobile master). Selected dynamically on `(max-width: 959px) and (orientation: portrait)` viewports and deferred until explicit user gesture.
- **Stage Transition Continuity & Portrait Composites:** Desktop serves `entrance-gate.png` (`Stage 1`) -> `aurelia-residence-intro.mp4` -> `building-aerial.png` (`2752×1536`, `Stage 3`). Portrait mobile serves `entrance-gate-mobile.png` (`1080×1920`, centered `0.698x` unstretched elevation matching frame 0) -> `aurelia-residence-intro-mobile.mp4` -> `building-aerial-mobile.png` (`1080×1920`, centered `0.698x` approved `building-aerial.png` elevation matching final frame 142 with mathematically projected `floor-01`..`floor-05` `portraitHotspot` polygons inside `0 0 1080 1920`). Both AVIF and WebP `9:16` derivative sets (`540w`, `720w`, `900w`, `1080w`) are tracked in `src/data/asset-manifest.json`.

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
