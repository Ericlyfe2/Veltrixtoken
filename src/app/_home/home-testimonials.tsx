import { TESTIMONIALS } from "./home-data";
import styles from "./home.module.css";

export function HomeTestimonials() {
  return (
    <section className={styles.testimonialsSection} aria-labelledby="home-testimonials-title">
      <div className={styles.container}>
        <div className={styles.centerHeading}>
          <span className={styles.sectionLabel}>Community voices</span>
          <h2 id="home-testimonials-title" className={styles.sectionTitle}>
            Trusted across continental borders
          </h2>
          <span className={styles.demoBadge}>Illustrative demo quotes</span>
        </div>
        <div className={styles.testimonialGrid}>
          {TESTIMONIALS.map((item) => (
            <figure key={item.name} className={styles.testimonialCard}>
              <blockquote className={styles.quote}>{item.quote}</blockquote>
              <figcaption className={styles.person}>
                <span className={styles.avatar} aria-hidden="true">
                  {item.initials}
                </span>
                <span>
                  <strong className={styles.personName}>{item.name}</strong>
                  <span className={styles.personRole}>{item.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
