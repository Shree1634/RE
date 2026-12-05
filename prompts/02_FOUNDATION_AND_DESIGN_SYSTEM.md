# Prompt 2 — Application Foundation and Design System

Implement the approved foundation for the Stickdev Real Estate Experience POC.

Before editing, read `AGENTS.md`, `docs/PRODUCT_BRIEF.md`, `docs/TECHNICAL_ARCHITECTURE.md`, `docs/UX_FLOW_AND_INTERACTIONS.md`, and relevant skills. Inspect the current code; do not recreate or overwrite existing work blindly.

## Tasks
1. Establish the React + Vite + TypeScript foundation if not already present.
2. Configure the minimal styling approach agreed in the bootstrap milestone.
3. Create the main application shell and responsive layout.
4. Establish typography, spacing, colour tokens, buttons, cards, navigation, breadcrumbs, and image-frame primitives.
5. Create typed property data structures for Building, Floor, Apartment, Room, Hotspot, and GalleryAsset.
6. Add a clearly fictional demo-building data object with placeholder asset paths.
7. Add a reusable image stage that preserves the source aspect ratio.
8. Add loading, missing-image, and empty states.
9. Add basic route/view state for Building, Floor, Apartment, and Room levels.
10. Keep all demo content clearly labelled as fictional.

## Constraints
- No backend, database, CMS, login, CRM, payment, or live availability.
- No real-time 3D.
- Do not invent final apartment geometry or measurements.
- Avoid unnecessary dependencies. Explain every new dependency.
- Keep the app functional even while user-supplied images are pending.

## Verification
Run the available typecheck, lint, and build scripts. Report exact commands and outcomes.

## Acceptance criteria
The app starts locally, shows a coherent premium shell, has typed sample data, and can switch between the main exploration levels using temporary controls. Do not claim final hotspot accuracy yet.
