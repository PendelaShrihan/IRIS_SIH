import { useCallback, useEffect, useRef, useState } from "react";
import {
  api,
  type CategoryOut,
  type FindingOut,
  type InspectionDetailOut,
  type InspectionResultsOut,
  type ReportOut,
  type ReviewRequest,
  type UserOut,
} from "@/lib/api";
import { formatShortDate, formatShortTime, getInitials } from "@/types/navigation";
import ReportModal from "@/components/ReportModal";
import StatusBar from "@/components/StatusBar";

interface Props {
  token: string;
  user: UserOut;
  inspectionId: string;
  onBack: () => void;
}

export default function ResultScreen({ token, user, inspectionId, onBack }: Props) {
  const [detail, setDetail] = useState<InspectionDetailOut | null>(null);
  const [results, setResults] = useState<InspectionResultsOut | null>(null);
  const [categories, setCategories] = useState<CategoryOut[]>([]);
  const [reports, setReports] = useState<ReportOut[]>([]);
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [notes, setNotes] = useState("");
  const [selectedCat, setSelectedCat] = useState("");
  const [activeReport, setActiveReport] = useState<ReportOut | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editingFields, setEditingFields] = useState(false);
  const [fieldDraft, setFieldDraft] = useState<Record<string, string>>({});
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [d, r, cats, reps] = await Promise.all([
        api.getInspection(token, inspectionId),
        api.getResults(token, inspectionId),
        api.listCategories(token),
        api.getReports(token, inspectionId),
      ]);
      setDetail(d);
      setResults(r);
      setCategories(cats);
      setReports(reps);
      if (r.category_id) setSelectedCat(r.category_id);

      const evMap: Record<string, string> = {};
      r.evidences.forEach((ev) => {
        if (ev.resolved_value) {
          evMap[ev.field_name] = ev.unit && ev.unit !== "ISO_DATE" && ev.unit !== "INR" ? `${ev.resolved_value} ${ev.unit}` : ev.resolved_value;
        }
      });
      if (!evMap.generic_name && (r.product_name || d.product_name)) {
        evMap.generic_name = (r.product_name || d.product_name || "").trim();
      }
      if (!evMap.barcode && (r.barcode || d.barcode)) {
        evMap.barcode = (r.barcode || d.barcode || "").trim();
      }
      setFieldDraft(evMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inspection.");
    } finally {
      setLoading(false);
    }
  }, [token, inspectionId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    let revoked = false;
    let currentUrl: string | null = null;
    if (detail?.first_image_id) {
      api
        .fetchImageBlobUrl(token, inspectionId, detail.first_image_id, "raw")
        .then((url) => {
          if (revoked) {
            URL.revokeObjectURL(url);
          } else {
            currentUrl = url;
            setThumbUrl(url);
          }
        })
        .catch(() => {
          /* ignore image load error */
        });
    }
    return () => {
      revoked = true;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, [token, inspectionId, detail?.first_image_id]);

  function notifyAndScrollTop(msg: string) {
    setNotice(msg);
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleRunPipeline() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.runOcr(token, inspectionId);
      await api.evaluateInspection(token, inspectionId, { async_mode: false });
      await loadAll();
      notifyAndScrollTop("OCR & LMPC rule evaluation refreshed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "OCR/Evaluation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReview(action: ReviewRequest["action"]) {
    if (action === "SELECT_CATEGORY" && !selectedCat) {
      setError("Please select a product category first.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const rev = await api.submitReview(token, inspectionId, {
        action,
        notes: notes.trim() || undefined,
        selected_category_id: action === "SELECT_CATEGORY" ? selectedCat : undefined,
      });
      setNotes("");
      await loadAll();
      const label = action.replace(/_/g, " ").toLowerCase();
      notifyAndScrollTop(
        rev.new_status === "REVIEW_REQUIRED"
          ? `Applied ${label}. Still REVIEW REQUIRED — complete missing fields below to run all 11 LMPC rules.`
          : `Updated: ${rev.new_status.replace(/_/g, " ")}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review submission failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveFields(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await api.patchFields(token, inspectionId, {
        generic_name: fieldDraft.generic_name?.trim() || undefined,
        product_name: fieldDraft.generic_name?.trim() || undefined,
        mrp: fieldDraft.mrp?.trim() || undefined,
        net_quantity: fieldDraft.net_quantity?.trim() || undefined,
        manufacture_date: fieldDraft.manufacture_date?.trim() || undefined,
        expiry_date: fieldDraft.expiry_date?.trim() || undefined,
        manufacturer: fieldDraft.manufacturer?.trim() || undefined,
        consumer_care: fieldDraft.consumer_care?.trim() || undefined,
        barcode: fieldDraft.barcode?.trim() || undefined,
        category_id: selectedCat || undefined,
      });
      setEditingFields(false);
      await loadAll();
      notifyAndScrollTop(`Fields saved & evaluated: ${updated.status.replace(/_/g, " ")} (${updated.pass_count}/${updated.findings.length} passed).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save fields.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateReport() {
    setBusy(true);
    setError(null);
    try {
      const rep = await api.generateReport(token, inspectionId);
      setActiveReport(rep);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate report.");
    } finally {
      setBusy(false);
    }
  }

  const findings = results?.findings || [];
  const evidences = results?.evidences || [];
  const passCount = results?.pass_count ?? findings.filter((f) => f.status === "PASS").length;
  const failCount = results?.fail_count ?? findings.filter((f) => f.status === "FAIL").length;
  const scorePct =
    results?.score_pct ?? (findings.length > 0 ? Math.round((passCount / findings.length) * 100) : 0);

  const status = results?.status || detail?.status || "PROCESSING";
  const isViolation = status === "NON_COMPLIANT";
  const isCompliant = status === "COMPLIANT";

  const missingFields = [
    { key: "mrp", label: "MRP" },
    { key: "net_quantity", label: "Net Quantity" },
    { key: "manufacturer", label: "Manufacturer" },
    { key: "manufacture_date", label: "Mfg Date" },
    { key: "consumer_care", label: "Customer Care" },
    { key: "generic_name", label: "Product / Generic Name" },
  ].filter((req) => {
    const ev = evidences.find((e) => e.field_name === req.key);
    return !ev || ev.resolution_status === "MISSING" || ev.resolution_status === "UNRESOLVED_AMBIGUITY" || !ev.resolved_value;
  });

  function openFieldEditor() {
    setEditingFields(true);
    setTimeout(() => {
      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  const heroGradient = isViolation
    ? "linear-gradient(135deg, #b91c1c 0%, #dc2626 100%)"
    : isCompliant
    ? "linear-gradient(135deg, #15803d 0%, #16a34a 100%)"
    : "linear-gradient(135deg, #b45309 0%, #d97706 100%)";

  return (
    <div className="flex flex-col h-full relative" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-3 iris-header">
        <button
          onClick={onBack}
          className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer iris-press"
          style={{ background: "var(--iris-surface)", border: "1.5px solid var(--iris-border-strong)" }}
          aria-label="Back to scanner"
        >
          <svg width="17" height="17" viewBox="0 0 18 18" fill="none">
            <path d="M11 5L7 9l4 4" stroke="var(--iris-ink-strong)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-bold font-display leading-tight" style={{ color: "var(--iris-ink-strong)" }}>
            Inspection Report
          </h2>
          <p className="text-[11px] font-mono truncate tabular-nums" style={{ color: "var(--iris-ink-muted)" }}>
            ID: {inspectionId.slice(0, 13)}
          </p>
        </div>
        {reports.length > 0 && (
          <button
            onClick={() => setActiveReport(reports[0])}
            className="px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer iris-press tabular-nums"
            style={{ background: "var(--iris-accent-soft)", color: "var(--iris-accent)" }}
          >
            Reports ({reports.length})
          </button>
        )}
      </div>

      {/* Body */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
        {loading ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl p-5 h-44 iris-skeleton" />
            <div className="rounded-2xl p-4 iris-card flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-xl iris-skeleton flex-shrink-0" />
              <div className="flex-1 flex flex-col gap-2">
                <div className="h-3.5 w-2/3 rounded iris-skeleton" />
                <div className="h-3 w-1/2 rounded iris-skeleton" />
              </div>
            </div>
            <div className="rounded-2xl p-4 iris-card h-36 iris-skeleton" />
          </div>
        ) : (
          <>
            {error && (
              <div
                className="rounded-xl px-3.5 py-2.5 text-xs font-medium anim-pop"
                style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}
              >
                {error}
              </div>
            )}

            {notice && (
              <div
                className="rounded-xl px-3.5 py-2.5 text-xs font-semibold anim-pop"
                style={{ background: "#f0f9fb", color: "#0f5f6e", border: "1px solid #bae6fd" }}
              >
                {notice}
              </div>
            )}

            {/* Status hero */}
            <div
              className="rounded-2xl p-5 flex flex-col items-center gap-3 anim-pop"
              style={{
                background: heroGradient,
                boxShadow: "0 16px 32px -12px rgba(10,61,71,0.35)",
              }}
            >
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-2xl"
                style={{ background: "rgba(255,255,255,0.18)", border: "1px solid rgba(255,255,255,0.3)" }}
              >
                {isViolation ? "!" : isCompliant ? "✓" : "?"}
              </div>
              <div className="text-center">
                <h3 className="text-xl font-bold text-white font-display tracking-tight">
                  {status.replace(/_/g, " ")}
                </h3>
                <p className="text-xs text-white/90 font-mono mt-0.5">
                  {results?.decision_reason || detail?.decision_reason || "Awaiting evaluation"}
                </p>
              </div>
              <div className="flex gap-2.5 w-full">
                <div className="flex-1 rounded-xl py-2 text-center" style={{ background: "rgba(255,255,255,0.16)" }}>
                  <div className="text-lg font-bold text-white tabular-nums font-display">{passCount}</div>
                  <div className="text-[11px] text-white/80">Passed</div>
                </div>
                <div className="flex-1 rounded-xl py-2 text-center" style={{ background: "rgba(255,255,255,0.16)" }}>
                  <div className="text-lg font-bold text-white tabular-nums font-display">{failCount}</div>
                  <div className="text-[11px] text-white/80">Failed</div>
                </div>
                <div className="flex-1 rounded-xl py-2 text-center" style={{ background: "rgba(255,255,255,0.16)" }}>
                  <div className="text-lg font-bold text-white tabular-nums font-display">{scorePct}%</div>
                  <div className="text-[11px] text-white/80">Score</div>
                </div>
              </div>
            </div>

            {status === "REVIEW_REQUIRED" && missingFields.length > 0 && (
              <div
                className="rounded-2xl p-4 flex flex-col gap-2.5 anim-fade-up"
                style={{ background: "#fffbeb", border: "1.5px solid #fcd34d" }}
              >
                <p className="text-xs font-bold uppercase tracking-[0.06em]" style={{ color: "#b45309" }}>
                  Missing Declarations ({missingFields.length}) Blocking Rules
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {missingFields.map((mf) => (
                    <span
                      key={mf.key}
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                      style={{ background: "#fef3c7", color: "#92400e", border: "1px solid #f59e0b" }}
                    >
                      Missing: {mf.label}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={openFieldEditor}
                  className="w-full py-2.5 rounded-xl text-xs font-bold text-white cursor-pointer iris-press font-display"
                  style={{
                    background: "linear-gradient(135deg,#b45309,#d97706)",
                    boxShadow: "0 6px 14px -6px rgba(180,83,9,0.5)",
                  }}
                >
                  Fill Missing Fields &amp; Evaluate (11 Rules)
                </button>
              </div>
            )}

            {/* Product overview card */}
            <div className="rounded-2xl p-4 flex items-center gap-3.5 iris-card anim-fade-up" style={{ animationDelay: "40ms" }}>
              <div
                className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center border border-slate-200"
                style={{ background: "#eef2f6" }}
              >
                {thumbUrl ? (
                  <img src={thumbUrl} alt="Inspection frame" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[11px] font-bold font-mono" style={{ color: "#64748b" }}>
                    {detail?.source || "SCAN"}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider mb-0.5 tabular-nums" style={{ color: "var(--iris-ink-subtle)" }}>
                  {detail?.source || "SCAN"} · {detail?.image_count || 0} frames
                </p>
                <h4 className="font-bold text-sm truncate font-display" style={{ color: "var(--iris-ink-strong)" }}>
                  {results?.product_name || detail?.product_name || "Packaged Commodity"}
                </h4>
                <p className="text-xs truncate font-mono mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
                  {results?.barcode || detail?.barcode || "No barcode detected"}
                </p>
                <div className="flex items-center gap-2 mt-1.5">
                  <div
                    className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                    style={{ background: "var(--iris-accent-soft)", color: "var(--iris-accent)" }}
                  >
                    {results?.category_id || "Uncategorized"}
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-0.5 flex-shrink-0 tabular-nums">
                <p className="text-[11px] font-medium" style={{ color: "var(--iris-ink-muted)" }}>
                  {formatShortDate(detail?.created_at)}
                </p>
                <p className="text-[11px]" style={{ color: "var(--iris-ink-subtle)" }}>
                  {formatShortTime(detail?.created_at)}
                </p>
              </div>
            </div>

            {/* Location context */}
            {(results?.location || detail?.location) && (
              <div className="rounded-2xl px-4 py-3 flex items-center gap-3 iris-card anim-fade-up" style={{ animationDelay: "70ms" }}>
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: "var(--iris-accent-soft)" }}
                >
                  <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
                    <path
                      d="M9 16s5.5-4.8 5.5-9A5.5 5.5 0 103.5 7C3.5 11.2 9 16 9 16z"
                      stroke="var(--iris-accent)"
                      strokeWidth="1.4"
                    />
                    <circle cx="9" cy="7" r="2" stroke="var(--iris-accent)" strokeWidth="1.4" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate" style={{ color: "var(--iris-ink-strong)" }}>
                    {results?.location || detail?.location}
                  </p>
                  <p className="text-[11px]" style={{ color: "var(--iris-ink-subtle)" }}>
                    Inspection site
                  </p>
                </div>
              </div>
            )}

            {/* Image Quality summary */}
            {detail && detail.images.length > 0 && (
              <div className="anim-fade-up" style={{ animationDelay: "100ms" }}>
                <h3 className="text-xs font-bold uppercase tracking-[0.08em] mb-2 px-1" style={{ color: "var(--iris-ink-muted)" }}>
                  Frame Quality Gate ({detail.images.length})
                </h3>
                <div className="rounded-2xl overflow-hidden iris-card">
                  {detail.images.map((img, i) => (
                    <div
                      key={img.id}
                      className="flex items-center justify-between px-4 py-2.5 text-xs tabular-nums"
                      style={{ borderBottom: i < detail.images.length - 1 ? "1px solid var(--iris-divider)" : "none" }}
                    >
                      <span className="font-semibold" style={{ color: "var(--iris-ink-strong)" }}>
                        Frame #{img.frame_index}{" "}
                        <span className="font-mono font-normal text-slate-400">
                          ({img.width || "?"}×{img.height || "?"})
                        </span>
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-full text-[11px] font-bold"
                        style={{
                          background: img.quality_status === "PASS" ? "#dcfce7" : "#fee2e2",
                          color: img.quality_status === "PASS" ? "#15803d" : "#dc2626",
                        }}
                      >
                        {img.quality_metrics?.failed_metric || img.quality_status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Rule Findings */}
            {findings.length > 0 && (
              <div className="anim-fade-up" style={{ animationDelay: "130ms" }}>
                <h3 className="text-xs font-bold uppercase tracking-[0.08em] mb-2 px-1" style={{ color: "#64748b" }}>
                  Statutory Rule Verification ({findings.length})
                </h3>
                <div className="rounded-2xl overflow-hidden iris-card">
                  {findings.map((finding, i) => (
                    <FindingRow key={finding.id} finding={finding} isLast={i === findings.length - 1} />
                  ))}
                </div>
              </div>
            )}

            {/* Fused Evidence + Inline Field Editor */}
            <div ref={editorRef} className="anim-fade-up" style={{ animationDelay: "160ms" }}>
              <div className="flex items-center justify-between mb-2 px-1">
                <h3 className="text-xs font-bold uppercase tracking-[0.08em]" style={{ color: "#64748b" }}>
                  Fused Evidence Fields ({evidences.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingFields((v) => !v)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer iris-press"
                  style={{
                    background: editingFields ? "#0f5f6e" : "rgba(15,95,110,0.1)",
                    color: editingFields ? "#fff" : "#0f5f6e",
                  }}
                >
                  {editingFields ? "Close Editor" : "Edit / Fill Fields"}
                </button>
              </div>

              {editingFields ? (
                <form onSubmit={handleSaveFields} className="rounded-2xl p-4 iris-card flex flex-col gap-3 anim-pop">
                  <p className="text-xs leading-relaxed" style={{ color: "var(--iris-ink-muted)" }}>
                    Fill missing declarations or fix misread OCR text, then re-evaluate all 11 LMPC rules:
                  </p>
                  {[
                    { key: "generic_name", label: "Product / Generic Name", placeholder: "e.g. Creamy Peanut Butter" },
                    { key: "mrp", label: "MRP (₹)", placeholder: "e.g. 110.00" },
                    { key: "net_quantity", label: "Net Quantity", placeholder: "e.g. 300 g or 500 ml" },
                    { key: "manufacture_date", label: "Mfg / Packed Date", placeholder: "e.g. 19/SEP/26 or 09/2026" },
                    { key: "expiry_date", label: "Expiry / Best Before", placeholder: "e.g. 19/SEP/27 or 09/2027" },
                    { key: "manufacturer", label: "Manufacturer / Marketer", placeholder: "Name & address with PIN" },
                    { key: "consumer_care", label: "Customer Care", placeholder: "Helpline or email" },
                    { key: "barcode", label: "Barcode / EAN", placeholder: "e.g. 89012621010504" },
                  ].map((f) => (
                    <div key={f.key} className="flex flex-col gap-1">
                      <label className="text-[10.5px] font-bold uppercase tracking-wider" style={{ color: "var(--iris-ink-muted)" }}>
                        {f.label}
                      </label>
                      <input
                        type="text"
                        placeholder={f.placeholder}
                        value={fieldDraft[f.key] || ""}
                        onChange={(e) => setFieldDraft((prev) => ({ ...prev, [f.key]: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl text-xs outline-none iris-input-shell"
                        style={{ background: "var(--iris-surface-input)", border: "1.5px solid var(--iris-border)", color: "var(--iris-ink)" }}
                      />
                    </div>
                  ))}
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl font-bold text-xs text-white cursor-pointer iris-press font-display mt-1"
                    style={{
                      background: "linear-gradient(135deg,#0f5f6e,#1a7f92)",
                      boxShadow: "0 8px 18px -6px rgba(15,95,110,0.45)",
                    }}
                  >
                    {busy ? "Evaluating…" : "Save Fields & Re-Evaluate Rules"}
                  </button>
                </form>
              ) : evidences.length > 0 ? (
                <div className="rounded-2xl overflow-hidden iris-card">
                  {evidences.map((ev, i) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between px-4 py-3 gap-2.5"
                      style={{ borderBottom: i < evidences.length - 1 ? "1px solid var(--iris-divider)" : "none" }}
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--iris-ink-muted)" }}>
                          {ev.field_name.replace(/_/g, " ")}
                        </p>
                        <p className="text-sm font-medium truncate tabular-nums mt-0.5" style={{ color: "var(--iris-ink-strong)" }}>
                          {ev.resolved_value ? `${ev.resolved_value}${ev.unit ? ` ${ev.unit}` : ""}` : "Missing"}
                        </p>
                      </div>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10.5px] font-bold flex-shrink-0 font-mono"
                        style={{
                          background:
                            ev.resolution_status === "CONSENSUS_MATCH"
                              ? "#dcfce7"
                              : ev.resolution_status === "UNRESOLVED_AMBIGUITY"
                              ? "#fef3c7"
                              : "#fee2e2",
                          color:
                            ev.resolution_status === "CONSENSUS_MATCH"
                              ? "#15803d"
                              : ev.resolution_status === "UNRESOLVED_AMBIGUITY"
                              ? "#b45309"
                              : "#dc2626",
                        }}
                      >
                        {ev.resolution_status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl p-4 iris-card text-xs" style={{ color: "#64748b" }}>
                  No fields extracted yet. Tap <strong>Edit / Fill Fields</strong> above to enter declarations manually.
                </div>
              )}
            </div>

            {/* Re-run OCR & Evaluate */}
            {detail && detail.images.some((i) => i.quality_status === "PASS") && (
              <button
                onClick={handleRunPipeline}
                disabled={busy}
                className="w-full rounded-xl py-2.5 text-xs font-bold cursor-pointer iris-press"
                style={{
                  background: "rgba(15,95,110,0.09)",
                  color: "#0f5f6e",
                  border: "1px solid rgba(15,95,110,0.18)",
                }}
              >
                {busy ? "Running pipeline…" : "Re-run OCR & Rule Evaluation"}
              </button>
            )}

            {/* Officer Review & Category Assignment */}
            <div className="rounded-2xl p-4 flex flex-col gap-3 iris-card anim-fade-up" style={{ animationDelay: "190ms" }}>
              <div className="flex items-center justify-between">
                <h4 className="text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: "#64748b" }}>
                  Officer Review &amp; Override
                </h4>
                <button
                  type="button"
                  onClick={openFieldEditor}
                  className="text-[11px] font-bold px-2 py-0.5 rounded-lg cursor-pointer iris-press"
                  style={{ background: "rgba(15,95,110,0.09)", color: "#0f5f6e" }}
                >
                  Edit / Fill Fields
                </button>
              </div>
              <textarea
                placeholder="Add field observations or review notes…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full text-sm outline-none resize-none p-3 rounded-xl iris-input-shell"
                style={{ color: "var(--iris-ink)", background: "var(--iris-surface-input)", border: "1.5px solid var(--iris-border)" }}
              />

              <div className="flex gap-2">
                <select
                  value={selectedCat}
                  onChange={(e) => setSelectedCat(e.target.value)}
                  className="flex-1 text-xs p-2.5 rounded-xl outline-none iris-input-shell"
                  style={{ background: "var(--iris-surface-input)", border: "1.5px solid var(--iris-border)", color: "var(--iris-ink-strong)" }}
                >
                  <option value="">Assign category…</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => handleReview("SELECT_CATEGORY")}
                  disabled={busy || !selectedCat}
                  className="px-3.5 rounded-xl text-xs font-bold cursor-pointer iris-press"
                  style={{ background: "#0f5f6e", color: "#fff", opacity: !selectedCat ? 0.45 : 1 }}
                >
                  Apply & Eval
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleReview("ACCEPT")}
                  disabled={busy}
                  className="py-2 rounded-xl text-xs font-bold cursor-pointer iris-press"
                  style={{ background: "rgba(15,95,110,0.09)", color: "#0f5f6e" }}
                >
                  Accept Verdict
                </button>
                <button
                  onClick={() => handleReview("OVERRIDE_COMPLIANT")}
                  disabled={busy}
                  className="py-2 rounded-xl text-xs font-bold cursor-pointer iris-press"
                  style={{ background: "#dcfce7", color: "#15803d" }}
                >
                  Override Compliant
                </button>
                <button
                  onClick={() => handleReview("OVERRIDE_NON_COMPLIANT")}
                  disabled={busy}
                  className="py-2 rounded-xl text-xs font-bold cursor-pointer iris-press"
                  style={{ background: "#fee2e2", color: "#dc2626" }}
                >
                  Override Violation
                </button>
                <button
                  onClick={() => handleReview("REQUEST_REINSPECTION")}
                  disabled={busy}
                  className="py-2 rounded-xl text-xs font-bold cursor-pointer iris-press"
                  style={{ background: "#fef3c7", color: "#b45309" }}
                >
                  Re-inspect
                </button>
              </div>

              <div className="flex items-center gap-2 pt-2.5" style={{ borderTop: "1px solid #f1f5f9" }}>
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs font-display"
                  style={{ background: "linear-gradient(135deg, #0f5f6e, #1a7f92)", color: "#fff" }}
                >
                  {getInitials(user.full_name)}
                </div>
                <span className="text-xs truncate" style={{ color: "#64748b" }}>
                  {user.full_name} · {user.role}
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bottom CTAs */}
      <div
        className="px-5 py-3 flex gap-3 flex-shrink-0 iris-header"
        style={{ borderTop: "1px solid var(--iris-border)", borderBottom: "none" }}
      >
        <button
          onClick={handleGenerateReport}
          disabled={busy || loading}
          className="flex-1 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer iris-press font-display"
          style={{
            height: 46,
            background: "linear-gradient(135deg, #0f5f6e, #1a7f92)",
            color: "#fff",
            boxShadow: "0 8px 18px -6px rgba(15,95,110,0.45)",
          }}
        >
          Generate Report
        </button>
        <button
          onClick={() => handleReview("REQUEST_REINSPECTION")}
          disabled={busy || loading}
          className="flex-1 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer iris-press font-display"
          style={{
            height: 46,
            background: "var(--iris-surface)",
            color: "#dc2626",
            border: "1.5px solid #fecaca",
          }}
        >
          Flag for Review
        </button>
      </div>

      {activeReport && results && (
        <ReportModal
          report={activeReport}
          results={results}
          user={user}
          onClose={() => setActiveReport(null)}
        />
      )}
    </div>
  );
}

function FindingRow({ finding, isLast }: { finding: FindingOut; isLast: boolean }) {
  const [expanded, setExpanded] = useState(false);

  const cfg =
    finding.status === "PASS"
      ? { bg: "#dcfce7", color: "#15803d" }
      : finding.status === "FAIL"
      ? { bg: "#fee2e2", color: "#dc2626" }
      : { bg: "#fef3c7", color: "#b45309" };

  return (
    <button
      onClick={() => setExpanded((e) => !e)}
      className="w-full text-left cursor-pointer hover:bg-slate-50/70 transition-colors"
      style={{ borderBottom: isLast ? "none" : "1px solid #f1f5f9" }}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold font-mono" style={{ color: "#64748b" }}>
            {finding.rule_code} · {finding.field_name}
          </p>
          <p
            className="text-xs font-medium mt-0.5 leading-snug"
            style={{ color: finding.status === "FAIL" ? "#dc2626" : "#0a3d47" }}
          >
            {finding.message}
          </p>
        </div>
        <div className="px-2 py-0.5 rounded-full text-[11px] font-bold flex-shrink-0" style={{ background: cfg.bg, color: cfg.color }}>
          {finding.status}
        </div>
      </div>
      {expanded && (
        <div className="px-4 pb-3 text-xs font-mono anim-fade-up" style={{ background: "#f8fafc", color: "#64748b" }}>
          <span className="font-semibold text-slate-700">Primitive:</span> {finding.primitive}
          {finding.violation_flag && (
            <>
              {" · "}
              <span className="font-semibold text-slate-700">Flag:</span> {finding.violation_flag}
            </>
          )}
        </div>
      )}
    </button>
  );
}
