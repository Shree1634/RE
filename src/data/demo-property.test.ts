import { describe, expect, it } from 'vitest';
import assetManifest from './asset-manifest.json';
import { DEMO_BUILDING } from './demo-property.ts';
import {
  doHotspotsOverlap,
  doPolygonsOverlap,
  isHotspotObjectWithinViewBox,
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
  it('verifies supplied 2752x1536 and 1080x1920 mobile assets and derivatives exist without raw PNGs in public/', () => {
    const publicKeys = Object.keys(PUBLIC_ASSETS);
    expect(publicKeys.some((key) => key.endsWith('.png'))).toBe(false);
    expect(assetManifest.assets).toHaveLength(8);

    const landscapeAssets = assetManifest.assets.filter(
      (entry) => entry.originalWidth === 2752,
    );
    const portraitAssets = assetManifest.assets.filter(
      (entry) => entry.originalWidth === 1080,
    );
    expect(landscapeAssets).toHaveLength(6);
    expect(portraitAssets).toHaveLength(2);

    for (const entry of assetManifest.assets) {
      const isPortrait = entry.originalWidth === 1080;
      const expectedW = isPortrait ? 1080 : 2752;
      const expectedH = isPortrait ? 1920 : 1536;
      const expectedRatio = isPortrait ? '9:16' : '43:24';

      expect(entry.originalWidth).toBe(expectedW);
      expect(entry.originalHeight).toBe(expectedH);
      expect(entry.aspectRatio).toBe(expectedRatio);
      expect(entry.cropPreserved).toBe(true);
      expect(entry.approvalStatus).toBe('illustrative-concept');
      expect(entry.svgViewBox).toBe(`0 0 ${expectedW} ${expectedH}`);

      for (const derivative of entry.derivatives) {
        expect(derivative.aspectRatio).toBe(expectedRatio);
        expect(
          Math.abs(derivative.width / derivative.height - expectedW / expectedH),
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
    if (DEMO_BUILDING.mobileEntranceAsset) {
      expect(DEMO_BUILDING.mobileEntranceAsset.width).toBe(1080);
      expect(DEMO_BUILDING.mobileEntranceAsset.height).toBe(1920);
      assertValidImageAsset(DEMO_BUILDING.mobileEntranceAsset);
    }
    assertValidImageAsset(DEMO_BUILDING.overviewAsset);
    if (DEMO_BUILDING.mobileOverviewAsset) {
      expect(DEMO_BUILDING.mobileOverviewAsset.width).toBe(1080);
      expect(DEMO_BUILDING.mobileOverviewAsset.height).toBe(1920);
      assertValidImageAsset(DEMO_BUILDING.mobileOverviewAsset);
    }
    if (DEMO_BUILDING.introVideo) {
      expect(DEMO_BUILDING.introVideo.mutedByDefault).toBe(true);
      expect(DEMO_BUILDING.introVideo.src).toBe('/assets/video/aurelia-residence-intro.mp4');
      expect(DEMO_BUILDING.introVideo.width).toBe(1280);
      expect(DEMO_BUILDING.introVideo.height).toBe(720);
      expect(PUBLIC_ASSETS[`/public${DEMO_BUILDING.introVideo.src}`]).toBeDefined();
      expect(
        PUBLIC_ASSETS['/public/assets/video/aurelia-residence-intro-1080p-gop4.mp4'],
      ).toBeUndefined();
      assertValidImageAsset(DEMO_BUILDING.introVideo.poster);

      const mobileClip = DEMO_BUILDING.introVideo.mobileVariant;
      expect(mobileClip).toBeDefined();
      expect(mobileClip!.src).toBe('/assets/video/aurelia-residence-intro-mobile.mp4');
      expect(mobileClip!.width).toBe(1080);
      expect(mobileClip!.height).toBe(1920);
      expect(PUBLIC_ASSETS[`/public${mobileClip!.src}`]).toBeDefined();
      expect(
        PUBLIC_ASSETS['/public/assets/video/aurelia-residence-intro-mobile.mp4.mp4'],
      ).toBeUndefined();
      assertValidImageAsset(mobileClip!.poster);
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

  it('defines five independent Option-A floors using configurable illustrative templates', () => {
    expect(DEMO_BUILDING.floors.map((f) => f.id)).toEqual([
      'floor-01',
      'floor-02',
      'floor-03',
      'floor-04',
      'floor-05',
    ]);

    const floor1 = DEMO_BUILDING.floors[0];
    const floor5 = DEMO_BUILDING.floors[4];

    expect(floor1.planTemplateId).toBe('typical-residential-plate');
    expect(floor5.planTemplateId).toBe('typical-residential-plate');
    expect(floor1.overviewAsset.width).toBe(2752);
    expect(floor1.overviewAsset.height).toBe(1536);
    expect(floor1.overviewAsset.src).toBe(floor5.overviewAsset.src);
    expect(floor1!.apartments[0].id).not.toBe(floor5.apartments[0].id);
    expect(floor1!.apartments[0].rooms[0].id).not.toBe(floor5.apartments[0].rooms[0].id);

    // M6 Option-A building facade hotspots: all 5 within 2752x1536 viewBox, non-overlapping, Floor 01 has 2 separated wings.
    expect(floor1.hotspot?.polygons).toHaveLength(2);
    expect(
      doPolygonsOverlap(floor1.hotspot!.polygons![0], floor1.hotspot!.polygons![1]),
    ).toBe(false);
    expect(floor1.hotspot?.isSampleGeometry).toBe(false);

    for (const floor of DEMO_BUILDING.floors) {
      expect(floor.hotspot).toBeDefined();
      expect(
        isHotspotObjectWithinViewBox(floor.hotspot!, DEMO_BUILDING.overviewAsset.svgViewBox),
      ).toBe(true);
    }

    for (let i = 0; i < DEMO_BUILDING.floors.length; i += 1) {
      for (let j = i + 1; j < DEMO_BUILDING.floors.length; j += 1) {
        expect(
          doHotspotsOverlap(
            DEMO_BUILDING.floors[i].hotspot!,
            DEMO_BUILDING.floors[j].hotspot!,
          ),
          `${DEMO_BUILDING.floors[i].id} overlaps ${DEMO_BUILDING.floors[j].id}`,
        ).toBe(false);
      }
    }

    // M6.5 9:16 portrait building facade hotspots: all 5 within 1080x1920 viewBox, non-overlapping, Floor 01 has 2 separated wings.
    const portraitViewBox = DEMO_BUILDING.mobileOverviewAsset!.svgViewBox;
    expect(portraitViewBox.value).toBe('0 0 1080 1920');
    expect(floor1.portraitHotspot?.polygons).toHaveLength(2);
    expect(
      doPolygonsOverlap(
        floor1.portraitHotspot!.polygons![0],
        floor1.portraitHotspot!.polygons![1],
      ),
    ).toBe(false);
    expect(floor1.portraitHotspot?.isSampleGeometry).toBe(false);

    for (const floor of DEMO_BUILDING.floors) {
      expect(floor.portraitHotspot).toBeDefined();
      expect(floor.portraitHotspot!.isSampleGeometry).toBe(false);
      expect(
        isHotspotObjectWithinViewBox(floor.portraitHotspot!, portraitViewBox),
      ).toBe(true);
    }

    for (let i = 0; i < DEMO_BUILDING.floors.length; i += 1) {
      for (let j = i + 1; j < DEMO_BUILDING.floors.length; j += 1) {
        expect(
          doHotspotsOverlap(
            DEMO_BUILDING.floors[i].portraitHotspot!,
            DEMO_BUILDING.floors[j].portraitHotspot!,
          ),
          `${DEMO_BUILDING.floors[i].id} portrait overlaps ${DEMO_BUILDING.floors[j].id}`,
        ).toBe(false);
      }
    }
  });
});
