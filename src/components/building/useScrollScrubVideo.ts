import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';

export type ScrollScrubMode =
  | 'scroll-scrubbing-active'
  | 'reduced-motion-bypass'
  | 'video-loading'
  | 'video-unavailable';

export type ScrollScrubTelemetry = {
  mode: ScrollScrubMode;
  videoMounted: boolean;
  prefersReducedMotion: boolean;
  reducedMotionOptIn: boolean;
  runwayProgress: number;
  scrollProgressPercent: number;
  targetTimeSec: number;
  currentTimeSec: number;
  durationSec: number;
  isSeeking: boolean;
  pendingSeekTimeSec: number | null;
  startY: number;
  scrollSpanPx: number;
  scrollY: number;
  readyState: number;
};

export type UseScrollScrubVideoOptions = {
  /** Primary unified sticky track container (preferred reusable wiring). */
  runwayRef?: RefObject<HTMLElement | null>;
  stickyRef?: RefObject<HTMLElement | null>;
  /** Optional legacy split track refs if desktop & mobile use separate sticky containers. */
  desktopRunwayRef?: RefObject<HTMLElement | null>;
  desktopStickyRef?: RefObject<HTMLElement | null>;
  mobileRunwayRef?: RefObject<HTMLElement | null>;
  mobileStickyRef?: RefObject<HTMLElement | null>;
  videoRef: RefObject<HTMLVideoElement | null>;
  hasVideoSrc: boolean;
  /** Changing videoSrc resets ready/failed states cleanly when reusing the hook across sources. */
  videoSrc?: string;
  initialStage: 'intro' | 'stage-two';
  initialReducedMotionOptIn?: boolean;
  thresholds?: {
    enter?: number;
    exit?: number;
  };
  seek?: {
    minStepSeconds?: number;
    watchdogMs?: number;
    settleDelayMs?: number;
  };
  slowLoadThresholdMs?: number;
  enableDebugTelemetry?: boolean;
  layoutKey?: string | number;
  onStageTwoEntered?: () => void;
  onReplayIntro?: () => void;
  onReducedMotionOptIn?: () => void;
};

type NetworkInfoLike = {
  saveData?: boolean;
  effectiveType?: string;
};

const DEFAULT_STAGE_TWO_ENTER_THRESHOLD = 0.995;
const DEFAULT_STAGE_TWO_EXIT_THRESHOLD = 0.985;
// Aligned just below a 24 fps frame interval (41.67 ms) so slower runways do not enqueue sub-frame seeks,
// while a trailing settle timer always commits the exact final frame once scrolling stops.
const DEFAULT_SEEK_STEP_MIN_SECONDS = 0.036;
const DEFAULT_SEEK_WATCHDOG_MS = 260;
const MAX_SEEK_WATCHDOG_REARM_MS = 750;
const DEFAULT_SETTLE_DELAY_MS = 100;
const DEFAULT_SLOW_VIDEO_THRESHOLD_MS = 4000;

function readPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function readIsConstrainedConnection(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  const conn = (navigator as Navigator & { connection?: NetworkInfoLike }).connection;
  if (!conn) {
    return false;
  }
  return Boolean(
    conn.saveData ||
      conn.effectiveType === 'slow-2g' ||
      conn.effectiveType === '2g',
  );
}

function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

function readDuration(video: HTMLVideoElement | null): number {
  if (!video || !Number.isFinite(video.duration) || video.duration <= 0) {
    return 0;
  }
  return video.duration;
}

function ensureMutedAndPaused(video: HTMLVideoElement): void {
  if (!video.muted) {
    video.muted = true;
  }
  if (!video.defaultMuted) {
    video.defaultMuted = true;
  }
  if (!video.paused && typeof video.pause === 'function') {
    try {
      video.pause();
    } catch {
      // Ignore unimplemented media methods in test DOM shims.
    }
  }
}

