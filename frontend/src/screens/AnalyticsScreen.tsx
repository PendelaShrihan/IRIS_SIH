import { useEffect, useState } from "react";
import { api, type AnalyticsOut, type UserOut } from "@/lib/api";
import type { NavTab } from "@/types/navigation";
import BottomNav from "@/components/BottomNav";
import StatusBar from "@/components/StatusBar";

interface Props {
  token: string;
  user: UserOut;
  onNav: (tab: NavTab) => void;
  activeTab: NavTab;
}

type Period = "7d" | "30d" | "90d";

const CAT_COLORS = ["#0f5f6e", "#1a7f92", "#15803d", "#b45309", "#dc2626"];

export default function AnalyticsScreen({ token, user, onNav, activeTab }: Props) {
  const [period, setPeriod] = useState<Period>("7d");
  const [data, setData] = useState<AnalyticsOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .getAnalytics(token, period)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load analytics."))
      .finally(() => setLoading(false));
  }, [token, period]);

  function handleExport() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `iris-analytics-${period}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const daily = data?.daily_activity || [];
  const maxTotal = Math.max(1, ...daily.map((d) => d.total));
  const totalScans = data?.total_scans ?? 0;
  const totalPass = data?.compliant_count ?? 0;
  const totalFail = data?.non_compliant_count ?? 0;
  const complianceRate = Math.round(data?.compliance_rate_pct ?? 0);

  return (
    <div className="flex flex-col h-full" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      <div className="flex items-center justify-between px-5 pt-2.5 pb-3.5 iris-header">
        <div>
          <h2 className="text-lg font-bold font-display leading-tight" style={{ color: "var(--iris-ink-strong)" }}>
            Analytics
          </h2>
          <p className="text-xs mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
            {user.zone || user.role}
          </p>
        </div>
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: "var(--iris-surface-chip)" }}>
          {(["7d", "30d", "90d"] as Period[]).map((p) => {
            const active = period === p;
            return (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all iris-press tabular-nums"
                style={{
                  background: active ? "#0f5f6e" : "transparent",
                  color: active ? "#fff" : "var(--iris-ink-body)",
                  boxShadow: active ? "0 1px 4px rgba(10,61,71,0.22)" : "none",
                }}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
        {error && (
          <div className="rounded-xl px-3.5 py-2.5 text-xs font-medium anim-pop" style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}>
            {error}
          </div>
        )}

        {loading && !data ? (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl p-4 iris-card flex flex-col gap-2">
                  <div className="h-6 w-14 rounded iris-skeleton" />
                  <div className="h-3 w-20 rounded iris-skeleton" />
                </div>
              ))}
            </div>
            <div className="rounded-2xl p-4 iris-card h-36 iris-skeleton" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <KpiCard label="Total Scans" value={String(totalScans)} sub={`Last ${period}`} color="#0f5f6e" delay={0} />
              <KpiCard label="Compliance Rate" value={`${complianceRate}%`} sub={`${totalPass} compliant`} color="#15803d" delay={40} />
              <KpiCard label="Violations" value={String(totalFail)} sub={`${data?.review_required_count ?? 0} in review`} color="#dc2626" delay={80} />
              <KpiCard label="Avg Score" value={`${Math.round(data?.avg_score_pct ?? 0)}%`} sub="Rule pass ratio" color="#b45309" delay={120} />
            </div>

            {/* Bar chart */}
            <div className="rounded-2xl p-4 iris-card anim-fade-up" style={{ animationDelay: "140ms" }}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold font-display" style={{ color: "var(--iris-ink-strong)" }}>
                  Daily Scan Activity
                </h3>
                <div className="flex items-center gap-3 text-[11px] font-medium" style={{ color: "var(--iris-ink-muted)" }}>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-sm inline-block" style={{ background: "#0f5f6e" }} /> Pass
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-sm inline-block" style={{ background: "#fca5a5" }} /> Fail
                  </span>
                </div>
              </div>
              <div className="flex items-end gap-2" style={{ height: 100 }}>
                {daily.map((d, i) => {
                  const isToday = i === daily.length - 1;
                  const passH = (d.pass_count / maxTotal) * 84;
                  const failH = (d.fail_count / maxTotal) * 84;
                  return (
                    <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                      <div className="flex flex-col justify-end w-full" style={{ height: 84 }}>
                        <div
                          className="flex flex-col w-full rounded-t-lg overflow-hidden anim-bar-grow"
                          style={{ height: Math.max(3, passH + failH), animationDelay: `${i * 35}ms` }}
                        >
                          <div style={{ height: failH, background: "#fca5a5", width: "100%" }} />
                          <div style={{ height: passH, background: isToday ? "#0f5f6e" : "#7dd3fc", width: "100%" }} />
                        </div>
                      </div>
                      <span
                        className="truncate tabular-nums"
                        style={{ color: isToday ? "var(--iris-accent)" : "var(--iris-ink-subtle)", fontWeight: isToday ? 700 : 500, fontSize: 9.5 }}
                      >
                        {d.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Category compliance */}
            <div className="rounded-2xl p-4 iris-card anim-fade-up" style={{ animationDelay: "180ms" }}>
              <h3 className="text-sm font-bold mb-3 font-display" style={{ color: "var(--iris-ink-strong)" }}>
                Compliance by Category
              </h3>
              {data?.by_category.length === 0 ? (
                <p className="text-xs" style={{ color: "var(--iris-ink-subtle)" }}>
                  No categorized inspections in this period.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {data?.by_category.map((cat, idx) => {
                    const color = CAT_COLORS[idx % CAT_COLORS.length];
                    return (
                      <div key={cat.category_id}>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }} />
                            <span className="text-xs font-semibold truncate" style={{ color: "var(--iris-ink-strong)" }}>
                              {cat.category_name}
                            </span>
                            <span className="text-xs tabular-nums" style={{ color: "var(--iris-ink-subtle)" }}>
                              ({cat.count})
                            </span>
                          </div>
                          <span className="text-xs font-bold tabular-nums font-mono" style={{ color }}>
                            {Math.round(cat.compliance_pct)}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--iris-track)" }}>
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${cat.compliance_pct}%`, background: color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Donut summary */}
            <div className="rounded-2xl p-4 flex items-center gap-5 iris-card anim-fade-up" style={{ animationDelay: "220ms" }}>
              <div className="flex-shrink-0 relative" style={{ width: 88, height: 88 }}>
                <svg width="88" height="88" viewBox="0 0 88 88">
                  <circle cx="44" cy="44" r="34" fill="none" stroke="#eef2f6" strokeWidth="13" />
                  {totalScans > 0 && (
                    <>
                      <circle
                        cx="44"
                        cy="44"
                        r="34"
                        fill="none"
                        stroke="#16a34a"
                        strokeWidth="13"
                        strokeDasharray={`${2 * Math.PI * 34 * (complianceRate / 100)} ${2 * Math.PI * 34}`}
                        strokeDashoffset={2 * Math.PI * 34 * 0.25}
                        strokeLinecap="round"
                        style={{ transition: "stroke-dasharray 500ms ease" }}
                      />
                      <circle
                        cx="44"
                        cy="44"
                        r="34"
                        fill="none"
                        stroke="#dc2626"
                        strokeWidth="13"
                        strokeDasharray={`${2 * Math.PI * 34 * (totalFail / totalScans)} ${2 * Math.PI * 34}`}
                        strokeDashoffset={2 * Math.PI * 34 * (0.25 - complianceRate / 100)}
                        strokeLinecap="round"
                        opacity="0.75"
                        style={{ transition: "stroke-dasharray 500ms ease" }}
                      />
                    </>
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-bold tabular-nums font-display" style={{ color: "#0a3d47", lineHeight: 1 }}>
                    {complianceRate}%
                  </span>
                  <span style={{ fontSize: 9.5, color: "#94a3b8" }}>overall</span>
                </div>
              </div>
              <div className="flex flex-col gap-1.5 flex-1">
                <h3 className="text-sm font-bold font-display" style={{ color: "#0a3d47" }}>
                  Period Summary
                </h3>
                <div className="flex justify-between text-xs tabular-nums">
                  <span style={{ color: "#64748b" }}>Compliant</span>
                  <span className="font-semibold" style={{ color: "#15803d" }}>{totalPass}</span>
                </div>
                <div className="flex justify-between text-xs tabular-nums">
                  <span style={{ color: "#64748b" }}>Violations</span>
                  <span className="font-semibold" style={{ color: "#dc2626" }}>{totalFail}</span>
                </div>
                <div className="flex justify-between text-xs tabular-nums">
                  <span style={{ color: "#94a3b8" }}>Total</span>
                  <span className="font-semibold" style={{ color: "#0a3d47" }}>{totalScans}</span>
                </div>
              </div>
            </div>

            {/* Top violations */}
            <div className="rounded-2xl p-4 iris-card anim-fade-up" style={{ animationDelay: "260ms" }}>
              <h3 className="text-sm font-bold mb-3 font-display" style={{ color: "#0a3d47" }}>
                Top Violation Flags
              </h3>
              {data?.top_violations.length === 0 ? (
                <p className="text-xs" style={{ color: "#94a3b8" }}>
                  No violations recorded in this period.
                </p>
              ) : (
                data?.top_violations.map((v, i) => (
                  <div
                    key={`${v.violation_flag}-${i}`}
                    className="flex items-center gap-3 py-2"
                    style={{ borderBottom: i < (data?.top_violations.length || 0) - 1 ? "1px solid #f1f5f9" : "none" }}
                  >
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 tabular-nums"
                      style={{ background: i === 0 ? "#fee2e2" : "#f4f6f8", color: i === 0 ? "#dc2626" : "#64748b" }}
                    >
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate font-mono" style={{ color: "#0a3d47" }}>
                        {v.violation_flag}
                      </p>
                      <p className="text-[11px]" style={{ color: "#94a3b8" }}>
                        Field: {v.field_name}
                      </p>
                    </div>
                    <span className="text-xs font-bold tabular-nums font-mono" style={{ color: "#dc2626" }}>
                      {v.count}
                    </span>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={handleExport}
              className="w-full rounded-2xl py-3 flex items-center justify-center gap-2 font-bold text-sm cursor-pointer iris-press font-display"
              style={{ background: "#fff", border: "1.5px solid #0f5f6e", color: "#0f5f6e" }}
            >
              Export Analytics JSON
            </button>
          </>
        )}
      </div>

      <BottomNav active={activeTab} onNav={onNav} />
    </div>
  );
}

function KpiCard({ label, value, sub, color, delay }: { label: string; value: string; sub: string; color: string; delay: number }) {
  return (
    <div
      className="rounded-2xl p-3.5 flex flex-col gap-1 iris-card anim-fade-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <p className="text-xl font-bold tabular-nums font-display" style={{ color, lineHeight: 1.05 }}>
        {value}
      </p>
      <p className="text-xs font-semibold" style={{ color: "#475569" }}>
        {label}
      </p>
      <p className="text-[11px]" style={{ color: "#94a3b8" }}>
        {sub}
      </p>
    </div>
  );
}
