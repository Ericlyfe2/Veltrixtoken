"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import styles from "./home.module.css";

export function HomeCta() {
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <section className={styles.ctaSection} aria-labelledby="home-cta-title">
      <div className={styles.container}>
        <div className={styles.ctaPanel}>
          <div className={styles.ctaCopy}>
            <span className={styles.ctaLabel}>Sovereignty awaits</span>
            <h2 id="home-cta-title" className={styles.ctaTitle}>
              Experience money, beautifully organized.
            </h2>
            <p className={styles.ctaBody}>
              Create a workspace for wallet requests, clear activity, and support in one place.
            </p>
          </div>

          <form className={styles.ctaForm} onSubmit={onSubmit}>
            <div className={styles.ctaField}>
              <label className={styles.ctaLabelText} htmlFor="home-demo-email">
                Work email
              </label>
              <input
                id="home-demo-email"
                className={styles.ctaInput}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@company.com"
                required
              />
            </div>
            <button type="submit" className={styles.ctaButton}>
              Get started now
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            <p className={styles.ctaStatus} role="status" aria-live="polite">
              {submitted ? "Demo signup only — no email was sent." : "Demo form — no details are stored."}
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
