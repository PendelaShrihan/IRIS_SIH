"use client";

import { useEffect, useState } from "react";
import { api, type ActiveRuleSetOut, type CategoryOut, type UserOut } from "@/lib/api";
import { getCached, setCached } from "@/lib/cache";
import { triggerHaptic } from "@/utils/haptics";
import { getInitials, type NavTab } from "@/types/navigation";
import {
  AppHeader,
  Badge,
  Banner,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  Field,
  IconButton,
  Input,
  ListRow,
  SectionLabel,
} from "@/components/ds";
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

  const [ruleSets, setRuleSets] = useState<ActiveRuleSetOut[]>(
    () => getCached<ActiveRuleSetOut[]>("rules:active") || []
  );
  const [categories, setCategories] = useState<CategoryOut[]>(
    () => getCached<CategoryOut[]>("categories:list") || []
  );

  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [fullName, setFullName] = useState(user.full_name);
  const [zone, setZone] = useState(user.zone || "");

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showCatsModal, setShowCatsModal] = useState(false);

  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setFullName(user.full_name);
    setZone(user.zone || "");
  }, [user.full_name, user.zone]);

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
        setCached("rules:active", rs);
        setCached("categories:list", cats);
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
      triggerHaptic("light");
      return next;
    });
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const prevUser = user;
    const trimmedName = fullName.trim();
    const trimmedZone = zone.trim();
    if (!trimmedName) return;

    setErr(null);
    setMsg(null);
    setShowProfileEdit(false);
    setSyncing(true);

    // Optimistic immediate UI update
    onUserUpdated({ ...user, full_name: trimmedName, zone: trimmedZone || null });
    triggerHaptic("success");
    setMsg("Profile updated.");

    try {
      const updated = await api.updateMe(token, { full_name: trimmedName, zone: trimmedZone });
      onUserUpdated(updated);
    } catch (e2) {
      // Roll back on failure
      onUserUpdated(prevUser);
      setFullName(prevUser.full_name);
      setZone(prevUser.zone || "");
      setMsg(null);
      triggerHaptic("error");
      setErr(e2 instanceof Error ? e2.message : "Failed to update profile. Changes reverted.");
    } finally {
      setSyncing(false);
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
      triggerHaptic("success");
      setMsg("Password changed successfully.");
    } catch (e2) {
      triggerHaptic("error");
      setErr(e2 instanceof Error ? e2.message : "Failed to change password.");
    } finally {
      setBusy(false);
    }
  }

  const activeVersionLabel =
    ruleSets.length > 0
      ? ruleSets[0].rule_set_code.includes("2011")
        ? "LMPC Rules 2011"
        : ruleSets[0].rule_set_name
      : "Loading rules…";

  return (
    <div className="flex flex-col h-full w-full relative" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      <AppHeader
        title="Settings"
        subtitle="Account, compliance rules & preferences"
        syncing={syncing}
      />

      <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 pt-4 pb-28 flex flex-col gap-4">
        {msg && (
          <Banner tone="pass" onDismiss={() => setMsg(null)}>
            {msg}
          </Banner>
        )}
        {err && (
          <Banner tone="fail" onDismiss={() => setErr(null)}>
            {err}
          </Banner>
        )}

        {/* Profile card */}
        <Card className="flex items-center gap-3.5 anim-fade-up">
          <div
            className="w-12 h-12 rounded-[var(--radius-pill)] flex items-center justify-center font-semibold t-body flex-shrink-0"
            style={{
              background: "var(--iris-surface-input)",
              color: "var(--iris-ink-strong)",
              border: "1px solid var(--iris-border)",
            }}
          >
            {getInitials(user.full_name)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="t-headline truncate" style={{ color: "var(--iris-ink-strong)" }}>
              {user.full_name}
            </p>
            <p className="t-caption truncate" style={{ color: "var(--iris-ink-muted)" }}>
              {user.email}
            </p>
            <div className="flex items-center gap-2 mt-1.5">
              <Badge tone="neutral">{user.zone || user.role}</Badge>
              <span className="t-caption tabular-nums font-mono" style={{ color: "var(--iris-ink-muted)" }}>
                {user.scan_count} scans
              </span>
            </div>
          </div>
          <IconButton label="Edit Profile" variant="subtle" onClick={() => setShowProfileEdit(true)}>
            <svg width="15" height="15" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M9 3l2 2-7 7H2v-2L9 3z" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </IconButton>
        </Card>

        {/* Appearance row */}
        <Card
          padded={false}
          className="px-4 flex items-center justify-between gap-3 anim-fade-up"
          style={{ minHeight: 54, animationDelay: "25ms" }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ color: "var(--iris-ink-muted)" }}>
              <circle cx="8" cy="8" r="2.7" stroke="currentColor" strokeWidth="1.4" />
              <path
                d="M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M12.4 3.6l-1 1M4.6 11.4l-1 1"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </svg>
            <span className="t-body font-semibold" style={{ color: "var(--iris-ink-strong)" }}>
              Appearance
            </span>
          </div>
          <ThemeSwitcher variant="segmented" />
        </Card>

        {/* Account section */}
        <div className="anim-fade-up shrink-0" style={{ animationDelay: "50ms" }}>
          <SectionLabel>Profile & Security</SectionLabel>
          <Card padded={false} overflowHidden>
            <ListRow
              title="Edit Profile & Zone"
              subtitle={user.zone || "Set assigned zone"}
              showChevron
              onClick={() => setShowProfileEdit(true)}
            />
            <ListRow
              title="Change Password"
              subtitle="Update account credentials"
              showChevron
              isLast
              onClick={() => setShowPasswordModal(true)}
            />
          </Card>
        </div>

        {/* Compliance Rules */}
        <div className="anim-fade-up shrink-0" style={{ animationDelay: "80ms" }}>
          <SectionLabel>Compliance Rules</SectionLabel>
          <Card padded={false} overflowHidden>
            <ListRow
              title="Active Rule Set"
              subtitle={activeVersionLabel}
              trailing={<Badge tone="pass">{ruleSets.reduce((a, r) => a + r.rules.length, 0)} rules</Badge>}
              onClick={() => setShowRulesModal(true)}
            />
            <ListRow
              title="Commodity Categories"
              subtitle={`${categories.length} registered categories`}
              showChevron
              isLast
              onClick={() => setShowCatsModal(true)}
            />
          </Card>
        </div>

        {/* Preferences */}
        <div className="anim-fade-up shrink-0" style={{ animationDelay: "110ms" }}>
          <SectionLabel>Device Preferences</SectionLabel>
          <Card padded={false} overflowHidden>
            {[
              { key: "autoFlash", label: "Auto-Flash in Low Light", sub: "Enable flash guidance" },
              { key: "haptic", label: "Haptic Feedback", sub: "Vibrate on scan complete" },
              { key: "gps", label: "Location Tagging", sub: "Pre-fill assigned zone on scans" },
              { key: "sign", label: "Digital Sign-Off on Reports", sub: "Attach officer metadata" },
            ].map((item, i, arr) => (
              <div
                key={item.key}
                className="min-h-[56px] flex items-center gap-3 px-4 py-3"
                style={{ borderBottom: i < arr.length - 1 ? "1px solid var(--iris-divider)" : "none" }}
              >
                <div className="flex-1 min-w-0">
                  <p className="t-body font-semibold" style={{ color: "var(--iris-ink-strong)" }}>
                    {item.label}
                  </p>
                  <p className="t-caption mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
                    {item.sub}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(toggles[item.key])}
                  aria-label={`Toggle ${item.label}`}
                  onClick={() => toggle(item.key)}
                  className="flex-shrink-0 w-11 h-6 rounded-[var(--radius-pill)] relative cursor-pointer"
                  style={{
                    background: toggles[item.key] ? "var(--iris-pass)" : "var(--iris-border-strong)",
                    transition: "background-color var(--dur-fast) var(--ease-standard)",
                  }}
                >
                  <div
                    className="absolute top-0.5 w-5 h-5 rounded-full"
                    style={{
                      background: "#ffffff",
                      left: toggles[item.key] ? "calc(100% - 22px)" : 2,
                      transition: "left var(--dur-fast) var(--ease-standard)",
                    }}
                  />
                </button>
              </div>
            ))}
          </Card>
        </div>

        <Button variant="outlineDanger" fullWidth size="lg" onClick={onLogout} className="shrink-0">
          Sign Out
        </Button>
      </div>

      <BottomNav active={activeTab} onNav={onNav} />

      <BottomSheet
        open={showProfileEdit}
        title="Update Profile"
        subtitle="Changes sync in background"
        onClose={() => setShowProfileEdit(false)}
        footer={
          <Button type="submit" form="profile-form" fullWidth size="lg">
            Save Changes
          </Button>
        }
      >
        <form id="profile-form" onSubmit={handleSaveProfile} className="flex flex-col gap-3">
          <Field label="Full Name">
            <Input
              type="text"
              required
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </Field>
          <Field label="Assigned Zone">
            <Input
              type="text"
              placeholder="Zone (e.g. Zone 3, New Delhi)"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
            />
          </Field>
        </form>
      </BottomSheet>

      <BottomSheet
        open={showPasswordModal}
        title="Change Password"
        subtitle="Minimum 6 characters required"
        onClose={() => setShowPasswordModal(false)}
        footer={
          <Button type="submit" form="password-form" fullWidth size="lg" loading={busy}>
            Update Password
          </Button>
        }
      >
        <form id="password-form" onSubmit={handleChangePassword} className="flex flex-col gap-3">
          <Field label="Current Password">
            <Input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </Field>
          <Field label="New Password">
            <Input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="New Password (min 6 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </Field>
        </form>
      </BottomSheet>

      <BottomSheet
        open={showRulesModal}
        title="Active Statutory Rules"
        subtitle="Compiled LMPC compliance primitives"
        maxHeight="82%"
        onClose={() => setShowRulesModal(false)}
      >
        {ruleSets.length === 0 ? (
          <EmptyState title="No active rules loaded" description="Publish or activate a rule version in Admin." />
        ) : (
          ruleSets.map((rs) => (
            <div key={rs.id} className="flex flex-col gap-2">
              <div className="flex flex-col gap-0.5 px-1">
                <p className="t-caption font-bold" style={{ color: "var(--iris-ink-strong)" }}>
                  {rs.rule_set_name} (v{rs.version})
                </p>
                <p className="text-[11px] font-mono break-all" style={{ color: "var(--iris-ink-muted)" }}>
                  {rs.rule_set_code}
                </p>
              </div>
              <Card padded={false} overflowHidden>
                {rs.rules.map((r, idx) => (
                  <ListRow
                    key={r.rule_code}
                    isLast={idx === rs.rules.length - 1}
                    title={<span className="font-mono t-caption">{r.rule_code}</span>}
                    subtitle={r.description || `${r.field_name} (${r.primitive})`}
                    trailing={
                      <Badge
                        tone={
                          r.severity === "CRITICAL" ? "fail" : r.severity === "MAJOR" ? "warn" : "info"
                        }
                      >
                        {r.severity}
                      </Badge>
                    }
                  />
                ))}
              </Card>
            </div>
          ))
        )}
      </BottomSheet>

      <BottomSheet
        open={showCatsModal}
        title="Commodity Categories"
        subtitle={`${categories.length} registered categories`}
        maxHeight="72%"
        onClose={() => setShowCatsModal(false)}
      >
        {categories.length === 0 ? (
          <EmptyState title="No categories found" description="Categories will appear once configured." />
        ) : (
          <Card padded={false} overflowHidden>
            {categories.map((c, idx) => (
              <ListRow
                key={c.id}
                isLast={idx === categories.length - 1}
                title={c.name}
                subtitle={<span className="font-mono">{c.code}</span>}
              />
            ))}
          </Card>
        )}
      </BottomSheet>
    </div>
  );
}
