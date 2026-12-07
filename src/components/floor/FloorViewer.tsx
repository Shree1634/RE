import { useMemo, useState } from 'react';
import {
  getImmersiveStageSizes,
  STANDARD_STAGE_SIZES,
} from '../../app/presentation-mode.ts';
import type { Floor, PresentationMode } from '../../types/property.ts';
import type { HotspotItem } from '../hotspots/ImageHotspotOverlay.tsx';
import { InteractiveHotspotStage } from '../hotspots/InteractiveHotspotStage.tsx';
import { ExplorerLayout } from '../layout/ExplorerLayout.tsx';
import layoutStyles from '../layout/ExplorerLayout.module.css';

type FloorViewerProps = {
  floor: Floor;
  debugMode: boolean;
  presentationMode?: PresentationMode;
  focusHeadingOnMount?: boolean;
  onSelectApartment: (apartmentId: string) => void;
  onBackToBuilding: () => void;
  onCloseDebug?: () => void;
};

export function FloorViewer({
  floor,
  debugMode,
  presentationMode = 'standard',
  focusHeadingOnMount = false,
  onSelectApartment,
  onBackToBuilding,
  onCloseDebug,
}: FloorViewerProps) {
  const isImmersive = presentationMode === 'immersive';
  const [activeApartmentId, setActiveApartmentId] = useState<string | null>(null);

  const badges = [
    floor.shortLabel,
    `${floor.apartments.length} Sample Units`,
    ...(floor.planTemplateId ? [`Shared Template: ${floor.planTemplateId}`] : []),
  ];

  const activeApartment = useMemo(
    () => floor.apartments.find((apartment) => apartment.id === activeApartmentId) ?? null,
    [activeApartmentId, floor.apartments],
  );

  const hotspotItems: HotspotItem[] = floor.apartments.map((apartment) => ({
    id: apartment.id,
    hotspot: apartment.hotspot,
    subtitle: apartment.layoutType
      ? `${apartment.layoutType} · ${apartment.rooms.length} sample rooms`
      : `${apartment.rooms.length} sample rooms`,
  }));

  const hasUnits = floor.apartments.length > 0;
  const stageSizes = isImmersive
    ? getImmersiveStageSizes(floor.overviewAsset.width, floor.overviewAsset.height)
    : STANDARD_STAGE_SIZES;

  const unitList = (
    <ul className={layoutStyles.selectorList}>
      {floor.apartments.map((apartment) => {
        const isHighlighted = activeApartmentId === apartment.id;
        return (
          <li key={apartment.id}>
            <button
              type="button"
              className={`${layoutStyles.selectorButton} ${
                isHighlighted ? layoutStyles.selectorButtonHighlighted : ''
              }`}
              onMouseEnter={() => setActiveApartmentId(apartment.id)}
              onMouseLeave={(event) => {
                if (
                  typeof document !== 'undefined' &&
                  document.activeElement !== event.currentTarget
                ) {
                  setActiveApartmentId((prev) =>
                    prev === apartment.id ? null : prev,
                  );
                }
              }}
              onFocus={() => setActiveApartmentId(apartment.id)}
              onBlur={() =>
                setActiveApartmentId((prev) =>
                  prev === apartment.id ? null : prev,
                )
              }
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
          </li>
        );
      })}
    </ul>
  );

  return (
    <ExplorerLayout
      eyebrow="Step 2 · Floor Overview"
      title={floor.label}
      description={
        hasUnits
          ? 'Select a highlighted apartment hotspot on the floor overview or choose a unit from the accessible list.'
          : 'No floor plate render or apartments are configured for this demo floor yet.'
      }
      focusHeadingOnMount={focusHeadingOnMount}
      presentationMode={presentationMode}
      stageAspectRatio={`${floor.overviewAsset.width} / ${floor.overviewAsset.height}`}
      stageMeta={
        activeApartment
          ? activeApartment.label
          : hasUnits
            ? `${floor.apartments.length} Sample Units`
            : 'Schematic pending'
      }
      badges={badges}
      browseTriggerLabel={
        hasUnits ? `Browse Units (${floor.apartments.length})` : undefined
      }
      drawerTitle={`Units on ${floor.shortLabel}`}
      drawerSubtitle={
        floor.planTemplateId
          ? `Shared Template: ${floor.planTemplateId}`
          : 'Select an illustrative unit plate.'
      }
      drawerContent={hasUnits ? unitList : undefined}
      stageNotice={
        !hasUnits ? (
          <p className={layoutStyles.dockPillNotice} role="status">
            No apartments configured yet
          </p>
        ) : undefined
      }
      immersiveDockControls={
        !hasUnits ? (
          <button
            type="button"
            className={layoutStyles.dockSecondaryButton}
            onClick={onBackToBuilding}
          >
            ← Return to Building Overview
          </button>
        ) : undefined
      }
      stage={
        <InteractiveHotspotStage
          key={floor.id}
          asset={floor.overviewAsset}
          items={hotspotItems}
          overlayAriaLabel={`${floor.label} apartment hotspots`}
          activeId={activeApartmentId}
          debugMode={debugMode}
          debugPlacement={isImmersive ? 'floating' : 'inline'}
          edgeToEdge={isImmersive}
          variant={isImmersive ? 'dark' : 'default'}
          sizes={stageSizes}
          showStatusBadge={floor.overviewAsset.isPlaceholder || !isImmersive}
          hideCaption={isImmersive}
          onActiveChange={setActiveApartmentId}
          onSelect={onSelectApartment}
          onCloseDebug={onCloseDebug}
          emptyState={
            !hasUnits && !floor.overviewAsset.src.trim()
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
      {hasUnits ? (
        <p className={layoutStyles.sectionHint}>
          Tap a highlighted zone on the floor plate or choose a unit from the list below.
        </p>
      ) : null}

      {!hasUnits ? (
        <div className={layoutStyles.emptyCard} role="status">
          <p className={layoutStyles.emptyTitle}>No apartments configured yet</p>
          <p className={layoutStyles.emptyMessage}>
            This floor demonstrates graceful empty-state navigation when supplied renders are pending.
          </p>
          <button
            type="button"
            className={`${layoutStyles.secondaryButton} ${layoutStyles.backAction}`}
            onClick={onBackToBuilding}
          >
            ← Return to Building Overview
          </button>
        </div>
      ) : (
        <>
          {unitList}

          <button
            type="button"
            className={`${layoutStyles.secondaryButton} ${layoutStyles.backAction}`}
            onClick={onBackToBuilding}
          >
            ← Return to Building Overview
          </button>
        </>
      )}
    </ExplorerLayout>
  );
}
