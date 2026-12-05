import type { Floor } from '../../types/property.ts';
import { ExplorerLayout } from '../layout/ExplorerLayout.tsx';
import layoutStyles from '../layout/ExplorerLayout.module.css';
import { ImageStage } from '../media/ImageStage.tsx';

type FloorViewerProps = {
  floor: Floor;
  focusHeadingOnMount?: boolean;
  onSelectApartment: (apartmentId: string) => void;
  onBackToBuilding: () => void;
};

export function FloorViewer({
  floor,
  focusHeadingOnMount = false,
  onSelectApartment,
  onBackToBuilding,
}: FloorViewerProps) {
  const badges = [
    floor.shortLabel,
    `${floor.apartments.length} Sample Units`,
    ...(floor.planTemplateId ? [`Shared Template: ${floor.planTemplateId}`] : []),
  ];

  return (
    <ExplorerLayout
      eyebrow="Level 02 · Floor Overview"
      title={floor.label}
      description="Inspect the floor plate and select a sample unit below. Clickable SVG hotspots over this isometric image will be added in Milestone 3."
      focusHeadingOnMount={focusHeadingOnMount}
      badges={badges}
      stage={
        <ImageStage
          asset={floor.overviewAsset}
          loadingMode="lazy"
          emptyState={
            floor.apartments.length === 0 && !floor.overviewAsset.src.trim()
              ? {
                  title: `${floor.shortLabel} schematic pending`,
                  message:
                    'No floor plate render or apartment units are configured for this level yet.',
                }
              : null
          }
        />
      }
    >
      <h2 className={layoutStyles.sectionHeading}>Units on {floor.shortLabel}</h2>
      <p className={layoutStyles.sectionHint}>
        Temporary M2 unit selector controls (SVG hotspot overlays follow in M3).
      </p>

      {floor.apartments.length === 0 ? (
        <div className={layoutStyles.emptyCard} role="status">
          <p className={layoutStyles.emptyTitle}>No apartments configured yet</p>
          <p className={layoutStyles.emptyMessage}>
            This floor demonstrates graceful empty-state navigation when supplied renders are pending.
          </p>
          <button
            type="button"
            className={layoutStyles.secondaryButton}
            onClick={onBackToBuilding}
          >
            ← Return to Building Overview
          </button>
        </div>
      ) : (
        <div className={layoutStyles.selectorList}>
          {floor.apartments.map((apartment) => (
            <button
              key={apartment.id}
              type="button"
              className={layoutStyles.selectorButton}
              onClick={() => onSelectApartment(apartment.id)}
            >
              <span className={layoutStyles.selectorLabelGroup}>
                <span className={layoutStyles.selectorTitle}>{apartment.label}</span>
                <span className={layoutStyles.selectorSubtitle}>
                  {apartment.layoutType ? `${apartment.layoutType} · ` : ''}
                  {apartment.rooms.length} sample rooms
                </span>
              </span>
              <span className={layoutStyles.selectorActionTag} aria-hidden="true">
                Inspect →
              </span>
            </button>
          ))}
        </div>
      )}
    </ExplorerLayout>
  );
}
