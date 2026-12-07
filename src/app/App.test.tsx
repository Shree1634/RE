import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_BUILDING } from '../data/demo-property.ts';
import { App } from './App.tsx';

function finishVisibleImageLoads() {
  for (const img of screen.queryAllByRole('img')) {
    fireEvent.load(img);
  }
}

function mockMatchMedia(prefersReducedMotion: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches:
        prefersReducedMotion && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('App M6 cinematic intro, 5-floor exploration, SVG hotspots & navigation sync', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '#/');
    mockMatchMedia(false);
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      configurable: true,
      value: 0,
    });
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts Stage One paused on intro video, skips to 5 floors, explores Floor 01 -> Apartment -> Room -> Gallery, and restores Stage Two on return', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    // Stage One: video starts paused without autoplay and avoids duplicating "Aurelia Residence" in panel heading or root breadcrumbs
    const video = container.querySelector('video') as HTMLVideoElement | null;
    expect(video).not.toBeNull();
    expect(video).not.toHaveAttribute('autoplay');
    expect(video!.paused).toBe(true);
    expect(video!.muted).toBe(true);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Architectural Approach' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Exploration path' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');

    // Stage One has zero active SVG hotspots over the video
    expect(screen.queryByRole('group', { name: /five-floor selection hotspots/i })).toBeNull();

    // Activate Skip Intro -> transitions into Stage Two showcase
    await user.click(
      screen.getByRole('button', { name: /Skip Intro — Select Floor/i }),
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();

    // Open collapsible Browse Floors tray -> lists all 5 Option-A floors -> Escape restores trigger focus
    const browseTrigger = screen.getByRole('button', {
      name: /Browse Floors \(5\)/i,
    });
    expect(browseTrigger).toHaveAttribute('aria-expanded', 'false');
    await user.click(browseTrigger);
    expect(browseTrigger).toHaveAttribute('aria-expanded', 'true');

    const floorDrawer = screen.getByRole('region', {
      name: 'Upper Residential Tiers',
    });
    expect(
      Boolean(
        browseTrigger.compareDocumentPosition(floorDrawer) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);

    for (const floorName of [
      /Level 05 — Penthouse Balcony Plate/i,
      /Level 04 — Upper Residential Plate/i,
      /Level 03 — Mid Residential Plate/i,
      /Level 02 — Lower Residential Plate/i,
      /Level 01 — Atrium Wing Residential Plate/i,
    ]) {
      expect(screen.getByRole('button', { name: floorName })).toBeInTheDocument();
    }

    await user.keyboard('{Escape}');
    expect(browseTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(browseTrigger).toHaveFocus();

    // Notice popover opens fictional disclaimer cleanly and Escape/Dismiss closes it
    const noticeBtn = screen.getByRole('button', { name: /Notice/i });
    await user.click(noticeBtn);
    expect(noticeBtn).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(noticeBtn).toHaveFocus();

    finishVisibleImageLoads();

    const buildingHotspots = screen.getByRole('group', {
      name: /Aurelia Residence five-floor selection hotspots/i,
    });
    expect(buildingHotspots).toHaveAttribute('viewBox', '0 0 2752 1536');
    expect(buildingHotspots).toHaveAttribute('data-resting-appearance', 'clean');

    // Floor 01 renders two non-overlapping wings inside one Floor 01 interactive group
    const floor1SvgHotspot = within(buildingHotspots).getByRole('button', {
      name: /Floor 01/i,
    });
    expect(floor1SvgHotspot.querySelectorAll('polygon')).toHaveLength(4);

    // Select Floor 01 directly via its facade hotspot
    await user.click(floor1SvgHotspot);
    expect(window.location.hash).toBe('#/floor/floor-01');
    finishVisibleImageLoads();

    // Select Apartment 01 via Floor SVG hotspot
    const floorHotspots = screen.getByRole('group', {
      name: /Level 01 — Atrium Wing Residential Plate apartment hotspots/i,
    });
    expect(floorHotspots).toHaveAttribute('viewBox', '0 0 2752 1536');
    await user.click(
      within(floorHotspots).getByRole('button', { name: /Floor 01 · Unit 01/i }),
    );
    expect(window.location.hash).toBe('#/floor/floor-01/apartment/apt-f01-a01');
    finishVisibleImageLoads();

    // Select Living & Dining Area via Apartment SVG hotspot
    const roomHotspots = screen.getByRole('group', {
      name: /Floor 01 · Unit 01 \(Illustrative Corner\) room hotspots/i,
    });
    await user.click(
      within(roomHotspots).getByRole('button', { name: /Living & Dining Area/i }),
    );
    expect(window.location.hash).toBe(
      '#/floor/floor-01/apartment/apt-f01-a01/room/apt-f01-a01-living-salon',
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Living & Dining Area' }),
    ).toBeInTheDocument();

    // Step gallery frames via Next button
    await user.click(screen.getByRole('button', { name: /Next gallery frame/i }));
    expect(screen.getByRole('button', { name: /Frame 2/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Compact immersive Back navigation returns from Room -> Apartment
    const immersiveNav = screen.getByRole('navigation', {
      name: 'Exploration navigation',
    });
    await user.click(
      within(immersiveNav).getByRole('button', { name: /Back to Unit 01/i }),
    );
    expect(window.location.hash).toBe('#/floor/floor-01/apartment/apt-f01-a01');

    // Compact Back navigation returns from Apartment -> Floor -> Building Stage Two directly
    await user.click(
      within(
        screen.getByRole('navigation', { name: 'Exploration navigation' }),
      ).getByRole('button', { name: /Back to Floor 01/i }),
    );
    expect(window.location.hash).toBe('#/floor/floor-01');

    await user.click(
      within(
        screen.getByRole('navigation', { name: 'Exploration navigation' }),
      ).getByRole('button', { name: /Back to Building/i }),
    );
    expect(window.location.hash).toBe('#/building');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Skip Intro — Select Floor/i }),
    ).not.toBeInTheDocument();

    // Replay Approach returns cleanly to paused Stage One at start frame
    await user.click(
      screen.getByRole('button', { name: /Replay Approach/i }),
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Architectural Approach' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });

  it('advances scroll-scrubbed video downward, reverses upward, transitions at final frame, and renders dev scrub inspector in debug mode', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const video = container.querySelector('video') as HTMLVideoElement;
    const runway = container.querySelector('[class*="desktopRunway"]') as HTMLElement;
    const sticky = container.querySelector('[class*="showcaseStage"]') as HTMLElement;

    vi.spyOn(runway, 'getBoundingClientRect').mockImplementation(
      () =>
        ({
          top: -window.scrollY,
          height: 2200,
          bottom: 2200 - window.scrollY,
          left: 0,
          right: 1200,
          width: 1200,
          x: 0,
          y: -window.scrollY,
          toJSON: () => ({}),
        }) as DOMRect,
    );
    vi.spyOn(sticky, 'getBoundingClientRect').mockImplementation(
      () =>
        ({
          top: 0,
          height: 600,
          bottom: 600,
          left: 0,
          right: 1200,
          width: 1200,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect,
    );
    const origGetComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudoElt) => {
      const base = origGetComputedStyle(el, pseudoElt);
      if (el === sticky) {
        return new Proxy(base, {
          get(target, prop, receiver) {
            if (prop === 'top') return '0px';
            if (prop === 'position') return 'sticky';
            const value = Reflect.get(target, prop, receiver);
            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
      }
      return base;
    });

    Object.defineProperty(video, 'duration', { configurable: true, value: 7.833333 });
    Object.defineProperty(video, 'readyState', { configurable: true, value: 4 });
    fireEvent.loadedData(video);

    let lastRafCb: FrameRequestCallback = () => {};
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      lastRafCb = cb;
      return 1;
    });

    // Scroll halfway down runway (800 / 1600 = 50%)
    act(() => {
      (window as unknown as { scrollY: number }).scrollY = 800;
      window.dispatchEvent(new Event('scroll'));
      lastRafCb(16);
    });
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
    expect(video.currentTime).toBeCloseTo(3.916, 2);
    expect(video.paused).toBe(true);

    // Enable dev Scrub Inspector via footer toggle
    await user.click(screen.getByRole('button', { name: /Hotspot Debug: Off/i }));
    const scrubInspector = screen.getByRole('region', {
      name: 'Development scroll scrub inspector',
    });
    expect(within(scrubInspector).getByText('50%')).toBeInTheDocument();
    expect(within(scrubInspector).getByText('7.833s')).toBeInTheDocument();

    // Reach end of runway -> Stage Two active
    act(() => {
      fireEvent.seeked(video);
      (window as unknown as { scrollY: number }).scrollY = 1600;
      window.dispatchEvent(new Event('scroll'));
      lastRafCb(32);
    });
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();

    // Reverse scroll upward -> returns to Stage One and seeks backward
    act(() => {
      fireEvent.seeked(video);
      (window as unknown as { scrollY: number }).scrollY = 400;
      window.dispatchEvent(new Event('scroll'));
      lastRafCb(48);
    });
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25');
    expect(video.currentTime).toBeCloseTo(1.958, 2);
  });

  it('synchronizes hover/focus between floor polygons and list buttons and supports Hotspot Debug', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '#/floor/floor-01');
    render(<App />);
    finishVisibleImageLoads();

    const floorHotspots = screen.getByRole('group', {
      name: /Level 01 — Atrium Wing Residential Plate apartment hotspots/i,
    });
    const svgHotspot2 = within(floorHotspots).getByRole('button', {
      name: /Floor 01 · Unit 02/i,
    });
    // Verify Browse Units drawer focus sync in immersive mode, Escape focus restore, AND Standard View sidebar sync + Hotspot Debug
    const browseUnitsBtn = screen.getByRole('button', {
      name: /Browse Units \(2\)/i,
    });
    await user.click(browseUnitsBtn);
    const unitDrawer = screen.getByRole('region', { name: /Units on Floor 01/i });
    expect(
      Boolean(
        browseUnitsBtn.compareDocumentPosition(unitDrawer) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);

    const drawerUnit2 = within(unitDrawer).getByRole('button', {
      name: /Floor 01 · Unit 02/i,
    });
    act(() => {
      drawerUnit2.focus();
    });
    expect(svgHotspot2).toHaveAttribute('data-active', 'true');

    await user.keyboard('{Escape}');
    expect(browseUnitsBtn).toHaveAttribute('aria-expanded', 'false');
    expect(browseUnitsBtn).toHaveFocus();

    // Switch to Standard View -> permanent sidebar list and Breadcrumbs appear, toggle retains focus
    const modeToggle = screen.getByRole('button', { name: 'Standard View' });
    await user.click(modeToggle);
    expect(screen.getByRole('button', { name: 'Immersive View' })).toHaveFocus();
    expect(
      screen.getByRole('navigation', { name: 'Exploration path' }),
    ).toBeInTheDocument();

    const listButton2 = within(screen.getByRole('main'))
      .getAllByRole('button', { name: /Floor 01 · Unit 02/i })
      .find((el) => el.tagName === 'BUTTON');

    expect(listButton2).toBeDefined();
    expect(svgHotspot2).toHaveAttribute('data-active', 'false');

    act(() => {
      listButton2!.focus();
    });
    expect(svgHotspot2).toHaveAttribute('data-active', 'true');

    await user.click(screen.getByRole('button', { name: /Hotspot Debug: Off/i }));
    const inspector = screen.getByRole('region', {
      name: 'Developer hotspot alignment inspector',
    });
    expect(inspector).toBeInTheDocument();
    expect(within(inspector).getByText(/apt-f01-a01-hotspot/i)).toBeInTheDocument();
  });

  it('restores Stage Two directly via Browser Back/Forward hash navigation without restarting intro', () => {
    window.history.replaceState(
      null,
      '',
      '#/floor/floor-02/apartment/apt-f02-a02',
    );
    render(<App />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Floor 02 · Unit 02 (Placeholder Wing)',
      }),
    ).toBeInTheDocument();

    act(() => {
      window.location.hash = '#/floor/floor-02';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Level 02 — Lower Residential Plate',
      }),
    ).toBeInTheDocument();

    act(() => {
      window.location.hash = '#/building';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();
  });

  it('renders interactive Stage Two immediately when prefers-reduced-motion is enabled and allows opting into scroll-controlled intro', async () => {
    const user = userEvent.setup();
    mockMatchMedia(true);
    const { container } = render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();
    expect(container.querySelector('video')).toBeNull();
    expect(
      screen.queryByRole('button', { name: /Skip Intro — Select Floor/i }),
    ).not.toBeInTheDocument();

    // Dev Scrub Inspector explains reduced-motion bypass cleanly instead of misleading 0.000s values
    await user.click(screen.getByRole('button', { name: /Hotspot Debug: Off/i }));
    const inspector = screen.getByRole('region', {
      name: 'Development scroll scrub inspector',
    });
    expect(within(inspector).getByText(/Mode: Reduced-motion bypass/i)).toBeInTheDocument();
    expect(within(inspector).getByText(/^UNMOUNTED$/)).toBeInTheDocument();
    expect(within(inspector).getByText('0px (video unmounted)')).toBeInTheDocument();

    // Explicit opt-in "Play Cinematic Introduction" enters paused Stage One with no autoplay
    const optInBtn = screen.getByRole('button', {
      name: 'Play Cinematic Introduction',
    });
    expect(screen.getByText(/activates scroll-controlled entrance motion without autoplay/i)).toBeInTheDocument();

    await user.click(optInBtn);
    const introHeading = screen.getByRole('heading', {
      level: 1,
      name: 'Architectural Approach',
    });
    expect(introHeading).toBeInTheDocument();
    const video = container.querySelector('video') as HTMLVideoElement | null;
    expect(video).not.toBeNull();
    expect(video).not.toHaveAttribute('autoplay');
    expect(video!.paused).toBe(true);
    expect(within(inspector).getByText(/Mode: Video loading/i)).toBeInTheDocument();

    await act(async () => {
      await new Promise((r) => window.requestAnimationFrame(() => r(undefined)));
    });
    expect(introHeading).toHaveFocus();

    // Loaded metadata transitions mode to Scroll-scrubbing active
    Object.defineProperty(video!, 'duration', { configurable: true, value: 7.833333 });
    Object.defineProperty(video!, 'readyState', { configurable: true, value: 4 });
    fireEvent.loadedData(video!);
    expect(within(inspector).getByText(/Mode: Scroll-scrubbing active/i)).toBeInTheDocument();

    // Skip Intro -> Stage Two retains Replay & deeper exploration navigation restores Stage Two
    await user.click(
      screen.getByRole('button', { name: /Skip Intro — Select Floor/i }),
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Replay Approach/i }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Browse Floors \(5\)/i }),
    );
    await user.click(
      screen.getByRole('button', { name: /Level 01 — Atrium Wing Residential Plate/i }),
    );
    expect(window.location.hash).toBe('#/floor/floor-01');
    const nav = screen.getByRole('navigation', { name: 'Exploration navigation' });
    await user.click(within(nav).getByRole('button', { name: /Back to Building/i }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Replay Approach/i }),
    ).toBeInTheDocument();
  });

  it('offers static View Entrance Approach fallback under reduced motion when video is unavailable', async () => {
    const user = userEvent.setup();
    mockMatchMedia(true);
    const buildingWithoutVideo = {
      ...DEMO_BUILDING,
      introVideo: undefined,
    };
    render(<App building={buildingWithoutVideo} />);

    const viewEntranceBtn = screen.getByRole('button', {
      name: 'View Entrance Approach',
    });
    await user.click(viewEntranceBtn);
    const entranceHeading = screen.getByRole('heading', {
      level: 1,
      name: 'Entrance Approach',
    });
    expect(entranceHeading).toBeInTheDocument();
    await act(async () => {
      await new Promise((r) => window.requestAnimationFrame(() => r(undefined)));
    });
    expect(entranceHeading).toHaveFocus();

    await user.click(
      screen.getByRole('button', { name: /Return to Interactive Aerial/i }),
    );
    const aerialHeading = screen.getByRole('heading', {
      level: 1,
      name: 'Select a Floor',
    });
    expect(aerialHeading).toBeInTheDocument();
    await act(async () => {
      await new Promise((r) => window.requestAnimationFrame(() => r(undefined)));
    });
    expect(aerialHeading).toHaveFocus();
  });

  it('falls back gracefully to static interactive aerial if the video source fails', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const source = container.querySelector('video source');
    expect(source).not.toBeNull();

    fireEvent.error(source!);
    expect(container.querySelector('video')).toBeNull();
    expect(
      screen.getByText(/Intro clip unavailable/i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Browse Floors \(5\)/i }),
    );
    expect(
      screen.getByRole('button', { name: /Level 05 — Penthouse Balcony Plate/i }),
    ).toBeInTheDocument();
  });

  it('does not reset route state when activating Skip link', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '#/floor/floor-01');
    render(<App />);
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
      screen.getByRole('heading', { level: 1, name: 'Architectural Approach' }),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe('#/building');
  });

  it('handles empty floor and empty room gallery states with recovery actions', async () => {
    const user = userEvent.setup();
    const buildingWithEmptyFloor = {
      ...DEMO_BUILDING,
      floors: [
        ...DEMO_BUILDING.floors,
        {
          id: 'floor-pending',
          label: 'Level Pending — Schematic Plate',
          shortLabel: 'Pending',
          overviewAsset: {
            ...DEMO_BUILDING.floors[0].overviewAsset,
            id: 'asset-floor-pending-empty',
            src: '',
            sources: undefined,
            isPlaceholder: true,
          },
          apartments: [],
        },
      ],
    };
    render(<App building={buildingWithEmptyFloor} />);

    await user.click(
      screen.getByRole('button', { name: /Skip Intro — Select Floor/i }),
    );
    await user.click(
      screen.getByRole('button', { name: /Browse Floors \(6\)/i }),
    );
    await user.click(
      screen.getByRole('button', { name: /Level Pending — Schematic Plate/i }),
    );
    expect(screen.getByText('No apartments configured yet')).toBeInTheDocument();

    const main = screen.getByRole('main');
    await user.click(
      within(main).getByRole('button', { name: /Return to Building Overview/i }),
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Browse Floors \(6\)/i }),
    );
    await user.click(
      screen.getByRole('button', { name: /Level 01 — Atrium Wing Residential Plate/i }),
    );
    await user.click(
      screen.getByRole('button', { name: /Browse Units \(2\)/i }),
    );
    const listApt1 = within(screen.getByRole('main'))
      .getAllByRole('button', { name: /Floor 01 · Unit 01/i })
      .find((el) => el.tagName === 'BUTTON');
    await user.click(listApt1!);

    await user.click(
      screen.getByRole('button', { name: /Browse Rooms \(3\)/i }),
    );
    const listStudy = within(screen.getByRole('main'))
      .getAllByRole('button', { name: /Secondary Suite \/ Gallery Pending/i })
      .find((el) => el.tagName === 'BUTTON');
    await user.click(listStudy!);

    expect(
      screen.getByText('No gallery media for Secondary Suite / Gallery Pending yet'),
    ).toBeInTheDocument();

    await user.click(
      within(screen.getByRole('main')).getByRole('button', {
        name: /Back to Floor 01 · Unit 01/i,
      }),
    );
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Floor 01 · Unit 01 (Illustrative Corner)',
      }),
    ).toBeInTheDocument();
  });

  it('supports keyboard Tab and Enter activation on SVG hotspot polygons', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '#/floor/floor-01');
    render(<App />);
    finishVisibleImageLoads();

    const floorHotspots = screen.getByRole('group', {
      name: /Level 01 — Atrium Wing Residential Plate apartment hotspots/i,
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
      screen.getByRole('heading', {
        level: 1,
        name: 'Floor 01 · Unit 01 (Illustrative Corner)',
      }),
    ).toHaveFocus();
  });

  it('synchronizes Browse Floors drawer hover/focus with clean-resting facade SVG hotspots', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '#/building');
    mockMatchMedia(true);
    render(<App />);
    finishVisibleImageLoads();

    const buildingHotspots = screen.getByRole('group', {
      name: /Aurelia Residence five-floor selection hotspots/i,
    });
    const floor3Svg = within(buildingHotspots).getByRole('button', {
      name: /Floor 03/i,
    });
    expect(floor3Svg).toHaveAttribute('data-active', 'false');

    await user.click(
      screen.getByRole('button', { name: /Browse Floors \(5\)/i }),
    );
    const floor3Card = screen.getByRole('button', {
      name: /Level 03 — Mid Residential Plate/i,
    });
    act(() => {
      floor3Card.focus();
    });
    expect(floor3Svg).toHaveAttribute('data-active', 'true');
  });

  it('toggles shared presentationMode across all levels without resetting Stage Two, gallery frames, or button focus, and preserves non-16:9 aspect ratios', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Defaults to immersive mode on Building
    const toStandard = screen.getByRole('button', { name: 'Standard View' });
    await user.click(
      screen.getByRole('button', { name: /Skip Intro — Select Floor/i }),
    );

    // Toggle Immersive -> Standard at Building Stage Two: stays at Stage Two, keeps toggle focus, reveals permanent floor sidebar
    await user.click(toStandard);
    const toImmersive = screen.getByRole('button', { name: 'Immersive View' });
    expect(toImmersive).toHaveFocus();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Level 05 — Penthouse Balcony Plate/i }),
    ).toBeInTheDocument();

    // Navigate Standard Floor -> Apartment (Wing Residence 1600x1000) -> toggles back to Immersive cleanly
    await user.click(
      screen.getByRole('button', { name: /Level 01 — Atrium Wing Residential Plate/i }),
    );
    expect(
      screen.getByRole('navigation', { name: 'Exploration path' }),
    ).toBeInTheDocument();

    const wingBtn = within(screen.getByRole('main'))
      .getAllByRole('button', { name: /Floor 01 · Unit 02 \(Placeholder Wing\)/i })
      .find((el) => el.tagName === 'BUTTON');
    await user.click(wingBtn!);

    await user.click(screen.getByRole('button', { name: 'Immersive View' }));
    const aptSection = screen.getByRole('region', {
      name: 'Floor 01 · Unit 02 (Placeholder Wing)',
    });
    expect(aptSection).toHaveStyle('--stage-aspect-ratio: 1600 / 1000');
    expect(screen.getByText('Demo Placeholder')).toBeInTheDocument();

    // Toggling back to Building preserves Stage Two across Standard <-> Immersive switches even after natural scroll
    await user.click(
      screen.getByRole('button', { name: /Back to Floor 01/i }),
    );
    await user.click(screen.getByRole('button', { name: /Browse Units \(2\)/i }));
    const unit1DrawerBtn = within(
      screen.getByRole('region', { name: /Units on Floor 01/i }),
    ).getByRole('button', { name: /Floor 01 · Unit 01/i });
    await user.click(unit1DrawerBtn);

    await user.click(screen.getByRole('button', { name: /Browse Rooms \(3\)/i }));
    await user.click(
      within(
        screen.getByRole('region', { name: /Rooms in Floor 01 · Unit 01/i }),
      ).getByRole('button', { name: /Living & Dining Area/i }),
    );

    await user.click(screen.getByRole('button', { name: 'Next gallery frame' }));
    expect(screen.getByRole('button', { name: /Frame 2/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(
      screen.getByRole('region', { name: 'Living & Dining Area' }),
    ).toHaveStyle('--stage-aspect-ratio: 1600 / 1000');

    // Toggle Immersive -> Standard on Room Gallery: Frame 2 stays active, Breadcrumbs appear, toggle button retains focus
    await user.click(screen.getByRole('button', { name: 'Standard View' }));
    expect(screen.getByRole('button', { name: 'Immersive View' })).toHaveFocus();
    expect(
      screen.getByRole('button', { name: /Frame 2 · Still Image/i }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('navigation', { name: 'Exploration path' }),
    ).toBeInTheDocument();
  });
});
