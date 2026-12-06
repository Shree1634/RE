import runtimeAssets from './runtime-assets.json';
import {
  createSvgViewBox,
  type Apartment,
  type ApartmentLayoutTemplate,
  type AssetApprovalStatus,
  type Building,
  type Floor,
  type FloorPlanTemplate,
  type GalleryAsset,
  type Hotspot,
  type ImageAsset,
  type ImageSource,
  type Room,
} from '../types/property.ts';

const HERO_SIZES =
  '(min-width: 1360px) 768px, (min-width: 960px) calc((100vw - 80px) * 0.6), calc(100vw - 32px)';
const STAGE_SIZES =
  '(min-width: 1360px) 910px, (min-width: 960px) calc(72vw - 72px), calc(100vw - 32px)';

type RuntimeAssetEntry = (typeof runtimeAssets)[number];

function buildImageAssetFromManifest(
  assetId: string,
  options: {
    alt: string;
    sizes: string;
    caption?: string;
  },
): ImageAsset {
  const entry: RuntimeAssetEntry | undefined = runtimeAssets.find(
    (item) => item.id === assetId,
  );
  if (!entry) {
    throw new Error(`Missing manifest entry for asset ID: ${assetId}`);
  }

  const avifSrcSet = entry.derivatives
    .filter((d) => d.format === 'avif')
    .map((d) => `${d.path} ${d.width}w`)
    .join(', ');
  const webpSrcSet = entry.derivatives
    .filter((d) => d.format === 'webp')
    .map((d) => `${d.path} ${d.width}w`)
    .join(', ');

  const sources: ImageSource[] = [];
  if (avifSrcSet) {
    sources.push({ type: 'image/avif', srcSet: avifSrcSet, sizes: options.sizes });
  }
  if (webpSrcSet) {
    sources.push({ type: 'image/webp', srcSet: webpSrcSet, sizes: options.sizes });
  }

  return {
    id: entry.id,
    src: entry.defaultSrc,
    srcSet: webpSrcSet || undefined,
    sizes: options.sizes,
    sources: sources.length > 0 ? sources : undefined,
    alt: options.alt,
    width: entry.originalWidth,
    height: entry.originalHeight,
    svgViewBox: createSvgViewBox(entry.originalWidth, entry.originalHeight),
    role: entry.role as ImageAsset['role'],
    approvalStatus: entry.approvalStatus as AssetApprovalStatus,
    isPlaceholder: entry.isPlaceholder,
    isIllustrative: entry.isIllustrative,
    caption: options.caption,
  };
}

function makePlaceholderAsset(
  params: Omit<ImageAsset, 'svgViewBox' | 'approvalStatus'>,
): ImageAsset {
  return {
    ...params,
    approvalStatus: 'placeholder',
    svgViewBox: createSvgViewBox(params.width, params.height),
  };
}

function makePlaceholderGalleryAsset(
  params: Omit<GalleryAsset, 'svgViewBox' | 'approvalStatus'>,
): GalleryAsset {
  return {
    ...params,
    approvalStatus: 'placeholder',
    svgViewBox: createSvgViewBox(params.width, params.height),
  };
}

const HERO_ASSET = buildImageAssetFromManifest('asset-building-demo-hero', {
  alt: 'Aurelia Residence illustrative front architectural elevation at dusk',
  sizes: HERO_SIZES,
  caption:
    'Illustrative AI concept front elevation (building-front.png, uncropped 2752×1536 aspect).',
});

const ENTRANCE_ASSET = buildImageAssetFromManifest(
  'asset-building-intro-poster',
  {
    alt: 'Aurelia Residence illustrative gated driveway and entrance approach',
    sizes: STAGE_SIZES,
    caption:
      'Illustrative AI concept entrance gate view (entrance-gate.png) — also reserved as intro video poster.',
  },
);

