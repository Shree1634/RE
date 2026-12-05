import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App.tsx';

describe('App exploration & URL hash synchronization', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '#/');
  });

  it('navigates Building -> Floor -> Apartment -> Room -> Back using accessible controls', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Intro opens directly inside the Building view (single h1, Demo Concept badge)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Aurelia Residence' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Demo Concept')).toBeInTheDocument();

    // Select Floor 01
    await user.click(
      screen.getByRole('button', { name: /Level 01 — Lower Residential Plate/i }),
    );
    expect(window.location.hash).toBe('#/floor/floor-01');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Level 01 — Lower Residential Plate' }),
    ).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });

    // Select Apartment 01
    await user.click(
      screen.getByRole('button', { name: /Floor 01 · Unit 01/i }),
    );
    expect(window.location.hash).toBe('#/floor/floor-01/apartment/apt-f01-a01');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Floor 01 · Unit 01' }),
    ).toBeInTheDocument();

    // Select Living & Dining Area
    await user.click(
      screen.getByRole('button', { name: /Living & Dining Area/i }),
    );
    expect(window.location.hash).toBe(
      '#/floor/floor-01/apartment/apt-f01-a01/room/apt-f01-a01-living-salon',
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Living & Dining Area' }),
    ).toBeInTheDocument();

    // Switch gallery frame
    const frame2Btn = screen.getByRole('button', { name: /Frame 2/i });
    await user.click(frame2Btn);
    expect(frame2Btn).toHaveAttribute('aria-pressed', 'true');

    // Back to Apartment via Breadcrumbs navigation Back button
    const nav = screen.getByRole('navigation', { name: 'Exploration path' });
    await user.click(
      within(nav).getByRole('button', { name: /Back to Floor 01 · Unit 01/i }),
    );
    expect(window.location.hash).toBe('#/floor/floor-01/apartment/apt-f01-a01');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Floor 01 · Unit 01' }),
    ).toBeInTheDocument();

    // Breadcrumb jump directly back to Building
    await user.click(
      within(nav).getByRole('button', { name: 'Aurelia Residence' }),
    );
    expect(window.location.hash).toBe('#/building');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Aurelia Residence' }),
    ).toBeInTheDocument();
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

    // Activate Explore Floors on Building view
    await user.click(screen.getByRole('link', { name: 'Explore Floors' }));
    expect(
      screen.getByRole('heading', { level: 2, name: 'Select a Floor' }),
    ).toHaveFocus();

    // Navigate to Floor 01, then activate Skip link
    await user.click(
      screen.getByRole('button', { name: /Level 01 — Lower Residential Plate/i }),
    );
    expect(window.location.hash).toBe('#/floor/floor-01');

    await user.click(screen.getByRole('link', { name: 'Skip to explorer content' }));
    expect(window.location.hash).toBe('#/floor/floor-01');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Level 01 — Lower Residential Plate' }),
    ).toBeInTheDocument();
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

    // Empty floor (Floor 03)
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

    // Navigate into empty room gallery (Study / Gallery Pending)
    await user.click(
      screen.getByRole('button', { name: /Level 01 — Lower Residential Plate/i }),
    );
    await user.click(
      screen.getByRole('button', { name: /Floor 01 · Unit 01/i }),
    );
    await user.click(
      screen.getByRole('button', { name: /Study \/ Gallery Pending/i }),
    );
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

  it('supports keyboard Tab and Enter navigation across explorer controls', async () => {
    const user = userEvent.setup();
    render(<App />);

    const floor1Button = screen.getByRole('button', {
      name: /Level 01 — Lower Residential Plate/i,
    });
    floor1Button.focus();
    expect(floor1Button).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(window.location.hash).toBe('#/floor/floor-01');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Level 01 — Lower Residential Plate' }),
    ).toHaveFocus();
  });
});
