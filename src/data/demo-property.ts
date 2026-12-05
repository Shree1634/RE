import {
  createSvgViewBox,
  type Apartment,
  type ApartmentLayoutTemplate,
  type Building,
  type Floor,
  type FloorPlanTemplate,
  type GalleryAsset,
  type ImageAsset,
  type Room,
} from '../types/property.ts';

function makeImageAsset(
  params: Omit<ImageAsset, 'svgViewBox'>,
): ImageAsset {
  return {
    ...params,
    svgViewBox: createSvgViewBox(params.width, params.height),
  };
}

function makeGalleryAsset(
  params: Omit<GalleryAsset, 'svgViewBox'>,
): GalleryAsset {
  return {
    ...params,
    svgViewBox: createSvgViewBox(params.width, params.height),
  };
}

const HERO_ASSET = makeImageAsset({
  id: 'asset-building-demo-hero',
  src: '/assets/building/building-demo-hero.svg',
  alt: 'Fictional Aurelia Residence demo building massing placeholder',
  width: 1600,
  height: 900,
  role: 'building-hero',
  isPlaceholder: true,
  caption: 'Placeholder massing render — replace with supplied building hero asset.',
});

const BUILDING_OVERVIEW_ASSET = makeImageAsset({
  id: 'asset-building-demo-overview',
  src: '/assets/building/building-demo-overview.svg',
  alt: 'Fictional Aurelia Residence schematic floor stack placeholder',
  width: 1600,
  height: 1000,
  role: 'building-overview',
  isPlaceholder: true,
  caption: 'Placeholder elevation diagram — does not represent confirmed architectural proportions.',
});

const INTRO_POSTER_ASSET = makeImageAsset({
  id: 'asset-building-intro-poster',
  src: '/assets/building/building-demo-hero.svg',
  alt: 'Static poster placeholder for optional introductory sequence',
  width: 1600,
  height: 900,
  role: 'intro-video-poster',
  isPlaceholder: true,
});