const BUILDING_OVERVIEW_ASSET = buildImageAssetFromManifest(
  'asset-building-demo-overview',
  {
    alt: 'Aurelia Residence illustrative three-quarter aerial site overview',
    sizes: STAGE_SIZES,
    caption:
      'Illustrative AI concept aerial massing — not a surveyed site plan or final architectural model.',
  },
);

const FLOOR_TYPICAL_OVERVIEW = buildImageAssetFromManifest(
  'asset-floor-typical-overview',
  {
    alt: 'Illustrative residential floor plate overview with multi-unit layout around central core',
    sizes: STAGE_SIZES,
    caption:
      'Illustrative floor overview only — architectural geometry is unverified against exterior or unit cutaways; clickable regions are sample hotspots.',
  },
);

const APARTMENT_CORNER_ISOMETRIC = buildImageAssetFromManifest(
  'asset-apartment-layout-a-isometric',
  {
    alt: 'Illustrative two-bedroom corner apartment isometric cutaway with balcony',
    sizes: STAGE_SIZES,
    caption:
      'Illustrative apartment cutaway only — geometry unverified; clickable room zones are non-final sample regions.',
  },
);

const LIVING_ROOM_SUPPLIED: GalleryAsset = {
  ...buildImageAssetFromManifest('asset-room-living-01', {
    alt: 'Illustrative living, dining, and open kitchen interior opening to a balcony',
    sizes: STAGE_SIZES,
    caption:
      'Illustrative AI concept living room render — aligned visually with the cutaway concept, not a final construction specification.',
  }),
  kind: 'image',
};

