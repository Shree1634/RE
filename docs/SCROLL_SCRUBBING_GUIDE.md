# Reusable Scroll-Controlled Video Scrubbing Guide (Historical M6.1 Reference)

> [!NOTE]
> **Superseded in M6.4:** Aurelia Residence replaced sticky scroll-controlled video scrubbing (`useScrollScrubVideo.ts` and `<ScrollScrubInspector />`, removed from `src/`) with a three-stage tap-triggered linear entrance flow (`entrance` → `video` → `selector`). See [ADR-015](DECISION_LOG.md) for the active architecture. This guide is retained only as historical reference for reusable M6.1 scroll-scrubbing engineering patterns.

Engineering notes and architectural reference from the M6.1 `useScrollScrubVideo` implementation (`src/components/building/useScrollScrubVideo.ts`). Designed for image- or video-led product showcases that require deterministic, frame-accurate scroll control without scroll hijacking or third-party animation dependencies.

---

## 1. How Scroll Progress Is Calculated

A sticky runway pairs two elements in a flex column:

```
runwayRef (flex column)
├── stickyRef (position: sticky; top: <headerHeight>)
└── ::after spacer (flex: 0 0 auto; height: var(--intro-scroll-span))
```

Why use an explicit `::after` flow spacer (or sibling element) rather than `padding-bottom` on `runwayRef`:
- By the CSS Positioned Layout specification, `position: sticky` constrains the sticky box within its parent's **content box**, not its padding box. On viewports where `padding-bottom` created the scroll distance (for example mobile `< 960px` stacked grids), the sticky element had `0px` of travel inside the content box and immediately scrolled offscreen.
- Expanding `runwayRef` with a flow `::after` spacer of height `var(--intro-scroll-span)` keeps `runwayHeight = stickyHeight + spacerHeight`, so total sticky travel (`unstickSpan = runwayHeight - stickyHeight`) equals `spacerHeight` even when sticky content height changes between stages.

The hook computes and caches runway geometry (`measureRunway`) on mount, `resize`, `ResizeObserver` events, and stage transitions (not on every scroll tick):

1. `startY = Math.max(0, runwayRect.top + window.scrollY - stickyStyleTop)`
2. `unstickSpan = Math.max(0, runwayRect.height - stickyRect.height)`
3. `maxDocScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)`
4. `scrollSpan = Math.min(unstickSpan, Math.max(0, maxDocScroll - startY))` (if both `> 0`)
5. `progress = clamp01((window.scrollY - startY) / scrollSpan)`

Stage transitions apply slight hysteresis (`enter = 0.995`, `exit = 0.985`) so minor viewport sub-pixel jitter does not flip Stage One and Stage Two back and forth.

---

## 2. How Progress Maps to Video `currentTime`

Once metadata loads (`video.readyState >= 1` and `Number.isFinite(video.duration)`):

```ts
const effectiveProgress = progress >= enterThreshold ? 1 : progress;
const targetTime = clamp(effectiveProgress * video.duration, 0, video.duration);
```

- Opening at scroll `0` sets `targetTime = 0` (`paused = true`).
- Scrolling downward increases `progress` monotonically from `0` to `1`, advancing smoothly to `video.duration`.
- Stopping scroll produces no `scroll` events, so `video.currentTime` remains stationary at that exact frame.
- Scrolling upward lowers `progress`, reversing frame-by-frame cleanly.

---

## 3. Why Video Seeking Must Be Scheduled (`rAF` + Trailing Settle)

High-refresh trackpads and mice fire far more `scroll` events per second than display refreshes or decoder frame steps. Assigning `video.currentTime` directly inside `scroll` handlers forces main-thread work and dropped frames.

Instead, `useScrollScrubVideo`:
1. Registers a single `{ passive: true }` `scroll` listener.
2. Coalesces multiple scroll ticks into at most one `requestAnimationFrame` callback per frame.
3. Quantizes React UI progress commits to `0.5%` steps and animates the visual progress bar with compositor-only `transform: scaleX(...)` instead of layout-inducing `width`.
4. Schedules a trailing settle timeout (`settleDelayMs = 100` ms default) that commits `{ exact: true }` to the unquantized `progressRef.current * duration` once scrolling stops, guaranteeing `<= 1` frame drift at rest.

---

## 4. Why `video.seeking` and Seek Backpressure Matter

Setting `video.currentTime` triggers an asynchronous decode operation in the browser media pipeline (`video.seeking === true` until `seeked` fires). Assigning another timestamp mid-decode cancels the in-flight seek in many engines, stalling visual frame updates completely while the user continues scrolling.

To maintain smooth scrubbing under load:
- **Single-flight scheduling:** `isSeekingRef.current || video.seeking` prevents overlapping seeks.
- **Latest-wins coalescing:** Any scroll movement during an active seek overwrites `pendingSeekTimeRef.current` with the newest timestamp (evaluated *before* minimum-step filtering so rapid reversals are never dropped).
- **Per-frame minimum delta (`minStepSeconds = 0.036` s default):** Aligned just below `1/24s` (`41.67 ms`) so slow trackpad drifts do not flood the decoder with redundant sub-frame requests.
- **Watchdog timer (`watchdogMs = 260` ms, re-armed up to `750` ms):** Prevents permanent queue stalls if a hardware/software decoder drops a `seeked` event or crosses unbuffered byte ranges.

---

## 5. How GOP / Keyframes Affect Seeking

Standard streaming MP4 encodes place keyframes (IDR frames) every `2–10` seconds (`128+` frames). Seeking into frame `N` inside a long GOP forces the decoder to seek back to the previous IDR frame and decode all intermediate frames sequentially — taking `80–180 ms+` per scrub step.

