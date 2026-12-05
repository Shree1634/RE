import type { Apartment, Floor } from '../../types/property.ts';
import { ExplorerLayout } from '../layout/ExplorerLayout.tsx';
import layoutStyles from '../layout/ExplorerLayout.module.css';
import { ImageStage } from '../media/ImageStage.tsx';

type ApartmentViewerProps = {
  floor: Floor;
  apartment: Apartment;
  focusHeadingOnMount?: boolean;
  onSelectRoom: (roomId: string) => void;
  onBackToFloor: () => void;
};

export function ApartmentViewer({
  floor,
  apartment,
  focusHeadingOnMount = false,
  onSelectRoom,
  onBackToFloor,
}: ApartmentViewerProps) {
  const badges = [
    floor.shortLabel,
    ...(apartment.layoutType ? [apartment.layoutType] : []),
    `${apartment.rooms.length} Sample Rooms`,
  ];

  return (
    <ExplorerLayout
      eyebrow="Level 03 · Apartment Cutaway"
      title={apartment.label}
      description="Review the apartment cutaway frame and choose a room below. Room polygon hotspots aligned to this asset will be enabled in Milestone 3."
      focusHeadingOnMount={focusHeadingOnMount}
      badges={badges}
      stage={<ImageStage asset={apartment.isometricAsset} loadingMode="lazy" />}
    >
      <h2 className={layoutStyles.sectionHeading}>Rooms in {apartment.label}</h2>
      <p className={layoutStyles.sectionHint}>
        Temporary M2 room selector controls (SVG room overlays follow in M3).
      </p>

      {apartment.rooms.length === 0 ? (
        <div className={layoutStyles.emptyCard} role="status">
          <p className={layoutStyles.emptyTitle}>No rooms configured yet</p>
          <p className={layoutStyles.emptyMessage}>
            Add room entries for this apartment layout in the local data configuration.
          </p>
          <button
            type="button"
            className={layoutStyles.secondaryButton}
            onClick={onBackToFloor}
          >
            ← Back to {floor.shortLabel}
          </button>
        </div>
      ) : (
        <div className={layoutStyles.selectorList}>
          {apartment.rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              className={layoutStyles.selectorButton}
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
          ))}
        </div>
      )}
    </ExplorerLayout>
  );
}
