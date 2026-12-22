"use client";

import { useEffect, useMemo, useState } from "react";
import {
  api,
  type AdminSummaryOut,
  type AuditLogOut,
  type ComplaintOut,
  type ConsumerComplaintOut,
  type UserOut,
} from "@/lib/api";
import { getCached, setCached } from "@/lib/cache";
import { formatShortTime, type AdminTab } from "@/types/navigation";
import {
  AppHeader,
  Badge,
  Banner,
  Card,
  EmptyState,
  IconButton,
  ListRow,
  SectionLabel,
  SkeletonBlock,
  SkeletonKpiGrid,
} from "@/components/ds";
import AdminNav from "@/components/AdminNav";
import NotificationsPanel, { type NotifItem } from "@/components/NotificationsPanel";
import StatusBar from "@/components/StatusBar";
import { useNotificationState } from "@/utils/notificationsState";

interface Props {
  token: string;
  user: UserOut;
  onNav: (tab: AdminTab) => void;
  activeTab: AdminTab;
  onLogout: () => void;
}

export default function AdminDashboard({ token, user, onNav, activeTab, onLogout }: Props) {
  const [summary, setSummary] = useState<AdminSummaryOut | null>(
    () => getCached<AdminSummaryOut>("admin:summary") || null
  );
  const [logs, setLogs] = useState<AuditLogOut[]>(
    () => getCached<AuditLogOut[]>("admin:dashLogs") || []
  );
  const [complaints, setComplaints] = useState<ComplaintOut[]>(
    () => getCached<ComplaintOut[]>("admin:complaints") || []
  );
  const [consumerComplaints, setConsumerComplaints] = useState<ConsumerComplaintOut[]>(
    () => getCached<ConsumerComplaintOut[]>("admin:consumerComplaints") || []
  );
  const [loading, setLoading] = useState(() => !getCached<AdminSummaryOut>("admin:summary"));
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showNotifs, setShowNotifs] = useState(false);

  useEffect(() => {
    if (summary) setSyncing(true);
    else setLoading(true);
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
        setCached("admin:summary", s);
        setCached("admin:dashLogs", a);
        setCached("admin:complaints", c);
        setCached("admin:consumerComplaints", cc);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load admin dashboard."))
      .finally(() => {
        setLoading(false);
        setSyncing(false);
      });
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const rawNotifications = useMemo<NotifItem[]>(() => {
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
        body: `Latest: ${complaints[0].category_id || "Commodity"} — ${
          complaints[0].violations.join(", ") || complaints[0].decision_reason || "Violation"
        }`,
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

  const {
    items: notifItems,
    unreadCount,
    markRead,
    markAllRead,
    dismiss,
  } = useNotificationState(rawNotifications);

  return (
    <div className="flex flex-col h-full w-full relative" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      <AppHeader
        eyebrow={`${user.role} · ${user.full_name}`}
        title="Admin Dashboard"
        subtitle="Ministry of Consumer Affairs · All Zones"
        brandDot
        syncing={syncing && !loading}
        rightSlot={
          <>
            <IconButton label="Open notifications" variant="subtle" onClick={() => setShowNotifs(true)} className="relative">
              <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path d="M9 2a5 5 0 015 5v3l2 2H2l2-2V7a5 5 0 015-5z" stroke="currentColor" strokeWidth="1.5" />
                <path d="M7.5 14a1.5 1.5 0 003 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              {unreadCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-[var(--radius-pill)] flex items-center justify-center text-[9px] font-semibold tabular-nums"
                  style={{
                    background: "var(--iris-warn-solid)",
                    color: "#ffffff",
                    boxShadow: "0 0 0 2px var(--iris-bg)",
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </IconButton>
            <IconButton label="Sign out" variant="subtle" onClick={onLogout}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M6 14H3a1 1 0 01-1-1V3a1 1 0 011-1h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M10 11l4-3.5L10 4M14 7.5H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </IconButton>
          </>
        }
      />

      <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 pt-4 pb-24 flex flex-col gap-4">
        {error && (
          <Banner tone="fail" onDismiss={() => setError(null)}>
            {error}
          </Banner>
        )}

        {loading && !summary ? (
          <>
            <SkeletonBlock className="h-28 rounded-[var(--radius-md)]" />
            <SkeletonKpiGrid />
          </>
        ) : (
          <>
            {/* Attention summary */}
            <Card
              className="anim-fade-up"
              style={{
                background: "var(--iris-warn-soft)",
                borderColor: "var(--iris-warn-border)",
              }}
            >
              <div className="flex items-center gap-2 mb-2.5">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ color: "var(--iris-warn-fg)" }}>
                  <path d="M8 2L1.5 13.5h13L8 2z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                  <path d="M8 6.5v3.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  <circle cx="8" cy="11.5" r="0.7" fill="currentColor" />
                </svg>
                <span className="t-micro" style={{ color: "var(--iris-warn-fg)" }}>
                  Compliance Attention
                </span>
              </div>
              <div className="flex flex-col gap-2 t-caption tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <span style={{ color: "var(--iris-ink-body)" }}>Non-compliant inspections</span>
                  <Badge mono tone="fail">{complaints.length}</Badge>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span style={{ color: "var(--iris-ink-body)" }}>Open consumer complaints</span>
                  <Badge mono tone="warn">{summary?.open_consumer_complaints ?? 0}</Badge>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span style={{ color: "var(--iris-ink-body)" }}>Inactive user accounts</span>
                  <Badge mono tone="info">{summary?.inactive_users ?? 0}</Badge>
                </div>
              </div>
            </Card>

            {/* KPI grid */}
            <div className="grid grid-cols-2 gap-3 shrink-0">
              {[
                { label: "Total Users", value: String(summary?.total_users ?? 0), sub: `${summary?.active_users ?? 0} active`, color: "var(--iris-brand)" },
                { label: "Active Rules", value: String(summary?.active_rules ?? 0), sub: `${summary?.active_rule_versions ?? 0} rule version(s)`, color: "var(--iris-ink-strong)" },
                { label: "Scans (30d)", value: String(summary?.total_inspections_30d ?? 0), sub: "Across all officers", color: "var(--iris-pass-fg)" },
                { label: "Violations (30d)", value: String(summary?.non_compliant_30d ?? 0), sub: `${summary?.violation_rate_pct ?? 0}% rate`, color: "var(--iris-fail-fg)" },
              ].map((stat, idx) => (
                <Card
                  key={stat.label}
                  className="anim-fade-up"
                  style={{ animationDelay: `${idx * 35}ms` }}
                >
                  <p className="text-xl font-bold tabular-nums font-mono" style={{ color: "var(--iris-ink-strong)", lineHeight: 1.05 }}>
                    {stat.value}
                  </p>
                  <p className="t-caption mt-1.5" style={{ color: "var(--iris-ink-muted)" }}>
                    {stat.label}
                  </p>
                  <p className="text-[11px] mt-1 font-medium tabular-nums" style={{ color: stat.color }}>
                    {stat.sub}
                  </p>
                </Card>
              ))}
            </div>

            {/* Quick actions */}
            <div className="anim-fade-up shrink-0" style={{ animationDelay: "140ms" }}>
              <SectionLabel>Quick Actions</SectionLabel>
              <div className="grid grid-cols-2 gap-3">
                <Card interactive padded={false}>
                  <button
                    type="button"
                    onClick={() => onNav("users")}
                    className="w-full p-4 flex flex-col gap-1 text-left cursor-pointer"
                  >
                    <span className="t-body font-semibold" style={{ color: "var(--iris-ink-strong)" }}>
                      Manage Users
                    </span>
                    <span className="t-caption" style={{ color: "var(--iris-ink-muted)" }}>
                      Create or update roles
                    </span>
                  </button>
                </Card>
                <Card interactive padded={false}>
                  <button
                    type="button"
                    onClick={() => onNav("rules")}
                    className="w-full p-4 flex flex-col gap-1 text-left cursor-pointer"
                  >
                    <span className="t-body font-semibold" style={{ color: "var(--iris-ink-strong)" }}>
                      Publish LMPC Rules
                    </span>
                    <span className="t-caption" style={{ color: "var(--iris-ink-muted)" }}>
                      Inspect &amp; compile YAML
                    </span>
                  </button>
                </Card>
              </div>
            </div>

            {/* Recent activity */}
            <div className="anim-fade-up shrink-0" style={{ animationDelay: "180ms" }}>
              <SectionLabel>Recent Audit Activity</SectionLabel>
              {logs.length === 0 ? (
                <EmptyState title="No audit records yet" description="System activity will appear here automatically." />
              ) : (
                <Card padded={false} overflowHidden>
                  {logs.slice(0, 6).map((act, i) => (
                    <ListRow
                      key={act.id}
                      isLast={i === Math.min(logs.length, 6) - 1}
                      title={<span className="font-mono t-caption">{act.action}</span>}
                      subtitle={`${act.actor_name || "System"} · ${act.resource_type} ${act.resource_id?.slice(0, 8) || ""}`}
                      trailing={
                        <span className="text-[11px] tabular-nums font-mono" style={{ color: "var(--iris-ink-subtle)" }}>
                          {formatShortTime(act.created_at)}
                        </span>
                      }
                    />
                  ))}
                </Card>
              )}
            </div>
          </>
        )}
      </div>

      <AdminNav active={activeTab} onNav={onNav} />

      {showNotifs && (
        <NotificationsPanel
          isAdmin
          items={notifItems}
          onMarkRead={markRead}
          onMarkAllRead={markAllRead}
          onDismiss={dismiss}
          onClose={() => setShowNotifs(false)}
        />
      )}
    </div>
  );
}
