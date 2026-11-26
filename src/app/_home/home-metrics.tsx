import { TrendingUp } from "lucide-react";
import { METRICS } from "./home-data";
import styles from "./home.module.css";

export function HomeMetrics() {
  return (
    <section className={styles.metrics} aria-labelledby="home-metrics-title">
      <div className={styles.container}>
        <div className={styles.metricsIntro}>
          <h2 id="home-metrics-title" className={styles.srOnly}>
            Platform snapshot
          </h2>
          <span className={styles.sectionLabel}>Platform snapshot</span>
          <span className={styles.demoBadge}>Illustrative demo data</span>
        </div>
        <dl className={styles.metricGrid}>
          {METRICS.map((metric, index) => (
            <div key={metric.label} className={styles.metricCard}>
              <dt className={styles.metricLabel}>{metric.label}</dt>
              <dd className={styles.metricValue}>{metric.value}</dd>
              <dd className={styles.metricDetail}>
                {index === 0 ? <TrendingUp size={14} aria-hidden="true" /> : null}
                {metric.detail}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
