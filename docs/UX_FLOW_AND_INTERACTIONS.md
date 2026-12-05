# UX Flow and Interaction Specification

## 1. Navigation hierarchy

`Building → Floor → Apartment → Room → Gallery`

The user should always understand:
- where they are,
- what they selected,
- how to go back,
- whether a displayed asset is a demo placeholder.

## 2. Building overview

Display the building identity, short fictional demo description, and a clear entry into exploration. The building visual may be a static image or a supplied cinematic clip.

The floor selector can be a vertical list, compact stack, or labelled building elevation. Do not imply a floor's actual layout until the relevant image is supplied.

## 3. Floor viewer

Display:
- selected floor label,
- floor isometric overview,
- apartment labels/identifiers,
- apartment selection affordance,
- back-to-building control.

Each apartment region is a separate hotspot. On hover/focus, highlight its boundary and show its identifier. On selection, open the apartment viewer.

## 4. Apartment viewer

Display:
- selected floor and apartment identifier,
- larger isometric cutaway image,
- room hotspot overlay,
- back-to-floor control.

The image can be a simplified dollhouse-style cutaway. Simplification may remove decorative detail but must not change room boundaries or invent dimensions.

## 5. Room gallery

Display:
- room name,
- one or more supplied room images,
- optional panorama action if a real equirectangular panorama is supplied,
- back-to-apartment control.

Do not label a normal photograph as a 360° panorama.

## 6. Motion

Use motion to clarify navigation, not to obstruct it:
- short crossfade/slide between levels,
- subtle hotspot highlight,
- optional scroll reveal for the intro,
- respect `prefers-reduced-motion`.

Avoid long transitions, forced scroll, scroll hijacking, and animations that delay interaction.

## 7. Responsive behaviour

Desktop:
- larger image canvas with side panel or clear contextual controls.
- enough space for precise hotspot selection.

Mobile:
- image-first layout with controls outside the image.
- large touch targets.
- zoom/pan only if needed and implemented accessibly.
- no tiny apartment labels as the only way to select a unit.

## 8. Empty and error states

If an asset is missing:
- show a labelled placeholder,
- keep navigation usable where possible,
- do not show a broken-image icon as the final experience,
- expose the missing asset key in development/debug mode.

If a floor has no apartments configured, show a clear empty state rather than a blank viewer.
