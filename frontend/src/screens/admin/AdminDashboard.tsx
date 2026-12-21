import { useEffect, useMemo, useState } from "react";
import {
  api,
  type AdminSummaryOut,
  type AuditLogOut,
  type ComplaintOut,
  type ConsumerComplaintOut,
  type UserOut,
} from "@/lib/api";
import { formatShortTime, getInitials, type AdminTab } from "@/types/navigation";
import AdminNav from "@/components/AdminNav";
import NotificationsPanel, { type NotifItem } from "@/components/NotificationsPanel";
import StatusBar from "@/components/StatusBar";
import ThemeSwitcher from "@/components/ThemeSwitcher";

interface Props {
  token: string;
  user: UserOut;
  onNav: (tab: AdminTab) => void;
  activeTab: AdminTab;
  onLogout: () => void;
}

export default function AdminDashboard({ token, user, onNav, activeTab, onLogout }: Props) {
  const [summary, setSummary] = useState<AdminSummaryOut | null>(null);
  const [logs, setLogs] = useState<AuditLogOut[]>([]);
  const [complaints, setComplaints] = useState<ComplaintOut[]>([]);
  const [consumerComplaints, setConsumerComplaints] = useState<ConsumerComplaintOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showNotifs, setShowNotifs] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.getAdminSummary(token),
      api.listAuditLogs(token, 10),
      api.listComplaints(token),
      api.listAdminConsumerComplaints(token),
    ])
      .then(([s, a, c, cc]) => {
        setSummary(s);
        setLogs(a);
        setComplaints(c);
        setConsumerComplaints(cc);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load admin dashboard."))
      .finally(() => setLoading(false));
  }, [token]);

  const notifications = useMemo<NotifItem[]>(() => {
    const items: NotifItem[] = [];
    if (summary && summary.open_consumer_complaints > 0) {
      items.push({
        id: "cc-open",
        kind: "alert",
        title: `${summary.open_consumer_complaints} Consumer Complaints Open`,
        body: consumerComplaints[0]
          ? `Latest: ${consumerComplaints[0].product_name} — ${consumerComplaints[0].issue_summary}`
          : "Consumer-reported label issues awaiting review.",
        time: "Live",
        read: false,
      });
    }
    if (complaints.length > 0) {
      items.push({
        id: "nc-latest",
        kind: "violation",
        title: `${complaints.length} Non-Compliant Inspections`,
        body: `Latest: ${complaints[0].category_id || "Commodity"} — ${complaints[0].violations.join(", ") || complaints[0].decision_reason || "Violation"}`,
        time: formatShortTime(complaints[0].created_at),
        read: false,
      });
    }
    logs.slice(0, 3).forEach((l) => {
      items.push({
        id: `log-${l.id}`,
        kind: l.action.includes("RULE") ? "rule" : l.action.includes("USER") ? "approval" : "sync",
        title: l.action.replace(/_/g, " "),
        body: `${l.actor_name || "System"} · ${l.resource_type} ${l.resource_id?.slice(0, 8) || ""}`,
        time: formatShortTime(l.created_at),
        read: true,
        actionLabel: "Audit Log",
        onAction: () => onNav("audit"),
      });
    });
    return items;
  }, [summary, complaints, consumerComplaints, logs, onNav]);

  return (
    <div className="flex flex-col h-full relative" style={{ background: "#0d1b26" }}>
      <StatusBar dark />

      {/* Header */}
      <div className="px-5 pt-2 pb-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="px-2 py-0.5 rounded-full text-xs font-bold flex-shrink-0" style={{ background: "#b45309", color: "#fef3c7" }}>
              {user.role}
            </div>
            <span className="text-xs truncate" style={{ color: "rgba(255,255,255,0.45)" }}>
              {user.full_name}
            </span>
          </div>
          <ThemeSwitcher variant="pill" forceDarkSurface />
        </div>
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-white" style={{ fontFamily: "Outfit" }}>
              Admin Dashboard
            </h2>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
              Ministry of Consumer Affairs · All Zones
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setShowNotifs(true)}
              className="relative w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
              style={{ background: "rgba(255,255,255,0.07)" }}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M9 2a5 5 0 015 5v3l2 2H2l2-2V7a5 5 0 015-5z" stroke="rgba(255,255,255,0.7)" strokeWidth="1.4" />
                <path d="M7.5 14a1.5 1.5 0 003 0" stroke="rgba(255,255,255,0.7)" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
              {notifications.filter((n) => !n.read).length > 0 && (
                <div
                  className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center font-bold"
                  style={{ background: "#f59e0b", color: "#0d1b26", fontSize: 8 }}
                >
                  {notifications.filter((n) => !n.read).length}
                </div>
              )}
            </button>
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs"
              style={{ background: "linear-gradient(135deg,#b45309,#d97706)", color: "#fff", fontFamily: "Outfit" }}
            >
              {getInitials(user.full_name)}
            </div>
            <button
              onClick={onLogout}
              className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
              style={{ background: "rgba(255,255,255,0.07)" }}
              title="Sign Out"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M6 14H3a1 1 0 01-1-1V3a1 1 0 011-1h3" stroke="rgba(255,255,255,0.5)" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M10 11l4-3.5L10 4M14 7.5H6" stroke="rgba(255,255,255,0.5)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
        {error && (
          <div className="rounded-xl px-3.5 py-2.5 text-xs" style={{ background: "rgba(248,113,113,0.15)", color: "#f87171" }}>
            {error}
          </div>
        )}

        {loading && !summary ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl p-4 h-28 iris-skeleton-dark" />
            <div className="grid grid-cols-2 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl p-4 iris-card-dark flex flex-col gap-2">
                  <div className="h-6 w-12 rounded iris-skeleton-dark" />
                  <div className="h-3 w-20 rounded iris-skeleton-dark" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Attention summary */}
            <div className="rounded-2xl p-4 anim-fade-up" style={{ background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.28)" }}>
              <div className="flex items-center gap-2 mb-2.5">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <path d="M8 2L1.5 13.5h13L8 2z" stroke="#f59e0b" strokeWidth="1.4" strokeLinejoin="round" />
                  <path d="M8 6.5v3.2" stroke="#f59e0b" strokeWidth="1.4" strokeLinecap="round" />
                  <circle cx="8" cy="11.5" r="0.7" fill="#f59e0b" />
                </svg>
                <span className="text-xs font-bold tracking-wide uppercase" style={{ color: "#f59e0b" }}>
                  Compliance Attention
                </span>
              </div>
              <div className="flex flex-col gap-2 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span style={{ color: "rgba(255,255,255,0.75)" }}>Non-compliant inspections</span>
                  <span className="px-2 py-0.5 rounded-full font-bold font-mono" style={{ background: "rgba(248,113,113,0.2)", color: "#f87171" }}>
                    {complaints.length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: "rgba(255,255,255,0.75)" }}>Open consumer complaints</span>
                  <span className="px-2 py-0.5 rounded-full font-bold font-mono" style={{ background: "rgba(245,158,11,0.2)", color: "#f59e0b" }}>
                    {summary?.open_consumer_complaints ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: "rgba(255,255,255,0.75)" }}>Inactive user accounts</span>
                  <span className="px-2 py-0.5 rounded-full font-bold font-mono" style={{ background: "rgba(77,217,240,0.18)", color: "#4dd9f0" }}>
                    {summary?.inactive_users ?? 0}
                  </span>
                </div>
              </div>
            </div>

            {/* KPI grid */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Total Users", value: String(summary?.total_users ?? 0), sub: `${summary?.active_users ?? 0} active`, color: "#4dd9f0" },
                { label: "Active Rules", value: String(summary?.active_rules ?? 0), sub: `${summary?.active_rule_versions ?? 0} rule version(s)`, color: "#a78bfa" },
                { label: "Scans (30d)", value: String(summary?.total_inspections_30d ?? 0), sub: "Across all officers", color: "#34d399" },
                { label: "Violations (30d)", value: String(summary?.non_compliant_30d ?? 0), sub: `${summary?.violation_rate_pct ?? 0}% rate`, color: "#f87171" },
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  className="rounded-2xl p-4 iris-card-dark anim-fade-up"
                  style={{ animationDelay: `${idx * 40}ms` }}
                >
                  <p className="text-xl font-bold text-white tabular-nums font-display" style={{ lineHeight: 1.05 }}>
                    {stat.value}
                  </p>
                  <p className="text-xs mt-1.5" style={{ color: "rgba(255,255,255,0.5)" }}>
                    {stat.label}
                  </p>
                  <p className="text-[11px] mt-1 font-medium tabular-nums" style={{ color: stat.color }}>
                    {stat.sub}
                  </p>
                </div>
              ))}
            </div>

            {/* Quick actions */}
            <div className="anim-fade-up" style={{ animationDelay: "160ms" }}>
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] mb-2" style={{ color: "rgba(255,255,255,0.35)" }}>
                Quick Actions
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => onNav("users")}
                  className="rounded-2xl p-4 flex flex-col gap-1 text-left cursor-pointer iris-press"
                  style={{ background: "linear-gradient(135deg, rgba(77,217,240,0.16), rgba(77,217,240,0.04))", border: "1px solid rgba(77,217,240,0.22)" }}
                >
                  <span className="text-sm font-bold text-white font-display">
                    Manage Users
                  </span>
                  <span className="text-xs" style={{ color: "rgba(255,255,255,0.48)" }}>
                    Create or update roles
                  </span>
                </button>
                <button
                  onClick={() => onNav("rules")}
                  className="rounded-2xl p-4 flex flex-col gap-1 text-left cursor-pointer iris-press"
                  style={{ background: "linear-gradient(135deg, rgba(167,139,250,0.16), rgba(167,139,250,0.04))", border: "1px solid rgba(167,139,250,0.22)" }}
                >
                  <span className="text-sm font-bold text-white font-display">
                    Publish LMPC Rules
                  </span>
                  <span className="text-xs" style={{ color: "rgba(255,255,255,0.48)" }}>
                    Inspect & compile YAML
                  </span>
                </button>
              </div>
            </div>

            {/* Recent activity */}
            <div className="anim-fade-up" style={{ animationDelay: "200ms" }}>
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] mb-2" style={{ color: "rgba(255,255,255,0.35)" }}>
                Recent Audit Activity
              </p>
              <div className="rounded-2xl overflow-hidden iris-card-dark">
                {logs.length === 0 ? (
                  <p className="p-4 text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
                    No audit records yet.
                  </p>
                ) : (
                  logs.slice(0, 6).map((act, i) => (
                    <div
                      key={act.id}
                      className="flex items-start gap-3 px-4 py-3"
                      style={{ borderBottom: i < Math.min(logs.length, 6) - 1 ? "1px solid rgba(255,255,255,0.06)" : "none" }}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-white truncate font-mono">{act.action}</p>
                        <p className="text-[11px] truncate mt-0.5" style={{ color: "rgba(255,255,255,0.45)" }}>
                          {act.actor_name || "System"} · {act.resource_type} {act.resource_id?.slice(0, 8) || ""}
                        </p>
                      </div>
                      <span className="text-[11px] flex-shrink-0 tabular-nums font-mono" style={{ color: "rgba(255,255,255,0.35)" }}>
                        {formatShortTime(act.created_at)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <AdminNav active={activeTab} onNav={onNav} />
      {showNotifs && <NotificationsPanel isAdmin items={notifications} onClose={() => setShowNotifs(false)} />}
    </div>
  );
}
