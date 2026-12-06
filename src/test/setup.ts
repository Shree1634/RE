import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

beforeEach(() => {
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  if (typeof HTMLMediaElement !== 'undefined') {
    HTMLMediaElement.prototype.load = vi.fn();
  }
});

afterEach(() => {
  cleanup();
});
