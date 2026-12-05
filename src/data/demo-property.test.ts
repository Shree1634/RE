import { describe, expect, it } from 'vitest';
import { DEMO_BUILDING } from './demo-property.ts';
import { isHotspotWithinViewBox } from '../components/hotspots/hotspot-geometry.ts';
import type { ImageAsset } from '../types/property.ts';

const PUBLIC_ASSETS = import.meta.glob('/public/assets/**/*', {
  query: '?url',
  import: 'default',
});

function assertValidImageAsset(asset: ImageAsset) {
  expect(asset.id.trim().length).toBeGreaterThan(0);
  expect(asset.alt.trim().length).toBeGreaterThan(0);
  expect(asset.width).toBeGreaterThan(0);
  expect(asset.height).toBeGreaterThan(0);
  expect(asset.svgViewBox.value).toBe(`0 0 ${asset.width} ${asset.height}`);
  expect(asset.isPlaceholder).toBe(true);

  if (asset.src.trim().length > 0) {
    const expectedKey = `/public${asset.src}`;
    expect(Object.prototype.hasOwnProperty.call(PUBLIC_ASSETS, expectedKey)).toBe(
      true,
    );
  }
}

describe('demo-property data integrity', () => {
  it('marks the demo building clearly as fictional and demo', () => {
    expect(DEMO_BUILDING.isDemo).toBe(true);
    expect(DEMO_BUILDING.demoNotice.toLowerCase()).toContain('fictional');
    assertValidImageAsset(DEMO_BUILDING.heroAsset);
    assertValidImageAsset(DEMO_BUILDING.overviewAsset);
    if (DEMO_BUILDING.introVideo) {
      expect(DEMO_BUILDING.introVideo.mutedByDefault).toBe(true);
      assertValidImageAsset(DEMO_BUILDING.introVideo.poster);
    }
  });

  it('maintains unique IDs and valid sample hotspot bounds within each parent image viewBox', () => {
    const floorIds = new Set<string>();
    const apartmentIds = new Set<string>();
    const roomIds = new Set<string>();

    for (const floor of DEMO_BUILDING.floors) {
      expect(floorIds.has(floor.id)).toBe(false);
      floorIds.add(floor.id);
      assertValidImageAsset(floor.overviewAsset);

      for (const apartment of floor.apartments) {
        expect(apartmentIds.has(apartment.id)).toBe(false);
        apartmentIds.add(apartment.id);
        expect(apartment.hotspot.isSampleGeometry).toBe(true);
        expect(
          isHotspotWithinViewBox(
            apartment.hotspot.points,
            floor.overviewAsset.svgViewBox,
          ),
        ).toBe(true);
        assertValidImageAsset(apartment.isometricAsset);

        for (const room of apartment.rooms) {
          expect(roomIds.has(room.id)).toBe(false);
          roomIds.add(room.id);
          expect(room.hotspot.isSampleGeometry).toBe(true);
          expect(
            isHotspotWithinViewBox(
              room.hotspot.points,
              apartment.isometricAsset.svgViewBox,
            ),
          ).toBe(true);

          for (const media of room.gallery) {
            assertValidImageAsset(media);
            expect(media.kind).toBe('image');
          }
        }
      }
    }
  });

  it('reuses floor-plan assets via ADR-006 template while keeping unique floor & unit instances', () => {
    const floor1 = DEMO_BUILDING.floors.find((f) => f.id === 'floor-01');
    const floor2 = DEMO_BUILDING.floors.find((f) => f.id === 'floor-02');

    expect(floor1).toBeDefined();
    expect(floor2).toBeDefined();
    expect(floor1!.planTemplateId).toBe('typical-residential-plate');
    expect(floor2!.planTemplateId).toBe('typical-residential-plate');
    expect(floor1!.overviewAsset.src).toBe(floor2!.overviewAsset.src);
    expect(floor1!.apartments[0].id).not.toBe(floor2!.apartments[0].id);
  });
});