For scroll-controlled video (`aurelia-residence-intro-1080p-gop4.mp4`):
- Re-encode offline with `ffmpeg` (`-g 4 -bf 0 -an -movflags +faststart`).
- Removing B-frames (`-bf 0`) avoids bidirectional decode lookahead dependencies.
- Short `GOP=4` (`0.167 s` at `24 fps`) keeps worst-case decode depth to `<= 4` frames (`~7–10 ms` average seek latency on desktop and `4×` CPU mobile vs `~85 ms` unoptimized), while staying `~38%` smaller than All-Intra encoding (`14.78 MB` vs `23.7–27.2 MB`).
- `-movflags +faststart` places the `moov` atom at file start so metadata resolves immediately without downloading the tail of the file.

---

## 6. How Scroll Runway Length Affects Perceived Control

Longer runways map the same video duration (`7.833 s` / `188` frames) over more scroll pixels, increasing scroll precision (`px/frame`) at the cost of extra scroll distance:

| Runway Span | Desktop (`1440×900`) | Laptop (`1280×720`) | Mobile (`375×812`) |
| --- | --- | --- | --- |
| `200svh` | `1800 px` (`9.6 px/frame`, ~15 wheel ticks) | `1440 px` (`7.7 px/frame`, ~32 small steps) | `1624 px` (`8.6 px/frame`, ~4.5 swipes) |
| **`250svh` (Default)** | **`2250 px` (`12.0 px/frame`, ~19 wheel ticks)** | **`1800 px` (`9.6 px/frame`, ~40 small steps)** | **`2030 px` (`10.8 px/frame`, ~5.6 swipes)** |
| `300svh` | `2700 px` (`14.4 px/frame`, ~23 wheel ticks) | `2160 px` (`11.5 px/frame`, ~48 small steps) | `2436 px` (`13.0 px/frame`, ~6.8 swipes) |

`250svh` gives ~10–12 pixels per frame across desktop, laptop, and mobile without making phone completion overly long.

---

## 7. Reduced-Motion, Network & Fallback Behavior

- **`prefers-reduced-motion: reduce`:** Measured synchronously at initialization and monitored via `matchMedia` `change` events. Collapses runway span to `0px`, skips video rendering cleanly (`scrubMode: 'reduced-motion-bypass'`), and mounts interactive Stage Two immediately. An explicit opt-in (`handleOptInReducedMotion`) allows reduced-motion visitors who choose `"Play Cinematic Introduction"` to enter the paused, scroll-controlled intro without changing the accessible default or enabling autoplay.
- **Data-saver / Slow 2G (`saveData`, `slow-2g`, `2g`):** Automatically bypasses large MP4 loading and enters Stage Two directly.
- **Slow buffering & failure:** If `loadeddata` has not completed past `slowLoadThresholdMs` (`4000 ms`), exposes a non-blocking status notice (`videoSlowLoad`) while keeping `Skip Intro` instant. On `<source>`/`<video>` `error`, releases the decoder cleanly and falls back to static interactive Stage Two.
- **Navigation restoration:** External callers pass `initialStage="stage-two"` when returning via browser Back or internal breadcrumbs (`history.scrollRestoration = 'manual'`), jumping straight to `startY + scrollSpan` with a brief (`450 ms`) post-hash restoration lock cleared immediately by `wheel`, `touchstart`, or `keydown`.
- **Replay & Unmount:** `handleReplayIntro()` clears restoration locks and reuses the already-mounted `<video>` without re-fetching bytes; decoder memory is released cleanly on fatal error or full component unmount.

---

## 8. Integrating Into Another React Project

```tsx
import { useRef, type CSSProperties } from 'react';
import { useScrollScrubVideo } from './useScrollScrubVideo';

export function CinematicReveal({ videoSrc, posterUrl, fallbackView }: {
  videoSrc: string;
  posterUrl: string;
  fallbackView: React.ReactNode;
}) {
  const runwayRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const {
    shouldUseVideo,
    videoReady,
    isStageTwo,
    progress,
    handleVideoLoadedMetadata,
    handleVideoLoadedData,
    handleVideoSeeking,
    handleVideoSeeked,
    handleVideoError,
    handleSkipIntro,
    handleReplayIntro,
  } = useScrollScrubVideo({
    runwayRef,
    stickyRef,
    videoRef,
    hasVideoSrc: Boolean(videoSrc),
    videoSrc,
    initialStage: 'intro',
  });

  return (
    <section style={{ '--intro-scroll-span': shouldUseVideo ? '250svh' : '0px' } as CSSProperties}>
      <div ref={runwayRef} className="runwayFlexTrackWithAfterSpacer">
        <div ref={stickyRef} className="stickyViewport">
          {!isStageTwo && shouldUseVideo ? (
            <>
              <img src={posterUrl} alt="" aria-hidden="true" />
              <video
                ref={videoRef}
                muted
                playsInline
                preload="auto"
                style={{ opacity: videoReady ? 1 : 0 }}
                onLoadedMetadata={handleVideoLoadedMetadata}
                onLoadedData={handleVideoLoadedData}
                onSeeking={handleVideoSeeking}
                onSeeked={handleVideoSeeked}
                onError={handleVideoError}
              >
                <source src={videoSrc} type="video/mp4" onError={handleVideoError} />
              </video>
              <button type="button" onClick={handleSkipIntro}>
                Skip Intro ({Math.round(progress * 100)}%)
              </button>
            </>
          ) : (
            <>
              {fallbackView}
              {shouldUseVideo ? (
                <button type="button" onClick={handleReplayIntro}>Replay</button>
              ) : null}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
```
