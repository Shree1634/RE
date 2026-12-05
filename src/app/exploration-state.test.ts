import { describe, expect, it } from 'vitest';
import { DEMO_BUILDING } from '../data/demo-property.ts';
import {
  INITIAL_SELECTION,
  navigateBack,
  resolveHashToExploration,
  selectApartment,
  selectFloor,
  selectRoom,
  serializeSelectionToHash,
} from './exploration-state.ts';

describe('exploration-state', () => {
  it('round-trips valid exploration levels through URL hashes', () => {
    const floorSel = selectFloor('floor-01');
    const aptSel = selectApartment('floor-01', 'apt-f01-a01');
    const roomSel = selectRoom('floor-01', 'apt-f01-a01', 'apt-f01-a01-living-salon');

    expect(serializeSelectionToHash(INITIAL_SELECTION)).toBe('#/building');
    expect(serializeSelectionToHash(floorSel)).toBe('#/floor/floor-01');
    expect(serializeSelectionToHash(aptSel)).toBe(
      '#/floor/floor-01/apartment/apt-f01-a01',
    );
    expect(serializeSelectionToHash(roomSel)).toBe(
      '#/floor/floor-01/apartment/apt-f01-a01/room/apt-f01-a01-living-salon',
    );

    expect(resolveHashToExploration('#/floor/floor-01', DEMO_BUILDING)).toMatchObject({
      selection: floorSel,
      fellBackFromInvalidHash: false,
    });
    expect(
      resolveHashToExploration(
        '#/floor/floor-01/apartment/apt-f01-a01/room/apt-f01-a01-living-salon',
        DEMO_BUILDING,
      ),
    ).toMatchObject({
      selection: roomSel,
      fellBackFromInvalidHash: false,
    });
  });

  it('clears child selections on parent change and back navigation', () => {
    const roomSel = selectRoom('floor-01', 'apt-f01-a01', 'apt-f01-a01-living-salon');
    const backToApt = navigateBack(roomSel);
    expect(backToApt).toEqual({
      level: 'apartment',
      floorId: 'floor-01',
      apartmentId: 'apt-f01-a01',
      roomId: null,
    });

    const backToFloor = navigateBack(backToApt);
    expect(backToFloor).toEqual({
      level: 'floor',
      floorId: 'floor-01',
      apartmentId: null,
      roomId: null,
    });

    const backToBuilding = navigateBack(backToFloor);
    expect(backToBuilding).toEqual(INITIAL_SELECTION);
    expect(navigateBack(INITIAL_SELECTION)).toEqual(INITIAL_SELECTION);

    // Selecting a different floor resets apartment and room IDs.
    expect(selectFloor('floor-02')).toEqual({
      level: 'floor',
      floorId: 'floor-02',
      apartmentId: null,
      roomId: null,
    });
  });

  it('treats empty or root hashes as valid building overview', () => {
    for (const hash of ['', '#', '#/', '#/building']) {
      const resolved = resolveHashToExploration(hash, DEMO_BUILDING);
      expect(resolved.selection).toEqual(INITIAL_SELECTION);
      expect(resolved.fellBackFromInvalidHash).toBe(false);
    }
  });

  it('safely falls back to Building overview on invalid routes or unknown IDs', () => {
    const badHashes = [
      '#/unknown',
      '#/floor',
      '#/floor/does-not-exist',
      '#/floor/floor-01/apartment/nonexistent-apt',
      '#/floor/floor-01/apartment/apt-f01-a01/room/nonexistent-room',
      '#/floor/floor-02/apartment/apt-f01-a01', // Apartment belongs to floor-01, not floor-02
      '#/floor/%E0%A4%A',
    ];

    for (const badHash of badHashes) {
      const resolved = resolveHashToExploration(badHash, DEMO_BUILDING);
      expect(resolved.selection).toEqual(INITIAL_SELECTION);
      expect(resolved.floor).toBeNull();
      expect(resolved.apartment).toBeNull();
      expect(resolved.room).toBeNull();
      expect(resolved.fellBackFromInvalidHash).toBe(true);
    }
  });
});
