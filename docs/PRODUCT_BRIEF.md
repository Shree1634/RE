# Product Brief — Stickdev Real Estate Experience POC

**Version:** 0.1  
**Status:** Prototype scope baseline  
**Product type:** Image-led interactive property presentation website

## 1. Product objective

Demonstrate how a prospective property buyer can visually explore a fictional residential development, move from the building to a specific floor, select an apartment, inspect its isometric layout, and view individual rooms.

The POC proves the interaction model and visual presentation. It is not a production property-sales platform.

## 2. Primary user journey

1. Visitor lands on a cinematic project introduction.
2. Visitor enters the building exploration section.
3. Visitor selects a floor.
4. The selected floor's compact isometric overview appears, showing all apartments on that floor.
5. Visitor selects an apartment using a visible or transparent hotspot.
6. The selected apartment's larger isometric cutaway image appears.
7. Visitor selects a room.
8. A room gallery opens; a 360° panorama may be added if suitable assets exist.
9. Visitor can navigate back to the floor or building level.

## 3. v0.1 scope

### Included
- Separate React website project.
- Fictional/demo building identity and sample data.
- Responsive landing/intro section.
- Building overview with floor selection.
- Floor-level isometric image with clickable apartment regions.
- Apartment-level isometric image with clickable room regions.
- Room image gallery.
- Breadcrumb/back navigation.
- Placeholder and missing-image states.
- Basic motion and reduced-motion behaviour.
- Local data model that makes images and hotspot coordinates replaceable.
- README and handoff instructions.

### Excluded
- Real-time 3D building rotation.
- Real-time 3D apartment rendering.
- AI generation inside the website.
- Backend, database, CMS, authentication, user accounts.
- Live unit inventory or availability.
- Booking, payment, CRM, WhatsApp automation.
- Search-engine ranking guarantees.
- Production analytics or advertising pixels.
- Legal/RERA claims or real project disclosures.
- Hosting/deployment and domain purchase unless separately authorized.

## 4. Content and truthfulness

The initial building is fictional and must be clearly identified as a demonstration concept. Do not imply it is a real Pune development or a real developer's project.

The user will supply manually generated building/floor/apartment images. Until supplied, use neutral placeholders or temporary generated mock assets clearly labelled as placeholders. Do not silently replace the user's visual direction.

For any eventual client project, the developer must approve all architectural plans, dimensions, unit identifiers, room names, images, project claims, and legal disclosures.

## 5. Success criteria

The POC is successful when:
- The complete user journey works end-to-end.
- Every hotspot selects the correct item.
- The selected floor/apartment/room is reflected in the UI.
- Back navigation behaves predictably.
- The interface works at common mobile and desktop widths.
- Keyboard users can access all selections.
- Missing assets fail gracefully.
- The production build succeeds.
- The code can accept replacement assets without rewriting the interaction system.

## 6. Product quality priorities

1. Correct interaction and navigation.
2. Accurate hotspot-to-image alignment.
3. Visual hierarchy and premium presentation.
4. Mobile usability.
5. Performance and asset loading.
6. Motion polish.

Do not sacrifice interaction correctness to add decorative animation.
