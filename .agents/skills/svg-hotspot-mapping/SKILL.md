---
name: svg-hotspot-mapping
description: Use when creating or debugging clickable SVG regions over floor isometric images or apartment cutaway images.
---
# Procedure
1. Confirm exact source image, dimensions, aspect ratio, and crop.
2. Define a shared coordinate system between image and SVG.
3. Create one accessible hotspot per selectable region.
4. Use normalized coordinates or a stable image-sized viewBox.
5. Ensure responsive scaling preserves alignment.
6. Add focus/hover/selected visual states.
7. Test at multiple viewport widths and with keyboard.
8. Add a development overlay for inspecting polygon boundaries.
Never invent final geometry. Use sample polygons only when clearly marked as demo data.