const APARTMENT_LAYOUT_TEMPLATES: Record<string, ApartmentLayoutTemplate> = {
  'layout-corner-residence': {
    id: 'layout-corner-residence',
    code: 'Demo Layout A',
    label: 'Corner Residence (Illustrative Sample)',
    isometricAsset: APARTMENT_CORNER_ISOMETRIC,
    rooms: [
      {
        id: 'living-salon',
        name: 'Living & Dining Area',
        summary: 'Illustrative open living, dining, and kitchen zone sample entry.',
        hotspot: {
          id: 'hotspot-room-living',
          label: 'Living & Dining Area',
          isSampleGeometry: true,
          points: [
            { x: 540, y: 420 },
            { x: 1440, y: 180 },
            { x: 1580, y: 480 },
            { x: 940, y: 860 },
          ],
        },
        gallery: [
          LIVING_ROOM_SUPPLIED,
          makePlaceholderGalleryAsset({
            id: 'asset-room-living-02',
            src: '/assets/rooms/room-gallery-placeholder-alt.svg',
            alt: 'Living and dining area secondary placeholder angle',
            width: 1600,
            height: 1000,
            role: 'room-gallery',
            kind: 'image',
            isPlaceholder: true,
            caption:
              'Secondary placeholder angle — ordinary gallery asset (not 360°), awaiting additional interior stills.',
          }),
        ],
      },
      {
        id: 'primary-suite',
        name: 'Primary Bedroom Suite',
        summary: 'Illustrative bedroom zone sample entry (interior stills pending).',
        hotspot: {
          id: 'hotspot-room-bedroom',
          label: 'Primary Bedroom Suite',
          isSampleGeometry: true,
          points: [
            { x: 1720, y: 420 },
            { x: 2440, y: 660 },
            { x: 2040, y: 1060 },
            { x: 1500, y: 760 },
          ],
        },
        gallery: [
          makePlaceholderGalleryAsset({
            id: 'asset-room-bedroom-01',
            src: '/assets/rooms/room-gallery-placeholder-alt.svg',
            alt: 'Primary bedroom suite placeholder view',
            width: 1600,
            height: 1000,
            role: 'room-gallery',
            kind: 'image',
            isPlaceholder: true,
            caption: 'Bedroom placeholder still — awaiting supplied photography.',
          }),
        ],
      },
      {
        id: 'study-alcove',
        name: 'Secondary Suite / Gallery Pending',
        summary: 'Demonstrates graceful empty-gallery handling before additional room photos arrive.',
        hotspot: {
          id: 'hotspot-room-study',
          label: 'Secondary Suite / Pending',
          isSampleGeometry: true,
          points: [
            { x: 960, y: 910 },
            { x: 1450, y: 770 },
            { x: 1960, y: 1080 },
            { x: 1500, y: 1380 },
          ],
        },
        gallery: [],
      },
    ],
  },
  'layout-garden-residence': {
    id: 'layout-garden-residence',
    code: 'Demo Layout B',
    label: 'Wing Residence (Placeholder Sample)',
    isometricAsset: makePlaceholderAsset({
      id: 'asset-apartment-layout-b-isometric',
      src: '/assets/apartments/apartment-cutaway-placeholder.svg',
      alt: 'Demo placeholder isometric cutaway for sample wing apartment layout',
      width: 1600,
      height: 1000,
      role: 'apartment-isometric',
      isPlaceholder: true,
      caption: 'Sample cutaway placeholder — awaiting unit-specific artwork.',
    }),
    rooms: [
      {
        id: 'great-room',
        name: 'Great Room',
        summary: 'Sample central living space entry.',
        hotspot: {
          id: 'hotspot-room-great',
          label: 'Great Room',
          isSampleGeometry: true,
          points: [
            { x: 800, y: 170 },
            { x: 1280, y: 390 },
            { x: 1040, y: 500 },
            { x: 560, y: 280 },
          ],
        },
        gallery: [
          makePlaceholderGalleryAsset({
            id: 'asset-room-great-01',
            src: '/assets/rooms/room-gallery-placeholder.svg',
            alt: 'Great room placeholder view',
            width: 1600,
            height: 1000,
            role: 'room-gallery',
            kind: 'image',
            isPlaceholder: true,
          }),
        ],
      },
      {
        id: 'guest-bedroom',
        name: 'Secondary Bedroom',
        summary: 'Sample secondary room entry.',
        hotspot: {
          id: 'hotspot-room-guest',
          label: 'Secondary Bedroom',
          isSampleGeometry: true,
          points: [
            { x: 555, y: 290 },
            { x: 1035, y: 510 },
            { x: 800, y: 620 },
            { x: 320, y: 400 },
          ],
        },
        gallery: [
          makePlaceholderGalleryAsset({
            id: 'asset-room-guest-01',
            src: '/assets/rooms/room-gallery-placeholder-alt.svg',
            alt: 'Secondary bedroom placeholder view',
            width: 1600,
            height: 1000,
            role: 'room-gallery',
            kind: 'image',
            isPlaceholder: true,
          }),
        ],
      },
    ],
  },
};

const FLOOR_PLAN_TEMPLATES: Record<string, FloorPlanTemplate> = {
  'typical-residential-plate': {
    id: 'typical-residential-plate',
    code: 'Sample Plate 01',
    label: 'Typical Residential Plate (Illustrative ADR-006 Reference)',
    overviewAsset: FLOOR_TYPICAL_OVERVIEW,
    apartmentSlots: [
      {
        slotId: 'a01',
        defaultLabel: 'Unit 01 (Illustrative Corner)',
        layoutType: 'Demo Layout A',
        apartmentLayoutId: 'layout-corner-residence',
        hotspot: {
          id: 'slot-a01',
          label: 'Unit 01 (Corner Sample)',
          isSampleGeometry: true,
          points: [
            { x: 260, y: 830 },
            { x: 1050, y: 830 },
            { x: 1050, y: 1410 },
            { x: 220, y: 1410 },
          ],
        },
      },
      {
        slotId: 'a02',
        defaultLabel: 'Unit 02 (Placeholder Wing)',
        layoutType: 'Demo Layout B',
        apartmentLayoutId: 'layout-garden-residence',
        hotspot: {
          id: 'slot-a02',
          label: 'Unit 02 (Wing Sample)',
          isSampleGeometry: true,
          points: [
            { x: 1580, y: 180 },
            { x: 2420, y: 180 },
            { x: 2490, y: 840 },
            { x: 1580, y: 840 },
          ],
        },
      },
    ],
  },
};

