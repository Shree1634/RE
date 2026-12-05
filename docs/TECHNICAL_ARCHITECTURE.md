# Technical Architecture — POC v0.1

## 1. Architecture summary

A static, client-side React application driven by typed local data. Architectural imagery is rendered as ordinary images. Transparent SVG overlays provide clickable apartment and room regions.

```text
React application
├── Intro / project landing
├── Building explorer
│   ├── Building overview
│   └── Floor selector
├── Floor viewer
│   ├── Floor isometric image
│   └── SVG apartment hotspots
├── Apartment viewer
│   ├── Apartment isometric image
│   └── SVG room hotspots
└── Room gallery
    ├── Room images
    └── Optional panorama viewer
```

## 2. Recommended stack

- React + Vite + TypeScript.
- CSS/Tailwind for layout and visual styling.
- SVG for precise, scalable hotspot overlays.
- GSAP only for approved, purposeful transitions.
- Native image elements with `srcset`/responsive variants where useful.
- Optional Pannellum or Marzipano only when actual 360° panorama assets are available and the user approves the dependency.

Use the repository's existing package manager and conventions. Do not migrate package managers without approval.

## 3. Why image-led instead of real-time 3D

The desired v0.1 visuals are pre-rendered isometric illustrations. Users need to select known regions, not freely manipulate geometry. SVG overlays over images are simpler, lighter, easier to QA, and sufficient for the prototype.

A 360° building selector is intentionally not part of v0.1. If later required, evaluate a deterministic set of consistent rendered angles or a true 3D viewer as a separate architecture decision.

## 4. Suggested component boundaries

```text
src/
├── app/
│   ├── App.tsx
│   └── routes-or-view-state.ts
├── components/
│   ├── layout/
│   ├── navigation/
│   ├── building/
│   │   ├── BuildingOverview.tsx
│   │   ├── FloorSelector.tsx
│   │   └── FloorViewer.tsx
│   ├── apartment/
│   │   ├── ApartmentViewer.tsx
│   │   └── RoomHotspots.tsx
│   ├── gallery/
│   │   └── RoomGallery.tsx
│   └── hotspots/
│       └── ImageHotspotOverlay.tsx
├── data/
│   ├── building.ts
│   └── demo-property.ts
├── types/
│   └── property.ts
├── assets/
│   ├── building/
│   ├── floors/
│   ├── apartments/
│   └── rooms/
└── styles/
```

This is a suggested structure, not a requirement to create every file if a simpler structure is cleaner.

## 5. State model

The UI needs only local state for the prototype:
- selected floor ID
- selected apartment ID
- selected room ID
- current exploration level/view

Use a predictable state model. Clear dependent selections when navigating to a different parent. For example, selecting a new floor clears the previously selected apartment and room.

Avoid storing duplicate state that can be derived from selected IDs and the data model.

## 6. Hotspot implementation

Each image has a matching SVG coordinate space. Store polygon points in normalized coordinates (0–1000 or 0–10000) or in the exact image viewBox. Normalize the conversion in one reusable component.

Requirements:
- Overlay and image must share the same aspect ratio and coordinate system.
- Hotspots must remain aligned when the image scales.
- Hotspots must have accessible names.
- Use real buttons or equivalent keyboard-accessible controls.
- Provide visible hover, focus, selected, and pressed states.
- Do not place hotspot coordinates against a different crop or image variant.
- Allow a debug mode to show polygon outlines and labels during setup.

If the image is cropped with `object-fit: cover`, hotspot geometry can become misaligned. Prefer a known aspect ratio with `object-fit: contain`, or explicitly calculate the crop transform.

## 7. Image/video delivery

For POC:
- Keep assets local in the project.
- Use compressed WebP/AVIF for still images where browser support and quality are acceptable.
- Use MP4/WebM for cinematic video only if a supplied clip exists.
- Lazy-load below-the-fold and deeper-level assets.
- Preload only the primary hero asset.
- Use poster images for video and avoid autoplay with sound.
- Do not load all apartment/room images at initial page load.

For production:
- Move large approved assets to object storage/CDN.
- Use responsive variants and cache headers.
- Keep storage/bandwidth costs visible in the client operating-cost estimate.

## 8. Performance guardrails

- Do not ship giant uncompressed source renders.
- Generate multiple responsive image widths.
- Avoid unnecessary animation libraries or duplicate dependencies.
- Keep the initial route lightweight.
- Load apartment assets only after apartment selection.
- Load room assets only after room selection.
- Test on a mid-range Android device and a constrained network profile before production.

## 9. Architecture change control

Any proposal to add a backend, CMS, database, real-time 3D, complex animation framework, or external service must include:
- User problem solved
- Why current architecture is insufficient
- Cost/complexity
- Performance/security implications
- Simpler alternatives
- CTO approval request
