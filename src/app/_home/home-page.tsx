"use client";

import { useTheme } from "@/components/layout/theme-provider";
import { HomeHeader } from "./home-header";
import { HomeHero } from "./home-hero";
import { HomeMetrics } from "./home-metrics";
import { HomeWorkspace } from "./home-workspace";
import { HomeShowcase } from "./home-showcase";
import { HomeTestimonials } from "./home-testimonials";
import { HomeCta } from "./home-cta";
import { HomeFooter } from "./home-footer";
import styles from "./home.module.css";

export function HomePage() {
  const { theme, toggle, mounted } = useTheme();
  const activeTheme = mounted ? theme : "light";

  return (
    <div className={styles.home} data-theme={activeTheme}>
      <a href="#home-main" className={styles.skipLink}>
        Skip to content
      </a>
      <HomeHeader theme={activeTheme} mounted={mounted} toggle={toggle} />
      <main id="home-main" className={styles.main} tabIndex={-1}>
        <HomeHero />
        <HomeMetrics />
        <HomeWorkspace />
        <HomeShowcase />
        <HomeTestimonials />
        <HomeCta />
      </main>
      <HomeFooter />
    </div>
  );
}
