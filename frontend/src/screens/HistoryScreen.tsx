"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type InspectionSummaryOut } from "@/lib/api";
import { getCached, setCached } from "@/lib/cache";
import { formatShortDate, formatShortTime, type NavTab } from "@/types/navigation";
import {
  AppHeader,
  Badge,
  Banner,
  Card,
  EmptyState,
  FilterChips,
  IconButton,
  SearchBar,
  SectionLabel,
  SkeletonListCard,
  type SemanticTone,
} from "@/components/ds";
import BottomNav from "@/components/BottomNav";
import StatusBar from "@/components/StatusBar";

interface Props {
  token: string;
  onNav: (tab: NavTab) => void;
  activeTab: NavTab;
  onOpen: (inspectionId: string) => void;
}

type Filter = "all" | "COMPLIANT" | "NON_COMPLIANT" | "REVIEW_REQUIRED";

const CATEGORY_LABELS: Record<string, string> = {
  FOOD_BEVERAGE_PACKAGED: "Packaged Food & Beverage",
  COSMETICS: "Cosmetics & Personal Care",
  ELECTRONICS: "Electronics & Appliances",
  GENERAL_PREPACKAGED: "General Pre-Packaged Goods",
};

function formatCategory(code: string | null, categoryMap: Record<string, string>): string {
  if (!code) return "Uncategorized";
  if (categoryMap[code]) return categoryMap[code];
  if (CATEGORY_LABELS[code]) return CATEGORY_LABELS[code];
  return code
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function formatProductName(name: string | null, id: string): string {
  const raw = (name || "").trim();
  if (!raw) return `Inspection ${id.slice(0, 8)}`;
  return raw
    .split(/\s+/)
    .map((word) => {
      if (word.length <= 3 && word === word.toUpperCase() && /^[A-Z0-9]+$/.test(word)) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

function shortLocation(location: string | null): string {
  const raw = (location || "").trim();
  if (!raw) return "Field Inspection";
  return raw.split(",")[0].trim() || raw;
}

function InspectionThumb({
  token,
  inspectionId,
  imageId,
  source,
  alt,
}: {
  token: string;
  inspectionId: string;
  imageId: string | null;
  source: string;
  alt: string;
}) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!imageId) {
      setUrl(null);
      return;
    }
    let cancelled = false;
    let objectUrl: string | null = null;
    api
      .fetchImageBlobUrl(token, inspectionId, imageId, "raw")
      .then((loaded) => {
        if (cancelled) {
          URL.revokeObjectURL(loaded);
        } else {
          objectUrl = loaded;
          setUrl(loaded);
        }
      })
      .catch(() => {
        if (!cancelled) setUrl(null);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token, inspectionId, imageId]);

  return (
    <div
      className="w-11 h-11 rounded-[var(--radius-sm)] overflow-hidden flex items-center justify-center flex-shrink-0"
      style={{
        background: "var(--iris-surface-input)",
        border: "1px solid var(--iris-border)",
        color: "var(--iris-ink-muted)",
      }}
    >
      {url ? (
        <img src={url} alt={alt} className="w-full h-full object-cover" />
      ) : source === "MANUAL" ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M5.5 7h1.2l1-1.6A1.5 1.5 0 019 4.7h6a1.5 1.5 0 011.3.7L17.3 7h1.2A2.5 2.5 0 0121 9.5v8a2.5 2.5 0 01-2.5 2.5h-13A2.5 2.5 0 013 17.5v-8A2.5 2.5 0 015.5 7z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="13" r="3" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      )}
    </div>
  );
}

function statusBadge(status: string): { tone: SemanticTone; label: string } {
  if (status === "COMPLIANT") return { tone: "pass", label: "Compliant" };
  if (status === "NON_COMPLIANT") return { tone: "fail", label: "Violation" };
  return { tone: "warn", label: status.replace(/_/g, " ") };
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
  const cacheKey = `history:${filterCacheKey("all", "")}`;
  const [scans, setScans] = useState<InspectionSummaryOut[]>(
    () => getCached<InspectionSummaryOut[]>(cacheKey) || getCached<InspectionSummaryOut[]>("inspections:list") || []
  );
  const [categoryMap, setCategoryMap] = useState<Record<string, string>>(
    () => getCached<Record<string, string>>("categories:map") || {}
  );
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(() => scans.length === 0);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listCategories(token)
      .then((cats) => {
        const next: Record<string, string> = {};
        cats.forEach((c) => {
          next[c.code] = c.name;
          next[c.id] = c.name;
        });
        setCategoryMap(next);
        setCached("categories:map", next);
      })
      .catch(() => {
        /* fallback to CATEGORY_LABELS */
      });
  }, [token]);

  const load = useCallback(
    async (manualRefresh = false) => {
      const key = `history:${filterCacheKey(filter, search)}`;
      const cached = !manualRefresh ? getCached<InspectionSummaryOut[]>(key) : undefined;
      if (cached) {
        setScans(cached);
        setLoading(false);
        setSyncing(true);
      } else if (scans.length === 0) {
        setLoading(true);
      } else {
        setSyncing(true);
      }
      setError(null);
      try {
        const rows = await api.listInspections(token, {
          status: filter === "all" ? undefined : filter,
          search: search.trim() || undefined,
        });
        setScans(rows);
        setCached(key, rows);
        if (filter === "all" && !search.trim()) setCached("inspections:list", rows);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load scan history.");
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [token, filter, search, scans.length]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      load();
    }, 120);
    return () => clearTimeout(t);
  }, [filter, search]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex flex-col h-full w-full" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      <AppHeader
        title="Scan History"
        subtitle={`${scans.length} inspection records`}
        syncing={syncing && !loading}
        rightSlot={
          <IconButton label="Refresh inspections" variant="subtle" onClick={() => load(true)}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className={syncing ? "animate-spin" : ""} aria-hidden="true">
              <path
                d="M13.5 8a5.5 5.5 0 11-1.6-3.9L13.5 5.5M13.5 2v3.5H10"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </IconButton>
        }
        bottomSlot={
          <div className="flex flex-col gap-2.5">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search product, barcode, or ID…"
              ariaLabel="Search inspection history"
            />
            <FilterChips
              value={filter}
              onChange={setFilter}
              options={[
                { id: "all", label: "All" },
                { id: "COMPLIANT", label: "Compliant" },
                { id: "NON_COMPLIANT", label: "Violation" },
                { id: "REVIEW_REQUIRED", label: "Review" },
              ]}
            />
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 pt-3 pb-28 flex flex-col gap-3">
        {error && (
          <Banner tone="fail" onDismiss={() => setError(null)}>
            {error}
          </Banner>
        )}

        {loading ? (
          <SkeletonListCard count={4} />
        ) : scans.length === 0 ? (
          <EmptyState
            title="No inspections found"
            description="Run a multi-frame scan or manual entry from the Scanner tab."
            actionLabel="Go to Scanner"
            onAction={() => onNav("scanner")}
          />
        ) : (
          scans.map((scan, i) => {
            const badge = statusBadge(scan.status);
            const lbl = dateLabel(scan.created_at);
            const isNewDate = i === 0 || dateLabel(scans[i - 1].created_at) !== lbl;
            const score = scan.score_pct ?? 0;

            return (
              <div key={scan.id} className="anim-fade-up shrink-0" style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}>
                {isNewDate && <SectionLabel className="mt-1">{lbl}</SectionLabel>}
                <Card interactive padded={false}>
                  <button
                    type="button"
                    onClick={() => onOpen(scan.id)}
                    className="w-full text-left p-4 flex flex-col gap-3 cursor-pointer"
                  >
                    <div className="flex items-start gap-3">
                      <InspectionThumb
                        token={token}
                        inspectionId={scan.id}
                        imageId={scan.first_image_id}
                        source={scan.source}
                        alt={formatProductName(scan.product_name, scan.id)}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="t-headline truncate" style={{ color: "var(--iris-ink-strong)" }}>
                          {formatProductName(scan.product_name, scan.id)}
                        </p>
                        <p className="t-caption truncate mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
                          {formatCategory(scan.category_id, categoryMap)}
                          {scan.barcode ? ` · ${scan.barcode}` : ""}
                        </p>
                        <div className="flex items-center gap-1 text-[11px] mt-1 tabular-nums min-w-0" style={{ color: "var(--iris-ink-subtle)" }}>
                          <span className="truncate">{shortLocation(scan.location)}</span>
                          <span className="flex-shrink-0">· {formatShortTime(scan.created_at)}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                        {scan.score_pct !== null && (
                          <span className="t-caption font-semibold tabular-nums font-mono" style={{ color: "var(--iris-ink-body)" }}>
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
                      <div className="h-1.5 rounded-[var(--radius-pill)] overflow-hidden" style={{ background: "var(--iris-track)" }}>
                        <div
                          className="h-full rounded-[var(--radius-pill)]"
                          style={{
                            width: `${score}%`,
                            background:
                              score >= 80
                                ? "var(--iris-pass)"
                                : score >= 60
                                ? "var(--iris-warn)"
                                : "var(--iris-fail)",
                            transition: "width var(--dur-slow) var(--ease-standard)",
                          }}
                        />
                      </div>
                    </div>
                  </button>
                </Card>
              </div>
            );
          })
        )}
      </div>

      <BottomNav active={activeTab} onNav={onNav} />
    </div>
  );
}

function filterCacheKey(filter: Filter, search: string): string {
  return `${filter}:${search.trim().toLowerCase()}`;
}
