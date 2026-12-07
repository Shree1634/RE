import { useEffect, useRef, useState, type ReactNode } from 'react';
import { HOTSPOT_DEBUG_BUILD_ENABLED } from '../../app/debug-config.ts';
import type { ImageAsset } from '../../types/property.ts';
import type { ImageMetrics } from '../hotspots/HotspotDebugBar.tsx';
import styles from './ImageStage.module.css';

type ImageStageProps = {
  asset: ImageAsset;
  loadingMode?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'auto' | 'low';
  progressiveHeroReveal?: boolean;
  allowRetry?: boolean;
  edgeToEdge?: boolean;
  variant?: 'default' | 'dark';
  sizes?: string;
  overlay?: ReactNode;
  mediaLayer?: ReactNode;
  showStatusBadge?: boolean;
  hideCaption?: boolean;
  debugMode?: boolean;
  emptyState?: {
    title: string;
    message: string;
  } | null;
  showMetadataNote?: boolean;
  onImageMetrics?: (metrics: ImageMetrics | null) => void;
};

type StageLoadState = 'loading' | 'loaded' | 'error';

type InnerMediaProps = {
  asset: ImageAsset;
  loadingMode: 'eager' | 'lazy';
  fetchPriority: 'high' | 'auto' | 'low';
  progressiveHeroReveal: boolean;
  allowRetry: boolean;
  sizesOverride?: string;
  showAssetKey: boolean;
  onStatusChange: (status: StageLoadState) => void;
  onMetricsChange?: (metrics: ImageMetrics | null) => void;
  onRetryLoaded?: () => void;
};

const SLOW_LOAD_THRESHOLD_MS = 4000;

