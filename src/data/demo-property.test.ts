import { describe, expect, it } from 'vitest';
import assetManifest from './asset-manifest.json';
import { DEMO_BUILDING } from './demo-property.ts';
import {
  doPolygonsOverlap,
  isHotspotWithinViewBox,
} from '../components/hotspots/hotspot-geometry.ts';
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

  if (asset.src.trim().length > 0) {
    const expectedKey = `/public${asset.src}`;
    expect(Object.prototype.hasOwnProperty.call(PUBLIC_ASSETS, expectedKey)).toBe(
      true,
    );
  }

  if (asset.sources) {
    for (const source of asset.sources) {
      const urls = source.srcSet
        .split(',')
        .map((part) => part.trim().split(/\s+/)[0]);
      for (const url of urls) {
        const expectedKey = `/public${url}`;
        expect(
          Object.prototype.hasOwnProperty.call(PUBLIC_ASSETS, expectedKey),
        ).toBe(true);
      }
    }
  }
}

describe('demo-property & asset manifest integrity', () => {
  it('verifies all 6 supplied 2752x1536 renders and derivatives exist without raw PNGs in public/', () => {
    const publicKeys = Object.keys(PUBLIC_ASSETS);
    expect(publicKeys.some((key) => key.endsWith('.png'))).toBe(false);
    expect(assetManifest.assets).toHaveLength(6);

    for (const entry of assetManifest.assets) {
      expect(entry.originalWidth).toBe(2752);
      expect(entry.originalHeight).toBe(1536);
      expect(entry.aspectRatio).toBe('43:24');
      expect(entry.cropPreserved).toBe(true);
      expect(entry.approvalStatus).toBe('illustrative-concept');
      expect(entry.svgViewBox).toBe('0 0 2752 1536');

      for (const derivative of entry.derivatives) {
        expect(derivative.aspectRatio).toBe('43:24');
        expect(
          Math.abs(derivative.width / derivative.height - 2752 / 1536),
        ).toBeLessThan(0.001);
        expect(
          Object.prototype.hasOwnProperty.call(
            PUBLIC_ASSETS,
            `/public${derivative.path}`,
          ),
        ).toBe(true);
      }
    }
  });

  it('marks the demo building clearly as fictional and illustrative', () => {
    expect(DEMO_BUILDING.isDemo).toBe(true);
    expect(DEMO_BUILDING.demoNotice.toLowerCase()).toContain('fictional');
    expect(DEMO_BUILDING.heroAsset.approvalStatus).toBe('illustrative-concept');
    expect(DEMO_BUILDING.heroAsset.width).toBe(2752);
    expect(DEMO_BUILDING.heroAsset.height).toBe(1536);
    assertValidImageAsset(DEMO_BUILDING.heroAsset);
    if (DEMO_BUILDING.entranceAsset) {
      assertValidImageAsset(DEMO_BUILDING.entranceAsset);
    }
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

        for (let i = 0; i < apartment.rooms.length; i += 1) {
          for (let j = i + 1; j < apartment.rooms.length; j += 1) {
            expect(
              doPolygonsOverlap(
                apartment.rooms[i].hotspot.points,
                apartment.rooms[j].hotspot.points,
              ),
              `${apartment.id}: ${apartment.rooms[i].id} overlaps ${apartment.rooms[j].id}`,
            ).toBe(false);
          }
        }
      }

      for (let i = 0; i < floor.apartments.length; i += 1) {
        for (let j = i + 1; j < floor.apartments.length; j += 1) {
          expect(
            doPolygonsOverlap(
              floor.apartments[i].hotspot.points,
              floor.apartments[j].hotspot.points,
            ),
            `${floor.id}: ${floor.apartments[i].id} overlaps ${floor.apartments[j].id}`,
          ).toBe(false);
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
    expect(floor1!.overviewAsset.width).toBe(2752);
    expect(floor1!.overviewAsset.height).toBe(1536);
    expect(floor1!.overviewAsset.src).toBe(floor2!.overviewAsset.src);
    expect(floor1!.apartments[0].id).not.toBe(floor2!.apartments[0].id);
  });
});
