# Prompt 5 — Final QA, Defect Resolution and Handoff

Perform a release-candidate review of the Stickdev Real Estate Experience POC. Do not add new features during this milestone unless a defect fix requires it.

Read `AGENTS.md` and `docs/QUALITY_SECURITY_AND_ACCESSIBILITY.md`. Coordinate independent reviews from Accessibility & QA and Performance & Security agents if supported.

## Review areas
1. Complete journey: Building → Floor → Apartment → Room → Gallery.
2. Correct image-to-entity mapping.
3. SVG hotspot alignment at desktop and mobile widths.
4. Keyboard navigation and accessible names.
5. Touch target usability.
6. Back navigation and selection reset behaviour.
7. Missing-image and empty states.
8. Reduced-motion behaviour.
9. Lazy loading, image sizes, and bundle impact.
10. Dependency and basic frontend security review.
11. No secrets, unapproved tracking, or unexpected external requests.
12. No fictional property facts presented as verified real-world information.

## Required actions
- Reproduce and fix critical/high severity defects.
- Run all available typecheck, lint, unit, and production build commands.
- Perform browser walkthrough of the full journey.
- Update README with local run instructions and asset replacement guidance.
- Update relevant docs and decision log.
- List remaining defects honestly; do not hide limitations.

## Final report format
### Release recommendation
Ready for CTO review / Not ready.

### Completed behaviour
List the working journey and features.

### Files changed
List important files and purpose.

### Verification evidence
List exact commands, outcomes, and manual browser checks.

### Known limitations
List incomplete assets, placeholder geometry, browser/device gaps, and anything not tested.

### Handoff instructions
Explain how to run the app and replace the demo building/floor/apartment/room assets.

Do not deploy or publish. Wait for CTO and Product Owner approval.
