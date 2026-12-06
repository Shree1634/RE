import { describe, expect, it } from 'vitest';
import {
  isHotspotDebugEnabledInBuild,
  resolveInitialDebugMode,
} from './debug-config.ts';

describe('debug-config gating', () => {
  it('enables debug tools in DEV mode or when VITE_ENABLE_HOTSPOT_DEBUG=true', () => {
    expect(isHotspotDebugEnabledInBuild(true, undefined)).toBe(true);
    expect(isHotspotDebugEnabledInBuild(false, 'true')).toBe(true);
    expect(resolveInitialDebugMode('?debug=1', true, undefined)).toBe(true);
    expect(resolveInitialDebugMode('?debug=1', false, 'true')).toBe(true);
    expect(resolveInitialDebugMode('', true, undefined)).toBe(false);
  });

  it('disables debug tools and ignores ?debug=1 in default production builds', () => {
    expect(isHotspotDebugEnabledInBuild(false, undefined)).toBe(false);
    expect(isHotspotDebugEnabledInBuild(false, 'false')).toBe(false);
    expect(resolveInitialDebugMode('?debug=1', false, undefined)).toBe(false);
    expect(resolveInitialDebugMode('?debug=1', false, 'false')).toBe(false);
  });
});
