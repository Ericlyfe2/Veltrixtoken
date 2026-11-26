import { FEATURES } from "./home-data";
import { HomeSimulator } from "./home-simulator";
import styles from "./home.module.css";

export function HomeWorkspace() {
  return (
    <section className={styles.section} aria-labelledby="home-features-title">
      <div className={styles.container}>
        <div className={styles.sectionHeader}>
          <div>
            <span className={styles.sectionLabel}>Why Veltrixtoken</span>
            <h2 id="home-features-title" className={styles.sectionTitle}>
              Everything you need in a refined wallet workspace
            </h2>
          </div>
          <p className={styles.sectionBody}>
            Built around clarity, trust, and speed — with the polish users expect from a modern digital product.
          </p>
        </div>

        <div className={styles.featureGrid}>
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <article key={title} className={styles.featureCard}>
              <span className={styles.featureIcon} aria-hidden="true">
                <Icon size={22} />
              </span>
              <h3 className={styles.featureTitle}>{title}</h3>
              <p className={styles.featureBody}>{body}</p>
            </article>
          ))}
          <HomeSimulator />
        </div>
      </div>
    </section>
  );
}
