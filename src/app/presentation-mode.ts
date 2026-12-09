import type { PresentationMode } from '../types/property.ts';

export const DEFAULT_PRESENTATION_MODE: PresentationMode = 'immersive';

export const STANDARD_STAGE_SIZES =
  '(min-width: 1360px) 910px, (min-width: 960px) calc(72vw - 72px), calc(100vw - 32px)';

export const BUILDING_IMMERSIVE_STAGE_SIZES =
  '(min-aspect-ratio: 43/24) calc(100svh * 2752 / 1536), 100vw';

export const BUILDING_PORTRAIT_IMMERSIVE_STAGE_SIZES =
  '(max-aspect-ratio: 9/16) 100vw, calc(100svh * 9 / 16)';

/**
 * Generates an accurate `sizes` attribute matching `ExplorerLayout`'s immersive stage box
 * without distorting assets whose natural aspect ratio differs from 16:9 / 43:24.
 */
export function getImmersiveStageSizes(width: number, height: number): string {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  return `(min-width: 960px) and (min-aspect-ratio: ${safeW}/${safeH}) calc((100svh - 8.5rem) * ${safeW} / ${safeH}), (min-aspect-ratio: ${safeW}/${safeH}) calc((100svh - 12rem) * ${safeW} / ${safeH}), 100vw`;
}
