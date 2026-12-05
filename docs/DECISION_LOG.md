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
**Status:** Proposed baseline  
React + Vite + TypeScript, SVG overlays, CSS/Tailwind, optional GSAP. Confirm repository constraints before installation.
