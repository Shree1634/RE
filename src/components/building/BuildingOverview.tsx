import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react';
import {
  BUILDING_IMMERSIVE_STAGE_SIZES,
  STANDARD_STAGE_SIZES,
} from '../../app/presentation-mode.ts';
import type { Building, BuildingStage, PresentationMode } from '../../types/property.ts';
import type { HotspotItem } from '../hotspots/ImageHotspotOverlay.tsx';
import { InteractiveHotspotStage } from '../hotspots/InteractiveHotspotStage.tsx';
import layoutStyles from '../layout/ExplorerLayout.module.css';
import styles from './BuildingOverview.module.css';

type BuildingOverviewProps = {
  building: Building;
  stage?: BuildingStage;
  failedVideoSrc?: string | null;
  debugMode: boolean;
  presentationMode?: PresentationMode;
  focusHeadingOnMount?: boolean;
  onStageChange?: (stage: BuildingStage) => void;
  onVideoFailed?: (src: string | null) => void;
  onCloseDebug?: () => void;
  onSelectFloor: (floorId: string) => void;
};

type VideoWithFrameCallback = HTMLVideoElement & {
  requestVideoFrameCallback?: (callback: () => void) => number;
  cancelVideoFrameCallback?: (handle: number) => void;
};

function readPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function usePrefersReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(
    readPrefersReducedMotion,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }

    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  return prefersReducedMotion;
}

