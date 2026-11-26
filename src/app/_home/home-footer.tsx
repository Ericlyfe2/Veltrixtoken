import Link from "next/link";
import { FOOTER_COLUMNS } from "./home-data";
import styles from "./home.module.css";

export function HomeFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.footerTop}>
          <div className={styles.footerBrand}>
            <div className={styles.brand}>
              <span className={styles.brandMark} aria-hidden="true">
                <svg viewBox="0 0 32 32" width="20" height="20" fill="none">
                  <path d="M16 2.5 27.7 9.25v13.5L16 29.5 4.3 22.75V9.25L16 2.5Z" stroke="currentColor" strokeWidth="1.7" />
                  <path d="M16 7.5v17M9.5 11.25 16 15l6.5-3.75" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </span>
              <span className={styles.brandText}>
                <span className={styles.brandName}>Veltrixtoken</span>
                <span className={styles.brandTagline}>Digital wallet workspace</span>
              </span>
            </div>
            <p className={styles.footerDescription}>
              Veltrixtoken brings wallet requests, transaction updates, and direct support into one clear, responsive
              experience designed for every screen.
            </p>
            <span className={styles.statusPill}>
              <span className={styles.pingDot} aria-hidden="true" />
              Demo workspace
            </span>
          </div>

          <div className={styles.footerLinks}>
            {FOOTER_COLUMNS.map((column) => (
              <nav key={column.title} className={styles.footerColumn} aria-label={column.title}>
                <h2 className={styles.footerColumnTitle}>{column.title}</h2>
                {column.links.map((link) => (
                  <Link key={`${column.title}-${link.label}`} href={link.href} className={styles.footerLink}>
                    {link.label}
                  </Link>
                ))}
              </nav>
            ))}
          </div>
        </div>

        <div className={styles.footerBottom}>
          <p className={styles.footerLegal}>© 2026 Veltrixtoken. Designed for clear, responsive wallet work.</p>
          <div className={styles.footerMeta}>
            <span>DEMO</span>
            <span>WEB WORKSPACE</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
