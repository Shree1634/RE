import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { HOTSPOT_DEBUG_BUILD_ENABLED } from '../../app/debug-config.ts';
import type { Hotspot, Point, SvgViewBox } from '../../types/property.ts';
import {
  formatPolygonPoints,
  getHotspotPolygons,
  getPolygonCentroid,
} from './hotspot-geometry.ts';
import styles from './ImageHotspotOverlay.module.css';

export type HotspotItem = {
  id: string;
  hotspot: Hotspot;
  subtitle?: string;
  disabled?: boolean;
};

type ImageHotspotOverlayProps = {
  svgViewBox: SvgViewBox;
  items: HotspotItem[];
  ariaLabel: string;
  activeId: string | null;
  selectedId?: string | null;
  debugMode?: boolean;
  showRestingLabels?: boolean;
  restingAppearance?: 'outlined' | 'clean';
  onActiveChange: (id: string | null) => void;
  onSelect: (id: string) => void;
  onDebugCursorMove?: (point: Point | null) => void;
};

function clampToRange(value: number, min: number, max: number): number {
  if (min > max) {
    return (min + max) / 2;
  }
  return Math.min(Math.max(value, min), max);
}

function getSvgCursorPoint(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
  viewBox: SvgViewBox,
): Point | null {
  try {
    const ctm = typeof svg.getScreenCTM === 'function' ? svg.getScreenCTM() : null;
    if (ctm) {
      const inverse = ctm.inverse();
      const x = clientX * inverse.a + clientY * inverse.c + inverse.e;
      const y = clientX * inverse.b + clientY * inverse.d + inverse.f;
      if (Number.isFinite(x) && Number.isFinite(y)) {
        return {
          x: Math.round(clampToRange(x, viewBox.minX, viewBox.minX + viewBox.width)),
          y: Math.round(clampToRange(y, viewBox.minY, viewBox.minY + viewBox.height)),
        };
      }
    }
  } catch {
    // Non-invertible CTM during transient layout; fall through to bounding rect calculation.
  }

  const rect = svg.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return null;
  }

  const relX = (clientX - rect.left) / rect.width;
  const relY = (clientY - rect.top) / rect.height;
  return {
    x: Math.round(
      clampToRange(
        viewBox.minX + relX * viewBox.width,
        viewBox.minX,
        viewBox.minX + viewBox.width,
      ),
    ),
    y: Math.round(
      clampToRange(
        viewBox.minY + relY * viewBox.height,
        viewBox.minY,
        viewBox.minY + viewBox.height,
      ),
    ),
  };
}

