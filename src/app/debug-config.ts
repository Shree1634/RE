export const HOTSPOT_DEBUG_BUILD_ENABLED: boolean =
  Boolean(import.meta.env.DEV) ||
  import.meta.env.VITE_ENABLE_HOTSPOT_DEBUG === 'true';

export function isHotspotDebugEnabledInBuild(
  isDev = import.meta.env.DEV,
  qaFlag = import.meta.env.VITE_ENABLE_HOTSPOT_DEBUG,
): boolean {
  return Boolean(isDev) || qaFlag === 'true';
}

export function resolveInitialDebugMode(
  search: string,
  isDev = import.meta.env.DEV,
  qaFlag = import.meta.env.VITE_ENABLE_HOTSPOT_DEBUG,
): boolean {
  if (!isHotspotDebugEnabledInBuild(isDev, qaFlag)) {
    return false;
  }
  return new URLSearchParams(search).get('debug') === '1';
}
