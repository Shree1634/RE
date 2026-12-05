import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App.tsx';

describe('App exploration, SVG hotspots, debug inspector & URL hash sync', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '#/');
  });

  it('navigates Building -> Floor (SVG hotspot) -> Apartment (SVG hotspot) -> Room Gallery -> Back', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Aurelia Residence' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Demo Concept')).toBeInTheDocument();

    // Select Floor 01
    await user.click(
      screen.getByRole('button', { name: /Level 01 — Lower Residential Plate/i }),
    );
    expect(window.location.hash).toBe('#/floor/floor-01');

    // Select Apartment 01 directly via its SVG hotspot region inside the floor overlay
    const floorHotspots = screen.getByRole('group', {
      name: /Level 01 — Lower Residential Plate apartment hotspots/i,
    });
    expect(floorHotspots).toHaveAttribute('viewBox', '0 0 1600 1000');

    await user.click(
      within(floorHotspots).getByRole('button', { name: /Floor 01 · Unit 01/i }),
    );
    expect(window.location.hash).toBe('#/floor/floor-01/apartment/apt-f01-a01');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Floor 01 · Unit 01' }),
    ).toBeInTheDocument();

    // Select Living & Dining Area directly via its SVG hotspot region inside the apartment overlay
    const roomHotspots = screen.getByRole('group', {
      name: /Floor 01 · Unit 01 room hotspots/i,
    });
    expect(roomHotspots).toHaveAttribute('viewBox', '0 0 1600 1000');

    await user.click(
      within(roomHotspots).getByRole('button', { name: /Living & Dining Area/i }),
    );
    expect(window.location.hash).toBe(
      '#/floor/floor-01/apartment/apt-f01-a01/room/apt-f01-a01-living-salon',
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Living & Dining Area' }),
    ).toBeInTheDocument();

    // Step gallery frames via Next Frame button
    await user.click(screen.getByRole('button', { name: /Next Frame/i }));
    expect(screen.getByRole('button', { name: /Frame 2/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Back to Apartment via Breadcrumbs navigation Back button
    const nav = screen.getByRole('navigation', { name: 'Exploration path' });
    await user.click(
      within(nav).getByRole('button', { name: /Back to Floor 01 · Unit 01/i }),
    );
    expect(window.location.hash).toBe('#/floor/floor-01/apartment/apt-f01-a01');

    // Breadcrumb jump directly back to Building
    await user.click(within(nav).getByRole('button', { name: 'Aurelia Residence' }));
    expect(window.location.hash).toBe('#/building');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Aurelia Residence' }),
    ).toBeInTheDocument();
  });

  it('synchronizes hover/focus state between SVG hotspots and off-image accessible buttons, and supports debug mode', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '#/floor/floor-01');
    render(<App />);

    const floorHotspots = screen.getByRole('group', {
      name: /Level 01 — Lower Residential Plate apartment hotspots/i,
    });
    const svgHotspot2 = within(floorHotspots).getByRole('button', {
      name: /Floor 01 · Unit 02/i,
    });
    const listButton2 = within(screen.getByRole('main')).getAllByRole('button', {
      name: /Floor 01 · Unit 02/i,
    }).find((el) => el.tagName === 'BUTTON');

    expect(listButton2).toBeDefined();
    expect(svgHotspot2).toHaveAttribute('data-active', 'false');

    // Focusing off-image list button activates corresponding SVG polygon
    act(() => {
      listButton2!.focus();
    });
    expect(svgHotspot2).toHaveAttribute('data-active', 'true');

    // Toggle Hotspot Debug Inspector on from footer
    await user.click(screen.getByRole('button', { name: /Hotspot Debug: Off/i }));
    const inspector = screen.getByRole('region', {
      name: 'Developer hotspot alignment inspector',
    });
    expect(inspector).toBeInTheDocument();
    expect(within(inspector).getByText(/apt-f01-a01-hotspot/i)).toBeInTheDocument();
    expect(svgHotspot2).toHaveAttribute('data-debug', 'true');

    // Debug inspector rows are interactive buttons (can navigate on click)
    await user.click(
      within(inspector).getByRole('button', { name: /apt-f01-a01-hotspot/i }),
    );
    expect(window.location.hash).toBe('#/floor/floor-01/apartment/apt-f01-a01');
  });

  it('preserves level on refresh and responds to browser hashchange Back/Forward', () => {
    window.history.replaceState(
      null,
      '',
      '#/floor/floor-02/apartment/apt-f02-a02',
    );
    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Floor 02 · Unit 02' }),
    ).toBeInTheDocument();

    act(() => {
      window.location.hash = '#/floor/floor-02';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Level 02 — Mid Residential Plate',
      }),
    ).toBeInTheDocument();
  });

  it('does not reset route state when activating Skip link or Explore Floors anchor', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('link', { name: 'Explore Floors' }));
    expect(
      screen.getByRole('heading', { level: 2, name: 'Select a Floor' }),
    ).toHaveFocus();

    await user.click(
      screen.getByRole('button', { name: /Level 01 — Lower Residential Plate/i }),
    );
    expect(window.location.hash).toBe('#/floor/floor-01');

    await user.click(screen.getByRole('link', { name: 'Skip to explorer content' }));
    expect(window.location.hash).toBe('#/floor/floor-01');
  });

  it('falls back safely to Building overview when URL hash contains invalid IDs', () => {
    window.history.replaceState(
      null,
      '',
      '#/floor/unknown-floor/apartment/apt-999',
    );
    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Aurelia Residence' }),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe('#/building');
  });

  it('handles empty floor and empty room gallery states with recovery actions', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole('button', { name: /Level 03 — Pending Schematic Plate/i }),
    );
    expect(screen.getByText('No apartments configured yet')).toBeInTheDocument();

    const main = screen.getByRole('main');
    await user.click(
      within(main).getByRole('button', { name: /Return to Building Overview/i }),
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Aurelia Residence' }),
    ).toBeInTheDocument();

    // Navigate via off-image buttons into empty room gallery
    await user.click(
      screen.getByRole('button', { name: /Level 01 — Lower Residential Plate/i }),
    );
    const listApt1 = within(screen.getByRole('main'))
      .getAllByRole('button', { name: /Floor 01 · Unit 01/i })
      .find((el) => el.tagName === 'BUTTON');
    await user.click(listApt1!);

    const listStudy = within(screen.getByRole('main'))
      .getAllByRole('button', { name: /Study \/ Gallery Pending/i })
      .find((el) => el.tagName === 'BUTTON');
    await user.click(listStudy!);

    expect(
      screen.getByText('No gallery media for Study / Gallery Pending yet'),
    ).toBeInTheDocument();

    await user.click(
      within(screen.getByRole('main')).getByRole('button', {
        name: /Back to Floor 01 · Unit 01/i,
      }),
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Floor 01 · Unit 01' }),
    ).toBeInTheDocument();
  });

  it('supports keyboard Tab and Enter activation on SVG hotspot polygons', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '#/floor/floor-01');
    render(<App />);

    const floorHotspots = screen.getByRole('group', {
      name: /Level 01 — Lower Residential Plate apartment hotspots/i,
    });
    const svgHotspot1 = within(floorHotspots).getByRole('button', {
      name: /Floor 01 · Unit 01/i,
    });

    act(() => {
      svgHotspot1.focus();
    });
    expect(svgHotspot1).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(window.location.hash).toBe('#/floor/floor-01/apartment/apt-f01-a01');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Floor 01 · Unit 01' }),
    ).toHaveFocus();
  });
});
