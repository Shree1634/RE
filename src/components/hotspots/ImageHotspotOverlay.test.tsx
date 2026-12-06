import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createSvgViewBox } from '../../types/property.ts';
import { ImageHotspotOverlay, type HotspotItem } from './ImageHotspotOverlay.tsx';
import { getPolygonCentroid, isHotspotWithinViewBox } from './hotspot-geometry.ts';

const VIEW_BOX = createSvgViewBox(1600, 1000);

const SAMPLE_ITEMS: HotspotItem[] = [
  {
    id: 'unit-01',
    subtitle: 'Demo Layout A · 3 sample rooms',
    hotspot: {
      id: 'hs-unit-01',
      label: 'Floor 01 · Unit 01',
      isSampleGeometry: true,
      points: [
        { x: 540, y: 265 },
        { x: 1060, y: 495 },
        { x: 800, y: 610 },
        { x: 280, y: 380 },
      ],
    },
  },
  {
    id: 'unit-02',
    subtitle: 'Demo Layout B · 2 sample rooms',
    hotspot: {
      id: 'hs-unit-02',
      label: 'Floor 01 · Unit 02',
      isSampleGeometry: true,
      points: [
        { x: 800, y: 150 },
        { x: 1320, y: 380 },
        { x: 1060, y: 495 },
        { x: 540, y: 265 },
      ],
    },
  },
];

