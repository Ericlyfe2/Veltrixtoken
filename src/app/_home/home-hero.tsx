import Link from "next/link";
import { ArrowDownRight, ArrowRight, CheckCircle2, LockKeyhole } from "lucide-react";
import { TRUST_ITEMS } from "./home-data";
import styles from "./home.module.css";

export function HomeHero() {
  return (
    <section className={styles.hero} aria-labelledby="home-hero-title">
      <div className={styles.heroGrid}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>
            <span className={styles.pulseDot} aria-hidden="true" />
            Premium wallet workspace
          </p>

          <h1 id="home-hero-title" className={styles.heroTitle}>
            Your money activity.
            <br />
            <span className={styles.heroAccent}>Beautifully organized.</span>
          </h1>

          <p className={styles.heroBody}>
            Veltrixtoken brings wallet requests, transaction updates, and direct support into one clear, responsive
            experience designed for every screen.
          </p>

          <div className={styles.heroActions}>
            <Link href="/auth/register" className={styles.primaryButton}>
              Create an account
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/auth/login" className={styles.secondaryButton}>
              <LockKeyhole size={18} aria-hidden="true" />
              Member sign in
            </Link>
          </div>

          <ul className={styles.trustList} aria-label="Workspace highlights">
            {TRUST_ITEMS.map(({ icon: Icon, label }) => (
              <li key={label} className={styles.trustItem}>
                <span className={styles.trustIcon} aria-hidden="true">
                  <Icon size={15} />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.heroArt} aria-hidden="true">
          <span className={`${styles.artRing} ${styles.artRingOuter}`} />
          <span className={`${styles.artRing} ${styles.artRingMid}`} />
          <span className={`${styles.artRing} ${styles.artRingPulse}`} />

          <div className={styles.coin}>
            <div className={styles.coinFace}>
              <span className={styles.coinCrest}>V</span>
              <span className={styles.coinWordmark}>VELTRIX</span>
              <span className={styles.coinFooter}>LIVE PROTOCOL</span>
            </div>
          </div>

          <div className={`${styles.floatCard} ${styles.floatTop}`}>
            <span className={styles.floatIcon}>
              <ArrowDownRight size={20} />
            </span>
            <span className={styles.floatCopy}>
              <span className={styles.floatLabel}>
                <span className={styles.pingDot} />
                Sample withdrawal
              </span>
              <span className={styles.floatText}>024*****06 withdrew</span>
              <strong className={styles.floatValue}>GH₵ 2,500.00</strong>
            </span>
            <CheckCircle2 className={styles.floatCheck} size={18} />
          </div>

          <div className={`${styles.floatCard} ${styles.floatLeft}`}>
            <span className={styles.floatLabel}>Experience</span>
            <strong className={styles.floatSmallValue}>Simple &amp; focused</strong>
          </div>

          <div className={`${styles.floatCard} ${styles.floatBottom}`}>
            <span className={styles.floatLabel}>Available anywhere</span>
            <span className={styles.floatBottomRow}>
              <strong className={styles.floatSmallValue}>Mobile ready</strong>
              <span className={styles.pingDot} />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
