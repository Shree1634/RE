import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  BUILDING_IMMERSIVE_STAGE_SIZES,
  STANDARD_STAGE_SIZES,
} from '../../app/presentation-mode.ts';
import type { Building, PresentationMode } from '../../types/property.ts';
import type { HotspotItem } from '../hotspots/ImageHotspotOverlay.tsx';
import { InteractiveHotspotStage } from '../hotspots/InteractiveHotspotStage.tsx';
import layoutStyles from '../layout/ExplorerLayout.module.css';
import { ImageStage } from '../media/ImageStage.tsx';
import { ScrollScrubInspector } from './ScrollScrubInspector.tsx';
import { useScrollScrubVideo } from './useScrollScrubVideo.ts';
import styles from './BuildingOverview.module.css';

export const DEFAULT_INTRO_SCROLL_SPAN_SVH = 250;

type BuildingOverviewProps = {
  building: Building;
  debugMode: boolean;
  presentationMode?: PresentationMode;
  focusHeadingOnMount?: boolean;
  initialStage?: 'intro' | 'stage-two';
  initialReducedMotionOptIn?: boolean;
  introScrollSpanSvh?: number;
  onOptInCinematic?: () => void;
  onStageTwoEntered?: () => void;
  onReplayIntro?: () => void;
  onCloseDebug?: () => void;
  onSelectFloor: (floorId: string) => void;
};

export function BuildingOverview({
  building,
  debugMode,
  presentationMode = 'immersive',
  focusHeadingOnMount = false,
  initialStage = 'intro',
  initialReducedMotionOptIn = false,
  introScrollSpanSvh = DEFAULT_INTRO_SCROLL_SPAN_SVH,
  onOptInCinematic,
  onStageTwoEntered,
  onReplayIntro,
  onCloseDebug,
  onSelectFloor,
}: BuildingOverviewProps) {
  const isImmersive = presentationMode === 'immersive';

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

  useEffect(() => {
    if (!isImmersive) {
      setDrawerOpen(false);
    }
  }, [isImmersive]);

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
    layoutKey: presentationMode,
    onStageTwoEntered,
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
    if (!isImmersive || !drawerOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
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
  }, [drawerOpen, isImmersive]);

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
  const stageSizes = isImmersive
    ? BUILDING_IMMERSIVE_STAGE_SIZES
    : STANDARD_STAGE_SIZES;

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
          edgeToEdge={isImmersive}
          sizes={isImmersive ? undefined : STANDARD_STAGE_SIZES}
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
      className={`${isImmersive ? styles.pageRoot : styles.standardPageRoot} ${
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
            : `Building aerial active. ${building.floors.length} residential floors ready for selection.`
          : 'Architectural arrival sequence paused on first frame. Scroll down to advance.'}
      </p>

      <div
        ref={runwayRef}
        className={isImmersive ? styles.desktopRunway : styles.standardRunway}
      >
        <div
          ref={stickyStageRef}
          className={isImmersive ? styles.showcaseStage : styles.standardWorkspaceGrid}
        >
          <div className={isImmersive ? styles.immersiveStageSlot : styles.standardStageColumn}>
            <div
              className={isImmersive ? styles.stageFrameWrap : styles.standardStageFrameWrap}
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
                  debugPlacement={isImmersive ? 'floating' : 'inline'}
                  edgeToEdge={isImmersive}
                  variant={isImmersive || (!isStageTwo && shouldUseVideo) ? 'dark' : 'default'}
                  sizes={stageSizes}
                  showRestingLabels={false}
                  restingAppearance="clean"
                  showStatusBadge={!isImmersive && isStageTwo}
                  hideCaption={isImmersive || !isStageTwo}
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
          </div>

          {isImmersive ? (
            <div className={styles.immersiveHudLayer}>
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
                      aria-controls={drawerOpen ? drawerId : undefined}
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
          ) : (
            <div className={styles.standardPanelColumn}>
              <div className={styles.panelSurface}>
                {!isStageTwo && shouldUseVideo ? (
                  <div className={styles.introCard}>
                    <p className={styles.panelEyebrow}>Step 1 · Approach Sequence</p>
                    <h1
                      id="building-explorer-heading"
                      ref={stageHeadingRef}
                      tabIndex={-1}
                      className={styles.panelTitle}
                    >
                      Architectural Approach
                    </h1>
                    <p className={styles.panelDescription}>
                      Scroll down with your mouse, trackpad, or touch gesture to reveal the residence aerial. Stop scrolling to hold any frame, or scroll upward to reverse.
                    </p>

                    <div className={styles.standardProgressTrackWrap}>
                      <div className={styles.standardProgressMetaRow}>
                        <span>Approach progress</span>
                        <span className={styles.progressPct}>{progressPercent}%</span>
                      </div>
                      <div
                        className={styles.standardProgressTrack}
                        role="progressbar"
                        aria-label="Architectural approach progress"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={progressPercent}
                      >
                        <div
                          className={styles.standardProgressFill}
                          style={{ transform: `scaleX(${progress})` }}
                        />
                      </div>
                    </div>

                    {videoSlowLoad && !videoReady ? (
                      <p className={styles.standardStatusNotice} role="status">
                        High-definition approach clip still buffering — you can jump straight to floor selection anytime.
                      </p>
                    ) : null}

                    <button
                      type="button"
                      className={styles.standardSkipIntroButton}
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
                                onClick={() => handleFloorSelect(floor.id)}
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
          )}
        </div>
      </div>
    </section>
  );
}
