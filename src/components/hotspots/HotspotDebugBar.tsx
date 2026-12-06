import type { ImageAsset, Point } from '../../types/property.ts';
import type { HotspotItem } from './ImageHotspotOverlay.tsx';
import {
  formatPolygonPoints,
  getHotspotPolygons,
  isHotspotObjectWithinViewBox,
} from './hotspot-geometry.ts';
import styles from './HotspotDebugBar.module.css';

export type ImageMetrics = {
  naturalWidth: number;
  naturalHeight: number;
};

type HotspotDebugBarProps = {
  asset: ImageAsset;
  items: HotspotItem[];
  imageMetrics: ImageMetrics | null;
  cursorPoint: Point | null;
  activeId: string | null;
  onActiveChange: (id: string | null) => void;
  onSelect: (id: string) => void;
  onClose?: () => void;
};

export function HotspotDebugBar({
  asset,
  items,
  imageMetrics,
  cursorPoint,
  activeId,
  onActiveChange,
  onSelect,
  onClose,
}: HotspotDebugBarProps) {
  const hasSampleGeometry = items.some((item) => item.hotspot.isSampleGeometry);
  const viewBoxMatchesDimensions =
    asset.svgViewBox.width === asset.width &&
    asset.svgViewBox.height === asset.height;
  const allHotspotsInBounds = items.every((item) =>
    isHotspotObjectWithinViewBox(item.hotspot, asset.svgViewBox),
  );

  const aspectMismatch = (() => {
    if (!imageMetrics || imageMetrics.naturalHeight <= 0 || asset.height <= 0) {
      return false;
    }
    const configuredRatio = asset.width / asset.height;
    const naturalRatio = imageMetrics.naturalWidth / imageMetrics.naturalHeight;
    return Math.abs(configuredRatio - naturalRatio) > 0.015;
  })();

  const alignmentLabel = (() => {
    if (!viewBoxMatchesDimensions) {
      return `ViewBox mismatch (${asset.svgViewBox.value} vs ${asset.width}×${asset.height})`;
    }
    if (!allHotspotsInBounds) {
      return 'Polygon out of viewBox bounds';
    }
    if (!imageMetrics) {
      return 'Awaiting natural dimensions';
    }
    return aspectMismatch
      ? `Aspect mismatch (${imageMetrics.naturalWidth}×${imageMetrics.naturalHeight})`
      : `Aspect aligned · ${asset.width}×${asset.height} (img ${imageMetrics.naturalWidth}×${imageMetrics.naturalHeight})`;
  })();

  const isHealthy =
    viewBoxMatchesDimensions &&
    allHotspotsInBounds &&
    Boolean(imageMetrics) &&
    !aspectMismatch;

  return (
    <section
      className={styles.debugPanel}
      aria-label="Developer hotspot alignment inspector"
    >
      <div className={styles.debugHeader}>
        <p className={styles.debugTitle}>
          Developer Hotspot Inspector {hasSampleGeometry ? '· Sample Geometry' : ''}
        </p>
        <div className={styles.headerActions}>
          <span
            className={`${styles.statusBadge} ${
              isHealthy ? styles.statusAligned : styles.statusWarning
            }`}
          >
            {alignmentLabel}
          </span>
          {onClose ? (
            <button
              type="button"
              className={styles.closeButton}
              onClick={onClose}
              aria-label="Close hotspot inspector"
            >
              Close
            </button>
          ) : null}
        </div>
      </div>

      <div className={styles.metricsGrid}>
        <div className={styles.metricBox}>
          <span className={styles.metricLabel}>Asset ID</span>
          <span className={styles.metricValue}>{asset.id}</span>
        </div>
        <div className={styles.metricBox}>
          <span className={styles.metricLabel}>SVG viewBox</span>
          <span className={styles.metricValue}>{asset.svgViewBox.value}</span>
        </div>
        <div className={styles.metricBox}>
          <span className={styles.metricLabel}>Cursor (viewBox px)</span>
          <span className={styles.metricValue}>
            {cursorPoint ? `x: ${cursorPoint.x}, y: ${cursorPoint.y}` : 'Hover stage to measure'}
          </span>
        </div>
      </div>

      <ul className={styles.hotspotList}>
        {items.map((item) => {
          const isActive = activeId === item.id;
          const inBounds = isHotspotObjectWithinViewBox(
            item.hotspot,
            asset.svgViewBox,
          );
          const polygons = getHotspotPolygons(item.hotspot);
          return (
            <li key={item.id}>
              <button
                type="button"
                className={`${styles.hotspotRow} ${isActive ? styles.hotspotRowActive : ''}`}
                disabled={item.disabled}
                onMouseEnter={() => onActiveChange(item.id)}
                onMouseLeave={(event) => {
                  if (
                    activeId === item.id &&
                    typeof document !== 'undefined' &&
                    document.activeElement !== event.currentTarget
                  ) {
                    onActiveChange(null);
                  }
                }}
                onFocus={() => onActiveChange(item.id)}
                onBlur={() => {
                  if (activeId === item.id) {
                    onActiveChange(null);
                  }
                }}
                onClick={() => onSelect(item.id)}
              >
                <span className={styles.hotspotId}>
                  {item.hotspot.id} ({item.hotspot.label})
                  {item.hotspot.isSampleGeometry ? ' [SAMPLE]' : ''}
                  {!inBounds ? ' [OUT OF BOUNDS]' : ''}
                </span>
                <span className={styles.hotspotPoints}>
                  {polygons.map((poly) => formatPolygonPoints(poly)).join(' | ')}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