function instantiateFloorFromTemplate(params: {
  floorId: string;
  floorCode: string;
  label: string;
  shortLabel: string;
  templateId: string;
  hotspot?: Hotspot;
}): Floor {
  const template = FLOOR_PLAN_TEMPLATES[params.templateId];
  if (!template) {
    throw new Error(`Unknown floor plan template: ${params.templateId}`);
  }

  const apartments: Apartment[] = template.apartmentSlots.map((slot) => {
    const layoutTemplate = APARTMENT_LAYOUT_TEMPLATES[slot.apartmentLayoutId];
    if (!layoutTemplate) {
      throw new Error(`Unknown apartment layout template: ${slot.apartmentLayoutId}`);
    }

    const apartmentId = `apt-${params.floorCode}-${slot.slotId}`;
    const rooms: Room[] = layoutTemplate.rooms.map((roomTemplate) => ({
      id: `${apartmentId}-${roomTemplate.id}`,
      name: roomTemplate.name,
      summary: roomTemplate.summary,
      templateId: roomTemplate.id,
      hotspot: {
        ...roomTemplate.hotspot,
        id: `${apartmentId}-${roomTemplate.hotspot.id}`,
        points: roomTemplate.hotspot.points.map((pt) => ({ ...pt })),
      },
      gallery: roomTemplate.gallery.map((asset, index) => ({
        ...asset,
        id: `${apartmentId}-${roomTemplate.id}-asset-${index + 1}`,
      })),
    }));

    return {
      id: apartmentId,
      label: `${params.shortLabel} · ${slot.defaultLabel}`,
      layoutType: slot.layoutType,
      layoutTemplateId: layoutTemplate.id,
      isometricAsset: layoutTemplate.isometricAsset,
      hotspot: {
        ...slot.hotspot,
        id: `${apartmentId}-hotspot`,
        label: `${params.shortLabel} · ${slot.defaultLabel}`,
        points: slot.hotspot.points.map((pt) => ({ ...pt })),
      },
      rooms,
    };
  });

  return {
    id: params.floorId,
    label: params.label,
    shortLabel: params.shortLabel,
    planTemplateId: template.id,
    overviewAsset: template.overviewAsset,
    hotspot: params.hotspot,
    apartments,
  };
}

