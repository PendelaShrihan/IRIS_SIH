import { useEffect, useState } from "react";
import { api, type ActiveRuleSetOut, type CategoryOut, type UserOut } from "@/lib/api";
import { getInitials, type NavTab } from "@/types/navigation";
import BottomNav from "@/components/BottomNav";
import StatusBar from "@/components/StatusBar";
import ThemeSwitcher from "@/components/ThemeSwitcher";

interface Props {
  token: string;
  user: UserOut;
  onUserUpdated: (u: UserOut) => void;
  onNav: (tab: NavTab) => void;
  activeTab: NavTab;
  onLogout: () => void;
}

const PREFS_KEY = "iris_scan_prefs";

export default function SettingsScreen({ token, user, onUserUpdated, onNav, activeTab, onLogout }: Props) {
  const [toggles, setToggles] = useState<Record<string, boolean>>({
    autoFlash: true,
    haptic: true,
    gps: true,
    sign: true,
  });

  const [ruleSets, setRuleSets] = useState<ActiveRuleSetOut[]>([]);
  const [categories, setCategories] = useState<CategoryOut[]>([]);

  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [fullName, setFullName] = useState(user.full_name);
  const [zone, setZone] = useState(user.zone || "");

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showCatsModal, setShowCatsModal] = useState(false);

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PREFS_KEY);
      if (saved) setToggles(JSON.parse(saved));
    } catch {
      /* ignore */
    }
    Promise.all([api.listActiveRulesMeta(token), api.listCategories(token)])
      .then(([rs, cats]) => {
        setRuleSets(rs);
        setCategories(cats);
      })
      .catch(() => {
        /* optional preload */
      });
  }, [token]);

  function toggle(key: string) {
    setToggles((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const updated = await api.updateMe(token, { full_name: fullName, zone });
      onUserUpdated(updated);
      setShowProfileEdit(false);
      setMsg("Profile updated.");
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Failed to update profile.");
    } finally {
      setBusy(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      await api.changePassword(token, { current_password: currentPassword, new_password: newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setShowPasswordModal(false);
      setMsg("Password changed successfully.");
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Failed to change password.");
    } finally {
      setBusy(false);
    }
  }

  const activeVersionLabel =
    ruleSets.length > 0 ? `${ruleSets[0].rule_set_code} · v${ruleSets[0].version}` : "Loading rules…";

  return (
    <div className="flex flex-col h-full relative" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      <div className="px-5 pt-2.5 pb-3.5 iris-header">
        <h2 className="text-lg font-bold font-display leading-tight" style={{ color: "var(--iris-ink-strong)" }}>
          Settings
        </h2>
        <p className="text-xs mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
          Account, compliance rules & preferences
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
        {msg && (
          <div className="rounded-xl px-3.5 py-2.5 text-xs font-semibold anim-pop" style={{ background: "#dcfce7", color: "#15803d", border: "1px solid #bbf7d0" }}>
            {msg}
          </div>
        )}
        {err && (
          <div className="rounded-xl px-3.5 py-2.5 text-xs font-medium anim-pop" style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}>
            {err}
          </div>
        )}

        {/* Profile card */}
        <div
          className="rounded-2xl p-4 flex items-center gap-3.5 anim-fade-up"
          style={{
            background: "linear-gradient(135deg, #0a3d47 0%, #0f5f6e 55%, #1a7f92 100%)",
            boxShadow: "0 14px 28px -12px rgba(15,95,110,0.5)",
          }}
        >
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-lg flex-shrink-0 font-display"
            style={{ background: "rgba(255,255,255,0.18)", color: "#fff", border: "1px solid rgba(255,255,255,0.25)" }}
          >
            {getInitials(user.full_name)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-white truncate font-display">{user.full_name}</p>
            <p className="text-xs text-white/80 truncate">{user.email}</p>
            <div className="flex items-center gap-2 mt-1.5">
              <div className="px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ background: "rgba(255,255,255,0.18)", color: "#fff" }}>
                {user.zone || user.role}
              </div>
              <span className="text-xs text-white/80 tabular-nums font-mono">{user.scan_count} scans</span>
            </div>
          </div>
          <button
            onClick={() => setShowProfileEdit(true)}
            className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer iris-press"
            style={{ background: "rgba(255,255,255,0.18)" }}
            title="Edit Profile"
            aria-label="Edit Profile"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M9 3l2 2-7 7H2v-2L9 3z" stroke="#fff" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {/* Appearance / Theme */}
        <div className="anim-fade-up" style={{ animationDelay: "25ms" }}>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] mb-2 px-1" style={{ color: "var(--iris-ink-subtle)" }}>
            Appearance
          </p>
          <div className="rounded-2xl p-3.5 iris-card">
            <ThemeSwitcher variant="card" />
          </div>
        </div>

        {/* Account section */}
        <div className="anim-fade-up" style={{ animationDelay: "40ms" }}>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] mb-2 px-1" style={{ color: "var(--iris-ink-subtle)" }}>
            Profile & Security
          </p>
          <div className="rounded-2xl overflow-hidden iris-card">
            <button
              onClick={() => setShowProfileEdit(true)}
              className="w-full flex items-center justify-between px-4 py-3.5 text-left cursor-pointer hover:bg-slate-50/80 transition-colors"
              style={{ borderBottom: "1px solid var(--iris-divider)" }}
            >
              <div>
                <p className="text-sm font-semibold" style={{ color: "var(--iris-ink-strong)" }}>Edit Profile & Zone</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>{user.zone || "Set assigned zone"}</p>
              </div>
              <ChevronRight />
            </button>
            <button
              onClick={() => setShowPasswordModal(true)}
              className="w-full flex items-center justify-between px-4 py-3.5 text-left cursor-pointer hover:bg-slate-50/80 transition-colors"
            >
              <div>
                <p className="text-sm font-semibold" style={{ color: "var(--iris-ink-strong)" }}>Change Password</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>Update account credentials</p>
              </div>
              <ChevronRight />
            </button>
          </div>
        </div>

        {/* Compliance Rules */}
        <div className="anim-fade-up" style={{ animationDelay: "80ms" }}>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] mb-2 px-1" style={{ color: "var(--iris-ink-subtle)" }}>
            Compliance Rules
          </p>
          <div className="rounded-2xl overflow-hidden iris-card">
            <button
              onClick={() => setShowRulesModal(true)}
              className="w-full flex items-center justify-between px-4 py-3.5 text-left cursor-pointer hover:bg-slate-50/80 transition-colors"
              style={{ borderBottom: "1px solid var(--iris-divider)" }}
            >
              <div className="min-w-0 pr-2">
                <p className="text-sm font-semibold" style={{ color: "var(--iris-ink-strong)" }}>Active Rule Set</p>
                <p className="text-xs truncate font-mono mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>{activeVersionLabel}</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums flex-shrink-0" style={{ background: "#dcfce7", color: "#15803d" }}>
                {ruleSets.reduce((a, r) => a + r.rules.length, 0)} rules
              </span>
            </button>
            <button
              onClick={() => setShowCatsModal(true)}
              className="w-full flex items-center justify-between px-4 py-3.5 text-left cursor-pointer hover:bg-slate-50/80 transition-colors"
            >
              <div>
                <p className="text-sm font-semibold" style={{ color: "var(--iris-ink-strong)" }}>Commodity Categories</p>
                <p className="text-xs mt-0.5 tabular-nums" style={{ color: "var(--iris-ink-muted)" }}>{categories.length} registered categories</p>
              </div>
              <ChevronRight />
            </button>
          </div>
        </div>

        {/* Preferences */}
        <div className="anim-fade-up" style={{ animationDelay: "120ms" }}>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] mb-2 px-1" style={{ color: "var(--iris-ink-subtle)" }}>
            Device Preferences
          </p>
          <div className="rounded-2xl overflow-hidden iris-card">
            {[
              { key: "autoFlash", label: "Auto-Flash in Low Light", sub: "Enable flash guidance" },
              { key: "haptic", label: "Haptic Feedback", sub: "Vibrate on scan complete" },
              { key: "gps", label: "Location Tagging", sub: "Pre-fill assigned zone on scans" },
              { key: "sign", label: "Digital Sign-Off on Reports", sub: "Attach officer metadata" },
            ].map((item, i, arr) => (
              <div
                key={item.key}
                className="flex items-center gap-3 px-4 py-3"
                style={{ borderBottom: i < arr.length - 1 ? "1px solid var(--iris-divider)" : "none" }}
              >
                <div className="flex-1">
                  <p className="text-sm font-semibold" style={{ color: "var(--iris-ink-strong)" }}>{item.label}</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>{item.sub}</p>
                </div>
                <button
                  onClick={() => toggle(item.key)}
                  className="flex-shrink-0 w-11 h-6 rounded-full relative cursor-pointer transition-colors duration-200"
                  style={{ background: toggles[item.key] ? "#0f5f6e" : "#cbd5e1" }}
                  aria-label={`Toggle ${item.label}`}
                >
                  <div
                    className="absolute top-0.5 w-5 h-5 rounded-full shadow-sm transition-all duration-200"
                    style={{ background: "#fff", left: toggles[item.key] ? "calc(100% - 22px)" : 2 }}
                  />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={onLogout}
          className="w-full rounded-2xl py-3.5 flex items-center justify-center gap-2 font-bold text-sm cursor-pointer iris-press font-display"
          style={{ background: "#fef2f2", color: "#dc2626", border: "1.5px solid #fecaca" }}
        >
          Sign Out
        </button>
      </div>

      <BottomNav active={activeTab} onNav={onNav} />

      {/* Edit Profile Modal */}
      {showProfileEdit && (
        <div className="absolute inset-0 flex flex-col z-50 iris-backdrop">
          <div className="flex-1" onClick={() => setShowProfileEdit(false)} />
          <form onSubmit={handleSaveProfile} className="rounded-t-[28px] p-5 flex flex-col gap-3 bg-white anim-sheet-up">
            <h3 className="font-bold text-base font-display" style={{ color: "var(--iris-ink-strong)" }}>
              Update Profile
            </h3>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="p-3 rounded-xl text-sm outline-none iris-input-shell"
              style={{ background: "var(--iris-surface-input)", border: "1.5px solid var(--iris-border)", color: "var(--iris-ink)" }}
            />
            <input
              type="text"
              placeholder="Zone (e.g. Zone 3, New Delhi)"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="p-3 rounded-xl text-sm outline-none iris-input-shell"
              style={{ background: "var(--iris-surface-input)", border: "1.5px solid var(--iris-border)", color: "var(--iris-ink)" }}
            />
            <button
              type="submit"
              disabled={busy}
              className="py-3 rounded-xl font-bold text-sm text-white cursor-pointer iris-press font-display"
              style={{ background: "#0f5f6e" }}
            >
              {busy ? "Saving…" : "Save Changes"}
            </button>
          </form>
        </div>
      )}

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="absolute inset-0 flex flex-col z-50 iris-backdrop">
          <div className="flex-1" onClick={() => setShowPasswordModal(false)} />
          <form onSubmit={handleChangePassword} className="rounded-t-[28px] p-5 flex flex-col gap-3 bg-white anim-sheet-up">
            <h3 className="font-bold text-base font-display" style={{ color: "var(--iris-ink-strong)" }}>
              Change Password
            </h3>
            <input
              type="password"
              required
              placeholder="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="p-3 rounded-xl text-sm outline-none iris-input-shell"
              style={{ background: "var(--iris-surface-input)", border: "1.5px solid var(--iris-border)", color: "var(--iris-ink)" }}
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="New Password (min 6 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="p-3 rounded-xl text-sm outline-none iris-input-shell"
              style={{ background: "var(--iris-surface-input)", border: "1.5px solid var(--iris-border)", color: "var(--iris-ink)" }}
            />
            <button
              type="submit"
              disabled={busy}
              className="py-3 rounded-xl font-bold text-sm text-white cursor-pointer iris-press font-display"
              style={{ background: "#0f5f6e" }}
            >
              {busy ? "Updating…" : "Update Password"}
            </button>
          </form>
        </div>
      )}

      {/* Active Rules Modal */}
      {showRulesModal && (
        <div className="absolute inset-0 flex flex-col z-50 iris-backdrop">
          <div className="flex-1" onClick={() => setShowRulesModal(false)} />
          <div className="rounded-t-[28px] p-5 flex flex-col gap-3 max-h-[80%] overflow-y-auto bg-white anim-sheet-up">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-base font-display" style={{ color: "var(--iris-ink-strong)" }}>
                Active Statutory Rules
              </h3>
              <button
                onClick={() => setShowRulesModal(false)}
                className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 cursor-pointer iris-press"
              >
                Close
              </button>
            </div>
            {ruleSets.map((rs) => (
              <div key={rs.id} className="flex flex-col gap-2">
                <p className="text-xs font-bold font-mono" style={{ color: "var(--iris-accent)" }}>
                  {rs.rule_set_name} (v{rs.version})
                </p>
                {rs.rules.map((r) => (
                  <div key={r.rule_code} className="p-3 rounded-xl text-xs" style={{ background: "var(--iris-surface-2)", border: "1px solid var(--iris-border)" }}>
                    <div className="flex justify-between font-bold font-mono" style={{ color: "var(--iris-ink-strong)" }}>
                      <span>{r.rule_code}</span>
                      <span>{r.severity}</span>
                    </div>
                    <p className="mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
                      {r.description || `${r.field_name} (${r.primitive})`}
                    </p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Categories Modal */}
      {showCatsModal && (
        <div className="absolute inset-0 flex flex-col z-50 iris-backdrop">
          <div className="flex-1" onClick={() => setShowCatsModal(false)} />
          <div className="rounded-t-[28px] p-5 flex flex-col gap-2.5 max-h-[70%] overflow-y-auto bg-white anim-sheet-up">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-base font-display" style={{ color: "var(--iris-ink-strong)" }}>
                Commodity Categories
              </h3>
              <button
                onClick={() => setShowCatsModal(false)}
                className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 cursor-pointer iris-press"
              >
                Close
              </button>
            </div>
            {categories.map((c) => (
              <div key={c.id} className="p-3 rounded-xl" style={{ background: "var(--iris-surface-2)", border: "1px solid var(--iris-border)" }}>
                <p className="text-sm font-bold font-display" style={{ color: "var(--iris-ink-strong)" }}>{c.name}</p>
                <p className="text-xs font-mono" style={{ color: "var(--iris-accent)" }}>{c.code}</p>
                {c.description && <p className="text-xs mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>{c.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ChevronRight() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="text-slate-400 flex-shrink-0">
      <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
