"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, TrendingUp } from "lucide-react";
import { METRICS, SNAPSHOTS, type MetricDefinition } from "./home-data";
import { useReducedMotion } from "./use-reduced-motion";
import styles from "./home.module.css";

const SWITCH_MS = 4500;
const COUNT_MS = 900;

/** Counts from the number currently shown to the new target. */
function useCountUp(target: number, still: boolean) {
  const [value, setValue] = useState(target);
  const shown = useRef(target);

  useEffect(() => {
    if (still) {
      shown.current = target;
      return;
    }
    const from = shown.current;
    if (from === target) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / COUNT_MS));
      shown.current = from + (target - from) * (1 - (1 - progress) ** 3);
      setValue(shown.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    });
    // Frames can stall (background tabs), so make sure the number still ends on the target.
    const settle = window.setTimeout(() => {
      cancelAnimationFrame(frame);
      shown.current = target;
      setValue(target);
    }, COUNT_MS + 100);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
    };
  }, [target, still]);

  return still ? target : value;
}

type CardProps = {
  metric: MetricDefinition;
  index: number;
  snapshot: (typeof SNAPSHOTS)[number];
  still: boolean;
};

function MetricCard({ metric, index, snapshot, still }: CardProps) {
  const { value, detail, trend } = snapshot.metrics[metric.key];
  const current = useCountUp(value, still);
  const number = current.toLocaleString("en-US", {
    minimumFractionDigits: metric.decimals,
    maximumFractionDigits: metric.decimals,
  });

  return (
    <div className={styles.metricCard} style={{ animationDelay: `${index * 90}ms` }}>
      <dt className={styles.metricLabel}>
        {metric.label}
        {metric.showsPeriod ? ` (${snapshot.short})` : null}
      </dt>
      <dd className={styles.metricValue}>
        {metric.prefix}
        {number}
        {metric.suffix}
      </dd>
      <dd key={snapshot.short} className={styles.metricDetail}>
        {index === 0 ? <TrendingUp size={14} aria-hidden="true" /> : null}
        {detail}
      </dd>
      <dd className={styles.metricBars} aria-hidden="true">
        {trend.map((height, bar) => (
          <span
            key={bar}
            className={styles.metricBar}
            style={{ height: `${height}%`, transitionDelay: `${bar * 35}ms` }}
          />
        ))}
      </dd>
    </div>
  );
}

export function HomeMetrics() {
  const still = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const running = !still && !paused && !hovered && !focused;
  const snapshot = SNAPSHOTS[active];

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setActive((index) => (index + 1) % SNAPSHOTS.length), SWITCH_MS);
    return () => window.clearTimeout(timer);
  }, [running, active]);

  return (
    <section
      className={styles.metrics}
      aria-labelledby="home-metrics-title"
      onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <div className={styles.container}>
        <div className={styles.metricsIntro}>
          <h2 id="home-metrics-title" className={styles.sectionLabel}>
            Platform snapshot
          </h2>
          <span className={styles.demoBadge}>Illustrative demo data</span>
        </div>

        <div
          className={styles.metricControls}
          onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
          onBlur={() => setFocused(false)}
        >
          <div className={styles.periodList} role="group" aria-label="Sample period">
            {SNAPSHOTS.map((item, index) => (
              <button
                key={item.short}
                type="button"
                className={styles.periodButton}
                aria-pressed={index === active}
                aria-label={item.label}
                onClick={() => setActive(index)}
              >
                {item.short}
                {index === active && running ? (
                  <span className={styles.periodProgress} style={{ animationDuration: `${SWITCH_MS}ms` }} />
                ) : null}
              </button>
            ))}
          </div>
          {still ? null : (
            <button
              type="button"
              className={styles.periodButton}
              aria-label={paused ? "Resume switching samples" : "Pause switching samples"}
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
            </button>
          )}
        </div>

        <dl className={styles.metricGrid}>
          {METRICS.map((metric, index) => (
            <MetricCard key={metric.key} metric={metric} index={index} snapshot={snapshot} still={still} />
          ))}
        </dl>
      </div>
    </section>
  );
}
