import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BuildingOverview } from '../components/building/BuildingOverview.tsx';
import { DEMO_BUILDING } from '../data/demo-property.ts';
import { App } from './App.tsx';

function finishVisibleImageLoads() {
  for (const img of screen.queryAllByRole('img')) {
    fireEvent.load(img);
  }
}

function createMatchMediaController(
  prefersReducedMotion: boolean,
  portraitMobile = false,
) {
  let reduced = prefersReducedMotion;
  let portrait = portraitMobile;
  const listeners = new Map<string, Set<(event: MediaQueryListEvent) => void>>();

  const getMatches = (query: string) => {
    if (query.includes('prefers-reduced-motion')) {
      return reduced;
    }
    if (query.includes('orientation: portrait')) {
      return portrait;
    }
    return false;
  };

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      get matches() {
        return getMatches(query);
      },
      media: query,
      onchange: null,
      addEventListener: vi.fn(
        (eventName: string, fn: (event: MediaQueryListEvent) => void) => {
          if (eventName === 'change') {
            const set = listeners.get(query) ?? new Set();
            set.add(fn);
            listeners.set(query, set);
          }
        },
      ),
      removeEventListener: vi.fn(
        (eventName: string, fn: (event: MediaQueryListEvent) => void) => {
          if (eventName === 'change') {
            listeners.get(query)?.delete(fn);
          }
        },
      ),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  return {
    setPortraitMobile(next: boolean) {
      portrait = next;
      for (const [query, fns] of listeners.entries()) {
        if (query.includes('orientation: portrait')) {
          for (const fn of fns) {
            fn({ matches: next, media: query } as MediaQueryListEvent);
          }
        }
      }
    },
    setReducedMotion(next: boolean) {
      reduced = next;
      for (const [query, fns] of listeners.entries()) {
        if (query.includes('prefers-reduced-motion')) {
          for (const fn of fns) {
            fn({ matches: next, media: query } as MediaQueryListEvent);
          }
        }
      }
    },
  };
}

function mockMatchMedia(prefersReducedMotion: boolean, portraitMobile = false) {
  return createMatchMediaController(prefersReducedMotion, portraitMobile);
}

