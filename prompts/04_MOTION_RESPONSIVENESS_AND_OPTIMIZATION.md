# Prompt 4 — Motion, Responsive Behaviour and Asset Optimization

Polish the working experience without changing its approved product scope.

Read the relevant architecture, UX, asset, and QA documents. Ask the Manager to coordinate UI/UX, asset-pipeline, accessibility, and performance reviews if delegation is supported.

## Tasks
1. Refine desktop and mobile layouts.
2. Make floor/apartment/room selection comfortable on touch screens.
3. Add restrained transitions between exploration levels.
4. Use GSAP only where it adds clear value; prefer CSS for simple transitions.
5. Respect `prefers-reduced-motion`.
6. Optimize images into appropriate responsive formats/widths without changing the crop used by hotspots.
7. Lazy-load deeper-level assets.
8. Preload only the primary hero image or poster.
9. Add video poster behaviour if a cinematic clip has been supplied.
10. Avoid autoplay with sound and avoid loading all media at startup.
11. Review bundle size and remove unnecessary dependencies.
12. Ensure missing media and slow loading have clear states.

## Constraints
- Do not add real-time 3D.
- Do not introduce a backend or external storage service for this POC.
- Do not sacrifice hotspot alignment for image cropping.
- Preserve all original user-supplied assets.

## Verification
Check common mobile and desktop widths, keyboard use, reduced motion, image loading, and production build. Where possible, test on a mid-range Android device.

## Acceptance criteria
The experience feels coherent and responsive, deep assets load on demand, and motion does not interfere with navigation.