export function ImageHotspotOverlay({
  svgViewBox,
  items,
  ariaLabel,
  activeId,
  selectedId = null,
  debugMode = false,
  showRestingLabels = true,
  restingAppearance = 'outlined',
  onActiveChange,
  onSelect,
  onDebugCursorMove,
}: ImageHotspotOverlayProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [pressedId, setPressedId] = useState<string | null>(null);
  const [renderedWidth, setRenderedWidth] = useState(0);
  const effectiveDebugMode = HOTSPOT_DEBUG_BUILD_ENABLED && debugMode;

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) {
      return;
    }

    const measure = () => {
      const nextWidth = Math.round(svgEl.getBoundingClientRect().width);
      if (nextWidth > 0) {
        setRenderedWidth((prev) => (prev === nextWidth ? prev : nextWidth));
      }
    };

    measure();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(svgEl);
    return () => observer.disconnect();
  }, []);

  const unitScale =
    renderedWidth > 0
      ? Math.max(0.25, 0.54 * (svgViewBox.width / renderedWidth))
      : Math.max(0.25, svgViewBox.width / 1600);
  const isCompactStage = renderedWidth > 0 && renderedWidth < 560;
  const labelFontSize = Math.round(25 * unitScale);
  const debugFontSize = Math.round(16 * unitScale);
  const pillHeight = Math.round(48 * unitScale);
  const debugExtraHeight = Math.round(26 * unitScale);

  const handleKeyDown = (
    event: KeyboardEvent<SVGGElement>,
    item: HotspotItem,
  ) => {
    if (item.disabled) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(item.id);
    }
  };

  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!effectiveDebugMode || !onDebugCursorMove || !svgRef.current) {
      return;
    }
    onDebugCursorMove(
      getSvgCursorPoint(svgRef.current, event.clientX, event.clientY, svgViewBox),
    );
  };

  const handlePointerLeave = () => {
    setPressedId(null);
    if (effectiveDebugMode && onDebugCursorMove) {
      onDebugCursorMove(null);
    }
  };

  return (
    <svg
      ref={svgRef}
      className={styles.overlaySvg}
      viewBox={svgViewBox.value}
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label={ariaLabel}
      data-resting-appearance={restingAppearance}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {items.map((item) => {
        const isActive = !item.disabled && activeId === item.id;
        const isSelected = selectedId !== null && selectedId === item.id;
        const isPressed = !item.disabled && pressedId === item.id;
        const polygons = getHotspotPolygons(item.hotspot);
        const accessibleLabel = [
          item.hotspot.label,
          item.subtitle,
          item.hotspot.isSampleGeometry ? 'sample hotspot region' : null,
        ]
          .filter(Boolean)
          .join(' — ');

        const groupClasses = [
          styles.hotspotGroup,
          restingAppearance === 'clean' ? styles.hotspotClean : '',
          isActive ? styles.hotspotActive : '',
          isSelected ? styles.hotspotSelected : '',
          isPressed ? styles.hotspotPressed : '',
          effectiveDebugMode ? styles.hotspotDebug : '',
          item.disabled ? styles.hotspotDisabled : '',
        ]
          .filter(Boolean)
          .join(' ');

        return (
          <g
            key={item.id}
            role="button"
            tabIndex={item.disabled ? -1 : 0}
            aria-label={accessibleLabel}
            aria-pressed={selectedId !== null ? isSelected : undefined}
            aria-disabled={item.disabled ? true : undefined}
            data-hotspot-id={item.id}
            data-active={isActive ? 'true' : 'false'}
            data-debug={effectiveDebugMode ? 'true' : 'false'}
            className={groupClasses}
            onClick={() => {
              if (!item.disabled) {
                onSelect(item.id);
              }
            }}
            onKeyDown={(event) => handleKeyDown(event, item)}
            onPointerEnter={() => !item.disabled && onActiveChange(item.id)}
            onPointerLeave={(event) => {
              setPressedId((prev) => (prev === item.id ? null : prev));
              if (
                activeId === item.id &&
                typeof document !== 'undefined' &&
                document.activeElement !== event.currentTarget
              ) {
                onActiveChange(null);
              }
            }}
            onPointerDown={() => !item.disabled && setPressedId(item.id)}
            onPointerUp={() => setPressedId(null)}
            onPointerCancel={(event) => {
              setPressedId(null);
              if (
                activeId === item.id &&
                typeof document !== 'undefined' &&
                document.activeElement !== event.currentTarget
              ) {
                onActiveChange(null);
              }
            }}
            onFocus={() => !item.disabled && onActiveChange(item.id)}
            onBlur={() => {
              setPressedId((prev) => (prev === item.id ? null : prev));
              if (activeId === item.id) {
                onActiveChange(null);
              }
            }}
          >
            {polygons.map((polyPoints, polyIndex) => {
              const polyAttr = formatPolygonPoints(polyPoints);
              return (
                <g key={`${item.id}-poly-${polyIndex}`}>
                  <polygon
                    className={styles.polygonHalo}
                    points={polyAttr}
                    vectorEffect="non-scaling-stroke"
                  />
                  <polygon
                    className={styles.polygonShape}
                    points={polyAttr}
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              );
            })}
          </g>
        );
      })}

      <g className={styles.labelLayer} aria-hidden="true">
        {items.map((item, index) => {
          const isActive =
            !item.disabled && (activeId === item.id || selectedId === item.id);
          const polygons = getHotspotPolygons(item.hotspot);
          const allPoints = polygons.flat();
          const centroid =
            item.hotspot.labelAnchor ?? getPolygonCentroid(item.hotspot.points);
          const polySuffix = polygons.length > 1 ? ` (${polygons.length} wings)` : '';
          const debugLine = `#${index + 1} · ${allPoints.length}pts${polySuffix}${
            item.hotspot.isSampleGeometry ? ' · SAMPLE' : ''
          }`;
          const labelWidth =
            item.hotspot.label.length * 13.5 * unitScale + 44 * unitScale;
          const debugWidth = effectiveDebugMode
            ? debugLine.length * 10 * unitScale + 44 * unitScale
            : 0;
          const pillWidth = Math.round(
            Math.max(150 * unitScale, labelWidth, debugWidth),
          );
          const boxHeight = effectiveDebugMode
            ? pillHeight + debugExtraHeight
            : pillHeight;
          const edgeMargin = 12 * unitScale;
          const clampedX = clampToRange(
            centroid.x,
            svgViewBox.minX + pillWidth / 2 + edgeMargin,
            svgViewBox.minX + svgViewBox.width - pillWidth / 2 - edgeMargin,
          );
          const clampedY = clampToRange(
            centroid.y,
            svgViewBox.minY + boxHeight / 2 + edgeMargin,
            svgViewBox.minY + svgViewBox.height - boxHeight / 2 - edgeMargin,
          );

          const shouldShowPill =
            (effectiveDebugMode || isActive || showRestingLabels) &&
            (!isCompactStage || effectiveDebugMode);
          const hideRestingOnSmallScreen = !effectiveDebugMode && !isActive;

          if (!shouldShowPill) {
            return null;
          }

          return (
            <g
              key={`${item.id}-label`}
              className={hideRestingOnSmallScreen ? styles.labelGroupHiddenMobile : undefined}
            >
              {effectiveDebugMode
                ? allPoints.map((pt, ptIndex) => (
                    <circle
                      key={`${item.id}-pt-${ptIndex}`}
                      cx={pt.x}
                      cy={pt.y}
                      r={Math.round(5.5 * unitScale)}
                      className={styles.debugVertex}
                      vectorEffect="non-scaling-stroke"
                    />
                  ))
                : null}

              {effectiveDebugMode ? (
                <circle
                  cx={centroid.x}
                  cy={centroid.y}
                  r={Math.round(4 * unitScale)}
                  className={styles.debugCentroid}
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}

              <rect
                x={clampedX - pillWidth / 2}
                y={clampedY - boxHeight / 2}
                width={pillWidth}
                height={boxHeight}
                rx={Math.round(8 * unitScale)}
                className={[
                  styles.labelPill,
                  isActive ? styles.labelPillActive : '',
                  item.disabled ? styles.labelPillDisabled : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                vectorEffect="non-scaling-stroke"
              />
              <text
                x={clampedX}
                y={effectiveDebugMode ? clampedY - Math.round(11 * unitScale) : clampedY}
                fontSize={labelFontSize}
                className={[
                  styles.labelText,
                  isActive ? styles.labelTextActive : '',
                  item.disabled ? styles.labelTextDisabled : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {item.hotspot.label}
              </text>
              {effectiveDebugMode ? (
                <text
                  x={clampedX}
                  y={clampedY + Math.round(15 * unitScale)}
                  fontSize={debugFontSize}
                  className={`${styles.debugMetaText} ${
                    isActive ? styles.debugMetaTextActive : ''
                  }`}
                >
                  {debugLine}
                </text>
              ) : null}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