export function BuildingOverview({
  building,
  stage,
  failedVideoSrc,
  debugMode,
  presentationMode = 'immersive',
  focusHeadingOnMount = false,
  onStageChange,
  onVideoFailed,
  onCloseDebug,
  onSelectFloor,
}: BuildingOverviewProps) {
  const isImmersive = presentationMode === 'immersive';
  const prefersReducedMotion = usePrefersReducedMotion();

  const [uncontrolledStage, setUncontrolledStage] = useState<BuildingStage>('entrance');
  const [uncontrolledFailedVideoSrc, setUncontrolledFailedVideoSrc] = useState<
    string | null
  >(null);

  const activeStage = stage ?? uncontrolledStage;
  const activeFailedVideoSrc =
    failedVideoSrc !== undefined ? failedVideoSrc : uncontrolledFailedVideoSrc;

  const setStage = (nextStage: BuildingStage) => {
    if (stage === undefined) {
      setUncontrolledStage(nextStage);
    }
    onStageChange?.(nextStage);
  };

  const setFailedVideo = (src: string | null) => {
    if (failedVideoSrc === undefined) {
      setUncontrolledFailedVideoSrc(src);
    }
    onVideoFailed?.(src);
  };

  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageHeadingRef = useRef<HTMLHeadingElement>(null);
  const skipIntroButtonRef = useRef<HTMLButtonElement>(null);
  const browseTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const pendingFocusTargetRef = useRef<'heading' | 'skip-button' | null>(null);
  const prevReducedMotionRef = useRef<boolean>(prefersReducedMotion);

  const [activeFloorId, setActiveFloorId] = useState<string | null>(null);
  const [selectedFloorId, setSelectedFloorId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [videoFrameReady, setVideoFrameReady] = useState(false);
  const [canPreloadAerial, setCanPreloadAerial] = useState(false);
  const [slowLoadNotice, setSlowLoadNotice] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);

  const drawerId = useId();
  const drawerTitleId = useId();

  const introVideo = building.introVideo;
  const hasIntroVideoSrc = Boolean(introVideo && introVideo.src.trim().length > 0);
  const entranceAsset =
    introVideo?.poster ?? building.entranceAsset ?? building.overviewAsset;
  const isVideoFailedForCurrentClip = Boolean(
    introVideo?.src && activeFailedVideoSrc === introVideo.src,
  );

  // Sync stage UI resets when leaving selector or switching mode.
  useEffect(() => {
    if (!isImmersive) {
      setDrawerOpen(false);
    }
  }, [isImmersive]);

  useEffect(() => {
    if (activeStage !== 'selector') {
      setActiveFloorId(null);
      setDrawerOpen(false);
    }
    if (activeStage !== 'video') {
      setVideoFrameReady(false);
      setCanPreloadAerial(false);
      setSlowLoadNotice(false);
      setIsBuffering(false);
    }
  }, [activeStage]);

  // If prefers-reduced-motion flips ON mid-playback, pause/exit active Stage 2 cleanly.
  useEffect(() => {
    const wasReduced = prevReducedMotionRef.current;
    prevReducedMotionRef.current = prefersReducedMotion;
    if (!wasReduced && prefersReducedMotion && activeStage === 'video') {
      pendingFocusTargetRef.current = 'heading';
      setStage('selector');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefersReducedMotion, activeStage]);

  // Initial level-transition focus when returning to Building view.
  useEffect(() => {
    if (focusHeadingOnMount) {
      stageHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [focusHeadingOnMount]);

  // Manage post-transition focus cleanly without stealing focus from AppShell header controls.
  useEffect(() => {
    const focusTarget = pendingFocusTargetRef.current;
    if (!focusTarget) {
      return;
    }
    pendingFocusTargetRef.current = null;

    const rafId = window.requestAnimationFrame(() => {
      if (focusTarget === 'skip-button' && skipIntroButtonRef.current) {
        skipIntroButtonRef.current.focus({ preventScroll: true });
        return;
      }
      stageHeadingRef.current?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [activeStage]);

  // Start linear muted video playback when entering Stage 2; StrictMode-safe & error-handled.
  useLayoutEffect(() => {
    if (activeStage !== 'video' || !introVideo?.src) {
      return;
    }

    const video = videoRef.current;
    if (!video) {
      return;
    }

    let cancelled = false;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;

    try {
      video.currentTime = 0;
    } catch {
      // Ignore uninitialized currentTime assignment in constrained environments.
    }

    let playResult: Promise<void> | undefined;
    try {
      playResult = video.play();
    } catch {
      if (!cancelled) {
        setFailedVideo(introVideo.src);
        pendingFocusTargetRef.current = 'heading';
        setStage('selector');
      }
      return;
    }

    if (playResult && typeof playResult.then === 'function') {
      void playResult.catch(() => {
        if (cancelled || !video.isConnected) {
          return;
        }
        setFailedVideo(introVideo.src);
        pendingFocusTargetRef.current = 'heading';
        setStage('selector');
      });
    }

    return () => {
      cancelled = true;
      if (!video.paused) {
        video.pause();
      }
    };
    // Deliberately excludes `stage` setter wrappers / `presentationMode` so toggling view mode never restarts video.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStage, introVideo?.src]);

  // Release hardware video decoder buffers whenever <video> unmounts.
  useEffect(() => {
    if (activeStage !== 'video') {
      return;
    }

    const video = videoRef.current;
    if (!video) {
      return;
    }

    return () => {
      if (!video.paused) {
        video.pause();
      }
      if (!video.isConnected) {
        video.removeAttribute('src');
        video.load();
      }
    };
  }, [activeStage, introVideo?.src]);

  // Show a non-blocking buffering indicator if first frame takes > 1100 ms.
  useEffect(() => {
    if (activeStage !== 'video' || videoFrameReady) {
      setSlowLoadNotice(false);
      return;
    }

    const slowTimer = window.setTimeout(() => {
      setSlowLoadNotice(true);
    }, 1100);

    return () => window.clearTimeout(slowTimer);
  }, [activeStage, videoFrameReady]);

  // Wait briefly after the video reveals frame 0 before preloading building-aerial behind it.
  useEffect(() => {
    if (activeStage !== 'video' || !videoFrameReady || canPreloadAerial) {
      return;
    }

    const preloadTimer = window.setTimeout(() => {
      setCanPreloadAerial(true);
    }, 240);

    return () => window.clearTimeout(preloadTimer);
  }, [activeStage, videoFrameReady, canPreloadAerial]);

  // Drawer Escape and outside-pointer dismiss in Immersive selector stage.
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
    if (activeStage !== 'selector') {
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
  }, [floorsTopDown, activeStage]);

  const handleFloorSelect = (floorId: string) => {
    setSelectedFloorId(floorId);
    setDrawerOpen(false);
    onSelectFloor(floorId);
  };

  const handleExploreEntrance = (event: MouseEvent<HTMLButtonElement>) => {
    const activatedByKeyboard = event.detail === 0;
    setFailedVideo(null);

    if (prefersReducedMotion || !hasIntroVideoSrc) {
      pendingFocusTargetRef.current = 'heading';
      setStage('selector');
      return;
    }

    pendingFocusTargetRef.current = activatedByKeyboard ? 'skip-button' : 'heading';
    setStage('video');
  };

  const handleSkipIntro = () => {
    pendingFocusTargetRef.current = 'heading';
    setStage('selector');
  };

  const handleReplayEntrance = (event: MouseEvent<HTMLButtonElement>) => {
    if (!hasIntroVideoSrc) {
      return;
    }
    const activatedByKeyboard = event.detail === 0;
    setFailedVideo(null);
    setDrawerOpen(false);
    setActiveFloorId(null);
    pendingFocusTargetRef.current = activatedByKeyboard ? 'skip-button' : 'heading';
    setStage('video');
  };

  const handleVideoPlaying = () => {
    setIsBuffering(false);
    const video = videoRef.current as VideoWithFrameCallback | null;
    if (video && typeof video.requestVideoFrameCallback === 'function') {
      video.requestVideoFrameCallback(() => {
        setVideoFrameReady(true);
      });
      return;
    }
    setVideoFrameReady(true);
  };

  const handleVideoEnded = () => {
    const activeElement = typeof document !== 'undefined' ? document.activeElement : null;
    const focusInsideSection = Boolean(
      sectionRef.current && activeElement && sectionRef.current.contains(activeElement),
    );
    const focusLostToBody =
      typeof document !== 'undefined' &&
      (!activeElement || activeElement === document.body);

    if (focusInsideSection || focusLostToBody) {
      pendingFocusTargetRef.current = 'heading';
    }

    setStage('selector');
  };

  const handleVideoPlaybackError = () => {
    if (introVideo?.src) {
      setFailedVideo(introVideo.src);
    }
    const activeElement = typeof document !== 'undefined' ? document.activeElement : null;
    const focusInsideSection = Boolean(
      sectionRef.current && activeElement && sectionRef.current.contains(activeElement),
    );
    if (focusInsideSection || !activeElement || activeElement === document.body) {
      pendingFocusTargetRef.current = 'heading';
    }
    setStage('selector');
  };

  const shouldUseOverviewAsset =
    activeStage === 'selector' || (activeStage === 'video' && canPreloadAerial);
  const staticStageAsset = shouldUseOverviewAsset ? building.overviewAsset : entranceAsset;

  const stageSizes = isImmersive
    ? BUILDING_IMMERSIVE_STAGE_SIZES
    : STANDARD_STAGE_SIZES;

  const rootStyle = {
    '--stage-aspect-ratio': `${staticStageAsset.width} / ${staticStageAsset.height}`,
  } as CSSProperties;

  const videoStageLayer =
    activeStage === 'video' && introVideo && hasIntroVideoSrc ? (
      <div
        className={styles.stageVideoFrame}
        role="img"
        aria-label={introVideo.alt}
      >
        <video
          ref={videoRef}
          className={`${styles.introVideo} ${
            videoFrameReady ? styles.introVideoVisible : styles.introVideoHidden
          }`}
          src={introVideo.src}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          onPlaying={handleVideoPlaying}
          onWaiting={() => setIsBuffering(true)}
          onCanPlay={() => setIsBuffering(false)}
          onEnded={handleVideoEnded}
          onError={handleVideoPlaybackError}
        />
      </div>
    ) : null;

  const stageFetchPriority =
    activeStage === 'video' && canPreloadAerial ? 'low' : 'high';

  const statusAnnouncement = useMemo(() => {
    if (activeStage === 'entrance') {
      return `${building.name} entrance gate. Tap to explore the approach or skip to floor selection.`;
    }
    if (activeStage === 'video') {
      return `Playing cinematic entrance approach for ${building.name}.`;
    }
    if (isVideoFailedForCurrentClip) {
      return `Entrance video unavailable. Showing interactive five-floor selector for ${building.name}.`;
    }
    return `${building.name} aerial view active. ${building.floors.length} floors available for selection.`;
  }, [activeStage, building.name, building.floors.length, isVideoFailedForCurrentClip]);

  const showBufferingIndicator =
    activeStage === 'video' && (isBuffering || (slowLoadNotice && !videoFrameReady));

  return (
    <section
      ref={sectionRef}
      className={isImmersive ? styles.pageRoot : styles.standardPageRoot}
      style={rootStyle}
      aria-label={
        activeStage === 'selector'
          ? `${building.name} aerial floor selector`
          : `${building.name} entrance experience`
      }
    >
      <p className="sr-only" aria-live="polite">
        {statusAnnouncement}
      </p>

      <div className={isImmersive ? styles.stageTrack : styles.standardStageTrack}>
        <div
          className={isImmersive ? styles.showcaseStage : styles.standardWorkspaceGrid}
        >
          <div
            className={
              isImmersive ? styles.immersiveStageSlot : styles.standardStageColumn
            }
          >
            <div
              className={`${
                isImmersive ? styles.stageFrameWrap : styles.standardStageFrameWrap
              } ${activeStage === 'selector' ? styles.selectorActiveOverlay : ''}`}
            >
              <div
                className={styles.stageIdentityWrap}
                aria-hidden={activeStage === 'video'}
              >
                <InteractiveHotspotStage
                  asset={staticStageAsset}
                  items={floorHotspotItems}
                  overlayAriaLabel={`${building.name} five-floor selection hotspots`}
                  activeId={activeFloorId}
                  selectedId={selectedFloorId}
                  debugMode={activeStage === 'selector' && debugMode}
                  debugPlacement={isImmersive ? 'floating' : 'inline'}
                  edgeToEdge={isImmersive}
                  variant={
                    isImmersive || activeStage !== 'selector' ? 'dark' : 'default'
                  }
                  sizes={stageSizes}
                  showRestingLabels={false}
                  restingAppearance="clean"
                  showStatusBadge={!isImmersive && activeStage === 'selector'}
                  hideCaption={isImmersive || activeStage !== 'selector'}
                  mediaLayer={videoStageLayer}
                  loadingMode="eager"
                  fetchPriority={stageFetchPriority}
                  progressiveHeroReveal
                  allowRetry={activeStage === 'selector'}
                  onActiveChange={setActiveFloorId}
                  onSelect={handleFloorSelect}
                  onCloseDebug={onCloseDebug}
                />
              </div>

              {activeStage === 'entrance' ? (
                <button
                  type="button"
                  className={`${styles.entranceCanvasButton} ${
                    isImmersive
                      ? styles.entranceCanvasButtonImmersive
                      : styles.entranceCanvasButtonStandard
                  }`}
                  aria-label={
                    prefersReducedMotion || !hasIntroVideoSrc
                      ? `Tap to Explore — Open interactive floor selector for ${building.name}`
                      : `Tap to Explore — Begin entrance approach for ${building.name}`
                  }
                  onClick={handleExploreEntrance}
                >
                  <span className={styles.entrancePill}>
                    <span className={styles.entrancePillDot} aria-hidden="true" />
                    <span>Tap to Explore</span>
                    <span className={styles.entrancePillArrow} aria-hidden="true">
                      →
                    </span>
                  </span>
                </button>
              ) : null}
            </div>
          </div>

          {isImmersive ? (
            <div className={styles.immersiveHudLayer}>
              <div className={styles.topCenterHud}>
                <div className={styles.titlePill}>
                  <h1
                    ref={stageHeadingRef}
                    tabIndex={-1}
                    className={styles.stageHeading}
                  >
                    {activeStage === 'selector' ? 'Select a Floor' : building.name}
                  </h1>
                  <span className={styles.titleMeta}>
                    {activeStage === 'entrance'
                      ? 'Private Entrance'
                      : activeStage === 'video'
                        ? 'Architectural Approach'
                        : activeFloor
                          ? `${activeFloor.shortLabel} · ${activeFloor.label}`
                          : `${building.name} · ${building.floors.length} Floors`}
                  </span>
                </div>
              </div>

              {activeStage === 'entrance' ? (
                <div className={styles.bottomHudWrap}>
                  {prefersReducedMotion ? (
                    <p className={styles.reducedMotionPill}>
                      Reduced motion enabled — opens floor selection directly.
                    </p>
                  ) : null}
                  <div className={styles.introDock}>
                    <button
                      type="button"
                      onClick={handleSkipIntro}
                      className={styles.dockSecondaryButton}
                    >
                      Skip to Floor Selection
                    </button>
                  </div>
                </div>
              ) : activeStage === 'video' ? (
                <div className={styles.bottomHudWrap}>
                  {showBufferingIndicator ? (
                    <p className={styles.statusPill} role="status">
                      Loading entrance approach — Skip anytime to select a floor.
                    </p>
                  ) : null}

                  <div className={styles.introDock}>
                    <button
                      ref={skipIntroButtonRef}
                      type="button"
                      onClick={handleSkipIntro}
                      className={styles.dockButton}
                    >
                      Skip Intro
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
                      Browse Floors ({building.floors.length})
                    </button>

                    {hasIntroVideoSrc ? (
                      <button
                        type="button"
                        onClick={handleReplayEntrance}
                        className={styles.dockSecondaryButton}
                      >
                        {prefersReducedMotion
                          ? '↺ Watch Entrance Video'
                          : '↺ Replay Entrance'}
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
                            Residential Tiers
                          </h2>
                          <p className={styles.drawerSubtitle}>
                            Select any floor on the building facade or below
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setDrawerOpen(false);
                            browseTriggerRef.current?.focus({ preventScroll: true });
                          }}
                          className={styles.drawerCloseButton}
                        >
                          Close
                        </button>
                      </div>

                      {floorsTopDown.length === 0 ? (
                        <div className={styles.emptyDrawerCard} role="status">
                          <p className={styles.emptyTitle}>No floors configured</p>
                          <p className={styles.emptyMessage}>
                            Add floor entries in the local property data file to begin
                            exploration.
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
                                  } ${
                                    isSelected ? styles.floorCardButtonSelected : ''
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
                                    <span
                                      className={styles.floorCardArrow}
                                      aria-hidden="true"
                                    >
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

                  {isVideoFailedForCurrentClip ? (
                    <p className={styles.statusPill} role="status">
                      Entrance video unavailable — interactive five-floor selector active.
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          ) : (
            <aside className={styles.standardPanelColumn} aria-label="Building exploration">
              <div className={styles.panelSurface}>
                {activeStage === 'entrance' ? (
                  <div className={styles.introCard}>
                    <header className={styles.panelHeader}>
                      <p className={styles.panelEyebrow}>Entrance Approach</p>
                      <h1
                        ref={stageHeadingRef}
                        tabIndex={-1}
                        className={styles.panelTitle}
                      >
                        {building.name}
                      </h1>
                    </header>

                    <p className={styles.panelDescription}>{building.summary}</p>

                    {prefersReducedMotion ? (
                      <p className={styles.standardStatusNotice} role="status">
                        Reduced motion is enabled — tapping the entrance view opens
                        the interactive five-floor selector directly.
                      </p>
                    ) : null}

                    <button
                      type="button"
                      onClick={handleSkipIntro}
                      className={styles.standardSkipIntroButton}
                    >
                      Skip to Floor Selection
                    </button>
                  </div>
                ) : activeStage === 'video' ? (
                  <div className={styles.introCard}>
                    <header className={styles.panelHeader}>
                      <p className={styles.panelEyebrow}>Cinematic Approach</p>
                      <h1
                        ref={stageHeadingRef}
                        tabIndex={-1}
                        className={styles.panelTitle}
                      >
                        {building.name}
                      </h1>
                    </header>

                    <p className={styles.panelDescription}>
                      Ascending from the gated entrance to the aerial building selector.
                    </p>

                    {showBufferingIndicator ? (
                      <p className={styles.standardStatusNotice} role="status">
                        Loading entrance video — you can skip directly to floor
                        selection anytime.
                      </p>
                    ) : null}

                    <button
                      ref={skipIntroButtonRef}
                      type="button"
                      onClick={handleSkipIntro}
                      className={styles.standardSkipIntroButton}
                    >
                      Skip Intro
                    </button>
                  </div>
                ) : (
                  <div className={styles.explorerCard}>
                    <header className={styles.panelHeader}>
                      <p className={styles.panelEyebrow}>
                        Step 1 · Building Aerial Overview
                      </p>
                      <h1
                        ref={stageHeadingRef}
                        tabIndex={-1}
                        className={styles.panelTitle}
                      >
                        Select a Floor
                      </h1>
                    </header>

                    <p className={styles.panelDescription}>{building.summary}</p>

                    <div className={layoutStyles.metaBadgeRow}>
                      <span className={layoutStyles.metaPill}>
                        {building.floors.length} Residential Floors
                      </span>
                      <span className={layoutStyles.metaPill}>Illustrative Templates</span>
                    </div>

                    {isVideoFailedForCurrentClip ? (
                      <p className={styles.standardStatusNotice} role="status">
                        Entrance video unavailable — interactive five-floor selector is
                        ready below.
                      </p>
                    ) : null}

                    {floorsTopDown.length === 0 ? (
                      <div className={layoutStyles.emptyCard} role="status">
                        <p className={layoutStyles.emptyTitle}>No floors configured</p>
                        <p className={layoutStyles.emptyMessage}>
                          Add floor entries in the local property data file to begin
                          exploration.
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

                    {hasIntroVideoSrc ? (
                      prefersReducedMotion ? (
                        <div className={styles.optInSection}>
                          <button
                            type="button"
                            className={`${layoutStyles.secondaryButton} ${styles.secondaryControl}`}
                            onClick={handleReplayEntrance}
                          >
                            ↺ Watch Entrance Video
                          </button>
                          <p className={styles.optInNote}>
                            Reduced motion is enabled in your system preferences. Choose
                            this control to play the entrance approach video explicitly.
                          </p>
                        </div>
                      ) : (
                        <div className={styles.replayRow}>
                          <button
                            type="button"
                            className={`${layoutStyles.secondaryButton} ${styles.replayButton}`}
                            onClick={handleReplayEntrance}
                          >
                            ↺ Replay Entrance
                          </button>
                        </div>
                      )
                    ) : null}

                    <p className={styles.demoFootnote}>{building.demoNotice}</p>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}
