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
const BUILDING_STAGE_SIZES =
  '(min-aspect-ratio: 43/24) calc(100svh * 2752 / 1536), 100vw';
const BUILDING_PORTRAIT_STAGE_SIZES =
  '(max-aspect-ratio: 9/16) 100vw, calc(100svh * 9 / 16)';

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
    sizes: BUILDING_STAGE_SIZES,
    caption:
      'Illustrative AI concept entrance gate view (entrance-gate.png) — also reserved as intro video poster.',
  },
);

const ENTRANCE_MOBILE_ASSET = buildImageAssetFromManifest(
  'asset-building-intro-poster-mobile',
  {
    alt: 'Aurelia Residence portrait mobile gated driveway and entrance approach',
    sizes: BUILDING_PORTRAIT_STAGE_SIZES,
    caption:
      'Illustrative portrait 9:16 entrance view matched to the mobile entrance video opening frame.',
  },
);

const BUILDING_OVERVIEW_ASSET = buildImageAssetFromManifest(
  'asset-building-demo-overview',
  {
    alt: 'Aurelia Residence illustrative three-quarter aerial site overview',
    sizes: BUILDING_STAGE_SIZES,
    caption:
      'Illustrative AI concept aerial massing — not a surveyed site plan or final architectural model.',
  },
);

const BUILDING_OVERVIEW_MOBILE_ASSET = buildImageAssetFromManifest(
  'asset-building-demo-overview-mobile',
  {
    alt: 'Aurelia Residence portrait mobile three-quarter aerial building view',
    sizes: BUILDING_PORTRAIT_STAGE_SIZES,
    caption:
      'Illustrative portrait 9:16 aerial building overview matched to the mobile video ending frame.',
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
  portraitHotspot?: Hotspot;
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
    portraitHotspot: params.portraitHotspot,
    apartments,
  };
}

