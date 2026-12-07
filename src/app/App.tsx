import { useCallback, useEffect, useRef, useState } from 'react';
import { DEMO_BUILDING } from '../data/demo-property.ts';
import { DEFAULT_PRESENTATION_MODE } from './presentation-mode.ts';
import {
  INITIAL_SELECTION,
  navigateBack,
  resolveHashToExploration,
  resolveSelectionToExploration,
  selectApartment,
  selectFloor,
  selectRoom,
  serializeSelectionToHash,
} from './exploration-state.ts';
import type {
  Building,
  BuildingStage,
  ExplorationLevel,
  ExplorationSelection,
  PresentationMode,
} from '../types/property.ts';
import {
  HOTSPOT_DEBUG_BUILD_ENABLED,
  resolveInitialDebugMode,
} from './debug-config.ts';
import { AppShell } from '../components/layout/AppShell.tsx';
import { Breadcrumbs } from '../components/navigation/Breadcrumbs.tsx';
import { BuildingOverview } from '../components/building/BuildingOverview.tsx';
import { FloorViewer } from '../components/floor/FloorViewer.tsx';
import { ApartmentViewer } from '../components/apartment/ApartmentViewer.tsx';
import { RoomGallery } from '../components/gallery/RoomGallery.tsx';
import styles from './App.module.css';

type AppProps = {
  building?: Building;
};

type NavDirection = 'none' | 'forward' | 'back';

const LEVEL_DEPTH: Record<ExplorationLevel, number> = {
  building: 0,
  floor: 1,
  apartment: 2,
  room: 3,
};

function getNavDirection(
  from: ExplorationLevel,
  to: ExplorationLevel,
): NavDirection {
  const diff = LEVEL_DEPTH[to] - LEVEL_DEPTH[from];
  if (diff > 0) {
    return 'forward';
  }
  if (diff < 0) {
    return 'back';
  }
  return 'forward';
}

function getShortUnitLabel(label: string): string {
  const unitMatch = label.match(/Unit\s+\d+/i);
  if (unitMatch) {
    return unitMatch[0];
  }
  return label.replace(/\s*\([^)]*\)$/, '').trim() || 'Apartment';
}

