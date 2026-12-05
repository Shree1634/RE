import { useEffect, useRef, useState } from 'react';
import type { Building } from '../../types/property.ts';
import { ExplorerLayout } from '../layout/ExplorerLayout.tsx';
import layoutStyles from '../layout/ExplorerLayout.module.css';
import { ImageStage } from '../media/ImageStage.tsx';
import styles from './BuildingOverview.module.css';

type BuildingOverviewProps = {
  building: Building;
  focusHeadingOnMount?: boolean;
  onSelectFloor: (floorId: string) => void;
};

export function BuildingOverview({
  building,
  focusHeadingOnMount = false,
  onSelectFloor,
}: BuildingOverviewProps) {
  const heroHeadingRef = useRef<HTMLHeadingElement>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    if (focusHeadingOnMount) {
      heroHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [focusHeadingOnMount]);

  const hasIntroVideoSrc = Boolean(
    building.introVideo && building.introVideo.src.trim().length > 0 && !videoFailed,
  );
  const introMediaAsset =
    building.introVideo && !hasIntroVideoSrc
      ? building.introVideo.poster
      : building.heroAsset;

  const handleExploreFloorsClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const explorerHeading = document.getElementById('building-explorer-heading');
    const explorerSection = document.getElementById('building-explorer');
    explorerSection?.scrollIntoView();
    explorerHeading?.focus({ preventScroll: true });
  };

  return (
    <div>
      <section
        className={styles.heroBand}
        aria-labelledby="building-hero-title"
      >
        <div className={styles.heroInner}>
          <div className={styles.heroMedia}>
            {hasIntroVideoSrc && building.introVideo ? (
              <div
                className={styles.videoFrame}
                style={{
                  aspectRatio: `${building.introVideo.poster.width} / ${building.introVideo.poster.height}`,
                }}
              >
                <video
                  className={styles.videoElement}
                  controls
                  muted
                  playsInline
                  preload={building.introVideo.poster.src.trim() ? 'none' : 'metadata'}
                  poster={
                    building.introVideo.poster.src.trim()
                      ? building.introVideo.poster.src
                      : undefined
                  }
                  width={building.introVideo.poster.width}
                  height={building.introVideo.poster.height}
                  aria-label={building.introVideo.alt}
                  onError={() => setVideoFailed(true)}
                >
                  <source
                    src={building.introVideo.src}
                    type={building.introVideo.mimeType ?? 'video/mp4'}
                    onError={() => setVideoFailed(true)}
                  />
                </video>
              </div>
            ) : (
              <ImageStage
                asset={introMediaAsset}
                loadingMode="eager"
                fetchPriority="high"
                variant="dark"
                showMetadataNote={false}
              />
            )}

            {building.introVideo && !hasIntroVideoSrc ? (
              <p className={styles.videoCaptionNote}>
                Optional intro clip pending — displaying static deterministic hero poster.
              </p>
            ) : null}
          </div>

          <div className={styles.heroContent}>
            <p className={styles.heroEyebrow}>
              Fictional Concept · Architectural Walkthrough POC
            </p>
            <h1
              id="building-hero-title"
              ref={heroHeadingRef}
              tabIndex={-1}
              className={styles.heroTitle}
            >
              {building.name}
            </h1>
            <p className={styles.heroSubtitle}>{building.subtitle}</p>
            <p className={styles.heroSummary}>{building.summary}</p>
            <div className={styles.heroActions}>
              <a
                className={styles.heroCta}
                href="#building-explorer"
                onClick={handleExploreFloorsClick}
              >
                Explore Floors
              </a>
            </div>
          </div>
        </div>
      </section>

      <ExplorerLayout
        id="building-explorer"
        headingId="building-explorer-heading"
        eyebrow="Step 1 · Building Overview"
        title="Select a Floor"
        headingLevel="h2"
        description="Choose a level below to open its floor overview. All figures, names, and placeholder graphics are fictional demonstration data."
        badges={[`${building.floors.length} Demo Floors`, 'Image-Led POC']}
        stage={
          <ImageStage
            asset={building.overviewAsset}
            loadingMode="lazy"
            fetchPriority="auto"
          />
        }
      >
        <h3 className={layoutStyles.sectionHeading}>Available Demo Levels</h3>
        <p className={layoutStyles.sectionHint}>
          Floor plans are not implied until supplied floor imagery is loaded.
        </p>

        {building.floors.length === 0 ? (
          <div className={layoutStyles.emptyCard} role="status">
            <p className={layoutStyles.emptyTitle}>No floors configured</p>
            <p className={layoutStyles.emptyMessage}>
              Add floor entries in the local property data file to begin exploration.
            </p>
          </div>
        ) : (
          <div className={layoutStyles.selectorList}>
            {building.floors.map((floor) => {
              const unitText =
                floor.apartments.length > 0
                  ? `${floor.apartments.length} sample units`
                  : 'Schematic pending (empty state)';
              const templateTag = floor.planTemplateId ? ' · Typical plate' : '';

              return (
                <button
                  key={floor.id}
                  type="button"
                  className={layoutStyles.selectorButton}
                  onClick={() => onSelectFloor(floor.id)}
                >
                  <span className={layoutStyles.selectorLabelGroup}>
                    <span className={layoutStyles.selectorTitle}>{floor.label}</span>
                    <span className={layoutStyles.selectorSubtitle}>
                      {unitText}
                      {templateTag}
                    </span>
                  </span>
                  <span className={layoutStyles.selectorActionTag} aria-hidden="true">
                    Open →
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </ExplorerLayout>
    </div>
  );
}
