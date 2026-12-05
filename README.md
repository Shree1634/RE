# Stickdev Real Estate Experience — Engineering Pack v0.1

**Purpose:** A separate, image-led React prototype for demonstrating a premium residential property experience.

This pack defines the product scope, engineering authority, Antigravity custom agents, reusable skills, persistent rules, and five milestone prompts. It is a working baseline, not a claim that the product is production-ready.

## Product experience

`Cinematic introduction → Building overview → Floor selection → Floor isometric overview → Apartment selection → Apartment isometric view → Room selection → Room gallery / optional 360° panorama`

The initial prototype uses supplied demo images and local sample data. It does not need a backend, authentication, payment processing, a CRM, or live property inventory.

## Important technical decision

The first version is **image-led, not a real-time 3D application**:
- Use pre-rendered images for building, floor, and apartment views.
- Use SVG polygons/paths as transparent clickable regions over those images.
- Use ordinary image galleries for room images.
- Treat a 360° room panorama as an optional enhancement, not a blocker.
- Use short cinematic video only for the introductory sequence. Do not use generated video frames as the source of truth for clickable geometry.

## Recommended stack

- React + Vite + TypeScript
- Tailwind CSS (only if it is already part of the agreed setup; otherwise use a minimal styling approach)
- SVG overlays for hotspots
- GSAP only where a meaningful transition/scroll effect is needed
- WebP/AVIF responsive images; MP4/WebM for cinematic clips
- Local typed data files for floors, apartments, rooms, and assets

Do not add Three.js, a database, a CMS, authentication, or server infrastructure unless the CTO explicitly approves a scope change.

## Quick start

1. Create a **new, separate workspace/repository** for this prototype. Do not modify the existing Stickdev agency website.
2. Copy the `.agents/` folder and `AGENTS.md` from this pack into the new project root.
3. Copy the `docs/` folder into the new project root.
4. Open the new project in Antigravity.
5. Run Prompt 1 from `prompts/01_PROJECT_BOOTSTRAP.md`.
6. Review the proposed plan before allowing implementation.
7. Supply the demo building images when ready. Until then, use clearly labelled placeholders.

## Repository layout

```text
stickdev-real-estate-poc/
├── AGENTS.md
├── docs/
│   ├── PRODUCT_BRIEF.md
│   ├── TECHNICAL_ARCHITECTURE.md
│   ├── UX_FLOW_AND_INTERACTIONS.md
│   ├── ASSET_SPECIFICATION.md
│   ├── DATA_MODEL.md
│   ├── QUALITY_SECURITY_AND_ACCESSIBILITY.md
│   ├── ENGINEERING_GOVERNANCE.md
│   └── DECISION_LOG.md
├── .agents/
│   ├── agents/
│   ├── rules/
│   └── skills/
└── prompts/
    ├── 01_PROJECT_BOOTSTRAP.md
    ├── 02_FOUNDATION_AND_DESIGN_SYSTEM.md
    ├── 03_INTERACTIVE_PROPERTY_EXPERIENCE.md
    ├── 04_MOTION_RESPONSIVENESS_AND_OPTIMIZATION.md
    └── 05_FINAL_QA_AND_HANDOFF.md
```

## Antigravity customization format

Current Google Antigravity documentation describes:
- Workspace custom agents in `.agents/agents/`
- Workspace skills in `.agents/skills/<skill-name>/SKILL.md`
- Workspace rules in `.agents/rules/`
- Root-level `AGENTS.md` / `GEMINI.md` as persistent instructions

Custom-agent and skill discovery can vary by Antigravity surface/version. After copying the files, inspect the Customizations panel and confirm each agent and skill is discovered. Do not assume a file was loaded merely because it exists.

Official references:
- [Custom agents](https://antigravity.google/blog/introducing-custom-agents)
- [Customization discovery](https://antigravity.google/docs/customization-discovery)
- [Agent skills](https://antigravity.google/docs/skills?app=antigravity-ide)
- [Rules](https://antigravity.google/docs/rules/?tab=ide)

## Definition of done for v0.1

A user can navigate through the complete sample journey using a mouse and keyboard:
1. Open the demo building overview.
2. Select a floor.
3. See the corresponding floor image.
4. Select one apartment from its visible hotspot.
5. See the selected apartment's larger isometric image.
6. Select a room.
7. View that room's image gallery.
8. Navigate backwards without losing the selected context unexpectedly.

All visual assets may initially be placeholders, but they must be clearly marked as demo assets and easy to replace through data configuration.