export const DEMO_BUILDING: Building = {
  id: 'aurelia-demo-residence',
  name: 'Aurelia Residence',
  subtitle: 'Fictional Architectural Exploration Prototype',
  summary:
    'Interactive image-led demonstration inviting prospective buyers to tap through the gated entrance video into an aerial building selector, then step down into five floors, apartment cutaways, and room photography using local data and responsive imagery.',
  isDemo: true,
  demoNotice:
    'Fictional demo concept only. Supplied concept imagery, unit labels, and shared floor-plate templates are illustrative — no real property dimensions, floor-specific CAD plans, or availability are represented.',
  heroAsset: HERO_ASSET,
  entranceAsset: ENTRANCE_ASSET,
  mobileEntranceAsset: ENTRANCE_MOBILE_ASSET,
  overviewAsset: BUILDING_OVERVIEW_ASSET,
  mobileOverviewAsset: BUILDING_OVERVIEW_MOBILE_ASSET,
  introVideo: {
    id: 'asset-building-intro-clip',
    src: '/assets/video/aurelia-residence-intro.mp4',
    mimeType: 'video/mp4',
    width: 1280,
    height: 720,
    poster: ENTRANCE_ASSET,
    alt: 'Cinematic architectural approach ascending from the gated entrance to the Aurelia Residence aerial view',
    mobileVariant: {
      src: '/assets/video/aurelia-residence-intro-mobile.mp4',
      mimeType: 'video/mp4',
      width: 1080,
      height: 1920,
      poster: ENTRANCE_MOBILE_ASSET,
      alt: 'Portrait 9:16 cinematic architectural approach ascending from the gated entrance to the Aurelia Residence aerial view',
    },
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
        labelAnchor: { x: 1520, y: 1032 },
        // Both wings map identically to Floor 01 while leaving the double-height entrance atrium, canopy, and ground podium non-selectable.
        points: [
          { x: 1257, y: 923 },
          { x: 1761, y: 1011 },
          { x: 1888, y: 959 },
          { x: 2020, y: 884 },
          { x: 2127, y: 851 },
          { x: 2240, y: 746 },
          { x: 2336, y: 730 },
          { x: 2325, y: 842 },
          { x: 2234, y: 857 },
          { x: 2124, y: 976 },
          { x: 2015, y: 1012 },
          { x: 1885, y: 1092 },
          { x: 1760, y: 1144 },
          { x: 1257, y: 1053 },
        ],
        polygons: [
          [
            { x: 460, y: 700 },
            { x: 934, y: 800 },
            { x: 936, y: 908 },
            { x: 469, y: 802 },
          ],
          [
            { x: 1257, y: 923 },
            { x: 1761, y: 1011 },
            { x: 1888, y: 959 },
            { x: 2020, y: 884 },
            { x: 2127, y: 851 },
            { x: 2240, y: 746 },
            { x: 2336, y: 730 },
            { x: 2325, y: 842 },
            { x: 2234, y: 857 },
            { x: 2124, y: 976 },
            { x: 2015, y: 1012 },
            { x: 1885, y: 1092 },
            { x: 1760, y: 1144 },
            { x: 1257, y: 1053 },
          ],
        ],
      },
      portraitHotspot: {
        id: 'hotspot-floor-01-portrait',
        label: 'Floor 01',
        isSampleGeometry: false,
        labelAnchor: { x: 641, y: 1242 },
        points: [
          { x: 457, y: 1166 },
          { x: 809, y: 1228 },
          { x: 898, y: 1191 },
          { x: 990, y: 1139 },
          { x: 1065, y: 1116 },
          { x: 1080, y: 1102 },
          { x: 1080, y: 1184 },
          { x: 1063, y: 1203 },
          { x: 986, y: 1228 },
          { x: 896, y: 1284 },
          { x: 808, y: 1321 },
          { x: 457, y: 1257 },
        ],
        polygons: [
          [
            { x: 0, y: 1031 },
            { x: 232, y: 1080 },
            { x: 233, y: 1156 },
            { x: 0, y: 1103 },
          ],
          [
            { x: 457, y: 1166 },
            { x: 809, y: 1228 },
            { x: 898, y: 1191 },
            { x: 990, y: 1139 },
            { x: 1065, y: 1116 },
            { x: 1080, y: 1102 },
            { x: 1080, y: 1184 },
            { x: 1063, y: 1203 },
            { x: 986, y: 1228 },
            { x: 896, y: 1284 },
            { x: 808, y: 1321 },
            { x: 457, y: 1257 },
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
        labelAnchor: { x: 1520, y: 898 },
        points: [
          { x: 452, y: 600 },
          { x: 937, y: 693 },
          { x: 975, y: 767 },
          { x: 1210, y: 805 },
          { x: 1255, y: 790 },
          { x: 1763, y: 873 },
          { x: 1891, y: 822 },
          { x: 2025, y: 758 },
          { x: 2130, y: 725 },
          { x: 2246, y: 634 },
          { x: 2347, y: 616 },
          { x: 2336, y: 727 },
          { x: 2240, y: 743 },
          { x: 2127, y: 848 },
          { x: 2020, y: 881 },
          { x: 1888, y: 956 },
          { x: 1761, y: 1008 },
          { x: 1254, y: 919 },
          { x: 1210, y: 937 },
          { x: 975, y: 897 },
          { x: 938, y: 797 },
          { x: 460, y: 697 },
        ],
      },
      portraitHotspot: {
        id: 'hotspot-floor-02-portrait',
        label: 'Floor 02',
        isSampleGeometry: false,
        labelAnchor: { x: 641, y: 1149 },
        points: [
          { x: 0, y: 961 },
          { x: 234, y: 1006 },
          { x: 261, y: 1057 },
          { x: 425, y: 1084 },
          { x: 456, y: 1073 },
          { x: 811, y: 1131 },
          { x: 900, y: 1096 },
          { x: 993, y: 1051 },
          { x: 1067, y: 1028 },
          { x: 1080, y: 1018 },
          { x: 1080, y: 1100 },
          { x: 1065, y: 1114 },
          { x: 990, y: 1137 },
          { x: 898, y: 1189 },
          { x: 809, y: 1226 },
          { x: 455, y: 1163 },
          { x: 425, y: 1176 },
          { x: 261, y: 1148 },
          { x: 235, y: 1078 },
          { x: 0, y: 1029 },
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
        labelAnchor: { x: 1520, y: 764 },
        points: [
          { x: 443, y: 499 },
          { x: 935, y: 586 },
          { x: 975, y: 633 },
          { x: 1210, y: 671 },
          { x: 1256, y: 658 },
          { x: 1764, y: 735 },
          { x: 1893, y: 686 },
          { x: 2032, y: 631 },
          { x: 2132, y: 600 },
          { x: 2252, y: 520 },
          { x: 2358, y: 501 },
          { x: 2347, y: 613 },
          { x: 2246, y: 631 },
          { x: 2130, y: 722 },
          { x: 2025, y: 755 },
          { x: 1891, y: 819 },
          { x: 1763, y: 870 },
          { x: 1255, y: 787 },
          { x: 1210, y: 802 },
          { x: 975, y: 764 },
          { x: 937, y: 690 },
          { x: 452, y: 597 },
        ],
      },
      portraitHotspot: {
        id: 'hotspot-floor-03-portrait',
        label: 'Floor 03',
        isSampleGeometry: false,
        labelAnchor: { x: 641, y: 1055 },
        points: [
          { x: 0, y: 890 },
          { x: 233, y: 931 },
          { x: 261, y: 964 },
          { x: 425, y: 990 },
          { x: 457, y: 981 },
          { x: 811, y: 1035 },
          { x: 901, y: 1001 },
          { x: 998, y: 962 },
          { x: 1068, y: 941 },
          { x: 1080, y: 933 },
          { x: 1080, y: 1016 },
          { x: 1067, y: 1026 },
          { x: 993, y: 1049 },
          { x: 900, y: 1094 },
          { x: 811, y: 1129 },
          { x: 456, y: 1071 },
          { x: 425, y: 1082 },
          { x: 261, y: 1055 },
          { x: 234, y: 1004 },
          { x: 0, y: 959 },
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
        labelAnchor: { x: 1520, y: 628 },
        points: [
          { x: 435, y: 398 },
          { x: 933, y: 479 },
          { x: 975, y: 500 },
          { x: 1210, y: 537 },
          { x: 1257, y: 525 },
          { x: 1766, y: 597 },
          { x: 1896, y: 551 },
          { x: 2040, y: 503 },
          { x: 2132, y: 473 },
          { x: 2258, y: 405 },
          { x: 2370, y: 386 },
          { x: 2358, y: 498 },
          { x: 2252, y: 517 },
          { x: 2132, y: 597 },
          { x: 2032, y: 628 },
          { x: 1893, y: 683 },
          { x: 1764, y: 732 },
          { x: 1256, y: 655 },
          { x: 1210, y: 668 },
          { x: 975, y: 630 },
          { x: 935, y: 583 },
          { x: 443, y: 496 },
        ],
      },
      portraitHotspot: {
        id: 'hotspot-floor-04-portrait',
        label: 'Floor 04',
        isSampleGeometry: false,
        labelAnchor: { x: 641, y: 960 },
        points: [
          { x: 0, y: 819 },
          { x: 231, y: 856 },
          { x: 261, y: 871 },
          { x: 425, y: 897 },
          { x: 457, y: 888 },
          { x: 813, y: 939 },
          { x: 903, y: 907 },
          { x: 1004, y: 873 },
          { x: 1068, y: 852 },
          { x: 1080, y: 846 },
          { x: 1080, y: 931 },
          { x: 1068, y: 939 },
          { x: 998, y: 960 },
          { x: 901, y: 999 },
          { x: 811, y: 1033 },
          { x: 457, y: 979 },
          { x: 425, y: 988 },
          { x: 261, y: 962 },
          { x: 233, y: 929 },
          { x: 0, y: 888 },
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
        labelAnchor: { x: 1520, y: 493 },
        points: [
          { x: 426, y: 292 },
          { x: 933, y: 372 },
          { x: 932, y: 316 },
          { x: 1246, y: 364 },
          { x: 1258, y: 357 },
          { x: 1257, y: 406 },
          { x: 1767, y: 452 },
          { x: 1898, y: 410 },
          { x: 1965, y: 389 },
          { x: 1966, y: 342 },
          { x: 2023, y: 349 },
          { x: 2043, y: 341 },
          { x: 2042, y: 377 },
          { x: 2134, y: 347 },
          { x: 2135, y: 307 },
          { x: 2188, y: 313 },
          { x: 2205, y: 306 },
          { x: 2204, y: 316 },
          { x: 2266, y: 294 },
          { x: 2378, y: 278 },
          { x: 2370, y: 383 },
          { x: 2258, y: 402 },
          { x: 2132, y: 470 },
          { x: 2040, y: 500 },
          { x: 1896, y: 548 },
          { x: 1766, y: 594 },
          { x: 1257, y: 522 },
          { x: 1210, y: 534 },
          { x: 975, y: 497 },
          { x: 933, y: 476 },
          { x: 435, y: 395 },
        ],
      },
      portraitHotspot: {
        id: 'hotspot-floor-05-portrait',
        label: 'Floor 05',
        isSampleGeometry: false,
        labelAnchor: { x: 641, y: 866 },
        points: [
          { x: 0, y: 745 },
          { x: 231, y: 782 },
          { x: 231, y: 743 },
          { x: 450, y: 776 },
          { x: 458, y: 771 },
          { x: 457, y: 805 },
          { x: 813, y: 837 },
          { x: 905, y: 808 },
          { x: 952, y: 794 },
          { x: 952, y: 761 },
          { x: 992, y: 766 },
          { x: 1006, y: 760 },
          { x: 1005, y: 785 },
          { x: 1070, y: 764 },
          { x: 1070, y: 736 },
          { x: 1080, y: 737 },
          { x: 1080, y: 844 },
          { x: 1068, y: 850 },
          { x: 1004, y: 871 },
          { x: 903, y: 905 },
          { x: 813, y: 937 },
          { x: 457, y: 886 },
          { x: 425, y: 895 },
          { x: 261, y: 869 },
          { x: 231, y: 854 },
          { x: 0, y: 817 },
        ],
      },
    }),
  ],
};
