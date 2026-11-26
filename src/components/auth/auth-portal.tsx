"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
  Wallet,
} from "lucide-react";
import { useTheme } from "@/components/layout/theme-provider";
import styles from "./auth-portal.module.css";

type Mode = "signin" | "register";
type FieldName = "name" | "identifier" | "password";
type Errors = Partial<Record<FieldName, string>>;
type Status = { kind: "idle" | "loading" | "done"; message: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SOVEREIGN_ID = /^0x[a-fA-F0-9]{6,}$/;

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z" fill="#4285F4" />
      <path d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.34 24 12 24z" fill="#34A853" />
      <path d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.16 0 9.97 0 12s.45 3.84 1.24 5.42l4.04-3.15z" fill="#FBBC05" />
      <path d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z" fill="#EA4335" />
    </svg>
  );
}

function BrandMark() {
  return (
    <span className={styles.brandMark} aria-hidden="true">
      <svg viewBox="0 0 56 56" width="56" height="56" fill="none">
        <defs>
          <linearGradient id="auth-mark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E63946" />
            <stop offset="55%" stopColor="#B5121B" />
            <stop offset="100%" stopColor="#8B0000" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="54" height="54" rx="8" fill="url(#auth-mark)" />
        <path d="M28 10.5 43 19v18l-15 8.5L13 37V19l15-8.5Z" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M28 17v22M19 22.5 28 28l9-5.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

type FieldProps = {
  id: string;
  label: string;
  icon: ReactNode;
  aside?: ReactNode;
  right?: ReactNode;
  error?: string;
  mono?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: string;
  autoComplete: string;
  inputMode?: "text" | "email";
};

function Field({
  id,
  label,
  icon,
  aside,
  right,
  error,
  mono,
  value,
  onChange,
  placeholder,
  type = "text",
  autoComplete,
  inputMode,
}: FieldProps) {
  return (
    <div className={styles.field}>
      <div className={styles.fieldHead}>
        <label className={styles.fieldLabel} htmlFor={id}>
          {label}
        </label>
        {aside}
      </div>
      <div className={`${styles.inputWrap} ${error ? styles.inputWrapError : ""}`}>
        <span className={styles.inputIcon} aria-hidden="true">
          {icon}
        </span>
        <input
          id={id}
          className={`${styles.input} ${mono ? styles.inputMono : ""}`}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {right}
      </div>
      {error && (
        <p id={`${id}-error`} className={styles.fieldError}>
          {error}
        </p>
      )}
    </div>
  );
}

export function AuthPortal({ mode }: { mode: Mode }) {
  const { theme, mounted, toggle } = useTheme();
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle", message: "" });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const validIdentifier = EMAIL.test(identifier.trim()) || SOVEREIGN_ID.test(identifier.trim());

  function announce(message: string, kind: Exclude<Status["kind"], "idle">, settle?: string) {
    if (timer.current) clearTimeout(timer.current);
    setStatus({ kind, message });
    if (settle) {
      timer.current = setTimeout(() => setStatus({ kind: "done", message: settle }), 1200);
    }
  }

  function validate(): Errors {
    const next: Errors = {};
    if (mode === "register" && !name.trim()) next.name = "Entity / operator name is required";
    if (!identifier.trim()) next.identifier = "Email or Sovereign ID is required";
    else if (!validIdentifier) next.identifier = "Enter a valid email address or 0x Sovereign ID";
    if (password.length < 6) next.password = "Keyphrase must be at least 6 characters";
    return next;
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setStatus({ kind: "idle", message: "" });
      return;
    }
    announce(
      mode === "register" ? "Provisioning new vault account..." : "Authenticating via encrypted secure enclave...",
      "loading",
      "Demo validation passed. Connect an authentication backend to enable live account access.",
    );
  }

  const alternative = (message: string) => {
    announce(message, "loading", "Demo only — no external identity provider was contacted.");
  };

  return (
    <main id="auth-content" className={styles.portal} data-theme={mounted ? theme : "light"}>
      <a href="#auth-form" className={styles.skipLink}>
        Skip to authentication form
      </a>

      <header className={styles.topBar}>
        <div className={styles.topBarInner}>
          <Link href="/" className={styles.topBrand} aria-label="Veltrixtoken home">
            <span className={styles.topMark} aria-hidden="true">
              <ShieldCheck size={18} />
            </span>
            <span>Veltrixtoken</span>
          </Link>
          <div className={styles.topActions}>
            <button
              type="button"
              className={styles.themeButton}
              onClick={toggle}
              aria-pressed={mounted && theme === "dark"}
              aria-label={mounted && theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            >
              {mounted && theme === "dark" ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
            </button>
            <Link href="/" className={styles.backLink}>
              <ArrowLeft size={15} aria-hidden="true" />
              Back to site
            </Link>
          </div>
        </div>
      </header>

      <div className={styles.stage}>
        <div className={styles.glow} aria-hidden="true" />

        <div className={styles.securityTag}>
          <span className={styles.pulseDot} aria-hidden="true" />
          <span className={styles.securityLabel}>Enclave Secure Layer v4.19</span>
          <span className={styles.securityDivider} aria-hidden="true">/</span>
          <span className={styles.securityNode}>NODE: 0x9F...A2B</span>
          <span className={styles.demoTag}>Demo portal · no live auth</span>
        </div>

        <section className={styles.card} aria-labelledby="auth-title">
          <div className={styles.brandBlock}>
            <BrandMark />
            <h1 id="auth-title" className={styles.brandTitle}>
              Veltrix<span className={styles.brandAccent}>token</span>
            </h1>
            <p className={styles.brandSub}>Access your protected institutional digital wallet workspace</p>
          </div>

          <nav className={styles.modeSwitch} aria-label="Authentication mode">
            <Link
              href="/auth/login"
              className={`${styles.modeLink} ${mode === "signin" ? styles.modeLinkActive : ""}`}
              aria-current={mode === "signin" ? "page" : undefined}
            >
              <Lock size={16} aria-hidden="true" />
              Member Sign In
            </Link>
            <Link
              href="/auth/register"
              className={`${styles.modeLink} ${mode === "register" ? styles.modeLinkActive : ""}`}
              aria-current={mode === "register" ? "page" : undefined}
            >
              <UserRound size={16} aria-hidden="true" />
              Create Account
            </Link>
          </nav>

          <form id="auth-form" className={styles.form} onSubmit={onSubmit} noValidate>
            {mode === "register" && (
              <Field
                id="auth-name"
                label="Entity / Operator Name"
                icon={<UserRound size={18} />}
                aside={<span className={styles.asideMuted}>Required</span>}
                value={name}
                onChange={(value) => setName(value)}
                placeholder="e.g. Satoshi Vanguard Capital"
                autoComplete="name"
                error={errors.name}
              />
            )}

            <Field
              id="auth-identifier"
              label="Email or Sovereign ID"
              icon={<Mail size={18} />}
              aside={<span className={styles.asideAccent}>HEX-SHA256 SYNC</span>}
              mono
              value={identifier}
              onChange={(value) => setIdentifier(value)}
              placeholder="name@institution.com or 0x..."
              autoComplete="email"
              inputMode="email"
              error={errors.identifier}
              right={
                validIdentifier ? (
                  <span className={styles.verifiedIcon} title="Format validated">
                    <Check size={14} aria-label="Format validated" />
                  </span>
                ) : undefined
              }
            />

            <Field
              id="auth-password"
              label="Master Keyphrase / Passcode"
              icon={<KeyRound size={18} />}
              aside={
                <button
                  type="button"
                  className={styles.asideButton}
                  onClick={() => announce("Demo only — keyphrase recovery is not connected.", "done")}
                >
                  Forgot keyphrase?
                </button>
              }
              mono
              value={password}
              onChange={(value) => setPassword(value)}
              placeholder="Enter secure vault password"
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              type={showPassword ? "text" : "password"}
              error={errors.password}
              right={
                <button
                  type="button"
                  className={styles.inputAction}
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              }
            />

            <div className={styles.rememberRow}>
              <button
                type="button"
                className={styles.checkbox}
                role="checkbox"
                aria-checked={remember}
                onClick={() => setRemember((checked) => !checked)}
              >
                <span className={`${styles.checkboxBox} ${remember ? styles.checkboxChecked : ""}`} aria-hidden="true">
                  {remember && <Check size={12} />}
                </span>
                <span className={styles.rememberText}>Remember hardware terminal (30 days)</span>
              </button>
              <span className={styles.keyTag}>ED25519</span>
            </div>

            <button type="submit" className={styles.submitButton} disabled={status.kind === "loading"}>
              {status.kind === "loading" ? <Loader2 size={18} className={styles.spin} aria-hidden="true" /> : <ShieldCheck size={18} aria-hidden="true" />}
              {mode === "register" ? "Deploy New Vault Account" : "Sign into Workspace"}
            </button>

            <div className={styles.statusRegion} role="status" aria-live="polite">
              {status.kind !== "idle" && (
                <p className={styles.status}>
                  {status.kind === "loading" ? <Loader2 size={15} className={styles.spin} aria-hidden="true" /> : <CheckCircle2 size={15} aria-hidden="true" />}
                  <span>{status.message}</span>
                </p>
              )}
            </div>
          </form>

          <div className={styles.divider}>
            <span className={styles.dividerLabel}>Or continue with</span>
          </div>

          <div className={styles.altGrid}>
            <button type="button" className={styles.altButton} onClick={() => alternative("Polling local FIDO2 WebAuthn / Passkey device...")}>
              <span className={styles.altIconWrap}><Fingerprint size={18} aria-hidden="true" /></span>
              <span className={styles.altText}>
                <span className={styles.altTitle}>FIDO2 / Key</span>
                <span className={styles.altSub}>YubiKey / Bio</span>
              </span>
            </button>
            <button type="button" className={styles.altButton} onClick={() => alternative("Awaiting Web3 signature validation from connected wallet...")}>
              <span className={styles.altIconWrap}><Wallet size={18} aria-hidden="true" /></span>
              <span className={styles.altText}>
                <span className={styles.altTitle}>Web3 Direct</span>
                <span className={styles.altSub}>EVM &amp; Solana</span>
              </span>
            </button>
            <button type="button" className={styles.altButton} onClick={() => alternative("Redirecting to Institutional Google Workspace SSO...")}>
              <span className={styles.altIconWrap}><GoogleMark /></span>
              <span className={styles.altText}>
                <span className={styles.altTitle}>Google SSO</span>
                <span className={styles.altSub}>Institutional</span>
              </span>
            </button>
          </div>
        </section>

        <div className={styles.ribbon}>
          <div className={styles.ribbonList}>
            <span className={styles.badge}><ShieldCheck size={14} aria-hidden="true" />256-Bit TLS</span>
            <span className={styles.ribbonDot} aria-hidden="true">•</span>
            <span className={styles.badge}><CheckCircle2 size={14} aria-hidden="true" />SOC2 Type II</span>
            <span className={styles.ribbonDot} aria-hidden="true">•</span>
            <span className={styles.badge}><Lock size={14} aria-hidden="true" />Zero-Knowledge</span>
          </div>
          <span className={styles.latency}><span className={styles.latencyDot} aria-hidden="true" />Latency: 14ms (US-EAST)</span>
        </div>

        <p className={styles.finePrint}>Compliance and latency labels are illustrative demo content.</p>

        <p className={styles.footnote}>
          Protected under the Veltrixtoken security protocol.{" "}
          <button type="button" className={styles.footLink} onClick={() => announce("Demo only — policy pages are not connected.", "done")}>
            Privacy Disclosure
          </button>{" "}
          &amp;{" "}
          <button type="button" className={styles.footLink} onClick={() => announce("Demo only — policy pages are not connected.", "done")}>
            Key Management Rules
          </button>
        </p>
      </div>
    </main>
  );
}
