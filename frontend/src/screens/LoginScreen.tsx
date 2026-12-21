import { useState } from "react";
import { api, type AuthSession } from "@/lib/api";
import StatusBar from "@/components/StatusBar";
import ThemeSwitcher from "@/components/ThemeSwitcher";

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
      onLoginSuccess(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setLoading(false);
    }
  }

  const ready = Boolean(email.trim() && password);

  return (
    <div className="flex flex-col h-full" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      {/* Theme Mode Bar */}
      <div className="flex justify-end px-5 pt-2">
        <ThemeSwitcher variant="pill" />
      </div>

      {/* Brand Hero */}
      <div className="flex flex-col items-center pt-3 pb-4 px-8 anim-fade-up">
        <div className="relative mb-3.5">
          <div
            className="w-20 h-20 rounded-[22px] flex items-center justify-center relative overflow-hidden"
            style={{
              background: "linear-gradient(145deg, #0a3d47 0%, #0f5f6e 52%, #1a7f92 100%)",
              boxShadow: "0 16px 32px -10px rgba(15,95,110,0.48), inset 0 1px 0 rgba(255,255,255,0.22)",
            }}
          >
            <ScaleIcon />
          </div>
          <div
            className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full flex items-center justify-center shadow-sm"
            style={{ background: "#16a34a", border: "2.5px solid var(--iris-bg)" }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2.2 6.2l2.3 2.3L9.8 3" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        <h1 className="text-[26px] font-bold tracking-tight leading-tight" style={{ color: "var(--iris-ink-strong)" }}>
          LegalMetro
        </h1>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
          IRIS Compliance Platform
        </p>
        <div
          className="mt-2.5 px-3 py-1 rounded-full text-[11px] font-semibold tracking-tight flex items-center gap-1.5"
          style={{
            background: "var(--iris-accent-soft)",
            color: "var(--iris-accent)",
            border: "1px solid var(--iris-accent-border)",
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
          Ministry of Consumer Affairs · GoI
        </div>
      </div>

      {/* Auth Card */}
      <form
        onSubmit={handleLogin}
        className="mx-5 rounded-[26px] p-5 flex-1 flex flex-col gap-4 overflow-y-auto iris-card anim-fade-up"
        style={{ animationDelay: "60ms" }}
      >
        <div>
          <h2 className="text-lg font-bold leading-snug" style={{ color: "var(--iris-ink-strong)" }}>
            Officer Sign In
          </h2>
          <p className="text-xs mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
            Authenticate with your registered IRIS credentials
          </p>
        </div>

        {error && (
          <div
            className="rounded-xl px-3.5 py-2.5 text-xs font-medium anim-pop"
            style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}
          >
            {error}
          </div>
        )}

        {infoMsg && (
          <div
            className="rounded-xl px-3.5 py-2.5 text-xs font-medium anim-pop"
            style={{ background: "#f0f9fb", color: "#0f5f6e", border: "1px solid #bae6fd" }}
          >
            {infoMsg}
          </div>
        )}

        {/* Email */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--iris-ink-muted)" }}>
            Official Email
          </label>
          <div
            className="flex items-center gap-3 px-3.5 rounded-xl iris-input-shell"
            style={{
              background: "var(--iris-surface-input)",
              border: `1.5px solid ${email ? "#0f5f6e" : "var(--iris-border)"}`,
              height: 46,
            }}
          >
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none">
              <path d="M9 9a3.5 3.5 0 100-7 3.5 3.5 0 000 7z" stroke="#64748b" strokeWidth="1.4" />
              <path d="M2 16c0-3.314 3.134-6 7-6s7 2.686 7 6" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <input
              type="email"
              placeholder="officer@iris.gov.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
              style={{ color: "var(--iris-ink)" }}
            />
          </div>
        </div>

        {/* Password */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--iris-ink-muted)" }}>
            Password
          </label>
          <div
            className="flex items-center gap-3 px-3.5 rounded-xl iris-input-shell"
            style={{
              background: "var(--iris-surface-input)",
              border: `1.5px solid ${password ? "#0f5f6e" : "var(--iris-border)"}`,
              height: 46,
            }}
          >
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none">
              <rect x="3" y="8" width="12" height="8" rx="2" stroke="#64748b" strokeWidth="1.4" />
              <path d="M6 8V6a3 3 0 016 0v2" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
              <circle cx="9" cy="12" r="1" fill="#64748b" />
            </svg>
            <input
              type={showPass ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
              style={{ color: "var(--iris-ink)" }}
            />
            <button
              type="button"
              onClick={() => setShowPass((p) => !p)}
              className="opacity-65 hover:opacity-100 transition-opacity cursor-pointer p-1"
              aria-label={showPass ? "Hide password" : "Show password"}
            >
              {showPass ? (
                <svg width="17" height="17" viewBox="0 0 18 18" fill="none">
                  <path d="M1 9s3-6 8-6 8 6 8 6-3 6-8 6-8-6-8-6z" stroke="#64748b" strokeWidth="1.4" />
                  <circle cx="9" cy="9" r="2.5" stroke="#64748b" strokeWidth="1.4" />
                  <line x1="2" y1="16" x2="16" y2="2" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              ) : (
                <svg width="17" height="17" viewBox="0 0 18 18" fill="none">
                  <path d="M1 9s3-6 8-6 8 6 8 6-3 6-8 6-8-6-8-6z" stroke="#64748b" strokeWidth="1.4" />
                  <circle cx="9" cy="9" r="2.5" stroke="#64748b" strokeWidth="1.4" />
                </svg>
              )}
            </button>
          </div>
          <div className="flex items-center justify-between pt-0.5">
            <span className="text-[11px] font-mono tabular-nums" style={{ color: "var(--iris-ink-subtle)" }}>
              JWT · 120m TTL
            </span>
            <button
              type="button"
              onClick={() => setInfoMsg("Contact your IRIS Administrator to reset your account password.")}
              className="text-xs font-semibold cursor-pointer hover:underline"
              style={{ color: "var(--iris-accent)" }}
            >
              Forgot password?
            </button>
          </div>
        </div>

        {/* Sign In CTA */}
        <button
          type="submit"
          disabled={!ready || loading}
          className="w-full rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer iris-press font-display"
          style={{
            height: 46,
            background: ready ? "linear-gradient(135deg, #0f5f6e 0%, #1a7f92 100%)" : "var(--iris-surface-chip)",
            color: ready ? "#fff" : "var(--iris-ink-subtle)",
            letterSpacing: "0.01em",
            boxShadow: ready ? "0 10px 22px -8px rgba(15,95,110,0.55)" : "none",
          }}
        >
          {loading ? (
            <svg className="animate-spin" width="18" height="18" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="8" stroke="rgba(255,255,255,0.3)" strokeWidth="2.2" />
              <path d="M10 2a8 8 0 018 8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          ) : (
            <>
              <span>Sign In Securely</span>
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <path d="M6 3.5L10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </>
          )}
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px" style={{ background: "var(--iris-border)" }} />
          <span className="text-[11px] font-medium uppercase tracking-wider" style={{ color: "var(--iris-ink-subtle)" }}>
            or
          </span>
          <div className="flex-1 h-px" style={{ background: "var(--iris-border)" }} />
        </div>

        {/* Consumer Quick Verification */}
        <button
          type="button"
          onClick={onOpenConsumer}
          className="w-full rounded-xl flex items-center justify-center gap-2 font-semibold text-sm cursor-pointer iris-press font-display"
          style={{
            height: 44,
            border: "1.5px solid var(--iris-border-strong)",
            background: "var(--iris-surface-2)",
            color: "var(--iris-ink-strong)",
          }}
        >
          <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
            <rect x="2.5" y="3" width="13" height="12" rx="2" stroke="var(--iris-accent)" strokeWidth="1.4" />
            <path d="M6 9l2 2 4-4" stroke="var(--iris-accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Consumer Quick Verification
        </button>

        <p className="text-center text-[11px] mt-auto pt-1 font-mono" style={{ color: "var(--iris-ink-subtle)" }}>
          IRIS ENGINE · LMPC RULES 2011
        </p>
      </form>

      <div className="h-5" />
    </div>
  );
}

function ScaleIcon() {
  return (
    <svg width="38" height="38" viewBox="0 0 40 40" fill="none">
      <path d="M20 6v28M20 6l-10 8M20 6l10 8" stroke="rgba(255,255,255,0.94)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 14l-4 8h8l-4-8zM30 14l-4 8h8l-4-8z" stroke="rgba(255,255,255,0.94)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8 34h24" stroke="rgba(255,255,255,0.94)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