export function App({ building = DEMO_BUILDING }: AppProps) {
  const [selection, setSelection] = useState<ExplorationSelection>(() => {
    if (typeof window === 'undefined') {
      return INITIAL_SELECTION;
    }
    return resolveHashToExploration(window.location.hash, building).selection;
  });

  const [presentationMode, setPresentationMode] = useState<PresentationMode>(
    DEFAULT_PRESENTATION_MODE,
  );
  const [buildingStage, setBuildingStage] = useState<BuildingStage>('entrance');
  const [failedVideoSrc, setFailedVideoSrc] = useState<string | null>(null);

  const debugToolsAvailable = HOTSPOT_DEBUG_BUILD_ENABLED;

  const [debugMode, setDebugMode] = useState<boolean>(() => {
    if (!HOTSPOT_DEBUG_BUILD_ENABLED || typeof window === 'undefined') {
      return false;
    }
    return resolveInitialDebugMode(window.location.search);
  });

  const activeDebugMode = HOTSPOT_DEBUG_BUILD_ENABLED && debugMode;

  const [navDirection, setNavDirection] = useState<NavDirection>('none');

  const selectionRef = useRef(selection);
  useEffect(() => {
    selectionRef.current = selection;
  }, [selection]);

  const buildingStageRef = useRef(buildingStage);
  useEffect(() => {
    buildingStageRef.current = buildingStage;
  }, [buildingStage]);

  // Avoid yanking keyboard focus on initial page load; move focus only after interactive route switches.
  const hasNavigatedRef = useRef(false);
  const [focusShiftCount, setFocusShiftCount] = useState(0);

  const commitNavigation = useCallback((nextSelection: ExplorationSelection) => {
    const nextHash = serializeSelectionToHash(nextSelection);
    const prevSelection = selectionRef.current;
    const currentHash = serializeSelectionToHash(prevSelection);

    if (nextHash !== currentHash) {
      hasNavigatedRef.current = true;
      if (prevSelection.level !== 'building' && nextSelection.level === 'building') {
        setBuildingStage('selector');
      } else if (
        prevSelection.level === 'building' &&
        nextSelection.level !== 'building' &&
        buildingStageRef.current === 'video'
      ) {
        setBuildingStage('selector');
      }
      setNavDirection(getNavDirection(prevSelection.level, nextSelection.level));
      setFocusShiftCount((count) => count + 1);
      selectionRef.current = nextSelection;
      setSelection(nextSelection);

      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        if (window.location.hash !== nextHash) {
          window.location.hash = nextHash;
        }
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    // Normalize root/invalid initial hashes to #/building so history.back() returns deterministically.
    const initialResolved = resolveHashToExploration(window.location.hash, building);
    if (
      initialResolved.fellBackFromInvalidHash ||
      (initialResolved.selection.level === 'building' &&
        window.location.hash !== '#/building')
    ) {
      window.history.replaceState(null, '', serializeSelectionToHash(INITIAL_SELECTION));
    }

    const handleHashChange = () => {
      const resolved = resolveHashToExploration(window.location.hash, building);
      const resolvedHash = serializeSelectionToHash(resolved.selection);
      const prevSelection = selectionRef.current;
      const currentHash = serializeSelectionToHash(prevSelection);

      if (resolved.fellBackFromInvalidHash) {
        window.history.replaceState(null, '', serializeSelectionToHash(INITIAL_SELECTION));
      }

      if (resolvedHash !== currentHash) {
        hasNavigatedRef.current = true;
        if (
          prevSelection.level !== 'building' &&
          resolved.selection.level === 'building'
        ) {
          setBuildingStage('selector');
        } else if (
          prevSelection.level === 'building' &&
          resolved.selection.level !== 'building' &&
          buildingStageRef.current === 'video'
        ) {
          setBuildingStage('selector');
        }
        setNavDirection(
          getNavDirection(prevSelection.level, resolved.selection.level),
        );
        setFocusShiftCount((count) => count + 1);
        selectionRef.current = resolved.selection;
        setSelection(resolved.selection);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [building]);

  const resolved = resolveSelectionToExploration(selection, building);
  const shouldFocusHeading = hasNavigatedRef.current && focusShiftCount > 0;
  const viewKey = serializeSelectionToHash(resolved.selection);

  const handleTogglePresentationMode = useCallback(() => {
    setPresentationMode((prev) =>
      prev === 'immersive' ? 'standard' : 'immersive',
    );
  }, []);

  const handleCloseDebug = debugToolsAvailable
    ? () => setDebugMode(false)
    : undefined;

  const immersiveBackAction = (() => {
    if (resolved.selection.level === 'floor') {
      return {
        label: 'Back to Building',
        ariaLabel: `Back to Building — ${building.name}`,
        onBack: () => commitNavigation(INITIAL_SELECTION),
      };
    }
    if (resolved.selection.level === 'apartment' && resolved.floor) {
      return {
        label: `Back to ${resolved.floor.shortLabel}`,
        ariaLabel: `Back to ${resolved.floor.shortLabel}`,
        onBack: () => commitNavigation(selectFloor(resolved.floor!.id)),
      };
    }
    if (
      resolved.selection.level === 'room' &&
      resolved.floor &&
      resolved.apartment
    ) {
      const shortUnit = getShortUnitLabel(resolved.apartment.label);
      return {
        label: `Back to ${shortUnit}`,
        ariaLabel: `Back to ${shortUnit} — ${resolved.apartment.label}`,
        onBack: () =>
          commitNavigation(
            selectApartment(resolved.floor!.id, resolved.apartment!.id),
          ),
      };
    }
    return undefined;
  })();

  return (
    <AppShell
      buildingName={building.name}
      demoNotice={building.demoNotice}
      debugMode={activeDebugMode}
      presentationMode={presentationMode}
      backAction={immersiveBackAction}
      onTogglePresentationMode={handleTogglePresentationMode}
      onToggleDebug={
        debugToolsAvailable ? () => setDebugMode((prev) => !prev) : undefined
      }
      onGoHome={() => commitNavigation(INITIAL_SELECTION)}
      navigationBar={
        presentationMode === 'standard' &&
        resolved.selection.level !== 'building' ? (
          <Breadcrumbs
            building={building}
            level={resolved.selection.level}
            floor={resolved.floor}
            apartment={resolved.apartment}
            room={resolved.room}
            onNavigate={commitNavigation}
            onBack={() => commitNavigation(navigateBack(resolved.selection))}
          />
        ) : undefined
      }
    >
      <div
        key={viewKey}
        className={styles.viewTransition}
        data-nav-direction={navDirection}
      >
        {resolved.selection.level === 'building' ? (
          <BuildingOverview
            building={building}
            stage={buildingStage}
            failedVideoSrc={failedVideoSrc}
            debugMode={activeDebugMode}
            presentationMode={presentationMode}
            focusHeadingOnMount={shouldFocusHeading}
            onStageChange={setBuildingStage}
            onVideoFailed={setFailedVideoSrc}
            onCloseDebug={handleCloseDebug}
            onSelectFloor={(floorId) => commitNavigation(selectFloor(floorId))}
          />
        ) : null}

        {resolved.selection.level === 'floor' && resolved.floor ? (
          <FloorViewer
            floor={resolved.floor}
            debugMode={activeDebugMode}
            presentationMode={presentationMode}
            focusHeadingOnMount={shouldFocusHeading}
            onSelectApartment={(apartmentId) =>
              commitNavigation(selectApartment(resolved.floor!.id, apartmentId))
            }
            onBackToBuilding={() => commitNavigation(INITIAL_SELECTION)}
            onCloseDebug={handleCloseDebug}
          />
        ) : null}

        {resolved.selection.level === 'apartment' &&
        resolved.floor &&
        resolved.apartment ? (
          <ApartmentViewer
            floor={resolved.floor}
            apartment={resolved.apartment}
            debugMode={activeDebugMode}
            presentationMode={presentationMode}
            focusHeadingOnMount={shouldFocusHeading}
            onSelectRoom={(roomId) =>
              commitNavigation(
                selectRoom(resolved.floor!.id, resolved.apartment!.id, roomId),
              )
            }
            onBackToFloor={() => commitNavigation(selectFloor(resolved.floor!.id))}
            onCloseDebug={handleCloseDebug}
          />
        ) : null}

        {resolved.selection.level === 'room' &&
        resolved.floor &&
        resolved.apartment &&
        resolved.room ? (
          <RoomGallery
            key={resolved.room.id}
            apartment={resolved.apartment}
            room={resolved.room}
            debugMode={activeDebugMode}
            presentationMode={presentationMode}
            focusHeadingOnMount={shouldFocusHeading}
            onBackToApartment={() =>
              commitNavigation(
                selectApartment(resolved.floor!.id, resolved.apartment!.id),
              )
            }
          />
        ) : null}
      </div>
    </AppShell>
  );
}