function ImageStageMedia({
  asset,
  loadingMode,
  fetchPriority,
  progressiveHeroReveal,
  allowRetry,
  sizesOverride,
  showAssetKey,
  onStatusChange,
  onMetricsChange,
  onRetryLoaded,
}: InnerMediaProps) {
  const [status, setStatus] = useState<StageLoadState>(
    asset.src.trim().length > 0 ? 'loading' : 'error',
  );
  const [isSlowLoad, setIsSlowLoad] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const shouldRestoreErrorFocusRef = useRef(false);
  const wasRetryingRef = useRef(false);

  const imgRef = useRef<HTMLImageElement>(null);
  const loadingStatusRef = useRef<HTMLDivElement>(null);
  const retryButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (!img) {
      onStatusChange(asset.src.trim().length > 0 ? 'loading' : 'error');
      onMetricsChange?.(null);
      return;
    }

    if (img.complete) {
      const next: StageLoadState = img.naturalWidth > 0 ? 'loaded' : 'error';
      setStatus(next);
      onStatusChange(next);
      onMetricsChange?.(
        next === 'loaded'
          ? { naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight }
          : null,
      );
      return;
    }

    onStatusChange('loading');
    if (loadingMode !== 'eager') {
      return;
    }

    const timer = window.setTimeout(() => {
      setIsSlowLoad(true);
    }, SLOW_LOAD_THRESHOLD_MS);

    return () => window.clearTimeout(timer);
  }, [asset.src, loadingMode, onMetricsChange, onStatusChange, retryCount]);

  useEffect(() => {
    if (status === 'error' && shouldRestoreErrorFocusRef.current) {
      shouldRestoreErrorFocusRef.current = false;
      retryButtonRef.current?.focus();
    }
  }, [status]);

  const handleLoad = () => {
    const img = imgRef.current;
    shouldRestoreErrorFocusRef.current = false;
    const recoveredFromRetry = wasRetryingRef.current;
    wasRetryingRef.current = false;
    setStatus('loaded');
    setIsSlowLoad(false);
    onStatusChange('loaded');
    onMetricsChange?.(
      img && img.naturalWidth > 0
        ? { naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight }
        : null,
    );
    if (recoveredFromRetry) {
      window.requestAnimationFrame(() => {
        onRetryLoaded?.();
      });
    }
  };

  const handleError = () => {
    wasRetryingRef.current = false;
    setStatus('error');
    setIsSlowLoad(false);
    onStatusChange('error');
    onMetricsChange?.(null);
  };

  const handleRetry = () => {
    shouldRestoreErrorFocusRef.current = true;
    wasRetryingRef.current = true;
    setIsSlowLoad(false);
    setStatus('loading');
    onStatusChange('loading');
    setRetryCount((count) => count + 1);
    window.requestAnimationFrame(() => {
      loadingStatusRef.current?.focus({ preventScroll: true });
    });
  };

  if (status === 'error') {
    return (
      <div
        className={`${styles.stateOverlay} ${styles.fallbackState}`}
        role="status"
      >
        <svg
          className={styles.fallbackIcon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 16l5-5 4 4 3-3 6 4" />
          <circle cx="9" cy="9" r="1.5" />
        </svg>
        <p className={styles.fallbackTitle}>Visual pending — demo asset unavailable</p>
        <p className={styles.fallbackText}>{asset.alt}</p>
        {allowRetry && asset.src.trim().length > 0 ? (
          <button
            ref={retryButtonRef}
            type="button"
            className={styles.retryButton}
            onClick={handleRetry}
          >
            Retry Loading Visual
          </button>
        ) : null}
        {showAssetKey ? (
          <code className={styles.debugAssetKey}>
            asset:{asset.id} ({asset.src.trim() || 'empty src'})
          </code>
        ) : null}
      </div>
    );
  }

  // Only initial building-hero paint bypasses the loading backdrop for immediate LCP; slow loads (>4s) and retries still surface accessible feedback.
  const suppressInitialLoadingOverlay =
    progressiveHeroReveal && retryCount === 0 && !isSlowLoad;
  const showLoadingOverlay = status === 'loading' && !suppressInitialLoadingOverlay;
  const hideWhileLoading = showLoadingOverlay;

  const imgElement = (
    <img
      key={retryCount}
      ref={imgRef}
      className={`${styles.image} ${hideWhileLoading ? styles.imageHidden : ''}`}
      src={asset.src}
      srcSet={asset.srcSet}
      sizes={sizesOverride ?? asset.sizes}
      alt={asset.alt}
      width={asset.width}
      height={asset.height}
      loading={loadingMode}
      decoding="async"
      fetchPriority={fetchPriority}
      onLoad={handleLoad}
      onError={handleError}
    />
  );

  return (
    <>
      {showLoadingOverlay ? (
        <div
          ref={loadingStatusRef}
          tabIndex={-1}
          className={`${styles.stateOverlay} ${styles.loadingState}`}
          role="status"
          aria-live="polite"
        >
          <span className={styles.loadingLabel}>Loading visual…</span>
          {isSlowLoad ? (
            <p className={styles.slowLoadNote}>
              Still loading high-resolution architectural view…
            </p>
          ) : null}
        </div>
      ) : null}
      {asset.sources && asset.sources.length > 0 ? (
        <picture className={styles.picture}>
          {asset.sources.map((source) => (
            <source
              key={source.type}
              type={source.type}
              srcSet={source.srcSet}
              sizes={sizesOverride ?? source.sizes ?? asset.sizes}
            />
          ))}
          {imgElement}
        </picture>
      ) : (
        imgElement
      )}
    </>
  );
}

