import { useSyncExternalStore } from "react";

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** True when the visitor asked their system for less motion. False during server rendering. */
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(MOTION_QUERY).matches, () => false);
}
