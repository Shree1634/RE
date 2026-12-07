import { useState } from 'react';
import {
  getImmersiveStageSizes,
  STANDARD_STAGE_SIZES,
} from '../../app/presentation-mode.ts';
import {
  createSvgViewBox,
  type Apartment,
  type ImageAsset,
  type PresentationMode,
  type Room,
} from '../../types/property.ts';
import { ExplorerLayout } from '../layout/ExplorerLayout.tsx';
import layoutStyles from '../layout/ExplorerLayout.module.css';
import { ImageStage } from '../media/ImageStage.tsx';
import styles from './RoomGallery.module.css';

type RoomGalleryProps = {
  apartment: Apartment;
  room: Room;
  debugMode?: boolean;
  presentationMode?: PresentationMode;
  focusHeadingOnMount?: boolean;
  onBackToApartment: () => void;
};

export function RoomGallery({
  apartment,
  room,
  debugMode = false,
  presentationMode = 'standard',
  focusHeadingOnMount = false,
  onBackToApartment,
}: RoomGalleryProps) {
  const isImmersive = presentationMode === 'immersive';
  const [selectedIndex, setSelectedIndex] = useState(0);
  const safeIndex =
    selectedIndex >= 0 && selectedIndex < room.gallery.length ? selectedIndex : 0;
  const activeAsset = room.gallery[safeIndex] ?? null;

  const fallbackEmptyAsset: ImageAsset = {
    id: `${room.id}-empty-placeholder`,
    src: '',
    alt: `${room.name} gallery placeholder`,
    width: 1600,
    height: 1000,
    svgViewBox: createSvgViewBox(1600, 1000),
    role: 'room-gallery',
    isPlaceholder: true,
  };

  const stageAsset = activeAsset ?? fallbackEmptyAsset;
  const stageSizes = isImmersive
    ? getImmersiveStageSizes(stageAsset.width, stageAsset.height)
    : STANDARD_STAGE_SIZES;

  const handleStep = (delta: number) => {
    if (room.gallery.length <= 1) {
      return;
    }
    setSelectedIndex(
      (safeIndex + delta + room.gallery.length) % room.gallery.length,
    );
  };

  const stageMeta =
    room.gallery.length > 0
      ? `Frame ${safeIndex + 1} of ${room.gallery.length}${
          activeAsset?.isPlaceholder ? ' · Demo Placeholder' : ''
        }`
      : 'Gallery pending';

  const stageNotice =
    activeAsset?.kind === 'panorama' ? (
      <p className={layoutStyles.dockPillNotice} role="note">
        360° equirectangular panorama asset detected (interactive panorama viewer deferred per ADR-007).
      </p>
    ) : null;

  const immersiveDockControls =
    room.gallery.length === 0 ? (
      <button
        type="button"
        className={layoutStyles.dockSecondaryButton}
        onClick={onBackToApartment}
      >
        ← Back to {apartment.label}
      </button>
    ) : room.gallery.length > 1 ? (
      <>
        <p className="sr-only" aria-live="polite">
          Showing frame {safeIndex + 1} of {room.gallery.length}: {activeAsset?.alt}
        </p>
        <button
          type="button"
          className={layoutStyles.dockSecondaryButton}
          aria-label="Previous gallery frame"
          onClick={() => handleStep(-1)}
        >
          ← Prev
        </button>

        <div className={styles.immersiveFramesScroll}>
          {room.gallery.map((asset, index) => {
            const isSelected = index === safeIndex;
            return (
              <button
                key={asset.id}
                type="button"
                aria-pressed={isSelected}
                className={`${layoutStyles.dockSecondaryButton} ${styles.immersiveFramePill} ${
                  isSelected ? layoutStyles.dockSecondaryButtonSelected : ''
                }`}
                onClick={() => setSelectedIndex(index)}
              >
                <span>Frame {index + 1}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className={layoutStyles.dockSecondaryButton}
          aria-label="Next gallery frame"
          onClick={() => handleStep(1)}
        >
          Next →
        </button>
      </>
    ) : (
      <span className={styles.singleFrameBadge}>
        Frame 1 of 1 · {activeAsset?.isPlaceholder ? 'Placeholder' : 'Still Image'}
      </span>
    );

  return (
    <ExplorerLayout
      eyebrow="Step 4 · Room Gallery"
      title={room.name}
      description={
        room.summary ??
        'Room gallery placeholder view. Supplied interior stills replace these placeholders via local data.'
      }
      focusHeadingOnMount={focusHeadingOnMount}
      presentationMode={presentationMode}
      stageAspectRatio={`${stageAsset.width} / ${stageAsset.height}`}
      stageMeta={stageMeta}
      badges={[
        apartment.label,
        `${room.gallery.length} ${room.gallery.length === 1 ? 'Asset' : 'Assets'}`,
      ]}
      stageNotice={stageNotice}
      immersiveDockControls={immersiveDockControls}
      stage={
        activeAsset ? (
          <ImageStage
            key={activeAsset.id}
            asset={activeAsset}
            loadingMode="eager"
            fetchPriority="high"
            edgeToEdge={isImmersive}
            variant={isImmersive ? 'dark' : 'default'}
            sizes={stageSizes}
            showStatusBadge={activeAsset.isPlaceholder || !isImmersive}
            hideCaption={isImmersive}
            debugMode={debugMode}
          />
        ) : (
          <ImageStage
            asset={fallbackEmptyAsset}
            edgeToEdge={isImmersive}
            variant={isImmersive ? 'dark' : 'default'}
            debugMode={debugMode}
            showStatusBadge={false}
            hideCaption={isImmersive}
            showMetadataNote={false}
            emptyState={{
              title: `No gallery media for ${room.name} yet`,
              message:
                'Supply room still images (or an equirectangular panorama) in local property data to populate this gallery.',
            }}
          />
        )
      }
    >
      {activeAsset?.kind === 'panorama' ? (
        <div className={styles.panoramaNotice} role="note">
          360° equirectangular panorama asset detected (interactive panorama viewer deferred per ADR-007).
        </div>
      ) : null}

      <h2 className={layoutStyles.sectionHeading}>Gallery Frames</h2>

      {room.gallery.length === 0 ? (
        <div className={layoutStyles.emptyCard} role="status">
          <p className={layoutStyles.emptyTitle}>Gallery media pending</p>
          <p className={layoutStyles.emptyMessage}>
            Ordinary photos and optional 360° panoramas will appear here once supplied.
          </p>
          <button
            type="button"
            className={layoutStyles.secondaryButton}
            onClick={onBackToApartment}
          >
            ← Back to {apartment.label}
          </button>
        </div>
      ) : (
        <div className={styles.galleryControls}>
          {room.gallery.length > 1 ? (
            <>
              <p className="sr-only" aria-live="polite">
                Showing frame {safeIndex + 1} of {room.gallery.length}: {activeAsset?.alt}
              </p>
              <div
                className={styles.actionGroup}
                role="group"
                aria-label="Gallery frame stepping"
              >
                <button
                  type="button"
                  className={layoutStyles.secondaryButton}
                  aria-label="Previous gallery frame"
                  onClick={() => handleStep(-1)}
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  className={layoutStyles.secondaryButton}
                  aria-label="Next gallery frame"
                  onClick={() => handleStep(1)}
                >
                  Next →
                </button>
              </div>
            </>
          ) : null}

          <ul className={layoutStyles.selectorList}>
            {room.gallery.map((asset, index) => {
              const isSelected = index === safeIndex;
              return (
                <li key={asset.id}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    className={`${layoutStyles.selectorButton} ${
                      isSelected ? layoutStyles.selectorButtonSelected : ''
                    }`}
                    onClick={() => setSelectedIndex(index)}
                  >
                    <span className={layoutStyles.selectorLabelGroup}>
                      <span className={layoutStyles.selectorTitle}>
                        Frame {index + 1} · {asset.kind === 'panorama' ? '360° Panorama' : 'Still Image'}
                      </span>
                      <span className={layoutStyles.selectorSubtitle}>{asset.alt}</span>
                    </span>
                    <span className={layoutStyles.selectorActionTag} aria-hidden="true">
                      {isSelected ? 'Selected' : 'View'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className={styles.actionGroup}>
            <button
              type="button"
              className={layoutStyles.secondaryButton}
              onClick={onBackToApartment}
            >
              ← Back to {apartment.label}
            </button>
          </div>
        </div>
      )}
    </ExplorerLayout>
  );
}
