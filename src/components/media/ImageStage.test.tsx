import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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
    isPlaceholder: true,
    ...overrides,
  };
}

describe('ImageStage', () => {
  it('preserves aspect ratio, viewBox metadata, and transitions from loading to loaded', () => {
    render(<ImageStage asset={createAsset()} />);

    const img = screen.getByRole('img', { name: 'Sample isometric plate' });
    const stage = img.parentElement;
    expect(stage).toHaveStyle({ aspectRatio: '1600 / 1000' });
    expect(stage).toHaveAttribute('data-svg-viewbox', '0 0 1600 1000');
    expect(screen.getByText('Demo Placeholder')).toBeInTheDocument();
    expect(screen.getByText('Loading visual…')).toBeInTheDocument();

    fireEvent.load(img);
    expect(screen.queryByText('Loading visual…')).not.toBeInTheDocument();
  });

  it('renders graceful fallback on image load error without broken-image element', () => {
    render(<ImageStage asset={createAsset({ id: 'broken-plate' })} />);

    const img = screen.getByRole('img', { name: 'Sample isometric plate' });
    fireEvent.error(img);

    expect(
      screen.getByText('Visual pending — demo asset unavailable'),
    ).toBeInTheDocument();
    expect(screen.getByText(/asset:broken-plate/)).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('renders graceful fallback immediately when src is empty', () => {
    render(<ImageStage asset={createAsset({ id: 'empty-src', src: '' })} />);

    expect(
      screen.getByText('Visual pending — demo asset unavailable'),
    ).toBeInTheDocument();
    expect(screen.getByText(/empty src/)).toBeInTheDocument();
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
});
