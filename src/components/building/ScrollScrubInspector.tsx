import type { ScrollScrubMode, ScrollScrubTelemetry } from './useScrollScrubVideo.ts';
import styles from './ScrollScrubInspector.module.css';

export const RUNWAY_SPAN_BENCHMARK_PRESETS = [200, 250, 300] as const;

type ScrollScrubInspectorProps = {
  telemetry: ScrollScrubTelemetry | null;
  runwaySpanSvh: number;
  onChangeRunwaySpan?: (svh: number) => void;
};

const MODE_LABELS: Record<ScrollScrubMode, string> = {
  'scroll-scrubbing-active': 'Scroll-scrubbing active',
  'reduced-motion-bypass': 'Reduced-motion bypass',
  'video-loading': 'Video loading',
  'video-unavailable': 'Video unavailable',
};

const MODE_DESCRIPTIONS: Record<ScrollScrubMode, string> = {
  'scroll-scrubbing-active':
    'Scroll runway and <video> scrubbing are active (paused on idle, native scroll seeks frames).',
  'reduced-motion-bypass':
    'prefers-reduced-motion: reduce is active, so <video> is unmounted (0px runway). Activate "Play Cinematic Introduction" to test video scrubbing.',
  'video-loading':
    'Waiting for MP4 keyframe metadata and first decoded frame.',
  'video-unavailable':
    'Intro clip is missing, failed to load, or skipped for constrained network settings (<video> unmounted).',
};

export function ScrollScrubInspector({
  telemetry,
  runwaySpanSvh,
  onChangeRunwaySpan,
}: ScrollScrubInspectorProps) {
  if (!import.meta.env.DEV) {
    return null;
  }

  const mode: ScrollScrubMode = telemetry?.mode ?? 'video-unavailable';
  const isMounted = Boolean(telemetry?.videoMounted);
  const pillText = !isMounted
    ? 'UNMOUNTED'
    : telemetry?.isSeeking
      ? 'SEEKING'
      : 'SETTLED';

  return (
    <section
      className={styles.inspector}
      aria-label="Development scroll scrub inspector"
    >
      <div className={styles.header}>
        <p className={styles.title}>DEV Scroll Scrub Inspector</p>
        <span
          className={`${styles.seekingPill} ${
            telemetry?.isSeeking ? styles.seekingPillActive : ''
          }`}
        >
          {pillText}
        </span>
      </div>

      <div className={styles.modeBanner} data-scrub-mode={mode}>
        <span className={styles.modeLabel}>Mode: {MODE_LABELS[mode]}</span>
        <span className={styles.modeNote}>{MODE_DESCRIPTIONS[mode]}</span>
      </div>

      {isMounted && telemetry ? (
        <>
          <div className={styles.grid}>
            <div className={styles.metric}>
              <span className={styles.metricLabel}>Scroll Progress</span>
              <span className={styles.metricValue}>
                {telemetry.scrollProgressPercent}%
              </span>
            </div>
            <div className={styles.metric}>
              <span className={styles.metricLabel}>Runway Progress</span>
              <span className={styles.metricValue}>
                {telemetry.runwayProgress.toFixed(3)}
              </span>
            </div>
            <div className={styles.metric}>
              <span className={styles.metricLabel}>Target Video Time</span>
              <span className={styles.metricValue}>
                {telemetry.targetTimeSec.toFixed(3)}s
              </span>
            </div>
            <div className={styles.metric}>
              <span className={styles.metricLabel}>Actual currentTime</span>
              <span className={styles.metricValue}>
                {telemetry.currentTimeSec.toFixed(3)}s
              </span>
            </div>
            <div className={styles.metric}>
              <span className={styles.metricLabel}>Video Duration</span>
              <span className={styles.metricValue}>
                {telemetry.durationSec > 0
                  ? `${telemetry.durationSec.toFixed(3)}s`
                  : 'Loading…'}
              </span>
            </div>
            <div className={styles.metric}>
              <span className={styles.metricLabel}>Seeking / Span</span>
              <span className={styles.metricValue}>
                {`${telemetry.isSeeking ? 'true' : 'false'} · ${telemetry.scrollSpanPx}px`}
              </span>
            </div>
          </div>

          {onChangeRunwaySpan ? (
            <div className={styles.spanRow}>
              <span className={styles.spanLabel}>Runway span:</span>
              <div className={styles.spanButtons} role="group" aria-label="Scroll runway span">
                {RUNWAY_SPAN_BENCHMARK_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`${styles.spanBtn} ${
                      runwaySpanSvh === preset ? styles.spanBtnActive : ''
                    }`}
                    aria-pressed={runwaySpanSvh === preset}
                    onClick={() => onChangeRunwaySpan(preset)}
                  >
                    {preset}svh
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <div className={styles.grid}>
          <div className={styles.metric}>
            <span className={styles.metricLabel}>prefers-reduced-motion</span>
            <span className={styles.metricValue}>
              {telemetry?.prefersReducedMotion ? 'reduce (bypass active)' : 'no-preference'}
            </span>
          </div>
          <div className={styles.metric}>
            <span className={styles.metricLabel}>Runway Span</span>
            <span className={styles.metricValue}>0px (video unmounted)</span>
          </div>
        </div>
      )}
    </section>
  );
}