describe('App M6.4 tap-triggered entrance, 5-floor exploration, SVG hotspots & navigation sync', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '#/');
    mockMatchMedia(false);
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      configurable: true,
      value: 0,
    });
    window.scrollTo = vi.fn();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() =>
      Promise.resolve(),
    );
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts on Entrance Gate with zero video or aerial download, plays video on Tap to Explore, explores Floor 01 -> Apartment -> Room -> Gallery, and returns to Stage 3 Selector', async () => {
    const user = userEvent.setup();
    const playSpy = HTMLMediaElement.prototype.play as unknown as ReturnType<
      typeof vi.spyOn
    >;
    const { container } = render(<App />);

    // Stage 1: Entrance Gate image loads first; zero <video> and zero hidden aerial asset in DOM
    expect(container.querySelector('video')).toBeNull();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Aurelia Residence' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Exploration path' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('group', { name: /five-floor selection hotspots/i }),
    ).toBeNull();
    expect(
      container.querySelector('img[src*="building-demo-overview"]'),
    ).toBeNull();
    expect(
      container.querySelector('img[src*="building-demo-intro-poster"]'),
    ).not.toBeNull();
    expect(playSpy).not.toHaveBeenCalled();

    // Tap to Explore -> Stage 2 starts muted linear playback synchronously
    await user.click(screen.getByRole('button', { name: /Tap to Explore/i }));
    const video = container.querySelector('video') as HTMLVideoElement | null;
    expect(video).not.toBeNull();
    expect(video).toHaveAttribute('src', '/assets/video/aurelia-residence-intro.mp4');
    expect(video).not.toHaveAttribute('autoplay');
    expect(video!.muted).toBe(true);
    expect(video!.playsInline).toBe(true);
    expect(playSpy).toHaveBeenCalledTimes(1);

    fireEvent(video!, new Event('playing'));
    fireEvent(video!, new Event('waiting'));
    expect(container.querySelector('video')).not.toBeNull();
    expect(video!.className).toContain('introVideoVisible');

    // Temporary zero-duration ended before metadata must NOT skip to selector
    Object.defineProperty(video!, 'duration', { configurable: true, value: 0 });
    Object.defineProperty(video!, 'readyState', { configurable: true, value: 0 });
    fireEvent.ended(video!);
    expect(container.querySelector('video')).not.toBeNull();

    // Genuine video completion -> transitions into Stage 3 Interactive Aerial Selector immediately while dissolving final video frame, then releases decoder
    Object.defineProperty(video!, 'duration', { configurable: true, value: 7.833 });
    Object.defineProperty(video!, 'readyState', { configurable: true, value: 4 });
    fireEvent.ended(video!);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();
    const exitingVideo = container.querySelector('video');
    expect(exitingVideo).not.toBeNull();
    expect(exitingVideo!.className).toContain('introVideoExiting');
    await waitFor(() => {
      expect(container.querySelector('video')).toBeNull();
    });

    // Open collapsible Browse Floors tray -> lists all 5 Option-A floors -> Escape restores trigger focus
    const browseTrigger = screen.getByRole('button', {
      name: /Browse Floors \(5\)/i,
    });
    expect(browseTrigger).toHaveAttribute('aria-expanded', 'false');
    await user.click(browseTrigger);
    expect(browseTrigger).toHaveAttribute('aria-expanded', 'true');

    const floorDrawer = screen.getByRole('region', {
      name: 'Residential Tiers',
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

    // Compact Back navigation returns from Apartment -> Floor -> Building Stage 3 Selector directly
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
    expect(container.querySelector('video')).toBeNull();
    expect(
      screen.queryByRole('button', { name: /Tap to Explore/i }),
    ).not.toBeInTheDocument();

    // Explicit Replay Intro Video launches Stage 2 video cleanly on demand
    await user.click(
      screen.getByRole('button', { name: /Replay Intro Video/i }),
    );
    expect(container.querySelector('video')).not.toBeNull();
    expect(playSpy).toHaveBeenCalledTimes(2);
  });

  it('supports Skip to Floor Selection, Return to Entrance without autoplay, Skip Intro, mid-video mode toggle, and safe focus on ended', async () => {
    const user = userEvent.setup();
    const playSpy = HTMLMediaElement.prototype.play as unknown as ReturnType<
      typeof vi.spyOn
    >;
    const { container } = render(<App />);

    // Skip to Floor Selection directly from Entrance Gate never touches video playback
    await user.click(
      screen.getByRole('button', { name: /Skip to Floor Selection/i }),
    );
    expect(playSpy).not.toHaveBeenCalled();
    expect(container.querySelector('video')).toBeNull();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();

    // Return to Entrance Gate restores static Stage 1 without mounting or autoplaying video
    await user.click(screen.getByRole('button', { name: /Return to Entrance Gate/i }));
    expect(playSpy).not.toHaveBeenCalled();
    expect(container.querySelector('video')).toBeNull();
    expect(
      screen.getByRole('button', { name: /Tap to Explore/i }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Skip to Floor Selection/i }),
    );
    expect(playSpy).not.toHaveBeenCalled();

    // Replay Intro Video enters Stage 2 video -> toggling Immersive <-> Standard preserves the <video> node without re-calling play()
    await user.click(screen.getByRole('button', { name: /Replay Intro Video/i }));
    const initialVideoEl = container.querySelector('video');
    expect(initialVideoEl).not.toBeNull();
    expect(playSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Standard View' }));
    const standardToggleBack = screen.getByRole('button', { name: 'Immersive View' });
    expect(standardToggleBack).toHaveFocus();
    expect(container.querySelector('video')).toBe(initialVideoEl);
    expect(playSpy).toHaveBeenCalledTimes(1);

    // If focus is in AppShell header controls when video ends, do not steal focus away
    Object.defineProperty(initialVideoEl!, 'duration', { configurable: true, value: 7.833 });
    Object.defineProperty(initialVideoEl!, 'readyState', { configurable: true, value: 4 });
    fireEvent.ended(initialVideoEl!);
    expect(standardToggleBack).toHaveFocus();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();

    // Switch back to Immersive -> Replay Intro Video -> Skip Intro exits early into Stage 3
    await user.click(standardToggleBack);
    await user.click(screen.getByRole('button', { name: /Replay Intro Video/i }));
    await user.click(screen.getByRole('button', { name: 'Skip Intro' }));
    expect(container.querySelector('video')).toBeNull();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();
  });

  it('prevents unrequested autoplay when entering video stage without user gesture and resists repeated rapid clicks', async () => {
    const user = userEvent.setup();
    const playSpy = HTMLMediaElement.prototype.play as unknown as ReturnType<
      typeof vi.spyOn
    >;
    const onStageChange = vi.fn();

    const { unmount } = render(
      <BuildingOverview
        building={DEMO_BUILDING}
        stage="video"
        debugMode={false}
        onStageChange={onStageChange}
        onSelectFloor={vi.fn()}
      />,
    );

    expect(playSpy).not.toHaveBeenCalled();
    expect(onStageChange).toHaveBeenCalledWith('entrance');
    unmount();

    // Repeated synchronous clicks on Tap to Explore cannot trigger duplicate play() calls or skip straight to selector
    onStageChange.mockClear();
    const { container } = render(<App />);
    const tapGate = screen.getByRole('button', { name: /Tap to Explore/i });
    act(() => {
      fireEvent.click(tapGate);
      fireEvent.click(tapGate);
    });
    expect(container.querySelector('video')).not.toBeNull();
    expect(playSpy).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Skip Intro' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();
  });

  it('moves keyboard focus cleanly onto Skip Intro and then Select a Floor heading', async () => {
    const user = userEvent.setup();
    render(<App />);

    const tapGate = screen.getByRole('button', { name: /Tap to Explore/i });
    act(() => {
      tapGate.focus();
    });
    expect(tapGate).toHaveFocus();

    await user.keyboard('{Enter}');
    await act(async () => {
      await new Promise((r) => window.requestAnimationFrame(() => r(undefined)));
    });
    const skipIntroBtn = screen.getByRole('button', { name: 'Skip Intro' });
    expect(skipIntroBtn).toHaveFocus();

    await user.keyboard('{Enter}');
    await act(async () => {
      await new Promise((r) => window.requestAnimationFrame(() => r(undefined)));
    });
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toHaveFocus();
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

  it('keeps entrance static without silent Tap-to-Explore bypass under prefers-reduced-motion and plays only via explicit user action', async () => {
    const user = userEvent.setup();
    const playSpy = HTMLMediaElement.prototype.play as unknown as ReturnType<
      typeof vi.spyOn
    >;
    mockMatchMedia(true);
    const { container } = render(<App />);

    // Reduced-motion visit leads with static Entrance Gate, full-stage Play Entrance Video + compact Open Floor Selection, zero <video>
    expect(
      screen.getByRole('heading', { level: 1, name: 'Aurelia Residence' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Reduced motion active — static entrance/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Tap to Explore/i }),
    ).not.toBeInTheDocument();
    expect(container.querySelector('video')).toBeNull();

    // Full-screen entrance image triggers Play Entrance Video on explicit tap (even in reduced motion)
    const gateButton = container.querySelector('[class*="entranceCanvasButton"]');
    expect(gateButton).not.toBeNull();
    expect(gateButton).toHaveTextContent(/Play Entrance Video/i);
    await user.click(gateButton!);
    const firstOptInVideo = container.querySelector('video') as HTMLVideoElement | null;
    expect(firstOptInVideo).not.toBeNull();
    expect(playSpy).toHaveBeenCalledTimes(1);

    // Returning to Entrance never autoplays
    fireEvent.ended(firstOptInVideo!);
    await user.click(screen.getByRole('button', { name: /Return to Entrance Gate/i }));
    expect(container.querySelector('video')).toBeNull();
    expect(playSpy).toHaveBeenCalledTimes(1);

    // Compact bottom button Open Floor Selection skips video straight to 5-floor selector
    const openSelectorBtn = screen.getByRole('button', { name: /^Open Floor Selection$/i });
    await user.click(openSelectorBtn);
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(container.querySelector('video')).toBeNull();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();

    // Explicit opt-in "Watch Entrance Video" plays on request, and navigating back stays in Stage 3
    await user.click(
      screen.getByRole('button', { name: /Watch Entrance Video/i }),
    );
    const optInVideo = container.querySelector('video') as HTMLVideoElement | null;
    expect(optInVideo).not.toBeNull();
    expect(playSpy).toHaveBeenCalledTimes(2);

    fireEvent.ended(optInVideo!);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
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
  });

  it('omits Play/Watch Entrance Video under reduced motion when no video is configured', async () => {
    const user = userEvent.setup();
    mockMatchMedia(true);
    const buildingWithoutVideo = {
      ...DEMO_BUILDING,
      introVideo: undefined,
    };
    render(<App building={buildingWithoutVideo} />);

    expect(
      screen.queryByRole('button', { name: /Play Entrance Video/i }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Open Floor Selection/i }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Watch Entrance Video/i }),
    ).not.toBeInTheDocument();
  });

  it('falls back gracefully to interactive aerial selector when video playback is rejected or errors', async () => {
    const user = userEvent.setup();
    const playSpy = HTMLMediaElement.prototype.play as unknown as ReturnType<
      typeof vi.spyOn
    >;
    playSpy.mockRejectedValueOnce(new DOMException('Playback blocked', 'NotAllowedError'));

    const { container } = render(<App />);

    // Rejection on tap immediately falls back to interactive 5-floor selector
    await user.click(screen.getByRole('button', { name: /Tap to Explore/i }));
    await act(async () => {
      await Promise.resolve();
    });

    expect(container.querySelector('video')).toBeNull();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Entrance video unavailable — interactive five-floor selector active/i),
    ).toBeInTheDocument();

    // Retry via Replay Intro Video enters Stage 2; <video> error event also falls back cleanly
    await user.click(screen.getByRole('button', { name: /Replay Intro Video/i }));
    const retryVideo = container.querySelector('video');
    expect(retryVideo).not.toBeNull();

    fireEvent.error(retryVideo!);
    expect(container.querySelector('video')).toBeNull();
    expect(
      screen.getByText(/Entrance video unavailable — interactive five-floor selector active/i),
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

  it('falls back safely to Entrance Gate overview when URL hash contains invalid IDs', () => {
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
      screen.getByRole('button', { name: /Skip to Floor Selection/i }),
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
    await user.click(screen.getByRole('button', { name: /Open Floor Selection/i }));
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
      screen.getByRole('button', { name: /Skip to Floor Selection/i }),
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

  it('selects dedicated 9:16 portrait video and portrait floor hotspots on mobile portrait without pre-tap download or mid-playback restart', async () => {
    const user = userEvent.setup();
    const media = mockMatchMedia(false, true);
    const { container } = render(<App />);

    // Stage 1: portrait entrance image (1080/1920), zero <video>
    expect(container.querySelector('video')).toBeNull();
    const entranceSection = screen.getByRole('region', {
      name: /Aurelia Residence entrance experience/i,
    });
    expect(entranceSection).toHaveStyle('--stage-aspect-ratio: 1080 / 1920');

    // Explicit Tap to Explore selects portrait mobile video only
    await user.click(screen.getByRole('button', { name: /Tap to Explore/i }));
    const mobileVideo = container.querySelector('video') as HTMLVideoElement | null;
    expect(mobileVideo).not.toBeNull();
    expect(mobileVideo).toHaveAttribute(
      'src',
      '/assets/video/aurelia-residence-intro-mobile.mp4',
    );
    expect(mobileVideo!.getAttribute('src')).not.toBe(
      '/assets/video/aurelia-residence-intro.mp4',
    );

    // Viewport orientation flip mid-playback must NOT restart or swap active video source
    act(() => {
      media.setPortraitMobile(false);
    });
    const stillPlayingVideo = container.querySelector('video') as HTMLVideoElement | null;
    expect(stillPlayingVideo).toBe(mobileVideo);
    expect(stillPlayingVideo).toHaveAttribute(
      'src',
      '/assets/video/aurelia-residence-intro-mobile.mp4',
    );

    // Flip back to portrait and complete playback -> Stage 3 portrait selector appears immediately with 1080x1920 SVG viewBox
    act(() => {
      media.setPortraitMobile(true);
    });
    Object.defineProperty(mobileVideo!, 'duration', { configurable: true, value: 5.958 });
    Object.defineProperty(mobileVideo!, 'readyState', { configurable: true, value: 4 });
    fireEvent.ended(mobileVideo!);
    finishVisibleImageLoads();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();
    const selectorSection = screen.getByRole('region', {
      name: /Aurelia Residence aerial floor selector/i,
    });
    expect(selectorSection).toHaveStyle('--stage-aspect-ratio: 1080 / 1920');

    const buildingHotspots = screen.getByRole('group', {
      name: /Aurelia Residence five-floor selection hotspots/i,
    });
    const portraitSvg = buildingHotspots.closest('svg');
    expect(portraitSvg).toHaveAttribute('viewBox', '0 0 1080 1920');
    expect(
      within(buildingHotspots).getAllByRole('button'),
    ).toHaveLength(5);

    // Final video frame holds briefly over Stage 3 and then unmounts cleanly
    await waitFor(() => {
      expect(container.querySelector('video')).toBeNull();
    });

    // Click portrait Floor 01 hotspot -> Floor 01 -> Back returns directly to portrait Stage 3 without video
    await user.click(
      within(buildingHotspots).getByRole('button', { name: /Floor 01/i }),
    );
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Level 01 — Atrium Wing Residential Plate/i,
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Back to Building/i }));
    expect(container.querySelector('video')).toBeNull();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Select a Floor' }),
    ).toBeInTheDocument();
  });

  it('respects reduced motion on mobile portrait and plays mobile video only via explicit action', async () => {
    const user = userEvent.setup();
    mockMatchMedia(true, true);
    const { container } = render(<App />);

    expect(container.querySelector('video')).toBeNull();
    expect(
      screen.getByText(/Reduced motion active — static entrance/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Play Entrance Video/i }));
    const optInMobileVideo = container.querySelector('video') as HTMLVideoElement | null;
    expect(optInMobileVideo).not.toBeNull();
    expect(optInMobileVideo).toHaveAttribute(
      'src',
      '/assets/video/aurelia-residence-intro-mobile.mp4',
    );
  });
});
