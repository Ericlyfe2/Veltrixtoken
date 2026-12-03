"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownRight, CheckCircle2 } from "lucide-react";
import { useReducedMotion } from "./use-reduced-motion";
import styles from "./home.module.css";

// Decorative demo only: every figure is randomly generated.
const POP_MS = 2600;
const MIN_PESEWAS = 500_00;
const MAX_PESEWAS = 9_500_00;
const FIRST_PESEWAS = 2_500_00;
const SPOTS = [styles.popTopRight, styles.popTopLeft, styles.popRight, styles.popBottomLeft, styles.popTopCenter];

/** A random amount that is not in `used` yet. */
function nextAmount(used: Set<number>) {
  let amount: number;
  do {
    amount = MIN_PESEWAS + Math.floor(Math.random() * (MAX_PESEWAS - MIN_PESEWAS + 1));
  } while (used.has(amount));
  used.add(amount);
  return amount;
}

/** A random spot other than the current one. */
function nextSpot(current: number) {
  return (current + 1 + Math.floor(Math.random() * (SPOTS.length - 1))) % SPOTS.length;
}

export function HomeWithdrawals() {
  const still = useReducedMotion();
  const used = useRef(new Set([FIRST_PESEWAS]));
  const [popup, setPopup] = useState({ id: 0, amount: FIRST_PESEWAS, spot: 0 });

  useEffect(() => {
    if (still) return;
    const timer = window.setTimeout(() => {
      const amount = nextAmount(used.current);
      setPopup((last) => ({ id: last.id + 1, amount, spot: nextSpot(last.spot) }));
    }, POP_MS);
    return () => window.clearTimeout(timer);
  }, [still, popup.id]);

  const amount = (popup.amount / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    // A new key restarts the pop animation for each figure.
    <div
      key={popup.id}
      className={`${styles.floatCard} ${styles.popCard} ${SPOTS[popup.spot]}`}
      style={{ animationDuration: `${POP_MS}ms` }}
    >
      <span className={styles.floatIcon}>
        <ArrowDownRight size={20} />
      </span>
      <span className={styles.floatCopy}>
        <span className={styles.floatText}>024*****06 withdrew</span>
        <strong className={styles.floatValue}>GH₵ {amount}</strong>
      </span>
      <CheckCircle2 className={styles.floatCheck} size={18} />
    </div>
  );
}
