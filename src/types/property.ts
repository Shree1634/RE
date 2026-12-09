export type Point = {
  x: number;
  y: number;
};

export type SvgViewBox = {
  minX: number;
  minY: number;
  width: number;
  height: number;
  /** Exact SVG viewBox attribute string matching source pixel dimensions, e.g. "0 0 2752 1536". */
  value: string;
};

export type AssetRole =
  | 'building-hero'
  | 'building-overview'
  | 'floor-overview'
  | 'apartment-isometric'
  | 'room-gallery'
  | 'intro-video-poster'
  | 'room-panorama';

export type AssetApprovalStatus =
  | 'placeholder'
  | 'illustrative-concept'
  | 'approved';

export type ImageSource = {
  type: 'image/avif' | 'image/webp';
  srcSet: string;
  sizes?: string;
};

export type ImageAsset = {
  id: string;
  src: string;
  srcSet?: string;
  sizes?: string;
  sources?: ImageSource[];
  alt: string;
  width: number;
  height: number;
  svgViewBox: SvgViewBox;
  role: AssetRole;
  approvalStatus?: AssetApprovalStatus;
  isPlaceholder: boolean;
  isIllustrative?: boolean;
  caption?: string;
};

export type VideoVariant = {
  src: string;
  mimeType?: 'video/mp4' | 'video/webm';
  width: number;
  height: number;
  poster: ImageAsset;
  alt: string;
};

export type VideoAsset = {
  id: string;
  src: string;
  mimeType?: 'video/mp4' | 'video/webm';
  width?: number;
  height?: number;
  poster: ImageAsset;
  alt: string;
  mobileVariant?: VideoVariant;
  isPlaceholder: boolean;
  mutedByDefault: true;
};

export type Hotspot = {
  id: string;
  label: string;
  points: Point[];
  /** Optional multi-polygon parts for split zones (e.g., Floor 01 wings flanking central atrium). */
  polygons?: Point[][];
  /** Optional explicit resting/active pill anchor in viewBox coordinates. */
  labelAnchor?: Point;
  /** Distinguishes non-final placeholder geometry from geometry mapped to final renders. */
  isSampleGeometry: boolean;
};

export type GalleryAsset = ImageAsset & {
  kind: 'image' | 'panorama';
};

export type RoomTemplate = {
  id: string;
  name: string;
  summary?: string;
  hotspot: Hotspot;
  gallery: GalleryAsset[];
};

export type ApartmentLayoutTemplate = {
  id: string;
  code: string;
  label: string;
  isometricAsset: ImageAsset;
  rooms: RoomTemplate[];
};

export type FloorPlanTemplate = {
  id: string;
  code: string;
  label: string;
  overviewAsset: ImageAsset;
  apartmentSlots: Array<{
    slotId: string;
    defaultLabel: string;
    layoutType?: string;
    hotspot: Hotspot;
    apartmentLayoutId: string;
  }>;
};

export type Room = {
  id: string;
  name: string;
  summary?: string;
  templateId?: string;
  hotspot: Hotspot;
  gallery: GalleryAsset[];
};

export type Apartment = {
  id: string;
  label: string;
  layoutType?: string;
  layoutTemplateId?: string;
  isometricAsset: ImageAsset;
  hotspot: Hotspot;
  rooms: Room[];
};

export type Floor = {
  id: string;
  label: string;
  shortLabel: string;
  planTemplateId?: string;
  overviewAsset: ImageAsset;
  hotspot?: Hotspot;
  portraitHotspot?: Hotspot;
  apartments: Apartment[];
};

export type Building = {
  id: string;
  name: string;
  subtitle: string;
  summary: string;
  isDemo: true;
  demoNotice: string;
  heroAsset: ImageAsset;
  entranceAsset?: ImageAsset;
  mobileEntranceAsset?: ImageAsset;
  overviewAsset: ImageAsset;
  mobileOverviewAsset?: ImageAsset;
  introVideo?: VideoAsset;
  floorPlanTemplates?: Record<string, FloorPlanTemplate>;
  apartmentLayoutTemplates?: Record<string, ApartmentLayoutTemplate>;
  floors: Floor[];
};

export type ExplorationLevel = 'building' | 'floor' | 'apartment' | 'room';

export type BuildingStage = 'entrance' | 'video' | 'selector';

export type PresentationMode = 'immersive' | 'standard';

export type ExplorationSelection = {
  level: ExplorationLevel;
  floorId: string | null;
  apartmentId: string | null;
  roomId: string | null;
};

export type ResolvedExploration = {
  selection: ExplorationSelection;
  floor: Floor | null;
  apartment: Apartment | null;
  room: Room | null;
  fellBackFromInvalidHash: boolean;
};

export function createSvgViewBox(width: number, height: number): SvgViewBox {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));
  return {
    minX: 0,
    minY: 0,
    width: safeWidth,
    height: safeHeight,
    value: `0 0 ${safeWidth} ${safeHeight}`,
  };
}
