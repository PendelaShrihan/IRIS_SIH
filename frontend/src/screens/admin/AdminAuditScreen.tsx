"use client";

import { useEffect, useMemo, useState } from "react";
import { api, type AuditLogOut } from "@/lib/api";
import { getCached, setCached } from "@/lib/cache";
import { formatShortDate, formatShortTime, type AdminTab } from "@/types/navigation";
import {
  AppHeader,
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  FilterChips,
  SearchBar,
  SectionLabel,
  SkeletonListCard,
  type SemanticTone,
} from "@/components/ds";
import AdminNav from "@/components/AdminNav";
import StatusBar from "@/components/StatusBar";

interface Props {
  token: string;
  onNav: (tab: AdminTab) => void;
  activeTab: AdminTab;
}

function actionTone(action: string): SemanticTone {
  if (action.includes("CREATE") || action.includes("PUBLISHED") || action.includes("GENERATED")) return "pass";
  if (action.includes("OVERRIDE") || action.includes("TOGGLED") || action.includes("UPDATE")) return "info";
  if (action.includes("COMPLAINT")) return "fail";
  return "brand";
}

export default function AdminAuditScreen({ token, onNav, activeTab }: Props) {
  const [logs, setLogs] = useState<AuditLogOut[]>(() => getCached<AuditLogOut[]>("admin:auditLogs") || []);
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => !getCached<AuditLogOut[]>("admin:auditLogs"));
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (logs.length === 0) setLoading(true);
    else setSyncing(true);
    api
      .listAuditLogs(token, 200)
      .then((rows) => {
        setLogs(rows);
        setCached("admin:auditLogs", rows);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load audit logs."))
      .finally(() => {
        setLoading(false);
        setSyncing(false);
      });
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const actions = useMemo(() => Array.from(new Set(logs.map((l) => l.action))), [logs]);

  const visible = logs.filter((e) => {
    const matchFilter = filter === "all" || e.action === filter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      e.action.toLowerCase().includes(q) ||
      e.resource_type.toLowerCase().includes(q) ||
      (e.resource_id || "").toLowerCase().includes(q) ||
      (e.actor_name || "").toLowerCase().includes(q) ||
      (e.actor_email || "").toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });

  const grouped: { date: string; entries: AuditLogOut[] }[] = [];
  visible.forEach((entry) => {
    const d = formatShortDate(entry.created_at);
    const last = grouped[grouped.length - 1];
    if (last && last.date === d) last.entries.push(entry);
    else grouped.push({ date: d, entries: [entry] });
  });

  function handleExport() {
    const blob = new Blob([JSON.stringify(visible, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "iris-audit-logs.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col h-full w-full" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      <AppHeader
        title="Audit Log"
        subtitle={`${logs.length} entries · Immutable record`}
        syncing={syncing && !loading}
        rightSlot={
          <Button variant="secondary" size="sm" onClick={handleExport}>
            Export JSON
          </Button>
        }
        bottomSlot={
          <div className="flex flex-col gap-2.5">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search action, actor, or resource…"
              ariaLabel="Search audit logs"
            />
            <FilterChips
              value={filter}
              onChange={setFilter}
              options={[
                { id: "all", label: `All (${logs.length})` },
                ...actions.map((a) => ({ id: a, label: a })),
              ]}
            />
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 pt-3 pb-24 flex flex-col gap-2">
        {error && (
          <Banner tone="fail" onDismiss={() => setError(null)}>
            {error}
          </Banner>
        )}

        {loading ? (
          <SkeletonListCard count={4} />
        ) : grouped.length === 0 ? (
          <EmptyState
            title="No matching audit entries"
            description="Try clearing the action filter or search term."
          />
        ) : (
          grouped.map((group) => (
            <div key={group.date} className="shrink-0">
              <SectionLabel className="mt-1">{group.date}</SectionLabel>
              <div className="flex flex-col gap-2">
                {group.entries.map((entry, idx) => {
                  const isExpanded = expanded === entry.id;
                  return (
                    <Card
                      key={entry.id}
                      interactive
                      padded={false}
                      overflowHidden
                      className="anim-fade-up"
                      style={{ animationDelay: `${Math.min(idx, 8) * 25}ms` }}
                    >
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setExpanded(isExpanded ? null : entry.id)}
                        className="w-full text-left cursor-pointer"
                      >
                        <div className="flex items-start gap-3 p-3.5">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <Badge mono tone={actionTone(entry.action)}>{entry.action}</Badge>
                              <span className="text-[11px] font-mono" style={{ color: "var(--iris-ink-muted)" }}>
                                {entry.resource_type}
                              </span>
                            </div>
                            <p className="t-caption truncate" style={{ color: "var(--iris-ink-strong)" }}>
                              {entry.actor_name || entry.actor_email || "System"} · {entry.resource_id?.slice(0, 12) || "—"}
                            </p>
                          </div>
                          <span className="text-[11px] flex-shrink-0 tabular-nums font-mono" style={{ color: "var(--iris-ink-subtle)" }}>
                            {formatShortTime(entry.created_at)}
                          </span>
                        </div>

                        {isExpanded && (
                          <div
                            className="px-3.5 pb-3.5 flex flex-col gap-2"
                            style={{ borderTop: "1px solid var(--iris-divider)", background: "var(--iris-surface-2)" }}
                          >
                            <div className="grid grid-cols-2 gap-2 pt-2.5 text-[11px]">
                              <div className="rounded-[var(--radius-xs)] p-2" style={{ background: "var(--iris-surface)", border: "1px solid var(--iris-border)" }}>
                                <p style={{ color: "var(--iris-ink-subtle)" }}>Actor ID</p>
                                <p className="font-mono truncate" style={{ color: "var(--iris-ink-strong)" }}>
                                  {entry.actor_id || "Anonymous"}
                                </p>
                              </div>
                              <div className="rounded-[var(--radius-xs)] p-2" style={{ background: "var(--iris-surface)", border: "1px solid var(--iris-border)" }}>
                                <p style={{ color: "var(--iris-ink-subtle)" }}>IP Address</p>
                                <p className="font-mono truncate" style={{ color: "var(--iris-ink-strong)" }}>
                                  {entry.ip_address || "—"}
                                </p>
                              </div>
                            </div>
                            {entry.details && (
                              <pre
                                className="rounded-[var(--radius-xs)] p-2.5 text-[11px] font-mono overflow-x-auto"
                                style={{
                                  background: "var(--iris-surface)",
                                  color: "var(--iris-ink-body)",
                                  border: "1px solid var(--iris-border)",
                                }}
                              >
                                {JSON.stringify(entry.details, null, 2)}
                              </pre>
                            )}
                          </div>
                        )}
                      </button>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      <AdminNav active={activeTab} onNav={onNav} />
    </div>
  );
}