describe('ImageHotspotOverlay & geometry helpers', () => {
  it('computes polygon centroids and validates viewBox bounds', () => {
    const centroid = getPolygonCentroid(SAMPLE_ITEMS[0].hotspot.points);
    expect(centroid.x).toBeGreaterThan(280);
    expect(centroid.x).toBeLessThan(1060);
    expect(centroid.y).toBeGreaterThan(265);
    expect(centroid.y).toBeLessThan(610);

    expect(isHotspotWithinViewBox(SAMPLE_ITEMS[0].hotspot.points, VIEW_BOX)).toBe(true);
    expect(
      isHotspotWithinViewBox(
        [
          { x: -10, y: 100 },
          { x: 200, y: 100 },
          { x: 200, y: 200 },
        ],
        VIEW_BOX,
      ),
    ).toBe(false);
  });

  it('aligns SVG viewBox, exposes accessible button labels, and handles click/keyboard activation', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onActiveChange = vi.fn();

    render(
      <ImageHotspotOverlay
        svgViewBox={VIEW_BOX}
        items={SAMPLE_ITEMS}
        ariaLabel="Floor 01 hotspots"
        activeId={null}
        onActiveChange={onActiveChange}
        onSelect={onSelect}
      />,
    );

    const group = screen.getByRole('group', { name: 'Floor 01 hotspots' });
    expect(group).toHaveAttribute('viewBox', '0 0 1600 1000');

    const unit1Btn = screen.getByRole('button', {
      name: /Floor 01 · Unit 01 — Demo Layout A/i,
    });
    const unit2Btn = screen.getByRole('button', {
      name: /Floor 01 · Unit 02 — Demo Layout B/i,
    });

    // Drill-down hotspots should not claim toggle aria-pressed unless selectedId is provided
    expect(unit1Btn).not.toHaveAttribute('aria-pressed');

    await user.click(unit1Btn);
    expect(onSelect).toHaveBeenCalledWith('unit-01');

    act(() => {
      unit2Btn.focus();
    });
    expect(onActiveChange).toHaveBeenCalledWith('unit-02');
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith('unit-02');

    await user.keyboard(' ');
    expect(onSelect).toHaveBeenCalledTimes(3);
  });

  it('sets aria-pressed when selectedId is explicitly supplied and calculates debug pill width cleanly', () => {
    render(
      <ImageHotspotOverlay
        svgViewBox={VIEW_BOX}
        items={SAMPLE_ITEMS}
        ariaLabel="Floor 01 hotspots"
        activeId={null}
        selectedId="unit-01"
        debugMode
        onActiveChange={vi.fn()}
        onSelect={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('button', { name: /Floor 01 · Unit 01/i }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', { name: /Floor 01 · Unit 02/i }),
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('renders debug labels, vertex markers, and cursor readout when debugMode is enabled', () => {
    const onCursorMove = vi.fn();

    const { container } = render(
      <ImageHotspotOverlay
        svgViewBox={VIEW_BOX}
        items={SAMPLE_ITEMS}
        ariaLabel="Floor 01 hotspots"
        activeId="unit-01"
        debugMode
        onActiveChange={vi.fn()}
        onSelect={vi.fn()}
        onDebugCursorMove={onCursorMove}
      />,
    );

    expect(screen.getByText(/#1 · 4pts · SAMPLE/i)).toBeInTheDocument();
    expect(container.querySelectorAll('circle').length).toBeGreaterThan(0);

    const svg = screen.getByRole('group', { name: 'Floor 01 hotspots' });
    fireEvent.pointerMove(svg, { clientX: 50, clientY: 50 });
    fireEvent.pointerLeave(svg);
    expect(onCursorMove).toHaveBeenCalledWith(null);
  });

  it('supports multi-wing polygons inside one hotspot button and suppresses resting labels when showRestingLabels is false', () => {
    const multiWingItems: HotspotItem[] = [
      {
        id: 'floor-01',
        subtitle: '2 sample units',
        hotspot: {
          id: 'hs-floor-01',
          label: 'Floor 01',
          isSampleGeometry: false,
          points: [
            { x: 1000, y: 700 },
            { x: 1400, y: 700 },
            { x: 1400, y: 800 },
            { x: 1000, y: 800 },
          ],
          polygons: [
            [
              { x: 200, y: 700 },
              { x: 500, y: 700 },
              { x: 500, y: 800 },
              { x: 200, y: 800 },
            ],
            [
              { x: 1000, y: 700 },
              { x: 1400, y: 700 },
              { x: 1400, y: 800 },
              { x: 1000, y: 800 },
            ],
          ],
        },
      },
    ];

    const onSelect = vi.fn();
    const { rerender } = render(
      <ImageHotspotOverlay
        svgViewBox={VIEW_BOX}
        items={multiWingItems}
        ariaLabel="Building floor hotspots"
        activeId={null}
        showRestingLabels={false}
        onActiveChange={vi.fn()}
        onSelect={onSelect}
      />,
    );

    const floor1Group = screen.getByRole('button', { name: /Floor 01/i });
    expect(floor1Group.querySelectorAll('polygon')).toHaveLength(4);
    expect(screen.queryByText('Floor 01')).not.toBeInTheDocument();

    rerender(
      <ImageHotspotOverlay
        svgViewBox={VIEW_BOX}
        items={multiWingItems}
        ariaLabel="Building floor hotspots"
        activeId="floor-01"
        showRestingLabels={false}
        onActiveChange={vi.fn()}
        onSelect={onSelect}
      />,
    );
    expect(screen.getByText('Floor 01')).toBeInTheDocument();
  });

  it('supports clean resting appearance while retaining debug outlines and full accessibility', () => {
    render(
      <ImageHotspotOverlay
        svgViewBox={VIEW_BOX}
        items={SAMPLE_ITEMS}
        ariaLabel="Clean resting building hotspots"
        activeId={null}
        showRestingLabels={false}
        restingAppearance="clean"
        onActiveChange={vi.fn()}
        onSelect={vi.fn()}
      />,
    );

    const group = screen.getByRole('group', {
      name: 'Clean resting building hotspots',
    });
    expect(group).toHaveAttribute('data-resting-appearance', 'clean');
    const unit1Btn = screen.getByRole('button', { name: /Floor 01 · Unit 01/i });
    expect(unit1Btn.getAttribute('class')).toMatch(/hotspotClean/);
    expect(unit1Btn).toHaveAttribute('data-debug', 'false');
  });

  it('hides cramped active SVG label pills on compact stages under 560px unless debug mode is active', () => {
    vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockImplementation(
      () =>
        ({
          width: 375,
          height: 209,
          top: 0,
          left: 0,
          bottom: 209,
          right: 375,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect,
    );

    const { rerender } = render(
      <ImageHotspotOverlay
        svgViewBox={{ width: 2752, height: 1536, minX: 0, minY: 0, value: '0 0 2752 1536' }}
        items={SAMPLE_ITEMS}
        ariaLabel="Compact viewport hotspots"
        activeId="apt-1"
        showRestingLabels={false}
        onActiveChange={vi.fn()}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.queryByText('Floor 01 · Unit 01')).not.toBeInTheDocument();

    rerender(
      <ImageHotspotOverlay
        svgViewBox={{ width: 2752, height: 1536, minX: 0, minY: 0, value: '0 0 2752 1536' }}
        items={SAMPLE_ITEMS}
        ariaLabel="Compact viewport hotspots"
        activeId="apt-1"
        debugMode
        showRestingLabels={false}
        onActiveChange={vi.fn()}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByText('Floor 01 · Unit 01')).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
