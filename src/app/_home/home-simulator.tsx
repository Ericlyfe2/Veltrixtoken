"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Bolt, Check, ChevronDown, LoaderCircle } from "lucide-react";
import { GATEWAYS } from "./home-data";
import styles from "./home.module.css";

type Mode = "withdraw" | "swap";
type Status = "idle" | "verifying" | "done";

const MODES: { key: Mode; label: string }[] = [
  { key: "withdraw", label: "Withdraw Funds" },
  { key: "swap", label: "Swap Assets" },
];

function formatAmount(value: number) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function HomeSimulator() {
  const [mode, setMode] = useState<Mode>("withdraw");
  const [gateway, setGateway] = useState(0);
  const [amount, setAmount] = useState("2500.00");
  const [status, setStatus] = useState<Status>("idle");
  const timers = useRef<number[]>([]);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const activeTimers = timers.current;
    return () => activeTimers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const net = `GH₵ ${formatAmount(Number.parseFloat(amount) || 0)} net`;

  const handleTabKeys = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % MODES.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + MODES.length) % MODES.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = MODES.length - 1;
    else return;

    event.preventDefault();
    setMode(MODES[next].key);
    tabs.current[next]?.focus();
  };

  const submit = () => {
    if (status !== "idle") return;
    setStatus("verifying");
    timers.current.push(
      window.setTimeout(() => {
        setStatus("done");
        timers.current.push(window.setTimeout(() => setStatus("idle"), 2600));
      }, 900),
    );
  };

  const statusMessage =
    status === "verifying"
      ? "Checking the simulated request."
      : status === "done"
        ? "Demo request complete. No funds were moved."
        : "Ready to simulate a request.";

  return (
    <div className={styles.simulator}>
      <div className={styles.simulatorHeader}>
        <div className={styles.simulatorTitleRow}>
          <span className={styles.pulseDot} aria-hidden="true" />
          <h3 className={styles.simulatorHeading}>Instant request simulator</h3>
        </div>
        <span className={styles.sandboxBadge}>Demo sandbox</span>
      </div>

      <div className={styles.modeTabs} role="tablist" aria-label="Simulator mode">
        {MODES.map((item, index) => {
          const active = mode === item.key;
          return (
            <button
              key={item.key}
              ref={(node) => {
                tabs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`sim-tab-${item.key}`}
              className={`${styles.modeTab} ${active ? styles.modeTabActive : ""}`}
              aria-selected={active}
              aria-controls="sim-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => setMode(item.key)}
              onKeyDown={(event) => handleTabKeys(event, index)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div
        className={styles.simPanel}
        id="sim-panel"
        role="tabpanel"
        aria-labelledby={`sim-tab-${mode}`}
        tabIndex={0}
      >
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="sim-gateway">
            Destination gateway
          </label>
          <div className={styles.selectWrap}>
            <span className={styles.gatewayBadge} aria-hidden="true">
              {GATEWAYS[gateway].badge}
            </span>
            <select
              id="sim-gateway"
              className={styles.select}
              value={gateway}
              onChange={(event) => setGateway(Number(event.target.value))}
            >
              {GATEWAYS.map((option, index) => (
                <option key={option.label} value={index}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className={styles.selectChevron} size={18} aria-hidden="true" />
          </div>
        </div>

        <div className={styles.fieldGroup}>
          <div className={styles.fieldLabelRow}>
            <label className={styles.fieldLabel} htmlFor="sim-amount">
              {mode === "withdraw" ? "Amount to disburse" : "Amount to swap"}
            </label>
            <button type="button" className={styles.referenceButton} onClick={() => setAmount("2500.00")}>
              Use reference (2,500)
            </button>
          </div>
          <div className={styles.inputWrap}>
            <input
              id="sim-amount"
              className={styles.amountInput}
              value={amount}
              onChange={(event) => setAmount(event.target.value.replace(/[^0-9.]/g, "").slice(0, 12))}
              inputMode="decimal"
              autoComplete="off"
              aria-describedby="sim-amount-hint"
            />
            <span className={styles.currencySuffix}>GH₵</span>
          </div>
          <p id="sim-amount-hint" className={styles.demoNote}>
            Demo amount only. No funds move.
          </p>
        </div>

        <dl className={styles.readout}>
          <div className={styles.readoutRow}>
            <dt className={styles.readoutKey}>Network execution fee</dt>
            <dd className={`${styles.readoutValue} ${styles.readoutAccent}`}>GH₵ 0.00 (zero fee)</dd>
          </div>
          <div className={styles.readoutRow}>
            <dt className={styles.readoutKey}>Estimated settlement</dt>
            <dd className={styles.readoutValue}>&lt; 15 seconds</dd>
          </div>
          <div className={styles.readoutRow}>
            <dt className={styles.readoutKey}>Recipient credited</dt>
            <dd className={`${styles.readoutValue} ${styles.readoutAccent}`}>{net}</dd>
          </div>
        </dl>

        <button
          type="button"
          className={`${styles.submitButton} ${status === "verifying" ? styles.submitBusy : ""}`}
          onClick={submit}
          aria-busy={status === "verifying"}
          aria-describedby="sim-status"
        >
          {status === "verifying" ? (
            <LoaderCircle className={styles.spinner} size={18} aria-hidden="true" />
          ) : status === "done" ? (
            <Check size={18} aria-hidden="true" />
          ) : (
            <Bolt size={18} aria-hidden="true" />
          )}
          {status === "idle"
            ? "Authorize instant request"
            : status === "verifying"
              ? "Verifying demo request"
              : "Demo request complete"}
        </button>
        <p id="sim-status" className={styles.statusLine} role="status" aria-live="polite">
          {statusMessage}
        </p>
      </div>
    </div>
  );
}
