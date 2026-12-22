"use client";

import { useState } from "react";
import { api, type AuthSession } from "@/lib/api";
import { Banner, Button, Card, Field, Input } from "@/components/ds";
import StatusBar from "@/components/StatusBar";
import { triggerHaptic } from "@/utils/haptics";

interface Props {
  onLoginSuccess: (session: AuthSession) => void;
  onOpenConsumer: () => void;
}

export default function LoginScreen({ onLoginSuccess, onOpenConsumer }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleLogin(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!email.trim() || !password) return;
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const session = await api.login(email.trim(), password);
      triggerHaptic("success");
      onLoginSuccess(session);
    } catch (err) {
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setLoading(false);
    }
  }

  const ready = Boolean(email.trim() && password);

  return (
    <div className="flex flex-col h-full w-full" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      {/* Brand Hero */}
      <div className="flex flex-col items-center pt-5 pb-4 px-6 anim-fade-up flex-shrink-0">
        <div className="relative mb-3.5">
          <div
            className="w-16 h-16 rounded-[var(--radius-lg)] flex items-center justify-center iris-card"
          >
            <ScaleIcon />
          </div>
          <div
            className="absolute -bottom-1 -right-1 w-6 h-6 rounded-[var(--radius-pill)] flex items-center justify-center"
            style={{
              background: "var(--iris-pass)",
              border: "2.5px solid var(--iris-bg)",
              color: "#ffffff",
            }}
            aria-hidden="true"
          >
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
              <path d="M2.2 6.2l2.3 2.3L9.8 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        <h1 className="t-large-title" style={{ color: "var(--iris-ink-strong)" }}>
          LegalMetro
        </h1>
        <div className="inline-flex items-center gap-1.5 mt-1">
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: "var(--iris-brand)" }}
            aria-hidden="true"
          />
          <p className="t-micro" style={{ color: "var(--iris-ink-muted)" }}>
            IRIS Compliance Platform
          </p>
        </div>
        <div
          className="mt-2.5 px-3 py-1 rounded-[var(--radius-pill)] t-caption flex items-center gap-1.5"
          style={{
            background: "var(--iris-surface)",
            color: "var(--iris-ink-muted)",
            border: "1px solid var(--iris-border)",
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--iris-pass)" }} aria-hidden="true" />
          Ministry of Consumer Affairs · GoI
        </div>
      </div>

      {/* Auth Card */}
      <form
        onSubmit={handleLogin}
        className="mx-5 rounded-[var(--radius-xl)] p-5 flex-1 flex flex-col gap-4 overflow-y-auto iris-card anim-fade-up"
        style={{ animationDelay: "60ms" }}
      >
        <div>
          <h2 className="t-title" style={{ color: "var(--iris-ink-strong)" }}>
            Officer Sign In
          </h2>
          <p className="t-caption mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
            Authenticate with your registered IRIS credentials
          </p>
        </div>

        {error && (
          <Banner tone="fail" onDismiss={() => setError(null)}>
            {error}
          </Banner>
        )}

        {infoMsg && (
          <Banner tone="info" onDismiss={() => setInfoMsg(null)}>
            {infoMsg}
          </Banner>
        )}

        <Field label="Official Email">
          <Input
            type="email"
            autoComplete="email"
            placeholder="officer@iris.gov.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            leading={
              <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path d="M9 9a3.5 3.5 0 100-7 3.5 3.5 0 000 7z" stroke="currentColor" strokeWidth="1.4" />
                <path d="M2 16c0-3.314 3.134-6 7-6s7 2.686 7 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            }
          />
        </Field>

        <div className="flex flex-col gap-1.5">
          <Field label="Password">
            <Input
              type={showPass ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              leading={
                <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <rect x="3" y="8" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M6 8V6a3 3 0 016 0v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  <circle cx="9" cy="12" r="1" fill="currentColor" />
                </svg>
              }
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="w-9 h-9 -mr-1.5 rounded-[var(--radius-pill)] flex items-center justify-center cursor-pointer iris-press"
                  style={{ color: "var(--iris-ink-muted)" }}
                  aria-label={showPass ? "Hide password" : "Show password"}
                >
                  {showPass ? (
                    <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                      <path d="M1 9s3-6 8-6 8 6 8 6-3 6-8 6-8-6-8-6z" stroke="currentColor" strokeWidth="1.4" />
                      <circle cx="9" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.4" />
                      <line x1="2" y1="16" x2="16" y2="2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                    </svg>
                  ) : (
                    <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                      <path d="M1 9s3-6 8-6 8 6 8 6-3 6-8 6-8-6-8-6z" stroke="currentColor" strokeWidth="1.4" />
                      <circle cx="9" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.4" />
                    </svg>
                  )}
                </button>
              }
            />
          </Field>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setInfoMsg("Contact your IRIS Administrator to reset your account password.")}
              className="min-h-[32px] px-1 t-caption font-semibold cursor-pointer hover:underline"
              style={{ color: "var(--iris-ink-strong)" }}
            >
              Forgot password?
            </button>
          </div>
        </div>

        <Button type="submit" fullWidth size="lg" loading={loading} disabled={!ready}>
          <span>Sign In Securely</span>
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M6 3.5L10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Button>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px" style={{ background: "var(--iris-border)" }} />
          <span className="t-micro" style={{ color: "var(--iris-ink-subtle)" }}>
            or
          </span>
          <div className="flex-1 h-px" style={{ background: "var(--iris-border)" }} />
        </div>

        <Button type="button" variant="secondary" fullWidth size="md" onClick={onOpenConsumer}>
          <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <rect x="2.5" y="3" width="13" height="12" rx="2" stroke="currentColor" strokeWidth="1.4" />
            <path d="M6 9l2 2 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Consumer Quick Verification
        </Button>

        <p className="text-center text-[11px] mt-auto pt-1 font-mono" style={{ color: "var(--iris-ink-subtle)" }}>
          IRIS ENGINE · LMPC RULES 2011
        </p>
      </form>

      <div className="h-5 flex-shrink-0" />
    </div>
  );
}

function ScaleIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M20 6v28M20 6l-10 8M20 6l10 8" stroke="var(--iris-ink-strong)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 14l-4 8h8l-4-8zM30 14l-4 8h8l-4-8z" stroke="var(--iris-ink-strong)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8 34h24" stroke="var(--iris-ink-strong)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
