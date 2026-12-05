---
name: motion-design-gsap
description: Use when adding restrained GSAP transitions or scroll-based motion to the real-estate POC.
---
# Procedure
1. Motion must clarify hierarchy or navigation.
2. Prefer short transitions and avoid blocking interaction.
3. Do not hijack scrolling.
4. Respect reduced-motion preferences.
5. Clean up GSAP contexts/timelines on component unmount.
6. Avoid animating large image assets unnecessarily.
7. Verify performance on mobile.
Do not add GSAP if CSS transitions are sufficient.
