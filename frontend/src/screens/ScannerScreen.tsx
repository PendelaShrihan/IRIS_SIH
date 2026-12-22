"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  api,
  type InspectionResultsOut,
  type InspectionSummaryOut,
  type UserOut,
} from "@/lib/api";
import { getCached, setCached } from "@/lib/cache";
import { triggerHaptic } from "@/utils/haptics";
import { useNotificationState } from "@/utils/notificationsState";
import type { NavTab } from "@/types/navigation";
import { getInitials } from "@/types/navigation";
import { AppHeader, Banner, BottomSheet, Card, Field, IconButton, Input, SectionLabel } from "@/components/ds";
import BottomNav from "@/components/BottomNav";
import ManualEntryModal from "@/components/ManualEntryModal";
import NotificationsPanel, { type NotifItem } from "@/components/NotificationsPanel";
import StatusBar from "@/components/StatusBar";

interface Props {
  token: string;
  user: UserOut;
  onScanComplete: (inspectionId: string) => void;
  onNav: (tab: NavTab) => void;
  activeTab: NavTab;
}

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SIZE = 15 * 1024 * 1024;
const INSPECTIONS_CACHE_KEY = "inspections:list";

function getCaptureStepInfo(count: number): { code: string; label: string } {
  if (count === 0) return { code: "FRAME 01/08", label: "Product / Commodity" };
  if (count === 1) return { code: "FRAME 02/08", label: "MRP / Net Wt / Dates" };
  if (count === 2) return { code: "FRAME 03/08", label: "Mfg / FSSAI / Care" };
  if (count < 8) return { code: `FRAME 0${count + 1}/08`, label: "Extra Angle" };
  return { code: "FRAME 08/08", label: "Ready to Inspect" };
}

