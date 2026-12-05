import type {
  Apartment,
  Building,
  ExplorationLevel,
  ExplorationSelection,
  Floor,
  ResolvedExploration,
  Room,
} from '../types/property.ts';

export const INITIAL_SELECTION: ExplorationSelection = {
  level: 'building',
  floorId: null,
  apartmentId: null,
  roomId: null,
};

export function selectFloor(floorId: string): ExplorationSelection {
  return {
    level: 'floor',
    floorId,
    apartmentId: null,
    roomId: null,
  };
}

export function selectApartment(
  floorId: string,
  apartmentId: string,
): ExplorationSelection {
  return {
    level: 'apartment',
    floorId,
    apartmentId,
    roomId: null,
  };
}

export function selectRoom(
  floorId: string,
  apartmentId: string,
  roomId: string,
): ExplorationSelection {
  return {
    level: 'room',
    floorId,
    apartmentId,
    roomId,
  };
}

export function navigateBack(selection: ExplorationSelection): ExplorationSelection {
  switch (selection.level) {
    case 'room':
      return selection.floorId && selection.apartmentId
        ? selectApartment(selection.floorId, selection.apartmentId)
        : INITIAL_SELECTION;
    case 'apartment':
      return selection.floorId ? selectFloor(selection.floorId) : INITIAL_SELECTION;
    case 'floor':
    case 'building':
      return INITIAL_SELECTION;
  }
}

export function serializeSelectionToHash(selection: ExplorationSelection): string {
  switch (selection.level) {
    case 'building':
      return '#/building';
    case 'floor':
      return selection.floorId
        ? `#/floor/${encodeURIComponent(selection.floorId)}`
        : '#/building';
    case 'apartment':
      return selection.floorId && selection.apartmentId
        ? `#/floor/${encodeURIComponent(selection.floorId)}/apartment/${encodeURIComponent(selection.apartmentId)}`
        : '#/building';
    case 'room':
      return selection.floorId && selection.apartmentId && selection.roomId
        ? `#/floor/${encodeURIComponent(selection.floorId)}/apartment/${encodeURIComponent(selection.apartmentId)}/room/${encodeURIComponent(selection.roomId)}`
        : '#/building';
  }
}

function safeDecodeSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

function resolveEntities(
  building: Building,
  selection: ExplorationSelection,
): { floor: Floor | null; apartment: Apartment | null; room: Room | null } {
  if (selection.level === 'building') {
    return { floor: null, apartment: null, room: null };
  }

  const floor =
    building.floors.find((item) => item.id === selection.floorId) ?? null;
  if (!floor) {
    return { floor: null, apartment: null, room: null };
  }

  if (selection.level === 'floor') {
    return { floor, apartment: null, room: null };
  }

  const apartment =
    floor.apartments.find((item) => item.id === selection.apartmentId) ?? null;
  if (!apartment) {
    return { floor, apartment: null, room: null };
  }

  if (selection.level === 'apartment') {
    return { floor, apartment, room: null };
  }

  const room = apartment.rooms.find((item) => item.id === selection.roomId) ?? null;
  return { floor, apartment, room };
}

/**
 * Parses a URL hash against the building hierarchy.
 * Any unrecognized route shape or unknown floor/apartment/room ID safely falls back to the Building overview.
 */
export function resolveHashToExploration(
  hash: string,
  building: Building,
): ResolvedExploration {
  const trimmed = hash.trim();
  if (trimmed === '' || trimmed === '#' || trimmed === '#/' || trimmed === '#/building') {
    return {
      selection: INITIAL_SELECTION,
      floor: null,
      apartment: null,
      room: null,
      fellBackFromInvalidHash: false,
    };
  }

  const normalized = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;
  const parts = normalized.split('/').filter((segment) => segment.length > 0);

  let parsed: ExplorationSelection | null = null;

  if (parts.length === 1 && parts[0] === 'building') {
    parsed = INITIAL_SELECTION;
  } else if (parts.length === 2 && parts[0] === 'floor') {
    const floorId = safeDecodeSegment(parts[1]);
    if (floorId) {
      parsed = selectFloor(floorId);
    }
  } else if (parts.length === 4 && parts[0] === 'floor' && parts[2] === 'apartment') {
    const floorId = safeDecodeSegment(parts[1]);
    const apartmentId = safeDecodeSegment(parts[3]);
    if (floorId && apartmentId) {
      parsed = selectApartment(floorId, apartmentId);
    }
  } else if (
    parts.length === 6 &&
    parts[0] === 'floor' &&
    parts[2] === 'apartment' &&
    parts[4] === 'room'
  ) {
    const floorId = safeDecodeSegment(parts[1]);
    const apartmentId = safeDecodeSegment(parts[3]);
    const roomId = safeDecodeSegment(parts[5]);
    if (floorId && apartmentId && roomId) {
      parsed = selectRoom(floorId, apartmentId, roomId);
    }
  }

  if (!parsed) {
    return {
      selection: INITIAL_SELECTION,
      floor: null,
      apartment: null,
      room: null,
      fellBackFromInvalidHash: true,
    };
  }

  const { floor, apartment, room } = resolveEntities(building, parsed);
  const validForLevel =
    parsed.level === 'building' ||
    (parsed.level === 'floor' && floor !== null) ||
    (parsed.level === 'apartment' && floor !== null && apartment !== null) ||
    (parsed.level === 'room' && floor !== null && apartment !== null && room !== null);

  if (!validForLevel) {
    return {
      selection: INITIAL_SELECTION,
      floor: null,
      apartment: null,
      room: null,
      fellBackFromInvalidHash: true,
    };
  }

  return {
    selection: parsed,
    floor,
    apartment,
    room,
    fellBackFromInvalidHash: false,
  };
}

export function resolveSelectionToExploration(
  selection: ExplorationSelection,
  building: Building,
): ResolvedExploration {
  const { floor, apartment, room } = resolveEntities(building, selection);
  const validForLevel =
    selection.level === 'building' ||
    (selection.level === 'floor' && floor !== null) ||
    (selection.level === 'apartment' && floor !== null && apartment !== null) ||
    (selection.level === 'room' && floor !== null && apartment !== null && room !== null);

  if (!validForLevel) {
    return {
      selection: INITIAL_SELECTION,
      floor: null,
      apartment: null,
      room: null,
      fellBackFromInvalidHash: false,
    };
  }

  return {
    selection,
    floor,
    apartment,
    room,
    fellBackFromInvalidHash: false,
  };
}

export function getLevelTitle(level: ExplorationLevel): string {
  switch (level) {
    case 'building':
      return 'Building Overview';
    case 'floor':
      return 'Floor Overview';
    case 'apartment':
      return 'Apartment Cutaway';
    case 'room':
      return 'Room Gallery';
  }
}
