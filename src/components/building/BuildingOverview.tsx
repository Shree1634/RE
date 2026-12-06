import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Building } from '../../types/property.ts';
import type { HotspotItem } from '../hotspots/ImageHotspotOverlay.tsx';
import { InteractiveHotspotStage } from '../hotspots/InteractiveHotspotStage.tsx';
import { ImageStage } from '../media/ImageStage.tsx';
import layoutStyles from '../layout/ExplorerLayout.module.css';
import { ScrollScrubInspector } from './ScrollScrubInspector.tsx';
import { useScrollScrubVideo } from './useScrollScrubVideo.ts';
import styles from './BuildingOverview.module.css';

export const DEFAULT_INTRO_SCROLL_SPAN_SVH = 250;

type BuildingOverviewProps = {
  building: Building;
  debugMode: boolean;
  focusHeadingOnMount?: boolean;
  initialStage?: 'intro' | 'stage-two';
  initialReducedMotionOptIn?: boolean;
  introScrollSpanSvh?: number;
  onOptInCinematic?: () => void;
  onReplayIntro?: () => void;
  onSelectFloor: (floorId: string) => void;
};

export function BuildingOverview({
  building,
  debugMode,
  focusHeadingOnMount = false,
  initialStage = 'intro',
  initialReducedMotionOptIn = false,
  introScrollSpanSvh = DEFAULT_INTRO_SCROLL_SPAN_SVH,
  onOptInCinematic,
  onReplayIntro,
  onSelectFloor,
}: BuildingOverviewProps) {
  const runwayRef = useRef<HTMLDivElement>(null);
  const stickyWorkspaceRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageHeadingRef = useRef<HTMLHeadingElement>(null);
  const pendingFocusStageRef = useRef<'intro' | 'stage-two' | null>(null);
  const pendingHeroViewFocusRef = useRef(false);

  const [activeFloorId, setActiveFloorId] = useState<string | null>(null);
  const [heroView, setHeroView] = useState<'overview' | 'entrance'>('overview');
  const [runwaySpanSvh, setRunwaySpanSvh] = useState<number>(introScrollSpanSvh);

  useEffect(() => {
    setRunwaySpanSvh(introScrollSpanSvh);
  }, [introScrollSpanSvh]);

  const introVideo = building.introVideo;
  const hasIntroVideoSrc = Boolean(introVideo && introVideo.src.trim().length > 0);
  const showScrubInspector = import.meta.env.DEV && debugMode;

  const {
    shouldUseVideo,
    scrubMode,
    prefersReducedMotion,
    reducedMotionOptIn,
    videoReady,
    videoFailed,
    videoSlowLoad,
    isStageTwo,
    progress,
    scrubTelemetry,
    handleVideoLoadedMetadata,
    handleVideoLoadedData,
    handleVideoSeeking,
    handleVideoSeeked,
    handleVideoError,
    handleSkipIntro,
    handleReplayIntro,
    handleOptInReducedMotion,
  } = useScrollScrubVideo({
    runwayRef,
    stickyRef: stickyWorkspaceRef,
    videoRef,
    hasVideoSrc: hasIntroVideoSrc,
    videoSrc: introVideo?.src,
    initialStage,
    initialReducedMotionOptIn,
    enableDebugTelemetry: showScrubInspector,
    onReplayIntro,
    onReducedMotionOptIn: onOptInCinematic,
  });

  useEffect(() => {
    if (focusHeadingOnMount) {
      stageHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [focusHeadingOnMount]);

  useEffect(() => {
    if (!isStageTwo) {
      setActiveFloorId(null);
    }
  }, [isStageTwo]);

  useEffect(() => {
    const targetStage = pendingFocusStageRef.current;
    if (!targetStage) {
      return;
    }
    if ((targetStage === 'stage-two' && isStageTwo) || (targetStage === 'intro' && !isStageTwo)) {
      pendingFocusStageRef.current = null;
      window.requestAnimationFrame(() => {
        stageHeadingRef.current?.focus({ preventScroll: true });
      });
    }
  }, [isStageTwo]);

  useEffect(() => {
    if (!pendingHeroViewFocusRef.current) {
      return;
    }
    pendingHeroViewFocusRef.current = false;
    window.requestAnimationFrame(() => {
      stageHeadingRef.current?.focus({ preventScroll: true });
    });
  }, [heroView]);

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
    setActiveFloorId(null);
    pendingFocusStageRef.current = 'stage-two';
    handleSkipIntro();
  };

  const handleReplayClick = () => {
    setActiveFloorId(null);
    setHeroView('overview');
    pendingFocusStageRef.current = 'intro';
    handleReplayIntro();
  };

  const handleHeroViewSwitch = (nextView: 'overview' | 'entrance') => {
    pendingHeroViewFocusRef.current = true;
    setHeroView(nextView);
  };

  const handlePlayCinematicIntroClick = () => {
    setActiveFloorId(null);
    setHeroView('overview');
    pendingFocusStageRef.current = 'intro';
    handleOptInReducedMotion();
  };

  const posterAsset = introVideo?.poster ?? building.entranceAsset ?? building.heroAsset;
  const staticStageAsset =
    prefersReducedMotion &&
    !reducedMotionOptIn &&
    heroView === 'entrance' &&
    building.entranceAsset
      ? building.entranceAsset
      : building.overviewAsset;
  const isShowingInteractiveAerial =
    isStageTwo && staticStageAsset.id === building.overviewAsset.id;

  const progressPercent = Math.round(progress * 100);

  const rootStyle = {
    '--intro-scroll-span': shouldUseVideo ? `${runwaySpanSvh}svh` : '0px',
    '--stage-aspect-ratio': `${staticStageAsset.width} / ${staticStageAsset.height}`,
  } as CSSProperties;

  const showVideoFrame = shouldUseVideo && !isStageTwo && videoReady;

  const introLayers = shouldUseVideo ? (
    <>
      <div
        className={`${styles.posterUnderlay} ${
          isStageTwo ? styles.posterUnderlayHidden : ''
        }`}
        aria-hidden="true"
      >
        <ImageStage
          asset={posterAsset}
          loadingMode="eager"
          fetchPriority="high"
          progressiveHeroReveal
          allowRetry={false}
          variant="dark"
          showStatusBadge={false}
          hideCaption
          showMetadataNote={false}
        />
      </div>

      {introVideo ? (
        <video
          ref={videoRef}
          className={`${styles.scrubVideo} ${
            showVideoFrame ? styles.scrubVideoVisible : styles.scrubVideoHidden
          }`}
          muted
          playsInline
          preload="auto"
          width={introVideo.width ?? 1920}
          height={introVideo.height ?? 1080}
          tabIndex={-1}
          aria-hidden="true"
          onLoadedMetadata={handleVideoLoadedMetadata}
          onLoadedData={handleVideoLoadedData}
          onSeeking={handleVideoSeeking}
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
  ) : undefined;

  return (
    <section
      className={`${styles.pageRoot} ${
        !shouldUseVideo ? styles.runwayCollapsed : ''
      }`}
      style={rootStyle}
      aria-label={
        isStageTwo ? 'Interactive Building Exploration' : 'Architectural Introduction'
      }
    >
      <p className="sr-only" aria-live="polite">
        {isStageTwo
          ? 'Building aerial active. Five residential floors ready for selection.'
          : 'Architectural arrival sequence paused on first frame. Scroll down to advance.'}
      </p>

      <div ref={runwayRef} className={styles.desktopRunway}>
        <div ref={stickyWorkspaceRef} className={styles.workspaceGrid}>
          <div className={styles.stageColumn}>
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
                  restingAppearance="clean"
                  showStatusBadge={isStageTwo}
                  hideCaption={!isStageTwo}
                  mediaLayer={introLayers}
                  loadingMode="eager"
                  fetchPriority={
                    initialStage === 'stage-two' || !shouldUseVideo ? 'high' : 'auto'
                  }
                  progressiveHeroReveal
                  allowRetry={isStageTwo || !hasIntroVideoSrc}
                  onActiveChange={setActiveFloorId}
                  onSelect={onSelectFloor}
                />
              </div>
            </div>
          </div>

          <div className={styles.panelColumn}>
            <div className={styles.panelSurface}>
              {!isStageTwo && shouldUseVideo ? (
                <div className={styles.introCard}>
                  <p className={styles.panelEyebrow}>Step 1 · Approach Sequence</p>
                  <h1
                    ref={stageHeadingRef}
                    tabIndex={-1}
                    className={styles.panelTitle}
                  >
                    Architectural Approach
                  </h1>
                  <p className={styles.panelDescription}>
                    Scroll down with your mouse, trackpad, or touch gesture to reveal the residence aerial. Stop scrolling to hold any frame, or scroll upward to reverse.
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
                        style={{ transform: `scaleX(${progress})` }}
                      />
                    </div>
                  </div>

                  {videoSlowLoad && !videoReady ? (
                    <p className={styles.statusNotice} role="status">
                      High-definition approach clip still buffering — you can jump straight to floor selection anytime.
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
                      Step 1 · Building Aerial Overview
                    </p>
                    <h1
                      id="building-explorer-heading"
                      ref={stageHeadingRef}
                      tabIndex={-1}
                      className={styles.panelTitle}
                    >
                      {heroView === 'entrance' && prefersReducedMotion
                        ? 'Entrance Approach'
                        : 'Select a Floor'}
                    </h1>
                    <p className={styles.panelDescription}>
                      {hasIntroVideoSrc && videoFailed
                        ? 'Intro clip unavailable — select any of the five upper residential levels below or across the building facade.'
                        : heroView === 'entrance' && prefersReducedMotion
                          ? 'Static entrance viewpoint shown under reduced motion. Return to the aerial view to explore floors directly on the building facade.'
                          : 'Hover or tap any upper residential level across the building facade or choose a floor below. Ground lobby remains non-selectable context.'}
                    </p>
                  </header>

                  <div className={layoutStyles.metaBadgeRow}>
                    <span className={layoutStyles.metaPill}>
                      {building.floors.length} Residential Floors
                    </span>
                    <span className={layoutStyles.metaPill}>Illustrative Templates</span>
                  </div>

                  {heroView === 'entrance' && prefersReducedMotion ? (
                    <button
                      type="button"
                      className={`${layoutStyles.secondaryButton} ${styles.secondaryControl}`}
                      onClick={() => handleHeroViewSwitch('overview')}
                    >
                      ← Return to Interactive Aerial (5 Floors)
                    </button>
                  ) : null}

                  <h2 className={layoutStyles.sectionHeading}>Upper Residential Tiers</h2>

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
                                  typeof document !== 'undefined' &&
                                  document.activeElement !== event.currentTarget
                                ) {
                                  setActiveFloorId((prev) =>
                                    prev === floor.id ? null : prev,
                                  );
                                }
                              }}
                              onFocus={() => setActiveFloorId(floor.id)}
                              onBlur={() =>
                                setActiveFloorId((prev) =>
                                  prev === floor.id ? null : prev,
                                )
                              }
                              onClick={() => onSelectFloor(floor.id)}
                            >
                              <span className={layoutStyles.selectorLabelGroup}>
                                <span className={layoutStyles.selectorTitle}>
                                  {floor.label}
                                </span>
                                <span className="sr-only">, </span>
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
                    <div className={styles.replayRow}>
                      <button
                        type="button"
                        className={`${layoutStyles.secondaryButton} ${styles.replayButton}`}
                        onClick={handleReplayClick}
                      >
                        ↺ Replay Approach
                      </button>
                      <span className={styles.replayHint}>
                        or scroll up to rewind
                      </span>
                    </div>
                  ) : null}

                  {scrubMode === 'reduced-motion-bypass' && heroView === 'overview' ? (
                    <div className={styles.optInSection}>
                      <button
                        type="button"
                        className={`${layoutStyles.secondaryButton} ${styles.secondaryControl}`}
                        onClick={handlePlayCinematicIntroClick}
                      >
                        Play Cinematic Introduction
                      </button>
                      <p className={styles.optInNote}>
                        Reduced motion is enabled in your system preferences. Selecting this activates scroll-controlled entrance motion without autoplay.
                      </p>
                    </div>
                  ) : null}

                  {prefersReducedMotion &&
                  scrubMode === 'video-unavailable' &&
                  building.entranceAsset &&
                  heroView === 'overview' ? (
                    <button
                      type="button"
                      className={`${layoutStyles.secondaryButton} ${styles.secondaryControl}`}
                      onClick={() => handleHeroViewSwitch('entrance')}
                    >
                      View Entrance Approach
                    </button>
                  ) : null}
                </div>
              )}

              {showScrubInspector ? (
                <ScrollScrubInspector
                  telemetry={scrubTelemetry}
                  runwaySpanSvh={runwaySpanSvh}
                  onChangeRunwaySpan={setRunwaySpanSvh}
                />
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
