import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSvgViewBox, type ImageAsset } from '../../types/property.ts';
import { ImageStage } from './ImageStage.tsx';

function createAsset(overrides: Partial<ImageAsset> = {}): ImageAsset {
  return {
    id: 'test-asset',
    src: '/assets/floors/floor-plan-placeholder.svg',
    alt: 'Sample isometric plate',
    width: 1600,
    height: 1000,
    svgViewBox: createSvgViewBox(1600, 1000),
    role: 'floor-overview',
    approvalStatus: 'placeholder',
    isPlaceholder: true,
    ...overrides,
  };
}

describe('ImageStage', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('preserves aspect ratio, gates overlay until loaded, and reveals picture sources', () => {
    const { container } = render(
      <ImageStage
        asset={createAsset({
          width: 2752,
          height: 1536,
          svgViewBox: createSvgViewBox(2752, 1536),
          isPlaceholder: false,
          isIllustrative: true,
          approvalStatus: 'illustrative-concept',
          sources: [
            {
              type: 'image/avif',
              srcSet: '/assets/floors/floor-typical-overview-688w.avif 688w',
            },
            {
              type: 'image/webp',
              srcSet: '/assets/floors/floor-typical-overview-688w.webp 688w',
            },
          ],
        })}
        overlay={<button type="button">Overlay Hotspot</button>}
      />,
    );

    const img = screen.getByRole('img', { name: 'Sample isometric plate' });
    const stage = container.querySelector('[data-svg-viewbox="0 0 2752 1536"]');
    expect(stage).toHaveStyle({ aspectRatio: '2752 / 1536' });
    expect(stage).not.toHaveAttribute('aria-busy');
    expect(screen.getByText('Illustrative Concept')).toBeInTheDocument();
    expect(screen.getByText('Loading visual…')).toBeInTheDocument();
    expect(container.querySelectorAll('source')).toHaveLength(2);
    expect(
      screen.queryByRole('button', { name: 'Overlay Hotspot' }),
    ).not.toBeInTheDocument();

    fireEvent.load(img);
    expect(screen.queryByText('Loading visual…')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Overlay Hotspot' }),
    ).toBeInTheDocument();
  });

  it('shows slow-loading message after 4s on eager non-hero media and hides viewBox telemetry unless debugMode is on', () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <ImageStage
        asset={createAsset({ caption: 'Illustrative floor plate' })}
        loadingMode="eager"
        fetchPriority="auto"
      />,
    );

    expect(screen.queryByText(/viewBox/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Still loading high-resolution architectural view/i),
    ).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(4100);
    });
    expect(
      screen.getByText(/Still loading high-resolution architectural view/i),
    ).toBeInTheDocument();

    rerender(
      <ImageStage
        asset={createAsset({ caption: 'Illustrative floor plate' })}
        loadingMode="eager"
        fetchPriority="auto"
        debugMode
      />,
    );
    expect(screen.getByText(/viewBox/i)).toBeInTheDocument();
  });

  it('keeps initial progressiveHeroReveal stage unoccluded for immediate LCP and omits aria-busy', () => {
    const { container } = render(
      <ImageStage
        asset={createAsset({
          src: '/assets/building/building-demo-hero-1376w.webp',
          isPlaceholder: false,
          approvalStatus: 'illustrative-concept',
        })}
        loadingMode="eager"
        fetchPriority="high"
        progressiveHeroReveal
      />,
    );

    const stage = container.querySelector('[data-svg-viewbox]');
    expect(stage).not.toHaveAttribute('aria-busy');
    expect(screen.queryByText('Loading visual…')).not.toBeInTheDocument();
    expect(screen.getByRole('img')).not.toHaveClass(/imageHidden/);
  });

  it('shows loading and slow-load UI on high-priority Floor/Apartment/Room stages and preserves focus through Retry', async () => {
    vi.useFakeTimers();
    const { container } = render(
      <ImageStage
        asset={createAsset({ id: 'floor-plate-test' })}
        loadingMode="eager"
        fetchPriority="high"
      />,
    );

    expect(screen.getByText('Loading visual…')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(4100);
    });
    expect(
      screen.getByText(/Still loading high-resolution architectural view/i),
    ).toBeInTheDocument();
    vi.useRealTimers();

    const img = screen.getByRole('img', { name: 'Sample isometric plate' });
    fireEvent.error(img);

    const retryBtn = screen.getByRole('button', { name: 'Retry Loading Visual' });
    retryBtn.focus();
    fireEvent.click(retryBtn);

    await act(async () => {
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
    });
    expect(document.activeElement).not.toBe(document.body);
    expect(screen.getByRole('status')).toHaveFocus();

    const retriedImg = screen.getByRole('img', { name: 'Sample isometric plate' });
    fireEvent.load(retriedImg);
    await act(async () => {
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
    });
    const stage = container.querySelector('[data-svg-viewbox]');
    expect(document.activeElement).toBe(stage);
  });

  it('renders error fallback with Retry action and recovers cleanly on retry load', () => {
    render(<ImageStage asset={createAsset({ id: 'broken-plate' })} />);

    const img = screen.getByRole('img', { name: 'Sample isometric plate' });
    fireEvent.error(img);

    expect(
      screen.getByText('Visual pending — demo asset unavailable'),
    ).toBeInTheDocument();
    expect(screen.getByText(/asset:broken-plate/)).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry Loading Visual' }));
    const retriedImg = screen.getByRole('img', { name: 'Sample isometric plate' });
    fireEvent.load(retriedImg);
    expect(
      screen.queryByText('Visual pending — demo asset unavailable'),
    ).not.toBeInTheDocument();
  });

  it('renders graceful fallback immediately when src is empty', () => {
    render(<ImageStage asset={createAsset({ id: 'empty-src', src: '' })} />);

    expect(
      screen.getByText('Visual pending — demo asset unavailable'),
    ).toBeInTheDocument();
    expect(screen.getByText(/empty src/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Retry Loading Visual' }),
    ).not.toBeInTheDocument();
  });

  it('renders custom empty state when supplied', () => {
    render(
      <ImageStage
        asset={createAsset({ src: '' })}
        emptyState={{
          title: 'Nothing configured yet',
          message: 'Please supply media assets.',
        }}
      />,
    );

    expect(screen.getByText('Nothing configured yet')).toBeInTheDocument();
    expect(screen.getByText('Please supply media assets.')).toBeInTheDocument();
  });

  it('applies edgeToEdge frameless classes when edgeToEdge is enabled', () => {
    const { container } = render(
      <ImageStage asset={createAsset()} edgeToEdge hideCaption />,
    );
    const figure = container.querySelector('figure');
    const stage = container.querySelector('[data-svg-viewbox]');
    expect(figure?.className).toMatch(/figureFrameless/);
    expect(stage?.className).toMatch(/stageFrameless/);
  });
});
