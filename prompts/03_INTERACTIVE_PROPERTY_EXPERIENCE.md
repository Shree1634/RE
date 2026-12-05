# Prompt 3 — Building, Floor, Apartment and Room Interactions

Implement the complete image-led exploration flow using the approved architecture and supplied demo assets.

Read the product, architecture, UX, asset, and data-model documents first. Inspect the actual image files and dimensions before creating hotspot coordinates.

## Required journey
1. Building overview.
2. Select a floor.
3. Display that floor's isometric overview showing all configured apartments.
4. Select one apartment using an SVG hotspot.
5. Display the apartment's larger isometric cutaway image.
6. Select a room using an SVG hotspot.
7. Display the room gallery and optional panorama control only if a valid panorama asset exists.
8. Support back navigation at every level.

## Implementation requirements
- Build reusable SVG hotspot overlay components.
- Keep SVG coordinate space aligned with the exact image and crop.
- Store hotspot geometry in local typed data, not hardcoded into UI components.
- Support hover, keyboard focus, selected, and touch states.
- Add a development/debug mode that shows hotspot outlines and labels.
- Clear child selections when the user changes the parent selection.
- Show useful breadcrumbs and selected floor/apartment/room labels.
- Lazy-load apartment and room media.
- Use placeholders only where assets are missing; clearly mark them.

## Repeated layouts
If several floors share a layout, reuse the same layout asset while keeping unique floor/apartment instance IDs. Do not assume repeated layouts unless the supplied demo data confirms them.

## Important
Do not use an AI-generated cinematic video frame as the coordinate source for hotspots. Clickable regions must map to deterministic still images.

## Verification
Test every configured hotspot, all back-navigation transitions, and missing-asset behaviour. Run typecheck/lint/build and report exact results.

## Acceptance criteria
A visitor can complete the entire sample journey without broken selections, mismatched images, or dead-end navigation.
