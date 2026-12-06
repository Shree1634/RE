import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';

type UseScrollScrubVideoOptions = {
  desktopRunwayRef: RefObject<HTMLElement | null>;
  desktopStickyRef: RefObject<HTMLElement | null>;
  mobileRunwayRef: RefObject<HTMLElement | null>;
  mobileStickyRef: RefObject<HTMLElement | null>;
  videoRef: RefObject<HTMLVideoElement | null>;
  hasVideoSrc: boolean;
  initialStage: 'intro' | 'stage-two';
  onStageTwoEntered?: () => void;
};

type NetworkInfoLike = {
  saveData?: boolean;
  effectiveType?: string;
};

const STAGE_TWO_ENTER_THRESHOLD = 0.995;
const STAGE_TWO_EXIT_THRESHOLD = 0.985;
const SEEK_STEP_MIN_SECONDS = 0.015;
const SEEK_WATCHDOG_MS = 260;
const SLOW_VIDEO_THRESHOLD_MS = 4000;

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

export function useScrollScrubVideo({
  desktopRunwayRef,
  desktopStickyRef,
  mobileRunwayRef,
  mobileStickyRef,
  videoRef,
  hasVideoSrc,
  initialStage,
  onStageTwoEntered,
}: UseScrollScrubVideoOptions) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(
    readPrefersReducedMotion,
  );
  const [isConstrainedNetwork] = useState<boolean>(readIsConstrainedConnection);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoSlowLoad, setVideoSlowLoad] = useState(false);

  const shouldUseVideo =
    hasVideoSrc && !videoFailed && !prefersReducedMotion && !isConstrainedNetwork;

  const [isStageTwo, setIsStageTwo] = useState<boolean>(
    () => initialStage === 'stage-two' || !shouldUseVideo,
  );
  const [progress, setProgress] = useState<number>(() =>
    initialStage === 'stage-two' || !shouldUseVideo ? 1 : 0,
  );

  const progressRef = useRef(progress);
  const isStageTwoRef = useRef(isStageTwo);
  const runwayMetricsRef = useRef({ startY: 0, scrollSpan: 0 });
  const rafIdRef = useRef<number | null>(null);
  const isSeekingRef = useRef(false);
  const pendingSeekTimeRef = useRef<number | null>(null);
  const lastAssignedTimeRef = useRef<number>(-1);
  const seekWatchdogRef = useRef<number | null>(null);
  const restoredScrollRef = useRef(false);
  const restoreLockUntilRef = useRef(0);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    isStageTwoRef.current = isStageTwo;
  }, [isStageTwo]);

  // Listen to runtime reduced-motion toggles (including Chrome DevTools emulation).
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => {
      setPrefersReducedMotion(mq.matches);
      if (mq.matches) {
        isStageTwoRef.current = true;
        progressRef.current = 1;
        setIsStageTwo(true);
        setProgress(1);
      }
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Collapse immediately to Stage Two if video is unavailable or failed.
  useEffect(() => {
    if (!shouldUseVideo && !isStageTwoRef.current) {
      isStageTwoRef.current = true;
      progressRef.current = 1;
      setIsStageTwo(true);
      setProgress(1);
    }
  }, [shouldUseVideo]);

  // Surface a non-blocking slow-load notice if the intro clip is still buffering after 4s.
  useEffect(() => {
    if (!shouldUseVideo || videoReady || isStageTwo) {
      setVideoSlowLoad(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setVideoSlowLoad(true);
    }, SLOW_VIDEO_THRESHOLD_MS);
    return () => window.clearTimeout(timer);
  }, [shouldUseVideo, videoReady, isStageTwo]);

  const measureRunway = useCallback(() => {
    const desktopRunway = desktopRunwayRef.current;
    const desktopSticky = desktopStickyRef.current;
    const mobileRunway = mobileRunwayRef.current;
    const mobileSticky = mobileStickyRef.current;

    const useDesktopSticky = Boolean(
      desktopRunway &&
        desktopSticky &&
        typeof window !== 'undefined' &&
        window.getComputedStyle(desktopSticky).position === 'sticky',
    );

    const activeRunway = useDesktopSticky ? desktopRunway : mobileRunway;
    const activeSticky = useDesktopSticky ? desktopSticky : mobileSticky;
    if (!activeRunway) {
      return { startY: 0, scrollSpan: 0 };
    }

    const runwayRect = activeRunway.getBoundingClientRect();
    const stickyRect = activeSticky?.getBoundingClientRect();
    const stickyStyleTop =
      activeSticky && typeof window !== 'undefined'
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
  }, [desktopRunwayRef, desktopStickyRef, mobileRunwayRef, mobileStickyRef]);

  const clearSeekWatchdog = useCallback(() => {
    if (seekWatchdogRef.current !== null) {
      window.clearTimeout(seekWatchdogRef.current);
      seekWatchdogRef.current = null;
    }
  }, []);

  const scheduleVideoSeek = useCallback(
    (targetTime: number) => {
      const video = videoRef.current;
      if (!video || !shouldUseVideo || video.readyState < 1) {
        return;
      }
      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) {
        return;
      }

      const clamped = Math.min(Math.max(targetTime, 0), duration);
      const isEndpoint = clamped === 0 || Math.abs(clamped - duration) < 0.002;
      if (
        !isEndpoint &&
        lastAssignedTimeRef.current >= 0 &&
        Math.abs(clamped - lastAssignedTimeRef.current) < SEEK_STEP_MIN_SECONDS
      ) {
        return;
      }

      if (Math.abs(video.currentTime - clamped) < 0.001) {
        lastAssignedTimeRef.current = clamped;
        return;
      }

      if (isSeekingRef.current || video.seeking) {
        pendingSeekTimeRef.current = clamped;
        return;
      }

      try {
        if (!video.paused && typeof video.pause === 'function') {
          video.pause();
        }
        isSeekingRef.current = true;
        pendingSeekTimeRef.current = null;
        lastAssignedTimeRef.current = clamped;
        video.currentTime = clamped;

        clearSeekWatchdog();
        seekWatchdogRef.current = window.setTimeout(() => {
          isSeekingRef.current = false;
          const queued = pendingSeekTimeRef.current;
          pendingSeekTimeRef.current = null;
          if (queued !== null) {
            scheduleVideoSeek(queued);
          }
        }, SEEK_WATCHDOG_MS);
      } catch {
        isSeekingRef.current = false;
      }
    },
    [clearSeekWatchdog, shouldUseVideo, videoRef],
  );

  // When returning from deep routes into Stage Two, lock restoration briefly against post-hashchange fragment scrolls.
  useLayoutEffect(() => {
    if (restoredScrollRef.current) {
      return;
    }
    restoredScrollRef.current = true;
    if (initialStage === 'stage-two' && shouldUseVideo) {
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
        window.requestAnimationFrame(() => {
          if (restoreLockUntilRef.current > Date.now()) {
            syncToEnd();
          }
        });
      }
    }
  }, [initialStage, measureRunway, shouldUseVideo]);

  const applyScrollProgress = useCallback(() => {
    rafIdRef.current = null;
    if (!shouldUseVideo) {
      return;
    }

    const { startY, scrollSpan } = measureRunway();
    if (scrollSpan <= 0) {
      return;
    }

    const nextProgress = clamp01((window.scrollY - startY) / scrollSpan);
    if (
      restoreLockUntilRef.current > Date.now() &&
      nextProgress < STAGE_TWO_EXIT_THRESHOLD
    ) {
      if (typeof window.scrollTo === 'function') {
        window.scrollTo({
          top: startY + scrollSpan,
          behavior: 'instant' as ScrollBehavior,
        });
      }
      return;
    }

    progressRef.current = nextProgress;
    setProgress(nextProgress);

    if (!isStageTwoRef.current && nextProgress >= STAGE_TWO_ENTER_THRESHOLD) {
      isStageTwoRef.current = true;
      setIsStageTwo(true);
      onStageTwoEntered?.();
    } else if (isStageTwoRef.current && nextProgress < STAGE_TWO_EXIT_THRESHOLD) {
      isStageTwoRef.current = false;
      setIsStageTwo(false);
    }

    const video = videoRef.current;
    if (video && Number.isFinite(video.duration) && video.duration > 0) {
      const effectiveProgress =
        nextProgress >= STAGE_TWO_ENTER_THRESHOLD ? 1 : nextProgress;
      scheduleVideoSeek(effectiveProgress * video.duration);
    }
  }, [measureRunway, onStageTwoEntered, scheduleVideoSeek, shouldUseVideo, videoRef]);

  useEffect(() => {
    if (!shouldUseVideo) {
      return;
    }

    measureRunway();

    const handleScroll = () => {
      if (rafIdRef.current === null) {
        rafIdRef.current = window.requestAnimationFrame(applyScrollProgress);
      }
    };

    const handleResize = () => {
      measureRunway();
      if (isStageTwoRef.current && restoredScrollRef.current) {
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
      });
      if (desktopRunwayRef.current) observer.observe(desktopRunwayRef.current);
      if (mobileRunwayRef.current) observer.observe(mobileRunwayRef.current);
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('wheel', clearRestoreLock);
      window.removeEventListener('touchstart', clearRestoreLock);
      window.removeEventListener('keydown', clearRestoreLock);
      observer?.disconnect();
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      clearSeekWatchdog();
    };
  }, [
    applyScrollProgress,
    clearSeekWatchdog,
    desktopRunwayRef,
    measureRunway,
    mobileRunwayRef,
    shouldUseVideo,
  ]);

  const handleVideoLoadedMetadata = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    if (!video.paused && typeof video.pause === 'function') {
      try {
        video.pause();
      } catch {
        // Ignore unimplemented media controls in non-browser DOM shims.
      }
    }
    const targetTime =
      isStageTwoRef.current && Number.isFinite(video.duration)
        ? video.duration
        : progressRef.current * (Number.isFinite(video.duration) ? video.duration : 0);
    if (Number.isFinite(targetTime) && targetTime >= 0) {
      scheduleVideoSeek(targetTime);
    }
  }, [scheduleVideoSeek, videoRef]);

  const handleVideoLoadedData = useCallback(() => {
    setVideoReady(true);
    setVideoSlowLoad(false);
    handleVideoLoadedMetadata();
  }, [handleVideoLoadedMetadata]);

  const handleVideoSeeked = useCallback(() => {
    isSeekingRef.current = false;
    clearSeekWatchdog();
    const queued = pendingSeekTimeRef.current;
    pendingSeekTimeRef.current = null;
    if (queued !== null) {
      scheduleVideoSeek(queued);
    }
  }, [clearSeekWatchdog, scheduleVideoSeek]);

  const handleVideoError = useCallback(() => {
    setVideoFailed(true);
    isStageTwoRef.current = true;
    progressRef.current = 1;
    setIsStageTwo(true);
    setProgress(1);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const handleSkipIntro = useCallback(() => {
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

    const video = videoRef.current;
    if (video && Number.isFinite(video.duration) && video.duration > 0) {
      scheduleVideoSeek(video.duration);
    }
  }, [measureRunway, onStageTwoEntered, scheduleVideoSeek, videoRef]);

  return {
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
  };
}