export const DEMO_BUILDING: Building = {
  id: 'aurelia-demo-residence',
  name: 'Aurelia Residence',
  subtitle: 'Fictional Architectural Exploration Prototype',
  summary:
    'Interactive image-led demonstration showing how prospective buyers can scroll into the aerial facade and step down into five floors, apartment cutaways, and room photography using local data and responsive imagery.',
  isDemo: true,
  demoNotice:
    'Fictional demo concept only. Supplied concept imagery, unit labels, and shared floor-plate templates are illustrative — no real property dimensions, floor-specific CAD plans, or availability are represented.',
  heroAsset: HERO_ASSET,
  entranceAsset: ENTRANCE_ASSET,
  overviewAsset: BUILDING_OVERVIEW_ASSET,
  introVideo: {
    id: 'asset-building-intro-clip',
    src: '/assets/video/aurelia-residence-intro-1080p-gop4.mp4',
    mimeType: 'video/mp4',
    width: 1920,
    height: 1080,
    poster: ENTRANCE_ASSET,
    alt: 'Scroll-controlled architectural approach from gated entrance ascending to Aurelia Residence aerial view',
    isPlaceholder: false,
    mutedByDefault: true,
  },
  floorPlanTemplates: FLOOR_PLAN_TEMPLATES,
  apartmentLayoutTemplates: APARTMENT_LAYOUT_TEMPLATES,
  floors: [
    instantiateFloorFromTemplate({
      floorId: 'floor-01',
      floorCode: 'f01',
      label: 'Level 01 — Atrium Wing Residential Plate',
      shortLabel: 'Floor 01',
      templateId: 'typical-residential-plate',
      hotspot: {
        id: 'hotspot-floor-01',
        label: 'Floor 01',
        isSampleGeometry: false,
        labelAnchor: { x: 1520, y: 860 },
        // Both wings map identically to Floor 01 while leaving the double-height entrance atrium & canopy non-selectable.
        points: [
          { x: 1252, y: 768 },
          { x: 1730, y: 855 },
          { x: 2290, y: 700 },
          { x: 2278, y: 792 },
          { x: 1727, y: 954 },
          { x: 1252, y: 864 },
        ],
        polygons: [
          [
            { x: 464, y: 626 },
            { x: 912, y: 707 },
            { x: 912, y: 795 },
            { x: 472, y: 708 },
          ],
          [
            { x: 1252, y: 768 },
            { x: 1730, y: 855 },
            { x: 2290, y: 700 },
            { x: 2278, y: 792 },
            { x: 1727, y: 954 },
            { x: 1252, y: 864 },
          ],
        ],
      },
    }),
    instantiateFloorFromTemplate({
      floorId: 'floor-02',
      floorCode: 'f02',
      label: 'Level 02 — Lower Residential Plate',
      shortLabel: 'Floor 02',
      templateId: 'typical-residential-plate',
      hotspot: {
        id: 'hotspot-floor-02',
        label: 'Floor 02',
        isSampleGeometry: false,
        labelAnchor: { x: 1520, y: 756 },
        points: [
          { x: 456, y: 542 },
          { x: 1732, y: 748 },
          { x: 2300, y: 600 },
          { x: 2290, y: 694 },
          { x: 1730, y: 849 },
          { x: 464, y: 620 },
        ],
      },
    }),
    instantiateFloorFromTemplate({
      floorId: 'floor-03',
      floorCode: 'f03',
      label: 'Level 03 — Mid Residential Plate',
      shortLabel: 'Floor 03',
      templateId: 'typical-residential-plate',
      hotspot: {
        id: 'hotspot-floor-03',
        label: 'Floor 03',
        isSampleGeometry: false,
        labelAnchor: { x: 1520, y: 652 },
        points: [
          { x: 448, y: 458 },
          { x: 1734, y: 640 },
          { x: 2312, y: 498 },
          { x: 2300, y: 594 },
          { x: 1732, y: 742 },
          { x: 456, y: 536 },
        ],
      },
    }),
    instantiateFloorFromTemplate({
      floorId: 'floor-04',
      floorCode: 'f04',
      label: 'Level 04 — Upper Residential Plate',
      shortLabel: 'Floor 04',
      templateId: 'typical-residential-plate',
      hotspot: {
        id: 'hotspot-floor-04',
        label: 'Floor 04',
        isSampleGeometry: false,
        labelAnchor: { x: 1520, y: 548 },
        points: [
          { x: 440, y: 374 },
          { x: 1735, y: 530 },
          { x: 2322, y: 398 },
          { x: 2312, y: 492 },
          { x: 1734, y: 634 },
          { x: 448, y: 452 },
        ],
      },
    }),
    instantiateFloorFromTemplate({
      floorId: 'floor-05',
      floorCode: 'f05',
      label: 'Level 05 — Penthouse Balcony Plate',
      shortLabel: 'Floor 05',
      templateId: 'typical-residential-plate',
      hotspot: {
        id: 'hotspot-floor-05',
        label: 'Floor 05',
        isSampleGeometry: false,
        labelAnchor: { x: 1520, y: 445 },
        points: [
          { x: 432, y: 290 },
          { x: 1735, y: 422 },
          { x: 2328, y: 290 },
          { x: 2322, y: 392 },
          { x: 1735, y: 524 },
          { x: 440, y: 368 },
        ],
      },
    }),
  ],
};
