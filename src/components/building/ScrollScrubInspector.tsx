import type { ScrollScrubTelemetry } from './useScrollScrubVideo.ts';
import styles from './ScrollScrubInspector.module.css';

export const RUNWAY_SPAN_BENCHMARK_PRESETS = [200, 250, 300] as const;

type ScrollScrubInspectorProps = {
  telemetry: ScrollScrubTelemetry | null;
  runwaySpanSvh: number;
  onChangeRunwaySpan?: (svh: number) => void;
};

export function ScrollScrubInspector({
  telemetry,
  runwaySpanSvh,
  onChangeRunwaySpan,
}: ScrollScrubInspectorProps) {
  if (!import.meta.env.DEV) {
    return null;
  }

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
          {telemetry?.isSeeking ? 'SEEKING' : 'SETTLED'}
        </span>
      </div>

      <div className={styles.grid}>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Scroll Progress</span>
          <span className={styles.metricValue}>
            {telemetry ? `${telemetry.scrollProgressPercent}%` : '—'}
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Runway Progress</span>
          <span className={styles.metricValue}>
            {telemetry ? telemetry.runwayProgress.toFixed(3) : '—'}
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Target Video Time</span>
          <span className={styles.metricValue}>
            {telemetry ? `${telemetry.targetTimeSec.toFixed(3)}s` : '—'}
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Actual currentTime</span>
          <span className={styles.metricValue}>
            {telemetry ? `${telemetry.currentTimeSec.toFixed(3)}s` : '—'}
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Video Duration</span>
          <span className={styles.metricValue}>
            {telemetry ? `${telemetry.durationSec.toFixed(3)}s` : '—'}
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Seeking / Span</span>
          <span className={styles.metricValue}>
            {telemetry
              ? `${telemetry.isSeeking ? 'true' : 'false'} · ${telemetry.scrollSpanPx}px`
              : '—'}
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
    </section>
  );
}
