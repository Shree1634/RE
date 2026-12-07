import { useMemo, useState } from 'react';
import {
  getImmersiveStageSizes,
  STANDARD_STAGE_SIZES,
} from '../../app/presentation-mode.ts';
import type { Apartment, Floor, PresentationMode } from '../../types/property.ts';
import type { HotspotItem } from '../hotspots/ImageHotspotOverlay.tsx';
import { InteractiveHotspotStage } from '../hotspots/InteractiveHotspotStage.tsx';
import { ExplorerLayout } from '../layout/ExplorerLayout.tsx';
import layoutStyles from '../layout/ExplorerLayout.module.css';

type ApartmentViewerProps = {
  floor: Floor;
  apartment: Apartment;
  debugMode: boolean;
  presentationMode?: PresentationMode;
  focusHeadingOnMount?: boolean;
  onSelectRoom: (roomId: string) => void;
  onBackToFloor: () => void;
  onCloseDebug?: () => void;
};

export function ApartmentViewer({
  floor,
  apartment,
  debugMode,
  presentationMode = 'standard',
  focusHeadingOnMount = false,
  onSelectRoom,
  onBackToFloor,
  onCloseDebug,
}: ApartmentViewerProps) {
  const isImmersive = presentationMode === 'immersive';
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);

  const badges = [
    floor.shortLabel,
    ...(apartment.layoutType ? [apartment.layoutType] : []),
    `${apartment.rooms.length} Sample Rooms`,
  ];

  const activeRoom = useMemo(
    () => apartment.rooms.find((room) => room.id === activeRoomId) ?? null,
    [activeRoomId, apartment.rooms],
  );

  const hotspotItems: HotspotItem[] = apartment.rooms.map((room) => ({
    id: room.id,
    hotspot: room.hotspot,
    subtitle:
      room.gallery.length > 0
        ? `${room.gallery.length} gallery ${room.gallery.length === 1 ? 'asset' : 'assets'}`
        : 'Gallery media pending',
  }));

  const hasRooms = apartment.rooms.length > 0;
  const stageSizes = isImmersive
    ? getImmersiveStageSizes(
        apartment.isometricAsset.width,
        apartment.isometricAsset.height,
      )
    : STANDARD_STAGE_SIZES;

  const roomList = (
    <ul className={layoutStyles.selectorList}>
      {apartment.rooms.map((room) => {
        const isHighlighted = activeRoomId === room.id;
        return (
          <li key={room.id}>
            <button
              type="button"
              className={`${layoutStyles.selectorButton} ${
                isHighlighted ? layoutStyles.selectorButtonHighlighted : ''
              }`}
              onMouseEnter={() => setActiveRoomId(room.id)}
              onMouseLeave={(event) => {
                if (
                  typeof document !== 'undefined' &&
                  document.activeElement !== event.currentTarget
                ) {
                  setActiveRoomId((prev) => (prev === room.id ? null : prev));
                }
              }}
              onFocus={() => setActiveRoomId(room.id)}
              onBlur={() =>
                setActiveRoomId((prev) => (prev === room.id ? null : prev))
              }
              onClick={() => onSelectRoom(room.id)}
            >
              <span className={layoutStyles.selectorLabelGroup}>
                <span className={layoutStyles.selectorTitle}>{room.name}</span>
                <span className={layoutStyles.selectorSubtitle}>
                  {room.gallery.length > 0
                    ? `${room.gallery.length} gallery ${room.gallery.length === 1 ? 'asset' : 'assets'}`
                    : 'Gallery media pending'}
                </span>
              </span>
              <span className={layoutStyles.selectorActionTag} aria-hidden="true">
                View →
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <ExplorerLayout
      eyebrow="Step 3 · Apartment Cutaway"
      title={apartment.label}
      description={
        hasRooms
          ? 'Select a highlighted room region on the apartment cutaway or pick a room from the accessible list.'
          : 'No rooms are configured for this apartment layout yet.'
      }
      focusHeadingOnMount={focusHeadingOnMount}
      presentationMode={presentationMode}
      stageAspectRatio={`${apartment.isometricAsset.width} / ${apartment.isometricAsset.height}`}
      stageMeta={
        activeRoom
          ? activeRoom.name
          : `${apartment.rooms.length} Sample Rooms`
      }
      badges={badges}
      browseTriggerLabel={
        hasRooms ? `Browse Rooms (${apartment.rooms.length})` : undefined
      }
      drawerTitle={`Rooms in ${apartment.label}`}
      drawerSubtitle={apartment.layoutType ?? 'Select an illustrative room zone.'}
      drawerContent={hasRooms ? roomList : undefined}
      immersiveDockControls={
        !hasRooms ? (
          <button
            type="button"
            className={layoutStyles.dockSecondaryButton}
            onClick={onBackToFloor}
          >
            ← Back to {floor.shortLabel}
          </button>
        ) : undefined
      }
      stage={
        <InteractiveHotspotStage
          key={apartment.id}
          asset={apartment.isometricAsset}
          items={hotspotItems}
          overlayAriaLabel={`${apartment.label} room hotspots`}
          activeId={activeRoomId}
          debugMode={debugMode}
          debugPlacement={isImmersive ? 'floating' : 'inline'}
          edgeToEdge={isImmersive}
          variant={isImmersive ? 'dark' : 'default'}
          sizes={stageSizes}
          showStatusBadge={apartment.isometricAsset.isPlaceholder || !isImmersive}
          hideCaption={isImmersive}
          onActiveChange={setActiveRoomId}
          onSelect={onSelectRoom}
          onCloseDebug={onCloseDebug}
        />
      }
    >
      <h2 className={layoutStyles.sectionHeading}>Rooms in {apartment.label}</h2>
      {hasRooms ? (
        <p className={layoutStyles.sectionHint}>
          Tap a highlighted room on the cutaway or choose from the list below.
        </p>
      ) : null}

      {!hasRooms ? (
        <div className={layoutStyles.emptyCard} role="status">
          <p className={layoutStyles.emptyTitle}>No rooms configured yet</p>
          <p className={layoutStyles.emptyMessage}>
            Add room entries for this apartment layout in the local data configuration.
          </p>
          <button
            type="button"
            className={`${layoutStyles.secondaryButton} ${layoutStyles.backAction}`}
            onClick={onBackToFloor}
          >
            ← Back to {floor.shortLabel}
          </button>
        </div>
      ) : (
        <>
          {roomList}

          <button
            type="button"
            className={`${layoutStyles.secondaryButton} ${layoutStyles.backAction}`}
            onClick={onBackToFloor}
          >
            ← Back to {floor.shortLabel}
          </button>
        </>
      )}
    </ExplorerLayout>
  );
}