export function ImageStage({
  asset,
  loadingMode = 'lazy',
  fetchPriority = 'auto',
  progressiveHeroReveal = false,
  allowRetry = true,
  edgeToEdge = false,
  variant = 'default',
  sizes: sizesOverride,
  overlay,
  mediaLayer,
  showStatusBadge = true,
  hideCaption = false,
  debugMode = false,
  emptyState = null,
  showMetadataNote = true,
  onImageMetrics,
}: ImageStageProps) {
  const effectiveDebugMode = HOTSPOT_DEBUG_BUILD_ENABLED && debugMode;
  const showAssetKey =
    HOTSPOT_DEBUG_BUILD_ENABLED && (import.meta.env.DEV || effectiveDebugMode);

  const stageRef = useRef<HTMLDivElement>(null);
  const [mediaStatus, setMediaStatus] = useState<StageLoadState>(
    asset.src.trim().length > 0 ? 'loading' : 'error',
  );

  const figureClassName = [
    styles.figure,
    variant === 'dark' ? styles.figureDark : '',
    edgeToEdge ? styles.figureFrameless : '',
  ]
    .filter(Boolean)
    .join(' ');
  const stageClassName = [
    styles.stage,
    variant === 'dark' ? styles.stageDark : '',
    edgeToEdge ? styles.stageFrameless : '',
  ]
    .filter(Boolean)
    .join(' ');

  const badgeLabel = (() => {
    if (emptyState || mediaStatus === 'error') {
      return null;
    }
    if (asset.isPlaceholder) {
      return { text: 'Demo Placeholder', className: styles.placeholderTag };
    }
    if (asset.approvalStatus === 'illustrative-concept' || asset.isIllustrative) {
      return { text: 'Illustrative Concept', className: styles.illustrativeTag };
    }
    return null;
  })();

  const canShowOverlay =
    Boolean(overlay) &&
    !emptyState &&
    mediaStatus === 'loaded' &&
    asset.src.trim().length > 0;

  const showDevMeta =
    HOTSPOT_DEBUG_BUILD_ENABLED && showMetadataNote && effectiveDebugMode;
  const hasCaptionContent =
    !hideCaption && (Boolean(asset.caption) || showDevMeta);

  return (
    <figure className={figureClassName}>
      <div
        ref={stageRef}
        tabIndex={-1}
        className={stageClassName}
        style={{ aspectRatio: `${asset.width} / ${asset.height}` }}
        data-svg-viewbox={asset.svgViewBox.value}
      >
        {showStatusBadge && badgeLabel ? (
          <span className={`${styles.statusBadge} ${badgeLabel.className}`}>
            {badgeLabel.text}
          </span>
        ) : null}

        <div className={styles.mediaClip}>
          {emptyState ? (
            <div
              className={`${styles.stateOverlay} ${styles.fallbackState}`}
              role="status"
            >
              <p className={styles.fallbackTitle}>{emptyState.title}</p>
              <p className={styles.fallbackText}>{emptyState.message}</p>
              {showAssetKey && !asset.src.trim() ? (
                <code className={styles.debugAssetKey}>
                  asset:{asset.id} (empty src)
                </code>
              ) : null}
            </div>
          ) : (
            <>
              <ImageStageMedia
                key={`${asset.id}:${asset.src}`}
                asset={asset}
                loadingMode={loadingMode}
                fetchPriority={fetchPriority}
                progressiveHeroReveal={progressiveHeroReveal}
                allowRetry={allowRetry}
                sizesOverride={sizesOverride}
                showAssetKey={showAssetKey}
                onStatusChange={setMediaStatus}
                onMetricsChange={onImageMetrics}
                onRetryLoaded={() => stageRef.current?.focus({ preventScroll: true })}
              />
              {mediaLayer}
            </>
          )}
        </div>

        {canShowOverlay ? (
          <div className={styles.overlaySlot} data-viewbox={asset.svgViewBox.value}>
            {overlay}
          </div>
        ) : null}
      </div>

      {hasCaptionContent ? (
        <figcaption className={styles.captionRow}>
          {asset.caption ? <span>{asset.caption}</span> : <span />}
          {showDevMeta ? (
            <span className={styles.metaSpec}>
              {asset.width}×{asset.height} · viewBox &ldquo;{asset.svgViewBox.value}&rdquo;
            </span>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
