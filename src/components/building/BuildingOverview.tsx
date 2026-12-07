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
    stageRef.current = nextStage;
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

  // Monotonic gesture-authorization tokens ensure video plays ONLY after an explicit click/key gesture.
  const stageRef = useRef<BuildingStage>(activeStage);
  stageRef.current = activeStage;
  const nextPlaybackIdRef = useRef(0);
  const authorizedPlaybackIdRef = useRef<number | null>(null);
  const activePlaybackIdRef = useRef<number | null>(null);
  const settledPlaybackIdRef = useRef<number | null>(null);
  const [playbackSessionId, setPlaybackSessionId] = useState(0);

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

  // Sync stage UI resets when leaving selector/video or switching mode.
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
      authorizedPlaybackIdRef.current = null;
      activePlaybackIdRef.current = null;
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
      if (activePlaybackIdRef.current !== null) {
        settledPlaybackIdRef.current = activePlaybackIdRef.current;
      }
      authorizedPlaybackIdRef.current = null;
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

  const queueFocusTransition = (fallbackToHeadingOnlyIfInside = false) => {
    if (!fallbackToHeadingOnlyIfInside) {
      pendingFocusTargetRef.current = 'heading';
      return;
    }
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
  };

  const transitionToSelector = (
    markVideoFailed: boolean,
    preserveHeaderFocus = false,
  ) => {
    const currentSession = activePlaybackIdRef.current;
    if (currentSession !== null) {
      settledPlaybackIdRef.current = currentSession;
    }
    authorizedPlaybackIdRef.current = null;
    activePlaybackIdRef.current = null;

    if (markVideoFailed && introVideo?.src) {
      setFailedVideo(introVideo.src);
    }
    queueFocusTransition(preserveHeaderFocus);
    if (stageRef.current !== 'selector') {
      setStage('selector');
    }
  };

  // Start linear muted video playback ONLY when authorized by an explicit user gesture.
  useLayoutEffect(() => {
    if (activeStage !== 'video' || !introVideo?.src) {
      return;
    }

    const authorizedId = authorizedPlaybackIdRef.current;
    if (!authorizedId || authorizedId !== playbackSessionId) {
      // Defensive guard: returning to or arriving at 'video' without an explicit gesture reverts cleanly to static Entrance.
      authorizedPlaybackIdRef.current = null;
      activePlaybackIdRef.current = null;
      pendingFocusTargetRef.current = 'heading';
      setStage('entrance');
      return;
    }

    const video = videoRef.current;
    if (!video) {
      return;
    }

    let cancelled = false;
    activePlaybackIdRef.current = authorizedId;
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
      if (
        !cancelled &&
        video.isConnected &&
        stageRef.current === 'video' &&
        activePlaybackIdRef.current === authorizedId &&
        settledPlaybackIdRef.current !== authorizedId
      ) {
        transitionToSelector(true, true);
      }
      return;
    }

    if (playResult && typeof playResult.then === 'function') {
      void playResult.catch((err: unknown) => {
        if (
          cancelled ||
          !video.isConnected ||
          stageRef.current !== 'video' ||
          activePlaybackIdRef.current !== authorizedId ||
          settledPlaybackIdRef.current === authorizedId
        ) {
          return;
        }
        if (err instanceof DOMException && err.name === 'AbortError' && cancelled) {
          return;
        }
        transitionToSelector(true, true);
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
  }, [activeStage, playbackSessionId, introVideo?.src]);

  // Release hardware video decoder buffers whenever <video> unmounts cleanly.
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

  const startExplicitVideoPlayback = (activatedByKeyboard: boolean) => {
    if (!hasIntroVideoSrc || stageRef.current === 'video') {
      return;
    }
    const nextId = nextPlaybackIdRef.current + 1;
    nextPlaybackIdRef.current = nextId;
    authorizedPlaybackIdRef.current = nextId;
    settledPlaybackIdRef.current = null;
    setFailedVideo(null);
    setDrawerOpen(false);
    setActiveFloorId(null);
    pendingFocusTargetRef.current = activatedByKeyboard ? 'skip-button' : 'heading';
    setPlaybackSessionId(nextId);
    setStage('video');
  };

  const handleExploreEntrance = (event: MouseEvent<HTMLButtonElement>) => {
    if (stageRef.current !== 'entrance') {
      return;
    }
    const activatedByKeyboard = event.detail === 0;
    setFailedVideo(null);

    if (prefersReducedMotion || !hasIntroVideoSrc) {
      pendingFocusTargetRef.current = 'heading';
      setStage('selector');
      return;
    }

    startExplicitVideoPlayback(activatedByKeyboard);
  };

  const handleExplicitPlayVideo = (event: MouseEvent<HTMLButtonElement>) => {
    if (stageRef.current === 'video') {
      return;
    }
    startExplicitVideoPlayback(event.detail === 0);
  };

  const handleSkipIntro = () => {
    if (stageRef.current === 'selector') {
      return;
    }
    transitionToSelector(false, false);
  };

  const handleReturnToEntrance = () => {
    if (stageRef.current === 'entrance') {
      return;
    }
    if (activePlaybackIdRef.current !== null) {
      settledPlaybackIdRef.current = activePlaybackIdRef.current;
    }
    authorizedPlaybackIdRef.current = null;
    activePlaybackIdRef.current = null;
    setDrawerOpen(false);
    setActiveFloorId(null);
    pendingFocusTargetRef.current = 'heading';
    setStage('entrance');
  };

  const handleVideoPlaying = () => {
    setIsBuffering(false);
    const playingSessionId = activePlaybackIdRef.current;
    if (stageRef.current !== 'video' || playingSessionId === null) {
      return;
    }

    const revealFrame = () => {
      if (
        stageRef.current === 'video' &&
        activePlaybackIdRef.current === playingSessionId
      ) {
        setVideoFrameReady(true);
      }
    };

    const video = videoRef.current as VideoWithFrameCallback | null;
    if (video && typeof video.requestVideoFrameCallback === 'function') {
      video.requestVideoFrameCallback(revealFrame);
      window.setTimeout(revealFrame, 220);
      return;
    }
    revealFrame();
  };

  const handleVideoTimeUpdate = () => {
    if (
      !videoFrameReady &&
      stageRef.current === 'video' &&
      videoRef.current &&
      videoRef.current.currentTime > 0
    ) {
      setVideoFrameReady(true);
    }
  };

  const handleVideoEnded = () => {
    const video = videoRef.current;
    const sessionId = activePlaybackIdRef.current;
    if (
      stageRef.current !== 'video' ||
      sessionId === null ||
      settledPlaybackIdRef.current === sessionId
    ) {
      return;
    }
    // Reject bogus zero-duration ended events before metadata has initialized.
    if (video && video.duration === 0 && video.readyState === 0) {
      return;
    }
    transitionToSelector(false, true);
  };

  const handleVideoPlaybackError = () => {
    const video = videoRef.current;
    const sessionId = activePlaybackIdRef.current;
    if (
      !video?.isConnected ||
      stageRef.current !== 'video' ||
      sessionId === null ||
      settledPlaybackIdRef.current === sessionId
    ) {
      return;
    }
    transitionToSelector(true, true);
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
          onTimeUpdate={handleVideoTimeUpdate}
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
      return prefersReducedMotion && hasIntroVideoSrc
        ? `${building.name} entrance gate. Reduced motion active. Open floor selection or explicitly choose Play Entrance Video.`
        : `${building.name} entrance gate. Activate Tap to Explore to play the approach video or skip to floor selection.`;
    }
    if (activeStage === 'video') {
      return `Playing cinematic entrance approach for ${building.name}.`;
    }
    if (isVideoFailedForCurrentClip) {
      return `Entrance video unavailable. Showing interactive five-floor selector for ${building.name}.`;
    }
    return `${building.name} aerial view active. ${building.floors.length} floors available for selection.`;
  }, [
    activeStage,
    building.name,
    building.floors.length,
    isVideoFailedForCurrentClip,
    prefersReducedMotion,
    hasIntroVideoSrc,
  ]);

  const showBufferingIndicator =
    activeStage === 'video' && (isBuffering || (slowLoadNotice && !videoFrameReady));

  const gateButtonText =
    prefersReducedMotion || !hasIntroVideoSrc ? 'Open Floor Selection' : 'Tap to Explore';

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
                      ? `Open Floor Selection — Static entrance for ${building.name}`
                      : `Tap to Explore — Play entrance video for ${building.name}`
                  }
                  onClick={handleExploreEntrance}
                >
                  <span className={styles.entrancePill}>
                    <span className={styles.entrancePillDot} aria-hidden="true" />
                    <span>{gateButtonText}</span>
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
                  {prefersReducedMotion && hasIntroVideoSrc ? (
                    <p className={styles.reducedMotionPill}>
                      Reduced motion active — static entrance; choose Play Entrance Video
                      to watch.
                    </p>
                  ) : null}
                  <div className={styles.introDock}>
                    {prefersReducedMotion && hasIntroVideoSrc ? (
                      <button
                        type="button"
                        onClick={handleExplicitPlayVideo}
                        className={styles.dockButton}
                      >
                        Play Entrance Video
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSkipIntro}
                        className={styles.dockSecondaryButton}
                      >
                        Skip to Floor Selection
                      </button>
                    )}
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
                        onClick={handleExplicitPlayVideo}
                        className={styles.dockSecondaryButton}
                      >
                        {prefersReducedMotion
                          ? '↺ Watch Entrance Video'
                          : '↺ Replay Intro Video'}
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={handleReturnToEntrance}
                      className={styles.dockSecondaryButton}
                      aria-label="Return to Entrance Gate"
                    >
                      ← Entrance
                    </button>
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

                    {prefersReducedMotion && hasIntroVideoSrc ? (
                      <>
                        <p className={styles.standardStatusNotice} role="status">
                          Reduced motion is enabled — the entrance stays static and
                          opens the floor selector directly, or choose Play Entrance
                          Video below.
                        </p>
                        <button
                          type="button"
                          onClick={handleExplicitPlayVideo}
                          className={styles.standardSkipIntroButton}
                        >
                          Play Entrance Video
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSkipIntro}
                        className={styles.standardSkipIntroButton}
                      >
                        Skip to Floor Selection
                      </button>
                    )}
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

                    <div className={styles.replayRow}>
                      {hasIntroVideoSrc ? (
                        prefersReducedMotion ? (
                          <div className={styles.optInSection}>
                            <button
                              type="button"
                              className={`${layoutStyles.secondaryButton} ${styles.secondaryControl}`}
                              onClick={handleExplicitPlayVideo}
                            >
                              ↺ Watch Entrance Video
                            </button>
                            <p className={styles.optInNote}>
                              Reduced motion is enabled in your system preferences.
                              Choose this control to play the entrance approach video
                              explicitly.
                            </p>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className={`${layoutStyles.secondaryButton} ${styles.replayButton}`}
                            onClick={handleExplicitPlayVideo}
                          >
                            ↺ Replay Intro Video
                          </button>
                        )
                      ) : null}

                      <button
                        type="button"
                        className={`${layoutStyles.secondaryButton} ${styles.replayButton}`}
                        onClick={handleReturnToEntrance}
                        aria-label="Return to Entrance Gate"
                      >
                        ← Entrance
                      </button>
                    </div>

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
