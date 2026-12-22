"use client";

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
import { getCached, setCached } from "@/lib/cache";
import { triggerHaptic } from "@/utils/haptics";
import { formatShortDate, formatShortTime, getInitials } from "@/types/navigation";
import {
  AppHeader,
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  SectionLabel,
  Select,
  SkeletonBlock,
  SkeletonListCard,
  TextArea,
} from "@/components/ds";
import ReportModal from "@/components/ReportModal";
import StatusBar from "@/components/StatusBar";

interface Props {
  token: string;
  user: UserOut;
  inspectionId: string;
  onBack: () => void;
}

export default function ResultScreen({ token, user, inspectionId, onBack }: Props) {
  const detailKey = `inspection:${inspectionId}`;
  const resultsKey = `results:${inspectionId}`;

  const [detail, setDetail] = useState<InspectionDetailOut | null>(
    () => getCached<InspectionDetailOut>(detailKey) || null
  );
  const [results, setResults] = useState<InspectionResultsOut | null>(
    () => getCached<InspectionResultsOut>(resultsKey) || null
  );
  const [categories, setCategories] = useState<CategoryOut[]>(
    () => getCached<CategoryOut[]>("categories:list") || []
  );
  const [reports, setReports] = useState<ReportOut[]>([]);
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(() => !results);
  const [syncing, setSyncing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [notes, setNotes] = useState("");
  const [selectedCat, setSelectedCat] = useState(() => results?.category_id || "");
  const [activeReport, setActiveReport] = useState<ReportOut | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editingFields, setEditingFields] = useState(false);
  const [fieldDraft, setFieldDraft] = useState<Record<string, string>>({});
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);

  const hydrateDraft = useCallback((d: InspectionDetailOut, r: InspectionResultsOut) => {
    if (r.category_id) setSelectedCat(r.category_id);
    const evMap: Record<string, string> = {};
    r.evidences.forEach((ev) => {
      if (ev.resolved_value) {
        evMap[ev.field_name] =
          ev.unit && ev.unit !== "ISO_DATE" && ev.unit !== "INR"
            ? `${ev.resolved_value} ${ev.unit}`
            : ev.resolved_value;
      }
    });
    if (!evMap.generic_name && (r.product_name || d.product_name)) {
      evMap.generic_name = (r.product_name || d.product_name || "").trim();
    }
    if (!evMap.barcode && (r.barcode || d.barcode)) {
      evMap.barcode = (r.barcode || d.barcode || "").trim();
    }
    setFieldDraft(evMap);
  }, []);

  const loadAll = useCallback(async () => {
    if (!results) setLoading(true);
    else setSyncing(true);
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
      setCached(detailKey, d);
      setCached(resultsKey, r);
      setCached("categories:list", cats);
      hydrateDraft(d, r);
    } catch (err) {
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : "Failed to load inspection.");
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, [token, inspectionId, detailKey, resultsKey, results, hydrateDraft]);

  useEffect(() => {
    loadAll();
  }, [inspectionId]); // eslint-disable-line react-hooks/exhaustive-deps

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
    setSyncing(true);
    setError(null);
    setNotice(null);
    try {
      await api.runOcr(token, inspectionId);
      await api.evaluateInspection(token, inspectionId, { async_mode: false });
      await loadAll();
      triggerHaptic("success");
      notifyAndScrollTop("OCR & LMPC rule evaluation refreshed.");
    } catch (err) {
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : "OCR/Evaluation failed.");
    } finally {
      setBusy(false);
      setSyncing(false);
    }
  }

  async function handleReview(action: ReviewRequest["action"]) {
    if (action === "SELECT_CATEGORY" && !selectedCat) {
      triggerHaptic("error");
      setError("Please select a product category first.");
      return;
    }

    const prevResults = results;
    const prevDetail = detail;
    const optimisticStatus =
      action === "OVERRIDE_COMPLIANT"
        ? "COMPLIANT"
        : action === "OVERRIDE_NON_COMPLIANT"
        ? "NON_COMPLIANT"
        : action === "REQUEST_REINSPECTION"
        ? "REVIEW_REQUIRED"
        : results?.status;

    setBusy(true);
    setSyncing(true);
    setError(null);
    setNotice(null);

    if (optimisticStatus && results) {
      setResults({
        ...results,
        status: optimisticStatus,
        category_id: action === "SELECT_CATEGORY" ? selectedCat : results.category_id,
      });
    }

    try {
      const rev = await api.submitReview(token, inspectionId, {
        action,
        notes: notes.trim() || undefined,
        selected_category_id: action === "SELECT_CATEGORY" ? selectedCat : undefined,
      });
      setNotes("");
      await loadAll();
      triggerHaptic("success");
      const label = action.replace(/_/g, " ").toLowerCase();
      notifyAndScrollTop(
        rev.new_status === "REVIEW_REQUIRED"
          ? `Applied ${label}. Still REVIEW REQUIRED — complete missing fields below to run all 11 LMPC rules.`
          : `Updated: ${rev.new_status.replace(/_/g, " ")}.`
      );
    } catch (err) {
      setResults(prevResults);
      setDetail(prevDetail);
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : "Review submission failed. Changes reverted.");
    } finally {
      setBusy(false);
      setSyncing(false);
    }
  }

  async function handleSaveFields(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setSyncing(true);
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
      triggerHaptic("success");
      notifyAndScrollTop(
        `Fields saved & evaluated: ${updated.status.replace(/_/g, " ")} (${updated.pass_count}/${updated.findings.length} passed).`
      );
    } catch (err) {
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : "Failed to save fields.");
    } finally {
      setBusy(false);
      setSyncing(false);
    }
  }

  async function handleGenerateReport() {
    setBusy(true);
    setSyncing(true);
    setError(null);
    try {
      const rep = await api.generateReport(token, inspectionId);
      setActiveReport(rep);
      await loadAll();
      triggerHaptic("success");
    } catch (err) {
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : "Failed to generate report.");
    } finally {
      setBusy(false);
      setSyncing(false);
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

  const heroBg = isViolation
    ? "var(--iris-fail-solid)"
    : isCompliant
    ? "var(--iris-pass-solid)"
    : "var(--iris-warn-solid)";

  return (
    <div className="flex flex-col h-full w-full relative" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      <AppHeader
        title="Inspection Report"
        subtitle={`ID: ${inspectionId.slice(0, 13)}`}
        onBack={onBack}
        backLabel="Back to scanner"
        syncing={syncing && !loading}
        rightSlot={
          reports.length > 0 ? (
            <Button variant="secondary" size="sm" onClick={() => setActiveReport(reports[0])}>
              Reports ({reports.length})
            </Button>
          ) : undefined
        }
      />

      <div ref={scrollRef} className="flex-1 overflow-y-auto overflow-x-hidden px-5 py-4 flex flex-col gap-4">
        {loading ? (
          <>
            <SkeletonBlock className="h-44 rounded-[var(--radius-md)]" />
            <SkeletonListCard count={2} />
          </>
        ) : (
          <>
            {error && (
              <Banner tone="fail" onDismiss={() => setError(null)}>
                {error}
              </Banner>
            )}

            {notice && (
              <Banner tone="info" onDismiss={() => setNotice(null)}>
                {notice}
              </Banner>
            )}

            {/* Status hero */}
            <div
              className="rounded-[var(--radius-md)] p-5 flex flex-col items-center gap-3 anim-pop shrink-0"
              style={{ background: heroBg, color: "#ffffff" }}
            >
              <div
                className="w-12 h-12 rounded-[var(--radius-pill)] flex items-center justify-center font-bold text-xl"
                style={{ background: "rgba(255,255,255,0.18)", border: "1px solid rgba(255,255,255,0.28)" }}
                aria-hidden="true"
              >
                {isViolation ? "!" : isCompliant ? "✓" : "?"}
              </div>
              <div className="text-center">
                <h3 className="t-title text-white">{status.replace(/_/g, " ")}</h3>
                <p className="t-caption text-white/90 font-mono mt-0.5">
                  {results?.decision_reason || detail?.decision_reason || "Awaiting evaluation"}
                </p>
              </div>
              <div className="flex gap-2.5 w-full">
                {[
                  { label: "Passed", val: passCount },
                  { label: "Failed", val: failCount },
                  { label: "Score", val: `${scorePct}%` },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="flex-1 rounded-[var(--radius-sm)] py-2 text-center"
                    style={{ background: "rgba(0,0,0,0.18)" }}
                  >
                    <div className="t-title text-white tabular-nums">{m.val}</div>
                    <div className="text-[11px] text-white/85">{m.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {status === "REVIEW_REQUIRED" && missingFields.length > 0 && (
              <div
                className="rounded-[var(--radius-md)] p-4 flex flex-col gap-2.5 anim-fade-up shrink-0"
                style={{
                  background: "var(--iris-warn-soft)",
                  border: "1px solid var(--iris-warn-border)",
                }}
              >
                <p className="t-micro" style={{ color: "var(--iris-warn-fg)" }}>
                  Missing Declarations ({missingFields.length}) Blocking Rules
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {missingFields.map((mf) => (
                    <Badge key={mf.key} tone="warn">
                      Missing: {mf.label}
                    </Badge>
                  ))}
                </div>
                <Button variant="warning" fullWidth size="md" onClick={openFieldEditor}>
                  Fill Missing Fields &amp; Evaluate (11 Rules)
                </Button>
              </div>
            )}

            {/* Product overview card */}
            <Card className="flex items-center gap-3.5 anim-fade-up" style={{ animationDelay: "40ms" }}>
              <div
                className="w-16 h-16 rounded-[var(--radius-sm)] overflow-hidden flex-shrink-0 flex items-center justify-center"
                style={{ background: "var(--iris-surface-input)", border: "1px solid var(--iris-border)" }}
              >
                {thumbUrl ? (
                  <img src={thumbUrl} alt="Inspection frame" className="w-full h-full object-cover" />
                ) : (
                  <span className="t-caption font-semibold font-mono" style={{ color: "var(--iris-ink-muted)" }}>
                    {detail?.source || "SCAN"}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="t-micro tabular-nums mb-0.5" style={{ color: "var(--iris-ink-subtle)" }}>
                  {detail?.source || "SCAN"} · {detail?.image_count || 0} frames
                </p>
                <h4 className="t-headline truncate" style={{ color: "var(--iris-ink-strong)" }}>
                  {results?.product_name || detail?.product_name || "Packaged Commodity"}
                </h4>
                <p className="t-caption truncate font-mono mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
                  {results?.barcode || detail?.barcode || "No barcode detected"}
                </p>
                <div className="mt-1.5">
                  <Badge tone="neutral">{results?.category_id || "Uncategorized"}</Badge>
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
            </Card>

            {/* Location context */}
            {(results?.location || detail?.location) && (
              <Card className="flex items-center gap-3 anim-fade-up" style={{ padding: "12px 16px", animationDelay: "70ms" }}>
                <div
                  className="w-8 h-8 rounded-[var(--radius-xs)] flex items-center justify-center flex-shrink-0"
                  style={{ background: "var(--iris-brand-soft)", color: "var(--iris-brand)" }}
                >
                  <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                    <path d="M9 16s5.5-4.8 5.5-9A5.5 5.5 0 103.5 7C3.5 11.2 9 16 9 16z" stroke="currentColor" strokeWidth="1.4" />
                    <circle cx="9" cy="7" r="2" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="t-caption font-semibold truncate" style={{ color: "var(--iris-ink-strong)" }}>
                    {results?.location || detail?.location}
                  </p>
                  <p className="text-[11px]" style={{ color: "var(--iris-ink-subtle)" }}>
                    Inspection site
                  </p>
                </div>
              </Card>
            )}

            {/* Image Quality summary */}
            {detail && detail.images.length > 0 && (
              <div className="anim-fade-up shrink-0" style={{ animationDelay: "90ms" }}>
                <SectionLabel>Frame Quality Gate ({detail.images.length})</SectionLabel>
                <Card padded={false} overflowHidden>
                  {detail.images.map((img, i) => (
                    <div
                      key={img.id}
                      className="flex items-center justify-between px-4 py-2.5 t-caption tabular-nums"
                      style={{ borderBottom: i < detail.images.length - 1 ? "1px solid var(--iris-divider)" : "none" }}
                    >
                      <span className="font-semibold" style={{ color: "var(--iris-ink-strong)" }}>
                        Frame #{img.frame_index}{" "}
                        <span className="font-mono font-normal" style={{ color: "var(--iris-ink-subtle)" }}>
                          ({img.width || "?"}×{img.height || "?"})
                        </span>
                      </span>
                      <Badge tone={img.quality_status === "PASS" ? "pass" : "fail"}>
                        {img.quality_metrics?.failed_metric || img.quality_status}
                      </Badge>
                    </div>
                  ))}
                </Card>
              </div>
            )}

            {/* Rule Findings */}
            {findings.length > 0 && (
              <div className="anim-fade-up shrink-0" style={{ animationDelay: "120ms" }}>
                <SectionLabel>Statutory Rule Verification ({findings.length})</SectionLabel>
                <Card padded={false} overflowHidden>
                  {findings.map((finding, i) => (
                    <FindingRow key={finding.id} finding={finding} isLast={i === findings.length - 1} />
                  ))}
                </Card>
              </div>
            )}

            {/* Fused Evidence + Inline Field Editor */}
            <div ref={editorRef} className="anim-fade-up shrink-0" style={{ animationDelay: "150ms" }}>
              <SectionLabel
                rightSlot={
                  <Button
                    variant={editingFields ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => setEditingFields((v) => !v)}
                  >
                    {editingFields ? "Close Editor" : "Edit / Fill Fields"}
                  </Button>
                }
              >
                Fused Evidence Fields ({evidences.length})
              </SectionLabel>

              {editingFields ? (
                <form onSubmit={handleSaveFields}>
                  <Card className="flex flex-col gap-3 anim-pop">
                    <p className="t-caption" style={{ color: "var(--iris-ink-muted)" }}>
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
                      <Field key={f.key} label={f.label}>
                        <Input
                          type="text"
                          placeholder={f.placeholder}
                          value={fieldDraft[f.key] || ""}
                          onChange={(e) => setFieldDraft((prev) => ({ ...prev, [f.key]: e.target.value }))}
                        />
                      </Field>
                    ))}
                    <Button type="submit" fullWidth size="md" loading={busy}>
                      Save Fields &amp; Re-Evaluate Rules
                    </Button>
                  </Card>
                </form>
              ) : evidences.length > 0 ? (
                <Card padded={false} overflowHidden>
                  {evidences.map((ev, i) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between px-4 py-3 gap-2.5"
                      style={{ borderBottom: i < evidences.length - 1 ? "1px solid var(--iris-divider)" : "none" }}
                    >
                      <div className="min-w-0">
                        <p className="t-micro" style={{ color: "var(--iris-ink-muted)" }}>
                          {ev.field_name.replace(/_/g, " ")}
                        </p>
                        <p className="t-body font-medium truncate tabular-nums mt-0.5" style={{ color: "var(--iris-ink-strong)" }}>
                          {ev.resolved_value ? `${ev.resolved_value}${ev.unit ? ` ${ev.unit}` : ""}` : "Missing"}
                        </p>
                      </div>
                      <Badge
                        mono
                        tone={
                          ev.resolution_status === "CONSENSUS_MATCH"
                            ? "pass"
                            : ev.resolution_status === "UNRESOLVED_AMBIGUITY"
                            ? "warn"
                            : "fail"
                        }
                      >
                        {ev.resolution_status}
                      </Badge>
                    </div>
                  ))}
                </Card>
              ) : (
                <EmptyState
                  title="No fields extracted yet"
                  description="Tap Edit / Fill Fields above to enter declarations manually."
                  actionLabel="Edit / Fill Fields"
                  onAction={openFieldEditor}
                />
              )}
            </div>

            {detail && detail.images.some((i) => i.quality_status === "PASS") && (
              <Button variant="secondary" fullWidth size="md" loading={busy} onClick={handleRunPipeline}>
                Re-run OCR &amp; Rule Evaluation
              </Button>
            )}

            {/* Officer Review & Category Assignment */}
            <Card className="flex flex-col gap-3 anim-fade-up" style={{ animationDelay: "180ms" }}>
              <div className="flex items-center justify-between gap-2">
                <h4 className="t-micro" style={{ color: "var(--iris-ink-muted)" }}>
                  Officer Review &amp; Override
                </h4>
                <Button variant="ghost" size="sm" onClick={openFieldEditor}>
                  Edit Fields
                </Button>
              </div>
              <TextArea
                placeholder="Add field observations or review notes…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
              />

              <div className="flex gap-2">
                <Select
                  value={selectedCat}
                  onChange={(e) => setSelectedCat(e.target.value)}
                  aria-label="Assign product category"
                  className="flex-1"
                >
                  <option value="">Assign category…</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Button size="md" disabled={busy || !selectedCat} onClick={() => handleReview("SELECT_CATEGORY")}>
                  Apply &amp; Eval
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" size="sm" disabled={busy} onClick={() => handleReview("ACCEPT")}>
                  Accept Verdict
                </Button>
                <Button variant="success" size="sm" disabled={busy} onClick={() => handleReview("OVERRIDE_COMPLIANT")}>
                  Override Compliant
                </Button>
                <Button variant="danger" size="sm" disabled={busy} onClick={() => handleReview("OVERRIDE_NON_COMPLIANT")}>
                  Override Violation
                </Button>
                <Button variant="warning" size="sm" disabled={busy} onClick={() => handleReview("REQUEST_REINSPECTION")}>
                  Re-inspect
                </Button>
              </div>

              <div className="flex items-center gap-2 pt-2.5" style={{ borderTop: "1px solid var(--iris-divider)" }}>
                <div
                  className="w-7 h-7 rounded-[var(--radius-pill)] flex items-center justify-center font-semibold t-caption"
                  style={{
                    background: "var(--iris-surface-input)",
                    color: "var(--iris-ink-strong)",
                    border: "1px solid var(--iris-border)",
                  }}
                >
                  {getInitials(user.full_name)}
                </div>
                <span className="t-caption truncate" style={{ color: "var(--iris-ink-muted)" }}>
                  {user.full_name} · {user.role}
                </span>
              </div>
            </Card>
          </>
        )}
      </div>

      {/* Bottom CTAs */}
      <div
        className="px-5 py-3 flex gap-3 flex-shrink-0 iris-header"
        style={{ borderTop: "1px solid var(--iris-border)", borderBottom: "none" }}
      >
        <Button className="flex-1" size="lg" disabled={busy || loading} onClick={handleGenerateReport}>
          Generate Report
        </Button>
        <Button
          variant="outlineDanger"
          className="flex-1"
          size="lg"
          disabled={busy || loading}
          onClick={() => handleReview("REQUEST_REINSPECTION")}
        >
          Flag for Review
        </Button>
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

  return (
    <button
      type="button"
      onClick={() => setExpanded((e) => !e)}
      className="w-full text-left cursor-pointer iris-row-interactive"
      style={{ borderBottom: isLast ? "none" : "1px solid var(--iris-divider)" }}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold font-mono" style={{ color: "var(--iris-ink-muted)" }}>
            {finding.rule_code} · {finding.field_name}
          </p>
          <p
            className="t-caption mt-0.5 leading-snug"
            style={{ color: finding.status === "FAIL" ? "var(--iris-fail-fg)" : "var(--iris-ink-strong)" }}
          >
            {finding.message}
          </p>
        </div>
        <Badge tone={finding.status === "PASS" ? "pass" : finding.status === "FAIL" ? "fail" : "warn"}>
          {finding.status}
        </Badge>
      </div>
      {expanded && (
        <div className="px-4 pb-3 t-caption font-mono anim-fade-up" style={{ background: "var(--iris-surface-2)", color: "var(--iris-ink-muted)" }}>
          <span className="font-semibold" style={{ color: "var(--iris-ink-strong)" }}>Primitive:</span> {finding.primitive}
          {finding.violation_flag && (
            <>
              {" · "}
              <span className="font-semibold" style={{ color: "var(--iris-ink-strong)" }}>Flag:</span> {finding.violation_flag}
            </>
          )}
        </div>
      )}
    </button>
  );
}
