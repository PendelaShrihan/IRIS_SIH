import { useEffect, useMemo, useState } from "react";
import { api, type AuditLogOut } from "@/lib/api";
import { formatShortDate, formatShortTime, type AdminTab } from "@/types/navigation";
import AdminNav from "@/components/AdminNav";
import StatusBar from "@/components/StatusBar";

interface Props {
  token: string;
  onNav: (tab: AdminTab) => void;
  activeTab: AdminTab;
}

function actionStyle(action: string) {
  if (action.includes("CREATE") || action.includes("PUBLISHED") || action.includes("GENERATED")) {
    return { bg: "rgba(52,211,153,0.15)", color: "#34d399" };
  }
  if (action.includes("OVERRIDE") || action.includes("TOGGLED") || action.includes("UPDATE")) {
    return { bg: "rgba(167,139,250,0.15)", color: "#a78bfa" };
  }
  if (action.includes("COMPLAINT")) {
    return { bg: "rgba(248,113,113,0.15)", color: "#f87171" };
  }
  return { bg: "rgba(77,217,240,0.15)", color: "#4dd9f0" };
}

export default function AdminAuditScreen({ token, onNav, activeTab }: Props) {
  const [logs, setLogs] = useState<AuditLogOut[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .listAuditLogs(token, 200)
      .then(setLogs)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load audit logs."))
      .finally(() => setLoading(false));
  }, [token]);

  const actions = useMemo(() => {
    const uniq = Array.from(new Set(logs.map((l) => l.action)));
    return uniq;
  }, [logs]);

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
    <div className="flex flex-col h-full" style={{ background: "#0d1b26" }}>
      <StatusBar dark />

      <div className="px-5 pt-2 pb-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold text-white" style={{ fontFamily: "Outfit" }}>
              Audit Log
            </h2>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>
              {logs.length} entries · Immutable record
            </p>
          </div>
          <button
            onClick={handleExport}
            className="px-3 py-2 rounded-xl text-xs font-bold cursor-pointer iris-press font-display"
            style={{ background: "rgba(96,165,250,0.15)", color: "#60a5fa", border: "1px solid rgba(96,165,250,0.3)" }}
          >
            Export JSON
          </button>
        </div>

        <div
          className="flex items-center gap-2 px-3 rounded-xl mb-3"
          style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)", height: 38 }}
        >
          <input
            type="text"
            placeholder="Search action, actor, or resource…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 text-xs bg-transparent outline-none text-white"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-0.5" style={{ scrollbarWidth: "none" }}>
          <button
            onClick={() => setFilter("all")}
            className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer"
            style={{
              background: filter === "all" ? "#4dd9f0" : "rgba(255,255,255,0.07)",
              color: filter === "all" ? "#0d1b26" : "rgba(255,255,255,0.5)",
            }}
          >
            All ({logs.length})
          </button>
          {actions.map((a) => (
            <button
              key={a}
              onClick={() => setFilter(a)}
              className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer"
              style={{
                background: filter === a ? "#4dd9f0" : "rgba(255,255,255,0.07)",
                color: filter === a ? "#0d1b26" : "rgba(255,255,255,0.5)",
              }}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-3 flex flex-col gap-2">
        {error && (
          <div className="rounded-xl px-3.5 py-2 text-xs" style={{ background: "rgba(248,113,113,0.15)", color: "#f87171" }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="rounded-2xl p-4 iris-card-dark h-20 iris-skeleton-dark" />
            ))}
          </div>
        ) : grouped.length === 0 ? (
          <div className="py-12 text-center text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
            No matching audit entries.
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.date}>
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] py-2" style={{ color: "rgba(255,255,255,0.28)" }}>
                {group.date}
              </p>
              <div className="flex flex-col gap-2">
                {group.entries.map((entry, idx) => {
                  const cfg = actionStyle(entry.action);
                  const isExpanded = expanded === entry.id;
                  return (
                    <button
                      key={entry.id}
                      onClick={() => setExpanded(isExpanded ? null : entry.id)}
                      className="w-full text-left rounded-2xl overflow-hidden cursor-pointer iris-card-dark iris-press anim-fade-up"
                      style={{ animationDelay: `${Math.min(idx, 8) * 28}ms` }}
                    >
                      <div className="flex items-start gap-3 p-3.5">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className="px-2 py-0.5 rounded text-xs font-bold" style={{ background: cfg.bg, color: cfg.color }}>
                              {entry.action}
                            </span>
                            <span className="text-xs font-mono" style={{ color: "rgba(255,255,255,0.35)" }}>
                              {entry.resource_type}
                            </span>
                          </div>
                          <p className="text-xs text-white truncate">
                            {entry.actor_name || entry.actor_email || "System"} · {entry.resource_id?.slice(0, 12) || "—"}
                          </p>
                        </div>
                        <span className="text-xs flex-shrink-0" style={{ color: "rgba(255,255,255,0.3)" }}>
                          {formatShortTime(entry.created_at)}
                        </span>
                      </div>

                      {isExpanded && (
                        <div className="px-3.5 pb-3.5 flex flex-col gap-2" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                          <div className="grid grid-cols-2 gap-2 pt-2.5 text-xs">
                            <div className="rounded-xl p-2" style={{ background: "rgba(255,255,255,0.04)" }}>
                              <p style={{ color: "rgba(255,255,255,0.35)" }}>Actor ID</p>
                              <p className="font-mono text-white truncate">{entry.actor_id || "Anonymous"}</p>
                            </div>
                            <div className="rounded-xl p-2" style={{ background: "rgba(255,255,255,0.04)" }}>
                              <p style={{ color: "rgba(255,255,255,0.35)" }}>IP Address</p>
                              <p className="font-mono text-white truncate">{entry.ip_address || "—"}</p>
                            </div>
                          </div>
                          {entry.details && (
                            <pre
                              className="rounded-xl p-2.5 text-xs font-mono overflow-x-auto"
                              style={{ background: "rgba(255,255,255,0.04)", color: "rgba(255,255,255,0.7)" }}
                            >
                              {JSON.stringify(entry.details, null, 2)}
                            </pre>
                          )}
                        </div>
                      )}
                    </button>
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
