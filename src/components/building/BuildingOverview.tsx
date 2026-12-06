import { useEffect, useMemo, useRef, useState } from 'react';
import type { Building } from '../../types/property.ts';
import type { HotspotItem } from '../hotspots/ImageHotspotOverlay.tsx';
import { InteractiveHotspotStage } from '../hotspots/InteractiveHotspotStage.tsx';
import { ImageStage } from '../media/ImageStage.tsx';
import layoutStyles from '../layout/ExplorerLayout.module.css';
import { useScrollScrubVideo } from './useScrollScrubVideo.ts';
import styles from './BuildingOverview.module.css';

type BuildingOverviewProps = {
  building: Building;
  debugMode: boolean;
  focusHeadingOnMount?: boolean;
  initialStage?: 'intro' | 'stage-two';
  onSelectFloor: (floorId: string) => void;
};

export function BuildingOverview({
  building,
  debugMode,
  focusHeadingOnMount = false,
  initialStage = 'intro',
  onSelectFloor,
}: BuildingOverviewProps) {
  const desktopRunwayRef = useRef<HTMLDivElement>(null);
  const desktopStickyRef = useRef<HTMLDivElement>(null);
  const mobileRunwayRef = useRef<HTMLDivElement>(null);
  const mobileStickyRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageHeadingRef = useRef<HTMLHeadingElement>(null);

  const [activeFloorId, setActiveFloorId] = useState<string | null>(null);
  const [heroView, setHeroView] = useState<'overview' | 'entrance'>('overview');

  const introVideo = building.introVideo;
  const hasIntroVideoSrc = Boolean(introVideo && introVideo.src.trim().length > 0);

  const {
    shouldUseVideo,
    prefersReducedMotion,
    videoReady,
    videoFailed,
    videoSlowLoad,
    isStageTwo,
    progress,
    handleVideoLoadedMetadata,
    handleVideoLoadedData,
    handleVideoSeeked,
    handleVideoError,
    handleSkipIntro,
  } = useScrollScrubVideo({
    desktopRunwayRef,
    desktopStickyRef,
    mobileRunwayRef,
    mobileStickyRef,
    videoRef,
    hasVideoSrc: hasIntroVideoSrc,
    initialStage,
  });

  useEffect(() => {
    if (focusHeadingOnMount) {
      stageHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [focusHeadingOnMount]);

  const floorsTopDown = useMemo(
    () => [...building.floors].reverse(),
    [building.floors],
  );

  const floorHotspotItems: HotspotItem[] = useMemo(() => {
    if (!isStageTwo) {
      return [];
    }
    return floorsTopDown.flatMap((floor) => {
      if (!floor.hotspot) {
        return [];
      }
      const unitText =
        floor.apartments.length > 0
          ? `${floor.apartments.length} sample units`
          : 'Schematic pending';
      return [
        {
          id: floor.id,
          hotspot: floor.hotspot,
          subtitle: unitText,
        },
      ];
    });
  }, [floorsTopDown, isStageTwo]);

  const handleSkipClick = () => {
    handleSkipIntro();
    window.requestAnimationFrame(() => {
      stageHeadingRef.current?.focus({ preventScroll: true });
    });
  };

  const posterAsset = introVideo?.poster ?? building.entranceAsset ?? building.heroAsset;
  const staticStageAsset =
    prefersReducedMotion && heroView === 'entrance' && building.entranceAsset
      ? building.entranceAsset
      : building.overviewAsset;
  const isShowingInteractiveAerial =
    isStageTwo && staticStageAsset.id === building.overviewAsset.id;

  const progressPercent = Math.round(progress * 100);

  const introLayers = (
    <>
      {!isStageTwo ? (
        <div className={styles.posterUnderlay} aria-hidden="true">
          <ImageStage
            asset={posterAsset}
            loadingMode="eager"
            fetchPriority="high"
            progressiveHeroReveal
            variant="dark"
            showStatusBadge={false}
            hideCaption
            showMetadataNote={false}
          />
        </div>
      ) : null}

      {shouldUseVideo && introVideo ? (
        <video
          ref={videoRef}
          className={`${styles.scrubVideo} ${
            isStageTwo ? styles.scrubVideoHidden : styles.scrubVideoVisible
          }`}
          muted
          playsInline
          preload="auto"
          width={introVideo.width ?? 1920}
          height={introVideo.height ?? 1080}
          poster={posterAsset.src}
          tabIndex={-1}
          aria-hidden="true"
          onLoadedMetadata={handleVideoLoadedMetadata}
          onLoadedData={handleVideoLoadedData}
          onSeeked={handleVideoSeeked}
          onError={handleVideoError}
        >
          <source
            src={introVideo.src}
            type={introVideo.mimeType ?? 'video/mp4'}
            onError={handleVideoError}
          />
        </video>
      ) : null}
    </>
  );

  return (
    <section
      className={`${styles.pageRoot} ${
        !shouldUseVideo ? styles.runwayCollapsed : ''
      }`}
      aria-label={
        isStageTwo ? 'Interactive Building Exploration' : 'Architectural Introduction'
      }
    >
      <p className="sr-only" aria-live="polite">
        {isStageTwo
          ? 'Building aerial active. Five residential floors ready for selection.'
          : 'Architectural arrival sequence paused until scrolled.'}
      </p>

      <div ref={desktopRunwayRef} className={styles.desktopRunway}>
        <div ref={desktopStickyRef} className={styles.workspaceGrid}>
          <div ref={mobileRunwayRef} className={styles.runwayTrack}>
            <div ref={mobileStickyRef} className={styles.stickyStage}>
              <div
                className={styles.stageFrameWrap}
                role={!isStageTwo && introVideo ? 'img' : undefined}
                aria-label={!isStageTwo && introVideo ? introVideo.alt : undefined}
              >
                <div aria-hidden={!isStageTwo && Boolean(introVideo)}>
                  <InteractiveHotspotStage
                    asset={staticStageAsset}
                    items={isShowingInteractiveAerial ? floorHotspotItems : []}
                    overlayAriaLabel={`${building.name} five-floor selection hotspots`}
                    activeId={activeFloorId}
                    debugMode={isStageTwo && debugMode}
                    showRestingLabels={false}
                    showStatusBadge={isStageTwo}
                    hideCaption={!isStageTwo}
                    mediaLayer={introLayers}
                    loadingMode="eager"
                    fetchPriority={
                      initialStage === 'stage-two' || !shouldUseVideo ? 'high' : 'auto'
                    }
                    progressiveHeroReveal
                    onActiveChange={setActiveFloorId}
                    onSelect={onSelectFloor}
                  />
                </div>
              </div>

              {shouldUseVideo ? (
                <div className={styles.mobileStageBar}>
                  {!isStageTwo ? (
                    <>
                      <span className={styles.mobileProgressText}>
                        Scroll to approach ({progressPercent}%)
                      </span>
                      <button
                        type="button"
                        className={styles.mobileSkipButton}
                        onClick={handleSkipClick}
                      >
                        Skip Intro
                      </button>
                    </>
                  ) : (
                    <span className={styles.mobileProgressText}>
                      5 upper residential floors active · scroll up to rewind
                    </span>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          <aside className={styles.panelColumn}>
            <div className={styles.panelSurface}>
              {!isStageTwo && shouldUseVideo ? (
                <div className={styles.introCard}>
                  <p className={styles.panelEyebrow}>Cinematic Architectural Approach</p>
                  <h1
                    ref={stageHeadingRef}
                    tabIndex={-1}
                    className={styles.panelTitle}
                  >
                    {building.name}
                  </h1>
                  <p className={styles.panelDescription}>
                    Scroll downward with your mouse, trackpad, or touch gesture to advance the approach into the residence aerial. Stop scrolling to hold any frame, or scroll upward to reverse.
                  </p>

                  <div className={styles.progressTrackWrap}>
                    <div className={styles.progressMetaRow}>
                      <span>Approach progress</span>
                      <span className={styles.progressPct}>{progressPercent}%</span>
                    </div>
                    <div
                      className={styles.progressTrack}
                      role="progressbar"
                      aria-label="Architectural approach progress"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={progressPercent}
                    >
                      <div
                        className={styles.progressFill}
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  {videoSlowLoad && !videoReady ? (
                    <p className={styles.statusNotice} role="status">
                      High-definition approach sequence still buffering — you may skip straight to the interactive 5-floor aerial anytime.
                    </p>
                  ) : null}

                  <button
                    type="button"
                    className={styles.skipIntroButton}
                    onClick={handleSkipClick}
                  >
                    Skip Intro — Select Floor
                  </button>
                </div>
              ) : (
                <div className={styles.explorerCard}>
                  <header className={styles.panelHeader}>
                    <p className={styles.panelEyebrow}>
                      Step 1 · Interactive Building Aerial
                    </p>
                    <h1
                      id="building-explorer-heading"
                      ref={stageHeadingRef}
                      tabIndex={-1}
                      className={styles.panelTitle}
                    >
                      Select a Floor
                    </h1>
                    <p className={styles.panelDescription}>
                      {hasIntroVideoSrc && videoFailed
                        ? 'Intro clip unavailable — displaying interactive architectural aerial directly.'
                        : 'Select any of the five upper residential levels directly on the building facade or from the list below. Ground entrance and lobby atrium remain visual context.'}
                    </p>
                  </header>

                  <div className={layoutStyles.metaBadgeRow}>
                    <span className={layoutStyles.metaPill}>
                      {building.floors.length} Residential Floors
                    </span>
                    <span className={layoutStyles.metaPill}>Illustrative Templates</span>
                  </div>

                  {prefersReducedMotion && building.entranceAsset ? (
                    <div
                      className={styles.reducedMotionViewTabs}
                      role="group"
                      aria-label="Reduced-motion static viewpoint"
                    >
                      <button
                        type="button"
                        className={`${styles.viewTab} ${
                          heroView === 'overview' ? styles.viewTabActive : ''
                        }`}
                        aria-pressed={heroView === 'overview'}
                        onClick={() => setHeroView('overview')}
                      >
                        Interactive Aerial (5 Floors)
                      </button>
                      <button
                        type="button"
                        className={`${styles.viewTab} ${
                          heroView === 'entrance' ? styles.viewTabActive : ''
                        }`}
                        aria-pressed={heroView === 'entrance'}
                        onClick={() => setHeroView('entrance')}
                      >
                        Entrance Approach
                      </button>
                    </div>
                  ) : null}

                  <h2 className={layoutStyles.sectionHeading}>Upper Residential Tiers</h2>
                  <p className={layoutStyles.sectionHint}>
                    Ground entrance canopy &amp; atrium remain unselectable context; Floor 01 highlights both side wings.
                  </p>

                  {building.floors.length === 0 ? (
                    <div className={layoutStyles.emptyCard} role="status">
                      <p className={layoutStyles.emptyTitle}>No floors configured</p>
                      <p className={layoutStyles.emptyMessage}>
                        Add floor entries in the local property data file to begin exploration.
                      </p>
                    </div>
                  ) : (
                    <ul className={layoutStyles.selectorList}>
                      {floorsTopDown.map((floor) => {
                        const isActive = activeFloorId === floor.id;
                        const unitText =
                          floor.apartments.length > 0
                            ? `${floor.apartments.length} sample units · Typical plate`
                            : 'Schematic pending';

                        return (
                          <li key={floor.id}>
                            <button
                              type="button"
                              className={`${layoutStyles.selectorButton} ${
                                isActive ? layoutStyles.selectorButtonHighlighted : ''
                              }`}
                              onMouseEnter={() => setActiveFloorId(floor.id)}
                              onMouseLeave={(event) => {
                                if (
                                  activeFloorId === floor.id &&
                                  typeof document !== 'undefined' &&
                                  document.activeElement !== event.currentTarget
                                ) {
                                  setActiveFloorId(null);
                                }
                              }}
                              onFocus={() => setActiveFloorId(floor.id)}
                              onBlur={() => {
                                if (activeFloorId === floor.id) {
                                  setActiveFloorId(null);
                                }
                              }}
                              onClick={() => onSelectFloor(floor.id)}
                            >
                              <span className={layoutStyles.selectorLabelGroup}>
                                <span className={layoutStyles.selectorTitle}>
                                  {floor.label}
                                </span>
                                <span className={layoutStyles.selectorSubtitle}>
                                  {unitText}
                                </span>
                              </span>
                              <span
                                className={layoutStyles.selectorActionTag}
                                aria-hidden="true"
                              >
                                Open →
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {shouldUseVideo ? (
                    <p className={styles.replayHint}>
                      Scroll upward to reverse smoothly through the approach sequence.
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