export function useScrollScrubVideo({
  runwayRef,
  stickyRef,
  desktopRunwayRef,
  desktopStickyRef,
  mobileRunwayRef,
  mobileStickyRef,
  videoRef,
  hasVideoSrc,
  videoSrc,
  initialStage,
  initialReducedMotionOptIn = false,
  thresholds,
  seek,
  slowLoadThresholdMs = DEFAULT_SLOW_VIDEO_THRESHOLD_MS,
  enableDebugTelemetry = false,
  layoutKey,
  onStageTwoEntered,
  onReplayIntro,
  onReducedMotionOptIn,
}: UseScrollScrubVideoOptions) {
  const enterThreshold = thresholds?.enter ?? DEFAULT_STAGE_TWO_ENTER_THRESHOLD;
  const exitThreshold = thresholds?.exit ?? DEFAULT_STAGE_TWO_EXIT_THRESHOLD;
  const minStepSeconds = seek?.minStepSeconds ?? DEFAULT_SEEK_STEP_MIN_SECONDS;
  const watchdogMs = seek?.watchdogMs ?? DEFAULT_SEEK_WATCHDOG_MS;
  const settleDelayMs = seek?.settleDelayMs ?? DEFAULT_SETTLE_DELAY_MS;
  const collectTelemetry = import.meta.env.DEV && enableDebugTelemetry;

  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(
    readPrefersReducedMotion,
  );
  const [reducedMotionOptIn, setReducedMotionOptIn] = useState<boolean>(
    initialReducedMotionOptIn,
  );
  const [isConstrainedNetwork] = useState<boolean>(readIsConstrainedConnection);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoSlowLoad, setVideoSlowLoad] = useState(false);

  const isReducedMotionBypassed = prefersReducedMotion && !reducedMotionOptIn;
  const shouldUseVideo =
    hasVideoSrc && !videoFailed && !isReducedMotionBypassed && !isConstrainedNetwork;
  const scrubMode: ScrollScrubMode =
    !hasVideoSrc || videoFailed || isConstrainedNetwork
      ? 'video-unavailable'
      : isReducedMotionBypassed
        ? 'reduced-motion-bypass'
        : videoReady
          ? 'scroll-scrubbing-active'
          : 'video-loading';

  const [isStageTwo, setIsStageTwo] = useState<boolean>(
    () => initialStage === 'stage-two' || !shouldUseVideo,
  );
  const [progress, setProgress] = useState<number>(() =>
    initialStage === 'stage-two' || !shouldUseVideo ? 1 : 0,
  );
  const [scrubTelemetry, setScrubTelemetry] = useState<ScrollScrubTelemetry | null>(
    null,
  );

  const progressRef = useRef(progress);
  const isStageTwoRef = useRef(isStageTwo);
  const runwayMetricsRef = useRef({ startY: 0, scrollSpan: 0 });
  const rafIdRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const isSeekingRef = useRef(false);
  const pendingSeekTimeRef = useRef<number | null>(null);
  const lastAssignedTimeRef = useRef<number>(-1);
  const latestTargetTimeRef = useRef<number>(0);
  const seekWatchdogRef = useRef<number | null>(null);
  const restoreLockUntilRef = useRef(0);
  const initialStageOnMountRef = useRef(initialStage);
  const wasStageTwoReturnRef = useRef(initialStage === 'stage-two');

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    isStageTwoRef.current = isStageTwo;
  }, [isStageTwo]);

  // Reset per-source status cleanly when reused across different videos.
  useEffect(() => {
    setVideoFailed(false);
    setVideoReady(false);
    setVideoSlowLoad(false);
    lastAssignedTimeRef.current = -1;
    pendingSeekTimeRef.current = null;
    isSeekingRef.current = false;
  }, [videoSrc]);

  const emitTelemetry = useCallback(() => {
    if (!collectTelemetry) {
      return;
    }
    const video = shouldUseVideo ? videoRef.current : null;
    const durationSec = readDuration(video);
    const { startY, scrollSpan } = shouldUseVideo
      ? runwayMetricsRef.current
      : { startY: 0, scrollSpan: 0 };
    const rawProgress = shouldUseVideo ? progressRef.current : 1;
    setScrubTelemetry({
      mode: scrubMode,
      videoMounted: shouldUseVideo,
      prefersReducedMotion,
      reducedMotionOptIn,
      runwayProgress: Math.round(rawProgress * 1000) / 1000,
      scrollProgressPercent: Math.round(rawProgress * 100),
      targetTimeSec: shouldUseVideo
        ? Math.round(latestTargetTimeRef.current * 1000) / 1000
        : 0,
      currentTimeSec:
        video && Number.isFinite(video.currentTime)
          ? Math.round(video.currentTime * 1000) / 1000
          : 0,
      durationSec: Math.round(durationSec * 1000) / 1000,
      isSeeking: Boolean(shouldUseVideo && (isSeekingRef.current || video?.seeking)),
      pendingSeekTimeSec:
        shouldUseVideo && pendingSeekTimeRef.current !== null
          ? Math.round(pendingSeekTimeRef.current * 1000) / 1000
          : null,
      startY: Math.round(startY),
      scrollSpanPx: Math.round(scrollSpan),
      scrollY: typeof window !== 'undefined' ? Math.round(window.scrollY) : 0,
      readyState: video?.readyState ?? 0,
    });
  }, [
    collectTelemetry,
    prefersReducedMotion,
    reducedMotionOptIn,
    scrubMode,
    shouldUseVideo,
    videoRef,
  ]);

  useEffect(() => {
    if (!collectTelemetry) {
      setScrubTelemetry(null);
      return;
    }
    emitTelemetry();
  }, [collectTelemetry, emitTelemetry, isStageTwo, scrubMode, shouldUseVideo, videoReady]);

  const clearSeekWatchdog = useCallback(() => {
    if (seekWatchdogRef.current !== null) {
      window.clearTimeout(seekWatchdogRef.current);
      seekWatchdogRef.current = null;
    }
  }, []);

  const clearSettleTimer = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  }, []);

  const clearAsyncSchedulers = useCallback(() => {
    if (rafIdRef.current !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    clearSeekWatchdog();
    clearSettleTimer();
    pendingSeekTimeRef.current = null;
    isSeekingRef.current = false;
  }, [clearSeekWatchdog, clearSettleTimer]);

  const releaseVideoDecoder = useCallback(
    (explicitVideo?: HTMLVideoElement | null) => {
      const video = explicitVideo ?? videoRef.current;
      if (!video) {
        return;
      }
      ensureMutedAndPaused(video);
      try {
        video.removeAttribute('src');
        for (const source of video.querySelectorAll('source')) {
          source.removeAttribute('src');
        }
        if (typeof video.load === 'function') {
          video.load();
        }
      } catch {
        // Ignore read-only media attributes in simulated test DOM environments.
      }
    },
    [videoRef],
  );

  // Listen to runtime reduced-motion toggles (including Chrome DevTools emulation).
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => {
      setPrefersReducedMotion(mq.matches);
      if (mq.matches) {
        clearAsyncSchedulers();
        restoreLockUntilRef.current = 0;
        setReducedMotionOptIn(false);
        isStageTwoRef.current = true;
        progressRef.current = 1;
        setIsStageTwo(true);
        setProgress(1);
        if (typeof window.scrollTo === 'function') {
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }
      }
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, [clearAsyncSchedulers]);

  // Collapse immediately to Stage Two if video is unavailable, constrained, or failed.
  useEffect(() => {
    if (!shouldUseVideo && !isStageTwoRef.current) {
      isStageTwoRef.current = true;
      progressRef.current = 1;
      setIsStageTwo(true);
      setProgress(1);
    }
  }, [shouldUseVideo]);

  // Surface a non-blocking slow-load notice if the intro clip is still buffering past threshold.
  useEffect(() => {
    if (!shouldUseVideo || videoReady || isStageTwo) {
      setVideoSlowLoad(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setVideoSlowLoad(true);
    }, slowLoadThresholdMs);
    return () => window.clearTimeout(timer);
  }, [isStageTwo, shouldUseVideo, slowLoadThresholdMs, videoReady]);

  const measureRunway = useCallback(() => {
    const primaryRunway = runwayRef?.current ?? null;
    const primarySticky = stickyRef?.current ?? null;
    let activeRunway = primaryRunway;
    let activeSticky = primarySticky;

    if (!activeRunway) {
      const desktopRunway = desktopRunwayRef?.current ?? null;
      const desktopSticky = desktopStickyRef?.current ?? null;
      const mobileRunway = mobileRunwayRef?.current ?? null;
      const mobileSticky = mobileStickyRef?.current ?? null;
      const useDesktopSticky = Boolean(
        desktopRunway &&
          desktopSticky &&
          typeof window !== 'undefined' &&
          window.getComputedStyle(desktopSticky).position === 'sticky',
      );
      activeRunway = useDesktopSticky ? desktopRunway : mobileRunway;
      activeSticky = useDesktopSticky ? desktopSticky : mobileSticky;
    }

    if (!activeRunway || typeof window === 'undefined') {
      runwayMetricsRef.current = { startY: 0, scrollSpan: 0 };
      return runwayMetricsRef.current;
    }

    const runwayRect = activeRunway.getBoundingClientRect();
    const stickyRect = activeSticky?.getBoundingClientRect();
    const stickyStyleTop = activeSticky
      ? Number.parseFloat(window.getComputedStyle(activeSticky).top) || 0
      : 0;
    const stickyHeight = stickyRect ? stickyRect.height : window.innerHeight;

    const startY = Math.max(0, runwayRect.top + window.scrollY - stickyStyleTop);
    const unstickSpan = Math.max(0, runwayRect.height - stickyHeight);
    const maxDocScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    const reachableSpan = Math.max(0, maxDocScroll - startY);
    const scrollSpan =
      unstickSpan > 0 && reachableSpan > 0
        ? Math.min(unstickSpan, reachableSpan)
        : unstickSpan;

    runwayMetricsRef.current = { startY, scrollSpan };
    return runwayMetricsRef.current;
  }, [
    desktopRunwayRef,
    desktopStickyRef,
    mobileRunwayRef,
    mobileStickyRef,
    runwayRef,
    stickyRef,
  ]);

  const scheduleVideoSeek = useCallback(
    (targetTime: number, options?: { exact?: boolean }) => {
      const video = videoRef.current;
      if (!video || !shouldUseVideo || video.readyState < 1) {
        return;
      }
      const duration = readDuration(video);
      if (duration <= 0) {
        return;
      }

      const clamped = Math.min(Math.max(targetTime, 0), duration);
      latestTargetTimeRef.current = clamped;
      const isEndpoint = clamped === 0 || Math.abs(clamped - duration) < 0.002;
      const forceExact = Boolean(options?.exact || isEndpoint);

      // Single-flight latest-wins coalescing BEFORE step thresholds so micro-reversals overwrite stale pending targets.
      if (isSeekingRef.current || video.seeking) {
        pendingSeekTimeRef.current = clamped;
        emitTelemetry();
        return;
      }

      if (
        !forceExact &&
        lastAssignedTimeRef.current >= 0 &&
        Math.abs(clamped - lastAssignedTimeRef.current) < minStepSeconds
      ) {
        emitTelemetry();
        return;
      }

      if (Math.abs(video.currentTime - clamped) < 0.001) {
        lastAssignedTimeRef.current = clamped;
        emitTelemetry();
        return;
      }

      try {
        ensureMutedAndPaused(video);
        isSeekingRef.current = true;
        pendingSeekTimeRef.current = null;
        lastAssignedTimeRef.current = clamped;
        video.currentTime = clamped;
        emitTelemetry();

        const armWatchdog = (delayMs: number) => {
          clearSeekWatchdog();
          seekWatchdogRef.current = window.setTimeout(() => {
            if (video.seeking && delayMs < MAX_SEEK_WATCHDOG_REARM_MS) {
              armWatchdog(MAX_SEEK_WATCHDOG_REARM_MS);
              return;
            }
            isSeekingRef.current = false;
            const queued = pendingSeekTimeRef.current;
            pendingSeekTimeRef.current = null;
            emitTelemetry();
            if (queued !== null) {
              scheduleVideoSeek(queued, { exact: true });
            }
          }, delayMs);
        };
        armWatchdog(watchdogMs);
      } catch {
        isSeekingRef.current = false;
      }
    },
    [clearSeekWatchdog, emitTelemetry, minStepSeconds, shouldUseVideo, videoRef, watchdogMs],
  );

  // Manage mount scroll position cleanly: return-to-stage-two locks end of runway; fresh intro starts strictly at y=0.
  useLayoutEffect(() => {
    const mountStage = initialStageOnMountRef.current;
    let mountRafId: number | null = null;
    if (mountStage === 'stage-two' && shouldUseVideo) {
      wasStageTwoReturnRef.current = true;
      restoreLockUntilRef.current = Date.now() + 450;
      const syncToEnd = () => {
        const { startY, scrollSpan } = measureRunway();
        if (scrollSpan > 0 && typeof window.scrollTo === 'function') {
          window.scrollTo({
            top: startY + scrollSpan,
            behavior: 'instant' as ScrollBehavior,
          });
        }
      };
      syncToEnd();
      if (typeof window.requestAnimationFrame === 'function') {
        mountRafId = window.requestAnimationFrame(() => {
          if (restoreLockUntilRef.current > Date.now()) {
            syncToEnd();
          }
        });
      }
    } else if (
      mountStage === 'intro' &&
      shouldUseVideo &&
      typeof window !== 'undefined' &&
      window.scrollY > 0 &&
      typeof window.scrollTo === 'function'
    ) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }

    return () => {
      if (mountRafId !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(mountRafId);
      }
    };
  }, [measureRunway, shouldUseVideo]);

  const commitProgressUI = useCallback(
    (nextProgress: number) => {
      const prevCommitted = progressRef.current;
      progressRef.current = nextProgress;
      // Quantize UI React state updates to 0.5% increments while retaining exact float in progressRef for seeking.
      if (
        Math.round(nextProgress * 200) !== Math.round(prevCommitted * 200) ||
        nextProgress === 0 ||
        nextProgress === 1
      ) {
        setProgress(nextProgress);
      }
    },
    [],
  );

  const scheduleSettleSeek = useCallback(() => {
    clearSettleTimer();
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      const video = videoRef.current;
      const duration = readDuration(video);
      if (!video || !shouldUseVideo || duration <= 0) {
        return;
      }
      const exactTarget = clamp01(progressRef.current) * duration;
      if (Math.abs(video.currentTime - exactTarget) > 0.004) {
        scheduleVideoSeek(exactTarget, { exact: true });
      }
    }, settleDelayMs);
  }, [clearSettleTimer, scheduleVideoSeek, settleDelayMs, shouldUseVideo, videoRef]);

  const applyScrollProgress = useCallback(() => {
    rafIdRef.current = null;
    if (!shouldUseVideo || typeof window === 'undefined') {
      return;
    }

    let { startY, scrollSpan } = runwayMetricsRef.current;
    if (scrollSpan <= 0) {
      ({ startY, scrollSpan } = measureRunway());
    }
    if (scrollSpan <= 0) {
      return;
    }

    const nextProgress = clamp01((window.scrollY - startY) / scrollSpan);
    if (
      restoreLockUntilRef.current > Date.now() &&
      nextProgress < exitThreshold
    ) {
      if (typeof window.scrollTo === 'function') {
        window.scrollTo({
          top: startY + scrollSpan,
          behavior: 'instant' as ScrollBehavior,
        });
      }
      return;
    }

    commitProgressUI(nextProgress);

    let stageChanged = false;
    if (!isStageTwoRef.current && nextProgress >= enterThreshold) {
      isStageTwoRef.current = true;
      setIsStageTwo(true);
      stageChanged = true;
      onStageTwoEntered?.();
    } else if (isStageTwoRef.current && nextProgress < exitThreshold) {
      isStageTwoRef.current = false;
      wasStageTwoReturnRef.current = false;
      setIsStageTwo(false);
      stageChanged = true;
    }

    if (stageChanged) {
      window.requestAnimationFrame(() => {
        measureRunway();
        emitTelemetry();
      });
    }

    const video = videoRef.current;
    const duration = readDuration(video);
    if (duration > 0) {
      const effectiveProgress = nextProgress >= enterThreshold ? 1 : nextProgress;
      scheduleVideoSeek(effectiveProgress * duration);
      scheduleSettleSeek();
    } else {
      emitTelemetry();
    }
  }, [
    commitProgressUI,
    emitTelemetry,
    enterThreshold,
    exitThreshold,
    measureRunway,
    onStageTwoEntered,
    scheduleSettleSeek,
    scheduleVideoSeek,
    shouldUseVideo,
    videoRef,
  ]);

  useEffect(() => {
    if (!shouldUseVideo || typeof window === 'undefined') {
      return;
    }

    measureRunway();
    emitTelemetry();

    const handleScroll = () => {
      if (rafIdRef.current === null) {
        rafIdRef.current = window.requestAnimationFrame(applyScrollProgress);
      }
    };

    const handleResize = () => {
      const { startY, scrollSpan } = measureRunway();
      if (isStageTwoRef.current && scrollSpan > 0 && wasStageTwoReturnRef.current) {
        if (typeof window.scrollTo === 'function') {
          window.scrollTo({
            top: startY + scrollSpan,
            behavior: 'instant' as ScrollBehavior,
          });
        }
        emitTelemetry();
        return;
      }
      handleScroll();
    };

    const clearRestoreLock = () => {
      restoreLockUntilRef.current = 0;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    window.addEventListener('wheel', clearRestoreLock, { passive: true });
    window.addEventListener('touchstart', clearRestoreLock, { passive: true });
    window.addEventListener('keydown', clearRestoreLock, { passive: true });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(() => {
        measureRunway();
        emitTelemetry();
      });
      for (const candidate of [
        runwayRef?.current,
        stickyRef?.current,
        desktopRunwayRef?.current,
        desktopStickyRef?.current,
        mobileRunwayRef?.current,
        mobileStickyRef?.current,
      ]) {
        if (candidate) {
          observer.observe(candidate);
        }
      }
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('wheel', clearRestoreLock);
      window.removeEventListener('touchstart', clearRestoreLock);
      window.removeEventListener('keydown', clearRestoreLock);
      observer?.disconnect();
      clearAsyncSchedulers();
    };
  }, [
    applyScrollProgress,
    clearAsyncSchedulers,
    desktopRunwayRef,
    desktopStickyRef,
    emitTelemetry,
    measureRunway,
    mobileRunwayRef,
    mobileStickyRef,
    runwayRef,
    shouldUseVideo,
    stickyRef,
  ]);

  const prevLayoutKeyRef = useRef<string | number | undefined>(layoutKey);

  useLayoutEffect(() => {
    if (prevLayoutKeyRef.current === layoutKey) {
      return;
    }
    prevLayoutKeyRef.current = layoutKey;

    if (!shouldUseVideo || typeof window === 'undefined') {
      return;
    }

    clearAsyncSchedulers();
    const { startY, scrollSpan } = measureRunway();
    if (scrollSpan > 0 && typeof window.scrollTo === 'function') {
      if (isStageTwoRef.current) {
        wasStageTwoReturnRef.current = true;
        restoreLockUntilRef.current = Date.now() + 250;
        window.scrollTo({
          top: startY + scrollSpan,
          behavior: 'instant' as ScrollBehavior,
        });
      } else {
        window.scrollTo({
          top: startY + clamp01(progressRef.current) * scrollSpan,
          behavior: 'instant' as ScrollBehavior,
        });
      }
    }
    emitTelemetry();
  }, [clearAsyncSchedulers, emitTelemetry, layoutKey, measureRunway, shouldUseVideo]);

  // Release decoder memory and cancel pending fetches only when <video> detaches on unmount, error, or reduced-motion collapse.
  // Capturing videoRef.current during setup ensures React 19 ref detachment (before passive effect cleanups) does not skip release.
  useEffect(() => {
    const video = videoRef.current;
    return () => {
      clearAsyncSchedulers();
      if (video && !video.isConnected) {
        releaseVideoDecoder(video);
      }
    };
  }, [clearAsyncSchedulers, releaseVideoDecoder, shouldUseVideo, videoRef, videoSrc]);

  const handleVideoLoadedMetadata = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    ensureMutedAndPaused(video);
    const duration = readDuration(video);
    if (duration > 0) {
      const targetTime = isStageTwoRef.current
        ? duration
        : progressRef.current * duration;
      scheduleVideoSeek(targetTime, { exact: true });
    } else {
      emitTelemetry();
    }
  }, [emitTelemetry, scheduleVideoSeek, videoRef]);

  const handleVideoLoadedData = useCallback(() => {
    setVideoReady(true);
    setVideoSlowLoad(false);
    handleVideoLoadedMetadata();
  }, [handleVideoLoadedMetadata]);

  const handleVideoSeeking = useCallback(() => {
    emitTelemetry();
  }, [emitTelemetry]);

  const handleVideoSeeked = useCallback(() => {
    isSeekingRef.current = false;
    clearSeekWatchdog();
    const queued = pendingSeekTimeRef.current;
    pendingSeekTimeRef.current = null;
    emitTelemetry();
    if (queued !== null) {
      scheduleVideoSeek(queued, { exact: true });
    }
  }, [clearSeekWatchdog, emitTelemetry, scheduleVideoSeek]);

  const handleVideoError = useCallback(() => {
    clearAsyncSchedulers();
    restoreLockUntilRef.current = 0;
    setVideoFailed(true);
    isStageTwoRef.current = true;
    progressRef.current = 1;
    setIsStageTwo(true);
    setProgress(1);
    releaseVideoDecoder();
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [clearAsyncSchedulers, releaseVideoDecoder]);

  const handleSkipIntro = useCallback(() => {
    clearAsyncSchedulers();
    restoreLockUntilRef.current = 0;
    wasStageTwoReturnRef.current = true;
    const { startY, scrollSpan } = measureRunway();
    isStageTwoRef.current = true;
    progressRef.current = 1;
    setIsStageTwo(true);
    setProgress(1);
    onStageTwoEntered?.();

    if (scrollSpan > 0 && typeof window.scrollTo === 'function') {
      window.scrollTo({
        top: startY + scrollSpan,
        behavior: 'instant' as ScrollBehavior,
      });
    }

    const duration = readDuration(videoRef.current);
    if (duration > 0) {
      latestTargetTimeRef.current = duration;
      scheduleVideoSeek(duration, { exact: true });
    } else {
      emitTelemetry();
    }
  }, [
    clearAsyncSchedulers,
    emitTelemetry,
    measureRunway,
    onStageTwoEntered,
    scheduleVideoSeek,
    videoRef,
  ]);

  const handleReplayIntro = useCallback(() => {
    if (!shouldUseVideo) {
      return;
    }
    clearAsyncSchedulers();
    restoreLockUntilRef.current = 0;
    wasStageTwoReturnRef.current = false;
    const { startY } = measureRunway();
    isStageTwoRef.current = false;
    progressRef.current = 0;
    latestTargetTimeRef.current = 0;
    setIsStageTwo(false);
    setProgress(0);
    onReplayIntro?.();

    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({
        top: startY > 0 ? startY : 0,
        behavior: 'instant' as ScrollBehavior,
      });
    }

    scheduleVideoSeek(0, { exact: true });
    emitTelemetry();
  }, [
    clearAsyncSchedulers,
    emitTelemetry,
    measureRunway,
    onReplayIntro,
    scheduleVideoSeek,
    shouldUseVideo,
  ]);

  const handleOptInReducedMotion = useCallback(() => {
    if (!hasVideoSrc || videoFailed || isConstrainedNetwork) {
      return;
    }
    clearAsyncSchedulers();
    restoreLockUntilRef.current = 0;
    wasStageTwoReturnRef.current = false;
    setReducedMotionOptIn(true);
    isStageTwoRef.current = false;
    progressRef.current = 0;
    latestTargetTimeRef.current = 0;
    setIsStageTwo(false);
    setProgress(0);
    onReducedMotionOptIn?.();

    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [
    clearAsyncSchedulers,
    hasVideoSrc,
    isConstrainedNetwork,
    onReducedMotionOptIn,
    videoFailed,
  ]);

  return {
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
    measureRunway,
    handleVideoLoadedMetadata,
    handleVideoLoadedData,
    handleVideoSeeking,
    handleVideoSeeked,
    handleVideoError,
    handleSkipIntro,
    handleReplayIntro,
    handleOptInReducedMotion,
  };
}