export default function ScannerScreen({ token, user, onScanComplete, onNav, activeTab }: Props) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [pdpArea, setPdpArea] = useState("100");
  const [location, setLocation] = useState(user.zone || "");
  const [enforceMin, setEnforceMin] = useState(false);

  const [scanningStep, setScanningStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [blurWarning, setBlurWarning] = useState<string | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const [inspections, setInspections] = useState<InspectionSummaryOut[]>(
    () => getCached<InspectionSummaryOut[]>(INSPECTIONS_CACHE_KEY) || []
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const urls = selectedFiles.map((f) => URL.createObjectURL(f));
    setPreviewUrls(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [selectedFiles]);

  useEffect(() => {
    api
      .listInspections(token)
      .then((rows) => {
        setInspections(rows);
        setCached(INSPECTIONS_CACHE_KEY, rows);
      })
      .catch(() => {
        /* ignore background refresh error */
      });
  }, [token]);

  const stats = useMemo(() => {
    const todayStr = new Date().toDateString();
    const todayRows = inspections.filter((i) => new Date(i.created_at).toDateString() === todayStr);
    const total = todayRows.length;
    const compliant = todayRows.filter((i) => i.status === "COMPLIANT").length;
    const violations = todayRows.filter((i) => i.status === "NON_COMPLIANT").length;
    return { total, compliant, violations };
  }, [inspections]);

  const rawNotifications = useMemo<NotifItem[]>(() => {
    const items: NotifItem[] = [];
    inspections
      .filter((i) => i.status === "NON_COMPLIANT" || i.status === "REVIEW_REQUIRED")
      .slice(0, 5)
      .forEach((i) => {
        items.push({
          id: `insp-${i.id}`,
          kind: i.status === "NON_COMPLIANT" ? "violation" : "alert",
          title: i.status === "NON_COMPLIANT" ? "Violation Flagged" : "Officer Review Required",
          body: `${i.product_name || `Inspection ${i.id.slice(0, 8)}`} — ${i.decision_reason || i.status}`,
          time: new Date(i.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
          read: false,
          actionLabel: "Open Result",
          onAction: () => onScanComplete(i.id),
        });
      });
    return items;
  }, [inspections, onScanComplete]);

  const {
    items: notifItems,
    unreadCount,
    markRead,
    markAllRead,
    dismiss,
  } = useNotificationState(rawNotifications);

  function handlePickedFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setBlurWarning(null);
    const arr = Array.from(fileList);
    for (let i = 0; i < arr.length; i++) {
      if (!ALLOWED_TYPES.has(arr[i].type.toLowerCase())) {
        triggerHaptic("error");
        setError(`Unsupported file type '${arr[i].type || arr[i].name}'. Allowed: JPEG, PNG, WEBP.`);
        return;
      }
      if (arr[i].size === 0 || arr[i].size > MAX_SIZE) {
        triggerHaptic("error");
        setError(`File '${arr[i].name}' must be between 1 byte and 15 MB.`);
        return;
      }
    }
    const remaining = 8 - selectedFiles.length;
    if (remaining <= 0) {
      triggerHaptic("error");
      setError("Maximum 8 images already selected. Remove one or Clear to add more.");
      return;
    }
    if (arr.length > remaining) {
      triggerHaptic("warning");
      setError(`Only ${remaining} more frame${remaining > 1 ? "s" : ""} can be added (max 8 per inspection).`);
      setSelectedFiles((prev) => [...prev, ...arr.slice(0, remaining)]);
      return;
    }
    triggerHaptic("light");
    setSelectedFiles((prev) => [...prev, ...arr]);
  }

  function handleRemoveFile(index: number) {
    triggerHaptic("light");
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== index));
    setError(null);
  }

  async function handleRunPipeline() {
    if (selectedFiles.length === 0) {
      cameraInputRef.current?.click();
      return;
    }
    setError(null);
    setBlurWarning(null);
    try {
      setScanningStep("Uploading & running quality gate…");
      const fd = new FormData();
      selectedFiles.forEach((f) => fd.append("files", f));
      if (pdpArea.trim()) fd.append("pdp_area_cm2", pdpArea.trim());
      if (location.trim()) fd.append("location", location.trim());
      fd.append("enforce_batch_min", String(enforceMin));

      const created = await api.createInspection(token, fd);

      const blurWarnCount = created.images.filter((img) => {
        const metrics = img.quality_metrics as { blur_warning?: boolean; warnings?: string[] } | null;
        return Boolean(metrics?.blur_warning || metrics?.warnings?.includes("BLUR_WARNING"));
      }).length;
      if (blurWarnCount > 0) {
        triggerHaptic("warning");
        setBlurWarning(
          `Borderline blur detected on ${blurWarnCount} frame${blurWarnCount > 1 ? "s" : ""} — continuing with OCR.`
        );
      }

      const hasPassing = created.images.some((img) => img.quality_status === "PASS");
      if (hasPassing) {
        setScanningStep("Running cascade OCR & field extraction…");
        await api.runOcr(token, created.id);
        setScanningStep("Evaluating LMPC statutory rules…");
        const evalRes = await api.evaluateInspection(token, created.id, { async_mode: false });
        if (evalRes.status === "COMPLIANT") triggerHaptic("success");
        else if (evalRes.status === "NON_COMPLIANT") triggerHaptic("error");
        else triggerHaptic("warning");
      } else {
        triggerHaptic("warning");
      }
      setScanningStep(null);
      setSelectedFiles([]);
      onScanComplete(created.id);
    } catch (err) {
      setScanningStep(null);
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : "Inspection pipeline failed.");
    }
  }

  const latestPreview = previewUrls.length > 0 ? previewUrls[previewUrls.length - 1] : null;
  const stepInfo = getCaptureStepInfo(selectedFiles.length);

  return (
    <div className="flex flex-col h-full w-full relative" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      <AppHeader
        eyebrow={`${user.role} · ${user.zone || "Field Zone"}`}
        title={user.full_name}
        brandDot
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
                    background: "var(--iris-fail-solid)",
                    color: "#ffffff",
                    boxShadow: "0 0 0 2px var(--iris-bg)",
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </IconButton>

            <div className="relative">
              <div
                className="w-10 h-10 rounded-[var(--radius-pill)] flex items-center justify-center font-semibold t-caption"
                style={{
                  background: "var(--iris-accent)",
                  color: "var(--iris-accent-fg)",
                  border: "1px solid var(--iris-border)",
                }}
                aria-label={`Signed in as ${user.full_name}`}
              >
                {getInitials(user.full_name)}
              </div>
              <span
                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full"
                style={{ background: "var(--iris-pass)", border: "2px solid var(--iris-bg)" }}
                aria-hidden="true"
              />
            </div>
          </>
        }
      />

      {/* Unified Today Precision Stat Bar */}
      <div className="px-5 pt-2.5 pb-2 flex-shrink-0">
        <SectionLabel className="mb-1.5">Today</SectionLabel>
        <Card padded={false} overflowHidden className="grid grid-cols-3 anim-fade-up">
          {[
            {
              label: "Scanned",
              value: String(stats.total).padStart(2, "0"),
              valueColor: "var(--iris-ink-strong)",
              dotColor: "var(--iris-brand)",
            },
            {
              label: "Compliant",
              value: String(stats.compliant).padStart(2, "0"),
              valueColor: "var(--iris-pass-fg)",
              dotColor: "var(--iris-pass)",
            },
            {
              label: "Violations",
              value: String(stats.violations).padStart(2, "0"),
              valueColor: stats.violations > 0 ? "var(--iris-fail-fg)" : "var(--iris-ink-strong)",
              dotColor: stats.violations > 0 ? "var(--iris-fail)" : "var(--iris-ink-subtle)",
            },
          ].map((stat, idx) => (
            <div
              key={stat.label}
              className="px-3 py-2 flex flex-col gap-0.5"
              style={{ borderLeft: idx > 0 ? "1px solid var(--iris-divider)" : "none" }}
            >
              <span className="t-headline font-mono tabular-nums" style={{ color: stat.valueColor }}>
                {stat.value}
              </span>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: stat.dotColor }} aria-hidden="true" />
                <span className="t-caption truncate" style={{ color: "var(--iris-ink-muted)" }}>
                  {stat.label}
                </span>
              </div>
            </div>
          ))}
        </Card>
      </div>

      {error && (
        <div className="px-5 pb-2 flex-shrink-0">
          <Banner tone="fail" onDismiss={() => setError(null)}>
            {error}
          </Banner>
        </div>
      )}

      {blurWarning && (
        <div className="px-5 pb-2 flex-shrink-0">
          <Banner tone="warn" onDismiss={() => setBlurWarning(null)}>
            {blurWarning}
          </Banner>
        </div>
      )}

      {/* Hidden inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          handlePickedFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handlePickedFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Google Lens-Style Viewfinder & Shutter Bar (HERO DIFFERENTIATOR) */}
      <div
        className="px-4 flex-1 flex flex-col min-h-0 gap-3.5"
        style={{ paddingBottom: "calc(88px + env(safe-area-inset-bottom, 0px))" }}
      >
        <div
          className="relative rounded-[var(--radius-xl)] overflow-hidden flex-1 flex flex-col justify-between min-h-0"
          style={{
            background: "var(--iris-lens-bg)",
            border: "1px solid var(--iris-border)",
          }}
        >
          {latestPreview && (
            <img
              src={latestPreview}
              alt="Latest captured label frame"
              className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
            />
          )}

          {/* Crisp Viewfinder Reticle Brackets */}
          <div className="absolute inset-3 pointer-events-none" aria-hidden="true">
            <div className="absolute top-0 left-0 w-5 h-5 rounded-tl-lg" style={{ borderTop: "2.5px solid var(--iris-brand)", borderLeft: "2.5px solid var(--iris-brand)" }} />
            <div className="absolute top-0 right-0 w-5 h-5 rounded-tr-lg" style={{ borderTop: "2.5px solid var(--iris-brand)", borderRight: "2.5px solid var(--iris-brand)" }} />
            <div className="absolute bottom-0 left-0 w-5 h-5 rounded-bl-lg" style={{ borderBottom: "2.5px solid var(--iris-brand)", borderLeft: "2.5px solid var(--iris-brand)" }} />
            <div className="absolute bottom-0 right-0 w-5 h-5 rounded-br-lg" style={{ borderBottom: "2.5px solid var(--iris-brand)", borderRight: "2.5px solid var(--iris-brand)" }} />
          </div>

          {/* Active Scan Beam */}
          {scanningStep && (
            <div
              className="absolute inset-x-7 h-0.5 pointer-events-none anim-scan-beam"
              style={{ background: "var(--iris-brand)" }}
              aria-hidden="true"
            />
          )}

          {/* Top Floating Capture Step Pill + Scan Options */}
          <div className="relative z-10 flex items-center justify-between gap-2 px-6 pt-6">
            <div
              className="px-3 py-1.5 rounded-[var(--radius-pill)] text-[11px] font-medium truncate"
              style={{
                background: "var(--iris-lens-overlay)",
                backdropFilter: "blur(10px)",
                color: "var(--iris-lens-fg)",
                border: "1px solid var(--iris-lens-border)",
              }}
            >
              {scanningStep ? (
                <span>{scanningStep}</span>
              ) : (
                <>
                  <span className="font-mono font-semibold tabular-nums">{stepInfo.code}</span>
                  <span style={{ color: "var(--iris-lens-fg-subtle)" }}> · </span>
                  <span>{stepInfo.label}</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setShowOptions(true);
              }}
              aria-label="Scan Options"
              title="Zone, PDP Area & Batch Rules"
              className="relative w-10 h-10 rounded-[var(--radius-pill)] flex items-center justify-center cursor-pointer iris-press flex-shrink-0"
              style={{
                background: "var(--iris-lens-overlay)",
                backdropFilter: "blur(10px)",
                border: "1px solid var(--iris-lens-border)",
                color: "var(--iris-lens-fg)",
              }}
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M2.5 4.5h11M2.5 11.5h11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                <circle cx="5.5" cy="4.5" r="1.5" fill="var(--iris-lens-bg)" stroke="currentColor" strokeWidth="1.3" />
                <circle cx="10.5" cy="11.5" r="1.5" fill="var(--iris-lens-bg)" stroke="currentColor" strokeWidth="1.3" />
              </svg>
              {enforceMin && (
                <span
                  className="absolute top-1 right-1 w-2 h-2 rounded-full"
                  style={{ background: "var(--iris-pass)" }}
                  aria-hidden="true"
                />
              )}
            </button>
          </div>

          {/* Optical Crosshair + Hint */}
          <div className="relative z-10 flex-1 flex items-center justify-center px-6">
            {selectedFiles.length === 0 && !scanningStep && (
              <div className="relative flex items-center justify-center">
                <svg
                  width="220"
                  height="64"
                  viewBox="0 0 220 64"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none"
                >
                  <path d="M110 8v48M8 32h204" stroke="var(--iris-lens-crosshair)" strokeWidth="1" strokeLinecap="round" />
                </svg>
                <p
                  className="absolute whitespace-nowrap t-caption text-center px-3 py-0.5 rounded-[var(--radius-xs)]"
                  style={{
                    color: "var(--iris-lens-fg-muted)",
                    background: "var(--iris-lens-bg)",
                  }}
                >
                  Align label inside frame
                </p>
              </div>
            )}
          </div>

          {/* Staged Frame Strip + Inspect / Clear Controls */}
          {selectedFiles.length > 0 && (
            <div className="relative z-10 px-4 pb-4 flex flex-col gap-2.5">
              <div className="flex items-center gap-2 overflow-x-auto py-0.5">
                {selectedFiles.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="relative shrink-0 w-14 h-14 rounded-[var(--radius-sm)] overflow-hidden"
                    style={{
                      border: "1px solid var(--iris-lens-border)",
                      background: "var(--iris-lens-surface)",
                    }}
                  >
                    {previewUrls[idx] && (
                      <img src={previewUrls[idx]} alt={`Frame ${idx + 1}`} className="w-full h-full object-cover" />
                    )}
                    <span
                      className="absolute bottom-1 left-1 px-1 rounded text-[9px] font-semibold tabular-nums"
                      style={{ background: "var(--iris-lens-overlay)", color: "var(--iris-lens-fg)" }}
                    >
                      {idx + 1}
                    </span>
                    {!scanningStep && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(idx)}
                        aria-label={`Remove frame ${idx + 1}`}
                        className="absolute top-0 right-0 w-6 h-6 rounded-bl-[var(--radius-xs)] flex items-center justify-center text-xs font-semibold cursor-pointer"
                        style={{ background: "var(--iris-lens-overlay)", color: "var(--iris-lens-fg)" }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    setSelectedFiles([]);
                    setError(null);
                    setBlurWarning(null);
                  }}
                  disabled={Boolean(scanningStep)}
                  aria-label="Clear frames"
                  className="min-h-[40px] px-4 rounded-[var(--radius-pill)] t-caption font-semibold cursor-pointer iris-press"
                  style={{
                    background: "var(--iris-lens-surface)",
                    color: "var(--iris-lens-fg-muted)",
                    border: "1px solid var(--iris-lens-border)",
                  }}
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleRunPipeline}
                  disabled={Boolean(scanningStep)}
                  aria-label="Upload and inspect frames"
                  className="flex-1 min-h-[40px] px-4 rounded-[var(--radius-pill)] t-caption font-semibold flex items-center justify-center gap-2 cursor-pointer iris-press"
                  style={{
                    background: "var(--iris-lens-fg)",
                    color: "var(--iris-lens-bg)",
                    opacity: scanningStep ? 0.65 : 1,
                  }}
                >
                  {scanningStep ? (
                    <>
                      <svg className="animate-spin" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
                        <path d="M8 2a6 6 0 016 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                      <span>Inspecting…</span>
                    </>
                  ) : (
                    <span>Inspect {selectedFiles.length} {selectedFiles.length === 1 ? "Frame" : "Frames"}</span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Camera Shutter Bar */}
        <div className="flex items-center justify-between px-6 py-1 flex-shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={Boolean(scanningStep)}
            aria-label="Gallery"
            className="flex flex-col items-center gap-1 cursor-pointer iris-press disabled:opacity-45"
          >
            <div
              className="w-12 h-12 rounded-[var(--radius-pill)] flex items-center justify-center relative"
              style={{
                background: "var(--iris-surface)",
                border: "1px solid var(--iris-border)",
                color: "var(--iris-ink-strong)",
              }}
            >
              <svg width="20" height="20" viewBox="0 0 22 22" fill="none" aria-hidden="true">
                <rect x="3" y="4" width="16" height="14" rx="3" stroke="currentColor" strokeWidth="1.6" />
                <circle cx="8" cy="9" r="1.5" fill="currentColor" />
                <path
                  d="M4.5 16l4.2-4.2a1 1 0 011.4 0l2.6 2.6 2-2a1 1 0 011.4 0L18.5 15"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {selectedFiles.length > 0 && (
                <span
                  className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-[var(--radius-pill)] text-[10px] font-semibold flex items-center justify-center tabular-nums"
                  style={{
                    background: "var(--iris-accent)",
                    color: "var(--iris-accent-fg)",
                    border: "1px solid var(--iris-bg)",
                  }}
                >
                  {selectedFiles.length}
                </span>
              )}
            </div>
            <span className="text-[11px] font-medium" style={{ color: "var(--iris-ink-muted)" }}>
              Gallery
            </span>
          </button>

          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            disabled={Boolean(scanningStep) || selectedFiles.length >= 8}
            aria-label="Capture Photo"
            className="flex flex-col items-center cursor-pointer iris-press disabled:opacity-45"
          >
            <div
              className="w-[68px] h-[68px] rounded-[var(--radius-pill)] p-[3px] flex items-center justify-center"
              style={{
                border: "2px solid var(--iris-brand)",
                background: "var(--iris-bg)",
              }}
            >
              <div
                className="w-full h-full rounded-[var(--radius-pill)] flex items-center justify-center"
                style={{
                  background: "var(--iris-accent)",
                  color: "var(--iris-accent-fg)",
                }}
              >
                {scanningStep && (
                  <svg className="animate-spin" width="22" height="22" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <circle cx="10" cy="10" r="7" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.2" />
                    <path d="M10 3a7 7 0 017 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                  </svg>
                )}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              setShowManual(true);
            }}
            disabled={Boolean(scanningStep)}
            aria-label="Manual Entry"
            className="flex flex-col items-center gap-1 cursor-pointer iris-press disabled:opacity-45"
          >
            <div
              className="w-12 h-12 rounded-[var(--radius-pill)] flex items-center justify-center"
              style={{
                background: "var(--iris-surface)",
                border: "1px solid var(--iris-border)",
                color: "var(--iris-ink-strong)",
              }}
            >
              <svg width="19" height="19" viewBox="0 0 22 22" fill="none" aria-hidden="true">
                <path
                  d="M12.8 4.2l5 5-9.6 9.6H3.2v-5l9.6-9.6z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M10.5 6.5l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </div>
            <span className="text-[11px] font-medium" style={{ color: "var(--iris-ink-muted)" }}>
              Manual
            </span>
          </button>
        </div>
      </div>

      <BottomNav active={activeTab} onNav={onNav} />

      <BottomSheet
        open={showOptions}
        title="Scan Options"
        subtitle="Configure PDP area, location & batch rule"
        onClose={() => setShowOptions(false)}
      >
        <Field label="PDP Area (cm²)">
          <Input
            type="number"
            placeholder="100"
            value={pdpArea}
            onChange={(e) => setPdpArea(e.target.value)}
          />
        </Field>

        <Field label="Inspection Location / Zone">
          <Input
            type="text"
            placeholder="Zone 3, New Delhi"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </Field>

        <button
          type="button"
          role="switch"
          aria-checked={enforceMin}
          onClick={() => {
            triggerHaptic("light");
            setEnforceMin((v) => !v);
          }}
          className="min-h-[52px] flex items-center justify-between px-4 py-3 rounded-[var(--radius-sm)] cursor-pointer iris-press"
          style={{
            background: "var(--iris-surface-input)",
            border: "1px solid var(--iris-border)",
          }}
        >
          <span className="t-subhead" style={{ color: "var(--iris-ink-strong)" }}>
            Enforce 6-of-8 frame batch minimum
          </span>
          <div
            className="w-11 h-6 rounded-[var(--radius-pill)] relative"
            style={{
              background: enforceMin ? "var(--iris-pass)" : "var(--iris-border-strong)",
              transition: "background-color var(--dur-fast) var(--ease-standard)",
            }}
          >
            <div
              className="absolute top-0.5 w-5 h-5 rounded-full"
              style={{
                background: "#ffffff",
                left: enforceMin ? "calc(100% - 22px)" : 2,
                transition: "left var(--dur-fast) var(--ease-standard)",
              }}
            />
          </div>
        </button>
      </BottomSheet>

      {showManual && (
        <ManualEntryModal
          token={token}
          onClose={() => setShowManual(false)}
          onCreated={(res: InspectionResultsOut) => {
            setShowManual(false);
            onScanComplete(res.inspection_id);
          }}
        />
      )}
      {showNotifs && (
        <NotificationsPanel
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
