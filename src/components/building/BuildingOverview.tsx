import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import type { Building } from '../../types/property.ts';
import type { HotspotItem } from '../hotspots/ImageHotspotOverlay.tsx';
import { InteractiveHotspotStage } from '../hotspots/InteractiveHotspotStage.tsx';
import { ImageStage } from '../media/ImageStage.tsx';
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
  onCloseDebug?: () => void;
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
  onCloseDebug,
  onSelectFloor,
}: BuildingOverviewProps) {
  const runwayRef = useRef<HTMLDivElement>(null);
  const stickyStageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageHeadingRef = useRef<HTMLHeadingElement>(null);
  const browseTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const pendingFocusStageRef = useRef<'intro' | 'stage-two' | null>(null);
  const pendingHeroViewFocusRef = useRef(false);

  const [activeFloorId, setActiveFloorId] = useState<string | null>(null);
  const [selectedFloorId, setSelectedFloorId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [heroView, setHeroView] = useState<'overview' | 'entrance'>('overview');
  const [runwaySpanSvh, setRunwaySpanSvh] = useState<number>(introScrollSpanSvh);

  const drawerId = useId();
  const drawerTitleId = useId();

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
    stickyRef: stickyStageRef,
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
      setDrawerOpen(false);
    }
  }, [isStageTwo]);

  useEffect(() => {
    const targetStage = pendingFocusStageRef.current;
    if (!targetStage) {
      return;
    }
    if (
      (targetStage === 'stage-two' && isStageTwo) ||
      (targetStage === 'intro' && !isStageTwo)
    ) {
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

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        browseTriggerRef.current?.focus({ preventScroll: true });
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) {
        return;
      }
      if (
        drawerPanelRef.current?.contains(target) ||
        browseTriggerRef.current?.contains(target)
      ) {
        return;
      }
      setDrawerOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [drawerOpen]);

  const floorsTopDown = useMemo(
    () => [...building.floors].reverse(),
    [building.floors],
  );

  const activeFloor = useMemo(
    () => building.floors.find((floor) => floor.id === activeFloorId) ?? null,
    [building.floors, activeFloorId],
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

  const handleFloorSelect = (floorId: string) => {
    setSelectedFloorId(floorId);
    setDrawerOpen(false);
    onSelectFloor(floorId);
  };

  const handleSkipClick = () => {
    setActiveFloorId(null);
    pendingFocusStageRef.current = 'stage-two';
    handleSkipIntro();
  };

  const handleReplayClick = () => {
    setActiveFloorId(null);
    setSelectedFloorId(null);
    setDrawerOpen(false);
    setHeroView('overview');
    pendingFocusStageRef.current = 'intro';
    handleReplayIntro();
  };

  const handleHeroViewSwitch = (nextView: 'overview' | 'entrance') => {
    setDrawerOpen(false);
    pendingHeroViewFocusRef.current = true;
    setHeroView(nextView);
  };

  const handlePlayCinematicIntroClick = () => {
    setActiveFloorId(null);
    setSelectedFloorId(null);
    setDrawerOpen(false);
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

  const stageTitle = !isStageTwo && shouldUseVideo
    ? 'Architectural Approach'
    : heroView === 'entrance' && prefersReducedMotion
      ? 'Entrance Approach'
      : 'Select a Floor';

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
          fetchPriority={isStageTwo ? 'low' : 'high'}
          progressiveHeroReveal
          allowRetry={false}
          variant="dark"
          edgeToEdge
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
          ? heroView === 'entrance' && prefersReducedMotion
            ? 'Entrance approach static view active.'
            : `Building aerial active. ${building.floors.length} residential floors ready for selection. Select any floor directly on the facade or open Browse Floors.`
          : 'Architectural arrival sequence paused on first frame. Scroll down to advance.'}
      </p>

      <div ref={runwayRef} className={styles.desktopRunway}>
        <div ref={stickyStageRef} className={styles.showcaseStage}>
          <div
            className={styles.stageFrameWrap}
            role={!isStageTwo && introVideo ? 'img' : undefined}
            aria-label={!isStageTwo && introVideo ? introVideo.alt : undefined}
          >
            <div
              className={styles.stageIdentityWrap}
              aria-hidden={!isStageTwo && Boolean(introVideo)}
            >
              <InteractiveHotspotStage
                asset={staticStageAsset}
                items={isShowingInteractiveAerial ? floorHotspotItems : []}
                overlayAriaLabel={`${building.name} five-floor selection hotspots`}
                activeId={activeFloorId}
                selectedId={selectedFloorId}
                debugMode={isStageTwo && debugMode}
                debugPlacement="floating"
                edgeToEdge
                showRestingLabels={false}
                restingAppearance="clean"
                showStatusBadge={false}
                hideCaption
                mediaLayer={introLayers}
                loadingMode="eager"
                fetchPriority={
                  initialStage === 'stage-two' || !shouldUseVideo ? 'high' : 'auto'
                }
                progressiveHeroReveal
                allowRetry={isStageTwo || !hasIntroVideoSrc}
                onActiveChange={setActiveFloorId}
                onSelect={handleFloorSelect}
                onCloseDebug={onCloseDebug}
              />
            </div>
          </div>

          <div className={styles.topCenterHud}>
            <div className={styles.titlePill}>
              <h1
                id="building-explorer-heading"
                ref={stageHeadingRef}
                tabIndex={-1}
                className={styles.stageHeading}
              >
                {stageTitle}
              </h1>
              {isStageTwo && heroView === 'overview' ? (
                <span className={styles.titleMeta}>
                  {activeFloor
                    ? activeFloor.label
                    : `${building.floors.length} Residential Floors`}
                </span>
              ) : null}
            </div>
          </div>

          {!isStageTwo && shouldUseVideo ? (
            <div className={styles.bottomHudWrap}>
              {videoSlowLoad && !videoReady ? (
                <p className={styles.slowLoadPill} role="status">
                  High-definition approach clip still buffering — you can jump straight to floor selection anytime.
                </p>
              ) : null}

              <div className={styles.introDock}>
                <div className={styles.introProgressGroup}>
                  <div className={styles.progressMetaRow}>
                    <span className={styles.scrollCueText}>
                      Scroll to explore · {progressPercent}%
                    </span>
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

                <button
                  type="button"
                  className={styles.primaryDockButton}
                  onClick={handleSkipClick}
                >
                  Skip Intro — Select Floor
                </button>
              </div>
            </div>
          ) : (
            <div className={`${styles.bottomHudWrap} ${styles.bottomHudWrapStageTwo}`}>
              <div className={styles.stageTwoDock}>
                <button
                  ref={browseTriggerRef}
                  type="button"
                  aria-expanded={drawerOpen}
                  aria-controls={drawerId}
                  className={`${styles.dockButton} ${
                    drawerOpen ? styles.dockButtonActive : ''
                  }`}
                  onClick={() => setDrawerOpen((prev) => !prev)}
                >
                  <span>Browse Floors ({building.floors.length})</span>
                </button>

                {shouldUseVideo ? (
                  <button
                    type="button"
                    className={styles.dockSecondaryButton}
                    onClick={handleReplayClick}
                  >
                    ↺ Replay Approach
                  </button>
                ) : null}

                {scrubMode === 'reduced-motion-bypass' && heroView === 'overview' ? (
                  <button
                    type="button"
                    className={styles.dockSecondaryButton}
                    onClick={handlePlayCinematicIntroClick}
                  >
                    Play Cinematic Introduction
                  </button>
                ) : null}

                {heroView === 'entrance' && prefersReducedMotion ? (
                  <button
                    type="button"
                    className={styles.dockSecondaryButton}
                    onClick={() => handleHeroViewSwitch('overview')}
                  >
                    ← Return to Interactive Aerial
                  </button>
                ) : null}

                {prefersReducedMotion &&
                scrubMode === 'video-unavailable' &&
                building.entranceAsset &&
                heroView === 'overview' ? (
                  <button
                    type="button"
                    className={styles.dockSecondaryButton}
                    onClick={() => handleHeroViewSwitch('entrance')}
                  >
                    View Entrance Approach
                  </button>
                ) : null}
              </div>

              {drawerOpen ? (
                <div
                  ref={drawerPanelRef}
                  id={drawerId}
                  role="region"
                  aria-labelledby={drawerTitleId}
                  className={styles.floorDrawer}
                >
                  <div className={styles.drawerHeader}>
                    <div>
                      <h2 id={drawerTitleId} className={styles.drawerTitle}>
                        Upper Residential Tiers
                      </h2>
                      <p className={styles.drawerSubtitle}>
                        {heroView === 'entrance' && prefersReducedMotion
                          ? 'Return to aerial to view floor boundaries on the facade.'
                          : 'Ground lobby remains visual context.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      className={styles.drawerCloseButton}
                      onClick={() => {
                        setDrawerOpen(false);
                        browseTriggerRef.current?.focus({ preventScroll: true });
                      }}
                    >
                      Close
                    </button>
                  </div>

                  {building.floors.length === 0 ? (
                    <div className={styles.emptyDrawerCard} role="status">
                      <p className={styles.emptyTitle}>No floors configured</p>
                      <p className={styles.emptyMessage}>
                        Add floor entries in the local property data file to begin exploration.
                      </p>
                    </div>
                  ) : (
                    <ul className={styles.floorTrayList}>
                      {floorsTopDown.map((floor) => {
                        const isActive = activeFloorId === floor.id;
                        const isSelected = selectedFloorId === floor.id;
                        const unitText =
                          floor.apartments.length > 0
                            ? `${floor.apartments.length} sample units`
                            : 'Schematic pending';

                        return (
                          <li key={floor.id} className={styles.floorTrayItem}>
                            <button
                              type="button"
                              className={`${styles.floorCardButton} ${
                                isActive ? styles.floorCardButtonActive : ''
                              } ${isSelected ? styles.floorCardButtonSelected : ''}`}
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
                              onClick={() => handleFloorSelect(floor.id)}
                            >
                              <span className={styles.floorCardHeader}>
                                <span className={styles.floorCardTitle}>
                                  <span className={styles.floorShortLabel}>
                                    {floor.shortLabel}
                                  </span>
                                  <span className={styles.floorFullLabel}>
                                    {' '}
                                    ({floor.label})
                                  </span>
                                </span>
                                <span className={styles.floorCardArrow} aria-hidden="true">
                                  →
                                </span>
                              </span>
                              <span className="sr-only">, </span>
                              <span className={styles.floorCardSubtitle}>
                                {unitText}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              ) : null}

              {hasIntroVideoSrc && videoFailed ? (
                <p className={styles.statusPill} role="status">
                  Intro clip unavailable — select any upper residential level across the facade or from Browse Floors.
                </p>
              ) : null}

              {scrubMode === 'reduced-motion-bypass' && heroView === 'overview' ? (
                <p className={styles.reducedMotionPill}>
                  Reduced motion is enabled — Play Cinematic Introduction activates scroll-controlled entrance motion without autoplay.
                </p>
              ) : null}
            </div>
          )}

          {showScrubInspector ? (
            <div className={styles.floatingScrubDock}>
              <ScrollScrubInspector
                telemetry={scrubTelemetry}
                runwaySpanSvh={runwaySpanSvh}
                onChangeRunwaySpan={setRunwaySpanSvh}
              />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
