import { useState, type ReactNode } from 'react';
import { HOTSPOT_DEBUG_BUILD_ENABLED } from '../../app/debug-config.ts';
import type { ImageAsset, Point } from '../../types/property.ts';
import { ImageStage } from '../media/ImageStage.tsx';
import { HotspotDebugBar, type ImageMetrics } from './HotspotDebugBar.tsx';
import {
  ImageHotspotOverlay,
  type HotspotItem,
} from './ImageHotspotOverlay.tsx';
import styles from './InteractiveHotspotStage.module.css';

type InteractiveHotspotStageProps = {
  asset: ImageAsset;
  items: HotspotItem[];
  overlayAriaLabel: string;
  activeId: string | null;
  selectedId?: string | null;
  debugMode: boolean;
  showRestingLabels?: boolean;
  restingAppearance?: 'outlined' | 'clean';
  loadingMode?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'auto' | 'low';
  progressiveHeroReveal?: boolean;
  allowRetry?: boolean;
  mediaLayer?: ReactNode;
  showStatusBadge?: boolean;
  hideCaption?: boolean;
  edgeToEdge?: boolean;
  variant?: 'default' | 'dark';
  sizes?: string;
  debugPlacement?: 'inline' | 'floating';
  emptyState?: {
    title: string;
    message: string;
  } | null;
  onActiveChange: (id: string | null) => void;
  onSelect: (id: string) => void;
  onCloseDebug?: () => void;
};

export function InteractiveHotspotStage({
  asset,
  items,
  overlayAriaLabel,
  activeId,
  selectedId = null,
  debugMode,
  showRestingLabels = true,
  restingAppearance = 'outlined',
  loadingMode = 'eager',
  fetchPriority = 'high',
  progressiveHeroReveal = false,
  allowRetry = true,
  mediaLayer,
  showStatusBadge = true,
  hideCaption = false,
  edgeToEdge = false,
  variant = 'default',
  sizes,
  debugPlacement = 'inline',
  emptyState = null,
  onActiveChange,
  onSelect,
  onCloseDebug,
}: InteractiveHotspotStageProps) {
  const [imageMetrics, setImageMetrics] = useState<ImageMetrics | null>(null);
  const [cursorPoint, setCursorPoint] = useState<Point | null>(null);

  const debugPanel =
    HOTSPOT_DEBUG_BUILD_ENABLED && debugMode ? (
      <HotspotDebugBar
        asset={asset}
        items={items}
        imageMetrics={imageMetrics}
        cursorPoint={cursorPoint}
        activeId={activeId}
        onActiveChange={onActiveChange}
        onSelect={onSelect}
        onClose={onCloseDebug}
      />
    ) : null;

  return (
    <div className={edgeToEdge ? styles.stageFullSize : undefined}>
      <ImageStage
        asset={asset}
        loadingMode={loadingMode}
        fetchPriority={fetchPriority}
        progressiveHeroReveal={progressiveHeroReveal}
        allowRetry={allowRetry}
        mediaLayer={mediaLayer}
        showStatusBadge={showStatusBadge}
        hideCaption={hideCaption}
        edgeToEdge={edgeToEdge}
        variant={variant}
        sizes={sizes}
        debugMode={debugMode}
        emptyState={emptyState}
        onImageMetrics={setImageMetrics}
        overlay={
          items.length > 0 ? (
            <ImageHotspotOverlay
              svgViewBox={asset.svgViewBox}
              items={items}
              ariaLabel={overlayAriaLabel}
              activeId={activeId}
              selectedId={selectedId}
              debugMode={debugMode}
              showRestingLabels={showRestingLabels}
              restingAppearance={restingAppearance}
              onActiveChange={onActiveChange}
              onSelect={onSelect}
              onDebugCursorMove={setCursorPoint}
            />
          ) : undefined
        }
      />

      {debugPanel
        ? debugPlacement === 'floating'
          ? <div className={styles.floatingDebugDock}>{debugPanel}</div>
          : debugPanel
        : null}
    </div>
  );
}
