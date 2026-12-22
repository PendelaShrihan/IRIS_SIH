"use client";

import { useEffect, useRef, useState } from "react";
import { api, type AnalyticsOut, type UserOut } from "@/lib/api";
import { getCached, setCached } from "@/lib/cache";
import type { NavTab } from "@/types/navigation";
import {
  AppHeader,
  Banner,
  Button,
  Card,
  EmptyState,
  SkeletonBlock,
  SkeletonKpiGrid,
} from "@/components/ds";
import BottomNav from "@/components/BottomNav";
import StatusBar from "@/components/StatusBar";

interface Props {
  token: string;
  user: UserOut;
  onNav: (tab: NavTab) => void;
  activeTab: NavTab;
}

type Period = "7d" | "30d" | "90d";

const CAT_COLORS = ["var(--iris-pass)", "var(--iris-warn)", "var(--iris-fail)", "var(--iris-brand)"];

export default function AnalyticsScreen({ token, user, onNav, activeTab }: Props) {
  const [period, setPeriod] = useState<Period>("7d");
  const [data, setData] = useState<AnalyticsOut | null>(() => getCached<AnalyticsOut>("analytics:7d") || null);
  const [loading, setLoading] = useState(() => !getCached<AnalyticsOut>("analytics:7d"));
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chartScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const key = `analytics:${period}`;
    const cached = getCached<AnalyticsOut>(key);
    if (cached) {
      setData(cached);
      setLoading(false);
      setSyncing(true);
    } else if (!data) {
      setLoading(true);
    } else {
      setSyncing(true);
    }
    setError(null);
    api
      .getAnalytics(token, period)
      .then((res) => {
        setData(res);
        setCached(key, res);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load analytics."))
      .finally(() => {
        setLoading(false);
        setSyncing(false);
      });
  }, [token, period]); // eslint-disable-line react-hooks/exhaustive-deps

  const daily = data?.daily_activity || [];

  useEffect(() => {
    if (period === "7d") return;
    const raf = requestAnimationFrame(() => {
      const el = chartScrollRef.current;
      if (el) el.scrollLeft = el.scrollWidth;
    });
    return () => cancelAnimationFrame(raf);
  }, [period, daily]);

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

  const maxTotal = Math.max(1, ...daily.map((d) => d.total));
  const totalScans = data?.total_scans ?? 0;
  const totalPass = data?.compliant_count ?? 0;
  const totalFail = data?.non_compliant_count ?? 0;
  const complianceRate = Math.round(data?.compliance_rate_pct ?? 0);

  return (
    <div className="flex flex-col h-full w-full overflow-x-hidden" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      <AppHeader
        title="Analytics"
        subtitle={user.zone || user.role}
        syncing={syncing && !loading}
        rightSlot={
          <div
            className="flex gap-1 p-1 rounded-[var(--radius-sm)]"
            role="group"
            aria-label="Analytics time range"
            style={{ background: "var(--iris-seg-track)", border: "1px solid var(--iris-seg-border)" }}
          >
            {(["7d", "30d", "90d"] as Period[]).map((p) => {
              const active = period === p;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPeriod(p)}
                  className="min-h-[30px] px-2.5 py-1 rounded-[var(--radius-xs)] t-caption cursor-pointer iris-press tabular-nums"
                  style={{
                    background: active ? "var(--iris-seg-active)" : "transparent",
                    color: active ? "var(--iris-seg-ink)" : "var(--iris-seg-ink-muted)",
                    boxShadow: active ? "var(--iris-seg-shadow)" : "none",
                  }}
                >
                  {p}
                </button>
              );
            })}
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto overflow-x-hidden w-full min-w-0 px-5 pt-4 pb-28 flex flex-col gap-4">
        {error && (
          <Banner tone="fail" onDismiss={() => setError(null)}>
            {error}
          </Banner>
        )}

        {loading && !data ? (
          <>
            <SkeletonKpiGrid />
            <SkeletonBlock className="h-40 rounded-[var(--radius-md)]" />
            <SkeletonBlock className="h-32 rounded-[var(--radius-md)]" />
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 shrink-0">
              <KpiCard label="Total Scans" value={String(totalScans)} sub={`Last ${period}`} color="var(--iris-ink-strong)" delay={0} />
              <KpiCard label="Compliance Rate" value={`${complianceRate}%`} sub={`${totalPass} compliant`} color="var(--iris-pass-fg)" delay={35} />
              <KpiCard label="Violations" value={String(totalFail)} sub={`${data?.review_required_count ?? 0} in review`} color="var(--iris-fail-fg)" delay={70} />
              <KpiCard label="Avg Score" value={`${Math.round(data?.avg_score_pct ?? 0)}%`} sub="Of scored scans" color="var(--iris-warn-fg)" delay={105} />
            </div>

            {/* Bar chart */}
            <Card overflowHidden className="anim-fade-up" style={{ animationDelay: "120ms" }}>
              <div className="flex items-center justify-between gap-2 mb-4 min-w-0">
                <h3 className="t-headline truncate" style={{ color: "var(--iris-ink-strong)" }}>
                  Daily Scan Activity
                </h3>
                <div className="flex items-center gap-2 text-[11px] font-medium flex-shrink-0" style={{ color: "var(--iris-ink-muted)" }}>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-sm inline-block" style={{ background: "var(--iris-pass)" }} aria-hidden="true" /> Pass
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-sm inline-block" style={{ background: "var(--iris-warn)" }} aria-hidden="true" /> Review
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-sm inline-block" style={{ background: "var(--iris-fail)" }} aria-hidden="true" /> Fail
                  </span>
                </div>
              </div>
              <div
                ref={chartScrollRef}
                className={period === "7d" ? "w-full min-w-0 overflow-hidden" : "w-full min-w-0 overflow-x-auto"}
                style={{ scrollbarWidth: "none" }}
              >
                <div
                  className={
                    period === "7d"
                      ? "flex items-end gap-2 w-full min-w-0"
                      : "flex items-end gap-2 min-w-max"
                  }
                  style={{ height: 104 }}
                >
                  {daily.map((d, i) => {
                    const isToday = i === daily.length - 1;
                    const reviewCount = Math.max(0, d.total - d.pass_count - d.fail_count);
                    const passH = (d.pass_count / maxTotal) * 84;
                    const reviewH = (reviewCount / maxTotal) * 84;
                    const failH = (d.fail_count / maxTotal) * 84;
                    const totalH = passH + reviewH + failH;
                    const isCompact = period === "7d";
                    return (
                      <div
                        key={d.date}
                        className={
                          isCompact
                            ? "flex-1 min-w-0 flex flex-col items-center gap-1"
                            : "w-9 flex-shrink-0 flex flex-col items-center gap-1"
                        }
                      >
                        <div className="flex flex-col justify-end w-full" style={{ height: 84 }}>
                          {totalH > 0 ? (
                            <div
                              className="flex flex-col w-full rounded-t-[var(--radius-xs)] overflow-hidden anim-bar-grow"
                              style={{ height: Math.max(4, totalH), animationDelay: `${i * 25}ms` }}
                            >
                              {failH > 0 && <div style={{ height: failH, background: "var(--iris-fail)", width: "100%" }} />}
                              {reviewH > 0 && <div style={{ height: reviewH, background: "var(--iris-warn)", width: "100%" }} />}
                              {passH > 0 && <div style={{ height: passH, background: "var(--iris-pass)", width: "100%" }} />}
                            </div>
                          ) : (
                            <div className="w-full rounded-t-sm" style={{ height: 3, background: "var(--iris-track)" }} />
                          )}
                        </div>
                        <span
                          className="w-full text-center truncate tabular-nums whitespace-nowrap"
                          style={{
                            color: isToday ? "var(--iris-ink-strong)" : "var(--iris-ink-subtle)",
                            fontWeight: isToday ? 600 : 500,
                            fontSize: 10,
                          }}
                        >
                          {d.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>

            {/* Category compliance */}
            <Card className="anim-fade-up" style={{ animationDelay: "150ms" }}>
              <h3 className="t-headline mb-3" style={{ color: "var(--iris-ink-strong)" }}>
                Compliance by Category
              </h3>
              {data?.by_category.length === 0 ? (
                <p className="t-caption" style={{ color: "var(--iris-ink-subtle)" }}>
                  No categorized inspections in this period.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {data?.by_category.map((cat, idx) => {
                    const color = CAT_COLORS[idx % CAT_COLORS.length];
                    return (
                      <div key={cat.category_id}>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }} aria-hidden="true" />
                            <span className="t-caption font-semibold truncate" style={{ color: "var(--iris-ink-strong)" }}>
                              {cat.category_name}
                            </span>
                            <span className="t-caption tabular-nums" style={{ color: "var(--iris-ink-subtle)" }}>
                              ({cat.count})
                            </span>
                          </div>
                          <span className="t-caption font-semibold tabular-nums font-mono" style={{ color }}>
                            {Math.round(cat.compliance_pct)}%
                          </span>
                        </div>
                        <div className="h-2 rounded-[var(--radius-pill)] overflow-hidden" style={{ background: "var(--iris-track)" }}>
                          <div
                            className="h-full rounded-[var(--radius-pill)]"
                            style={{
                              width: `${cat.compliance_pct}%`,
                              background: color,
                              transition: "width var(--dur-slow) var(--ease-standard)",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Donut summary */}
            <Card className="flex items-center gap-5 anim-fade-up" style={{ animationDelay: "180ms" }}>
              <div className="flex-shrink-0 relative" style={{ width: 88, height: 88 }}>
                <svg width="88" height="88" viewBox="0 0 88 88" aria-hidden="true">
                  <circle cx="44" cy="44" r="34" fill="none" stroke="var(--iris-track)" strokeWidth="13" />
                  {totalScans > 0 && (
                    <>
                      {complianceRate > 0 && (
                        <circle
                          cx="44"
                          cy="44"
                          r="34"
                          fill="none"
                          stroke="var(--iris-pass)"
                          strokeWidth="13"
                          strokeDasharray={`${2 * Math.PI * 34 * (complianceRate / 100)} ${2 * Math.PI * 34}`}
                          strokeDashoffset={2 * Math.PI * 34 * 0.25}
                          strokeLinecap="round"
                          style={{ transition: "stroke-dasharray var(--dur-slow) var(--ease-standard)" }}
                        />
                      )}
                      {totalFail > 0 && (
                        <circle
                          cx="44"
                          cy="44"
                          r="34"
                          fill="none"
                          stroke="var(--iris-fail)"
                          strokeWidth="13"
                          strokeDasharray={`${2 * Math.PI * 34 * (totalFail / totalScans)} ${2 * Math.PI * 34}`}
                          strokeDashoffset={2 * Math.PI * 34 * (0.25 - complianceRate / 100)}
                          strokeLinecap="round"
                          opacity="0.85"
                          style={{ transition: "stroke-dasharray var(--dur-slow) var(--ease-standard)" }}
                        />
                      )}
                    </>
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="t-title tabular-nums" style={{ color: "var(--iris-ink-strong)", lineHeight: 1 }}>
                    {complianceRate}%
                  </span>
                  <span className="text-[10px]" style={{ color: "var(--iris-ink-subtle)" }}>
                    overall
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                <h3 className="t-headline" style={{ color: "var(--iris-ink-strong)" }}>
                  Period Summary
                </h3>
                <div className="flex justify-between t-caption tabular-nums">
                  <span style={{ color: "var(--iris-ink-muted)" }}>Compliant</span>
                  <span className="font-semibold" style={{ color: "var(--iris-pass-fg)" }}>{totalPass}</span>
                </div>
                <div className="flex justify-between t-caption tabular-nums">
                  <span style={{ color: "var(--iris-ink-muted)" }}>Violations</span>
                  <span className="font-semibold" style={{ color: "var(--iris-fail-fg)" }}>{totalFail}</span>
                </div>
                <div className="flex justify-between t-caption tabular-nums">
                  <span style={{ color: "var(--iris-ink-subtle)" }}>Total</span>
                  <span className="font-semibold" style={{ color: "var(--iris-ink-strong)" }}>{totalScans}</span>
                </div>
              </div>
            </Card>

            {/* Top violations */}
            <Card className="anim-fade-up" style={{ animationDelay: "210ms" }}>
              <h3 className="t-headline mb-3" style={{ color: "var(--iris-ink-strong)" }}>
                Top Violation Flags
              </h3>
              {data?.top_violations.length === 0 ? (
                <p className="t-caption" style={{ color: "var(--iris-ink-subtle)" }}>
                  No violations recorded in this period.
                </p>
              ) : (
                data?.top_violations.map((v, i) => (
                  <div
                    key={`${v.violation_flag}-${i}`}
                    className="flex items-center gap-3 py-2.5"
                    style={{
                      borderBottom: i < (data?.top_violations.length || 0) - 1 ? "1px solid var(--iris-divider)" : "none",
                    }}
                  >
                    <div
                      className="w-6 h-6 rounded-[var(--radius-pill)] flex items-center justify-center font-semibold t-caption flex-shrink-0 tabular-nums"
                      style={{
                        background: i === 0 ? "var(--iris-fail-soft)" : "var(--iris-surface-input)",
                        color: i === 0 ? "var(--iris-fail-fg)" : "var(--iris-ink-muted)",
                      }}
                    >
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="t-caption font-semibold truncate font-mono" style={{ color: "var(--iris-ink-strong)" }}>
                        {v.violation_flag}
                      </p>
                      <p className="text-[11px]" style={{ color: "var(--iris-ink-subtle)" }}>
                        Field: {v.field_name}
                      </p>
                    </div>
                    <span className="t-caption font-bold tabular-nums font-mono" style={{ color: "var(--iris-fail-fg)" }}>
                      {v.count}
                    </span>
                  </div>
                ))
              )}
            </Card>

            {totalScans === 0 && !error ? (
              <EmptyState
                title="No activity in this range"
                description="Capture label scans to populate zone analytics."
              />
            ) : (
              <Button variant="secondary" fullWidth size="md" onClick={handleExport}>
                Export Analytics JSON
              </Button>
            )}
          </>
        )}
      </div>

      <BottomNav active={activeTab} onNav={onNav} />
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  color,
  delay,
}: {
  label: string;
  value: string;
  sub: string;
  color: string;
  delay: number;
}) {
  return (
    <Card className="flex flex-col gap-1 anim-fade-up" style={{ padding: "14px", animationDelay: `${delay}ms` }}>
      <p className="text-xl font-bold tabular-nums font-mono" style={{ color, lineHeight: 1.05 }}>
        {value}
      </p>
      <p className="t-caption font-medium" style={{ color: "var(--iris-ink-body)" }}>
        {label}
      </p>
      <p className="text-[11px]" style={{ color: "var(--iris-ink-muted)" }}>
        {sub}
      </p>
    </Card>
  );
}
