# Local Data Model — POC v0.1

The prototype uses local TypeScript data. No database is required.

## 1. Entity hierarchy

```text
Building
  └── Floor[]
        └── Apartment[]
              └── Room[]
                    └── GalleryAsset[]
```

## 2. Suggested TypeScript types

```ts
export type Point = { x: number; y: number };

export type Hotspot = {
  id: string;
  label: string;
  points: Point[];
};

export type GalleryAsset = {
  id: string;
  src: string;
  alt: string;
  kind: "image" | "panorama";
};

export type Room = {
  id: string;
  name: string;
  hotspot: Hotspot;
  gallery: GalleryAsset[];
};

export type Apartment = {
  id: string;
  label: string;
  layoutType?: string;
  isometricImage: string;
  hotspot: Hotspot;
  rooms: Room[];
};

export type Floor = {
  id: string;
  label: string;
  overviewImage: string;
  apartments: Apartment[];
};

export type Building = {
  id: string;
  name: string;
  isDemo: true;
  heroImage: string;
  overviewImage: string;
  floors: Floor[];
};
```

Adapt the type shape if implementation reveals a cleaner model, but keep stable IDs and the hierarchy.

## 3. Repeated floor plans

Different floors may reuse the same visual layout. Reuse should be represented through data references or shared layout assets, while apartment instances retain unique IDs.

For example, apartment instances `F01-A01` and `F03-A01` may reference the same layout image but remain separate selectable units.

Do not infer availability or status from layout type. Availability is outside POC scope.

## 4. State transitions

- Building → Floor: set selected floor; clear apartment and room.
- Floor → Apartment: set apartment; clear room.
- Apartment → Room: set room.
- Back from Room: clear room.
- Back from Apartment: clear apartment and room.
- Back from Floor: clear floor, apartment, and room.

Keep selection state consistent with the currently displayed view.
