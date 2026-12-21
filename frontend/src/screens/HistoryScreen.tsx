import { useCallback, useEffect, useState } from "react";
import { api, type InspectionSummaryOut } from "@/lib/api";
import { formatShortDate, formatShortTime, type NavTab } from "@/types/navigation";
import BottomNav from "@/components/BottomNav";
import StatusBar from "@/components/StatusBar";

interface Props {
  token: string;
  onNav: (tab: NavTab) => void;
  activeTab: NavTab;
  onOpen: (inspectionId: string) => void;
}

type Filter = "all" | "COMPLIANT" | "NON_COMPLIANT" | "REVIEW_REQUIRED";

function statusStyle(status: string) {
  if (status === "COMPLIANT") return { bg: "#dcfce7", color: "#15803d", label: "Compliant" };
  if (status === "NON_COMPLIANT") return { bg: "#fee2e2", color: "#dc2626", label: "Violation" };
  return { bg: "#fef3c7", color: "#b45309", label: status.replace(/_/g, " ") };
}

function dateLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86400000);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return formatShortDate(iso);
}

export default function HistoryScreen({ token, onNav, activeTab, onOpen }: Props) {
  const [scans, setScans] = useState<InspectionSummaryOut[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await api.listInspections(token, {
        status: filter === "all" ? undefined : filter,
        search: search.trim() || undefined,
      });
      setScans(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load scan history.");
    } finally {
      setLoading(false);
    }
  }, [token, filter, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      load();
    }, 150);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="flex flex-col h-full" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      <div className="px-5 pt-2.5 pb-3.5 iris-header">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold font-display leading-tight" style={{ color: "var(--iris-ink-strong)" }}>
              Scan History
            </h2>
            <p className="text-xs tabular-nums" style={{ color: "var(--iris-ink-muted)" }}>
              {scans.length} inspection records
            </p>
          </div>
          <button
            onClick={load}
            className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer iris-press"
            style={{ background: "var(--iris-accent-soft)", border: "1px solid var(--iris-accent-border)" }}
            title="Refresh"
            aria-label="Refresh inspections"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className={loading ? "animate-spin" : ""}>
              <path d="M13.5 8a5.5 5.5 0 11-1.6-3.9L13.5 5.5M13.5 2v3.5H10" stroke="var(--iris-accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 px-3 rounded-xl mb-3 iris-input-shell" style={{ background: "var(--iris-surface-input)", border: "1.5px solid var(--iris-border)", height: 40 }}>
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
            <circle cx="7" cy="7" r="5" stroke="#64748b" strokeWidth="1.4" />
            <path d="M11 11l3 3" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            placeholder="Search product, barcode, or ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 text-sm bg-transparent outline-none placeholder:text-slate-400"
            style={{ color: "var(--iris-ink)" }}
          />
        </div>

        {/* Filter chips */}
        <div className="flex gap-1.5 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          {(
            [
              { id: "all", label: "All" },
              { id: "COMPLIANT", label: "Compliant" },
              { id: "NON_COMPLIANT", label: "Violation" },
              { id: "REVIEW_REQUIRED", label: "Review" },
            ] as { id: Filter; label: string }[]
          ).map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer iris-press"
                style={{
                  background: active ? "#0f5f6e" : "var(--iris-surface)",
                  color: active ? "#fff" : "var(--iris-ink-body)",
                  border: `1.5px solid ${active ? "#0f5f6e" : "var(--iris-border-strong)"}`,
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-5 py-3 flex flex-col gap-3">
        {error && (
          <div className="rounded-xl px-3.5 py-2.5 text-xs font-medium anim-pop" style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="rounded-2xl p-4 iris-card flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl iris-skeleton flex-shrink-0" />
                  <div className="flex-1 flex flex-col gap-2">
                    <div className="h-3.5 w-3/4 rounded iris-skeleton" />
                    <div className="h-2.5 w-1/2 rounded iris-skeleton" />
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full iris-skeleton" />
              </div>
            ))}
          </div>
        ) : scans.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-44 gap-2 text-center iris-card rounded-2xl p-6">
            <p className="text-sm font-semibold font-display" style={{ color: "var(--iris-ink-strong)" }}>
              No inspections found
            </p>
            <p className="text-xs" style={{ color: "var(--iris-ink-muted)" }}>
              Run a multi-frame scan or manual entry from the Scanner tab.
            </p>
          </div>
        ) : (
          scans.map((scan, i) => {
            const cfg = statusStyle(scan.status);
            const lbl = dateLabel(scan.created_at);
            const isNewDate = i === 0 || dateLabel(scans[i - 1].created_at) !== lbl;
            const score = scan.score_pct ?? 0;

            return (
              <div key={scan.id} className="anim-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}>
                {isNewDate && (
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] mb-2 mt-1" style={{ color: "var(--iris-ink-subtle)" }}>
                    {lbl}
                  </p>
                )}
                <button
                  onClick={() => onOpen(scan.id)}
                  className="w-full text-left rounded-2xl p-4 flex flex-col gap-3 cursor-pointer iris-card iris-card-hover iris-press"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-[11px] font-bold font-mono"
                      style={{ background: "var(--iris-accent-soft)", color: "var(--iris-accent)" }}
                    >
                      {scan.source === "MANUAL" ? "MAN" : "IMG"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate font-display" style={{ color: "var(--iris-ink-strong)" }}>
                        {scan.product_name || `Inspection ${scan.id.slice(0, 8)}`}
                      </p>
                      <p className="text-xs truncate mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
                        {scan.category_id || "Uncategorized"} {scan.barcode ? `· ${scan.barcode}` : ""}
                      </p>
                      <p className="text-[11px] mt-1 truncate tabular-nums" style={{ color: "var(--iris-ink-subtle)" }}>
                        {scan.location || "Field Inspection"} · {formatShortTime(scan.created_at)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                      <div className="px-2 py-0.5 rounded-full text-[11px] font-bold" style={{ background: cfg.bg, color: cfg.color }}>
                        {cfg.label}
                      </div>
                      {scan.score_pct !== null && (
                        <span className="text-xs font-bold tabular-nums font-mono" style={{ color: "var(--iris-ink-body)" }}>
                          {score}%
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1 tabular-nums" style={{ color: "var(--iris-ink-subtle)" }}>
                      <span>
                        {scan.pass_count} passed · {scan.fail_count} failed
                      </span>
                      <span className="font-mono" style={{ color: "var(--iris-ink-muted)" }}>
                        {scan.id.slice(0, 8)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--iris-track)" }}>
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${score}%`,
                          background: score >= 80 ? "#16a34a" : score >= 60 ? "#d97706" : "#dc2626",
                        }}
                      />
                    </div>
                  </div>
                </button>
              </div>
            );
          })
        )}
      </div>

      <BottomNav active={activeTab} onNav={onNav} />
    </div>
  );
}
