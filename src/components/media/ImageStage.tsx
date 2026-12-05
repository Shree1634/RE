import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ImageAsset } from '../../types/property.ts';
import type { ImageMetrics } from '../hotspots/HotspotDebugBar.tsx';
import styles from './ImageStage.module.css';

type ImageStageProps = {
  asset: ImageAsset;
  loadingMode?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'auto' | 'low';
  variant?: 'default' | 'dark';
  overlay?: ReactNode;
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
  showAssetKey: boolean;
  onStatusChange: (status: StageLoadState) => void;
  onMetricsChange?: (metrics: ImageMetrics | null) => void;
};

function ImageStageMedia({
  asset,
  loadingMode,
  fetchPriority,
  showAssetKey,
  onStatusChange,
  onMetricsChange,
}: InnerMediaProps) {
  const [status, setStatus] = useState<StageLoadState>(
    asset.src.trim().length > 0 ? 'loading' : 'error',
  );
  const imgRef = useRef<HTMLImageElement>(null);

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
    } else {
      onStatusChange('loading');
    }
  }, [asset.src, onMetricsChange, onStatusChange]);

  const handleLoad = () => {
    const img = imgRef.current;
    setStatus('loaded');
    onStatusChange('loaded');
    onMetricsChange?.(
      img && img.naturalWidth > 0
        ? { naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight }
        : null,
    );
  };

  const handleError = () => {
    setStatus('error');
    onStatusChange('error');
    onMetricsChange?.(null);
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
        {showAssetKey ? (
          <code className={styles.debugAssetKey}>
            asset:{asset.id} ({asset.src.trim() || 'empty src'})
          </code>
        ) : null}
      </div>
    );
  }

  return (
    <>
      {status === 'loading' ? (
        <div
          className={`${styles.stateOverlay} ${styles.loadingState}`}
          role="status"
          aria-live="polite"
        >
          <span>Loading visual…</span>
        </div>
      ) : null}
      <img
        ref={imgRef}
        className={`${styles.image} ${status === 'loading' ? styles.imageHidden : ''}`}
        src={asset.src}
        srcSet={asset.srcSet}
        sizes={asset.sizes}
        alt={asset.alt}
        width={asset.width}
        height={asset.height}
        loading={loadingMode}
        decoding="async"
        fetchPriority={fetchPriority}
        onLoad={handleLoad}
        onError={handleError}
      />
    </>
  );
}

export function ImageStage({
  asset,
  loadingMode = 'lazy',
  fetchPriority = 'auto',
  variant = 'default',
  overlay,
  debugMode = false,
  emptyState = null,
  showMetadataNote = true,
  onImageMetrics,
}: ImageStageProps) {
  const showAssetKey =
    import.meta.env.DEV ||
    debugMode ||
    (typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('debug') === '1');

  const [mediaStatus, setMediaStatus] = useState<StageLoadState>(
    asset.src.trim().length > 0 ? 'loading' : 'error',
  );

  const figureClassName =
    variant === 'dark' ? `${styles.figure} ${styles.figureDark}` : styles.figure;
  const stageClassName =
    variant === 'dark' ? `${styles.stage} ${styles.stageDark}` : styles.stage;

  const showPlaceholderChip =
    asset.isPlaceholder && !emptyState && mediaStatus !== 'error';

  const canShowOverlay =
    Boolean(overlay) &&
    !emptyState &&
    mediaStatus !== 'error' &&
    asset.src.trim().length > 0;

  const hasCaptionContent = Boolean(asset.caption) || showMetadataNote;

  return (
    <figure className={figureClassName}>
      <div
        className={stageClassName}
        style={{ aspectRatio: `${asset.width} / ${asset.height}` }}
        data-svg-viewbox={asset.svgViewBox.value}
      >
        {showPlaceholderChip ? (
          <span className={styles.placeholderTag}>Demo Placeholder</span>
        ) : null}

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
          <ImageStageMedia
            key={`${asset.id}:${asset.src}`}
            asset={asset}
            loadingMode={loadingMode}
            fetchPriority={fetchPriority}
            showAssetKey={showAssetKey}
            onStatusChange={setMediaStatus}
            onMetricsChange={onImageMetrics}
          />
        )}

        {canShowOverlay ? (
          <div className={styles.overlaySlot} data-viewbox={asset.svgViewBox.value}>
            {overlay}
          </div>
        ) : null}
      </div>

      {hasCaptionContent ? (
        <figcaption className={styles.captionRow}>
          {asset.caption ? <span>{asset.caption}</span> : <span />}
          {showMetadataNote ? (
            <span className={styles.metaSpec}>
              {asset.width}×{asset.height} · viewBox &ldquo;{asset.svgViewBox.value}&rdquo;
            </span>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
