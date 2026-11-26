"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import { NAV_ITEMS } from "./home-data";
import styles from "./home.module.css";

type Props = {
  theme: "light" | "dark";
  mounted: boolean;
  toggle: () => void;
};

export function HomeHeader({ theme, mounted, toggle }: Props) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href="/" className={styles.brand} aria-label="Veltrixtoken home">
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
        </Link>

        <nav className={styles.primaryNav} aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${active ? styles.navLinkActive : ""}`}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.themeButton}
            onClick={toggle}
            aria-pressed={mounted && theme === "dark"}
            aria-label={mounted && theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          >
            {mounted && theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
          <Link href="/auth/login" className={styles.textLink}>
            Sign in
          </Link>
          <Link href="/auth/register" className={styles.primaryLink}>
            Get started
          </Link>
          <button
            type="button"
            className={styles.menuButton}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="home-mobile-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="home-mobile-nav" className={styles.mobileNav} aria-label="Mobile">
          <div className={styles.mobileNavList}>
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`${styles.mobileNavLink} ${active ? styles.mobileNavLinkActive : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className={styles.mobileActions}>
            <Link href="/auth/login" className={styles.mobileSecondaryCTA} onClick={() => setMenuOpen(false)}>
              Sign in
            </Link>
            <Link href="/auth/register" className={styles.mobileCTA} onClick={() => setMenuOpen(false)}>
              Get started
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
