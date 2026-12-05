# Quality, Security, Accessibility and Performance Checklist

## Functional QA
- [ ] Building overview opens.
- [ ] Floor selector selects the intended floor.
- [ ] Floor image corresponds to selected floor.
- [ ] Each apartment hotspot selects the correct apartment.
- [ ] Apartment image corresponds to selected apartment.
- [ ] Each room hotspot selects the correct room.
- [ ] Room gallery shows the correct assets.
- [ ] Back navigation clears only the relevant child selection.
- [ ] Missing assets show a useful fallback.
- [ ] Refreshing the page does not produce a broken state.

## Hotspot QA
- [ ] SVG viewBox matches the image coordinate space.
- [ ] Hotspots align at desktop and mobile widths.
- [ ] No accidental overlap between adjacent apartments/rooms.
- [ ] Touch targets are usable.
- [ ] Hover, focus, selected, and disabled states are distinguishable.
- [ ] Hotspot names are exposed to assistive technology.

## Accessibility
- [ ] Semantic headings and buttons.
- [ ] Keyboard navigation works.
- [ ] Visible focus indicators.
- [ ] Images have meaningful alt text.
- [ ] Controls do not rely on colour alone.
- [ ] Contrast is sufficient.
- [ ] Reduced-motion preference is respected.
- [ ] Video has a poster and does not autoplay with sound.

## Performance
- [ ] Initial page does not load every room image.
- [ ] Deep assets are lazy-loaded.
- [ ] Hero asset is sized appropriately.
- [ ] Images use compressed formats and responsive dimensions.
- [ ] No oversized JS bundle caused by unnecessary dependencies.
- [ ] Test on a mid-range Android device.
- [ ] Test on a constrained network.
- [ ] Check Core Web Vitals before production.

## Security and privacy
- [ ] No secrets or API keys committed.
- [ ] No unnecessary personal data collected.
- [ ] No form submission to an unapproved endpoint.
- [ ] External links use safe attributes where applicable.
- [ ] Dependencies are reviewed before addition.
- [ ] No untrusted HTML injection.
- [ ] No hidden tracking scripts.

## Release gate
A successful local build is not sufficient by itself. The engineering lead must report actual build/test commands and manual browser checks. The user/CTO must accept known limitations before calling the POC complete.