const APARTMENT_LAYOUT_TEMPLATES: Record<string, ApartmentLayoutTemplate> = {
  'layout-corner-residence': {
    id: 'layout-corner-residence',
    code: 'Demo Layout A',
    label: 'Corner Residence (Sample Template)',
    isometricAsset: makeImageAsset({
      id: 'asset-apartment-layout-a-isometric',
      src: '/assets/apartments/apartment-cutaway-placeholder.svg',
      alt: 'Demo placeholder isometric cutaway for sample corner apartment layout',
      width: 1600,
      height: 1000,
      role: 'apartment-isometric',
      isPlaceholder: true,
      caption: 'Sample cutaway placeholder — final room hotspots depend on supplied imagery.',
    }),
    rooms: [
      {
        id: 'living-salon',
        name: 'Living & Dining Area',
        summary: 'Primary living zone sample entry (fictional demo label).',
        hotspot: {
          id: 'hotspot-room-living',
          label: 'Living & Dining Area',
          isSampleGeometry: true,
          points: [
            { x: 800, y: 170 },
            { x: 1040, y: 280 },
            { x: 800, y: 390 },
            { x: 560, y: 280 },
          ],
        },
        gallery: [
          makeGalleryAsset({
            id: 'asset-room-living-01',
            src: '/assets/rooms/room-gallery-placeholder.svg',
            alt: 'Living and dining area primary placeholder view',
            width: 1600,
            height: 1000,
            role: 'room-gallery',
            kind: 'image',
            isPlaceholder: true,
            caption: 'Primary sample still — replace with supplied interior render.',
          }),
          makeGalleryAsset({
            id: 'asset-room-living-02',
            src: '/assets/rooms/room-gallery-placeholder-alt.svg',
            alt: 'Living and dining area secondary placeholder view',
            width: 1600,
            height: 1000,
            role: 'room-gallery',
            kind: 'image',
            isPlaceholder: true,
            caption: 'Secondary sample angle — ordinary gallery asset (not 360°).',
          }),
        ],
      },
      {
        id: 'primary-suite',
        name: 'Primary Bedroom Suite',
        summary: 'Quiet suite sample entry (fictional demo label).',
        hotspot: {
          id: 'hotspot-room-bedroom',
          label: 'Primary Bedroom Suite',
          isSampleGeometry: true,
          points: [
            { x: 1040, y: 280 },
            { x: 1280, y: 390 },
            { x: 800, y: 610 },
            { x: 800, y: 390 },
          ],
        },
        gallery: [
          makeGalleryAsset({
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
        name: 'Study / Gallery Pending',
        summary: 'Demonstrates graceful empty-gallery handling before room photos arrive.',
        hotspot: {
          id: 'hotspot-room-study',
          label: 'Study / Gallery Pending',
          isSampleGeometry: true,
          points: [
            { x: 560, y: 280 },
            { x: 800, y: 390 },
            { x: 800, y: 610 },
            { x: 320, y: 390 },
          ],
        },
        gallery: [],
      },
    ],
  },
  'layout-garden-residence': {
    id: 'layout-garden-residence',
    code: 'Demo Layout B',
    label: 'Wing Residence (Sample Template)',
    isometricAsset: makeImageAsset({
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
          makeGalleryAsset({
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
            { x: 560, y: 280 },
            { x: 1040, y: 500 },
            { x: 800, y: 610 },
            { x: 320, y: 390 },
          ],
        },
        gallery: [
          makeGalleryAsset({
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
    label: 'Typical Two-Unit Sample Plate (ADR-006 Demo Reference)',
    overviewAsset: makeImageAsset({
      id: 'asset-floor-typical-overview',
      src: '/assets/floors/floor-plan-placeholder.svg',
      alt: 'Demo placeholder isometric overview for sample typical floor plate',
      width: 1600,
      height: 1000,
      role: 'floor-overview',
      isPlaceholder: true,
      caption: 'Sample floor schematic — shared template reference awaiting supplied floor renders.',
    }),
    apartmentSlots: [
      {
        slotId: 'a01',
        defaultLabel: 'Unit 01',
        layoutType: 'Demo Layout A',
        apartmentLayoutId: 'layout-corner-residence',
        hotspot: {
          id: 'slot-a01',
          label: 'Unit 01',
          isSampleGeometry: true,
          points: [
            { x: 540, y: 265 },
            { x: 1060, y: 495 },
            { x: 800, y: 610 },
            { x: 280, y: 380 },
          ],
        },
      },
      {
        slotId: 'a02',
        defaultLabel: 'Unit 02',
        layoutType: 'Demo Layout B',
        apartmentLayoutId: 'layout-garden-residence',
        hotspot: {
          id: 'slot-a02',
          label: 'Unit 02',
          isSampleGeometry: true,
          points: [
            { x: 800, y: 150 },
            { x: 1320, y: 380 },
            { x: 1060, y: 495 },
            { x: 540, y: 265 },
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
    apartments,
  };
}

export const DEMO_BUILDING: Building = {
  id: 'aurelia-demo-residence',
  name: 'Aurelia Residence',
  subtitle: 'Fictional Architectural Exploration Prototype',
  summary:
    'Interactive image-led demonstration showing how prospective buyers can step from a building overview down to floors, sample apartments, and individual rooms using local data and placeholder assets.',
  isDemo: true,
  demoNotice:
    'Fictional demo concept only. All imagery, unit labels, and sample shapes are placeholders — no real property specifications, dimensions, or availability are represented.',
  heroAsset: HERO_ASSET,
  overviewAsset: BUILDING_OVERVIEW_ASSET,
  introVideo: {
    id: 'asset-building-intro-clip',
    src: '',
    poster: INTRO_POSTER_ASSET,
    alt: 'Optional introductory building clip placeholder (poster shown until video asset is supplied)',
    isPlaceholder: true,
    mutedByDefault: true,
  },
  floorPlanTemplates: FLOOR_PLAN_TEMPLATES,
  apartmentLayoutTemplates: APARTMENT_LAYOUT_TEMPLATES,
  floors: [
    instantiateFloorFromTemplate({
      floorId: 'floor-01',
      floorCode: 'f01',
      label: 'Level 01 — Lower Residential Plate',
      shortLabel: 'Floor 01',
      templateId: 'typical-residential-plate',
    }),
    instantiateFloorFromTemplate({
      floorId: 'floor-02',
      floorCode: 'f02',
      label: 'Level 02 — Mid Residential Plate',
      shortLabel: 'Floor 02',
      templateId: 'typical-residential-plate',
    }),
    {
      id: 'floor-03',
      label: 'Level 03 — Pending Schematic Plate',
      shortLabel: 'Floor 03',
      overviewAsset: makeImageAsset({
        id: 'asset-floor-03-pending',
        src: '',
        alt: 'Floor 03 overview awaiting architectural render',
        width: 1600,
        height: 1000,
        role: 'floor-overview',
        isPlaceholder: true,
        caption: 'Intentional unconfigured floor to demonstrate missing-asset and empty-state resilience.',
      }),
      apartments: [],
    },
  ],
};
