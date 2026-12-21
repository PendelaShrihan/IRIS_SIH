import { useEffect, useMemo, useRef, useState } from "react";
import {
  api,
  type InspectionResultsOut,
  type InspectionSummaryOut,
  type UserOut,
} from "@/lib/api";
import type { NavTab } from "@/types/navigation";
import { getInitials } from "@/types/navigation";
import BottomNav from "@/components/BottomNav";
import ManualEntryModal from "@/components/ManualEntryModal";
import NotificationsPanel, { type NotifItem } from "@/components/NotificationsPanel";
import StatusBar from "@/components/StatusBar";
import ThemeSwitcher from "@/components/ThemeSwitcher";

interface Props {
  token: string;
  user: UserOut;
  onScanComplete: (inspectionId: string) => void;
  onNav: (tab: NavTab) => void;
  activeTab: NavTab;
}

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SIZE = 15 * 1024 * 1024;

export default function ScannerScreen({ token, user, onScanComplete, onNav, activeTab }: Props) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [pdpArea, setPdpArea] = useState("100");
  const [location, setLocation] = useState(user.zone || "");
  const [enforceMin, setEnforceMin] = useState(false);

  const [scanningStep, setScanningStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);

  const [inspections, setInspections] = useState<InspectionSummaryOut[]>([]);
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
      .then(setInspections)
      .catch(() => {
        /* ignore stats load failure */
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

  const notifications = useMemo<NotifItem[]>(() => {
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

  function handlePickedFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    const arr = Array.from(fileList);
    for (let i = 0; i < arr.length; i++) {
      if (!ALLOWED_TYPES.has(arr[i].type.toLowerCase())) {
        setError(`Unsupported file type '${arr[i].type || arr[i].name}'. Allowed: JPEG, PNG, WEBP.`);
        return;
      }
      if (arr[i].size === 0 || arr[i].size > MAX_SIZE) {
        setError(`File '${arr[i].name}' must be between 1 byte and 15 MB.`);
        return;
      }
    }
    const remaining = 8 - selectedFiles.length;
    if (remaining <= 0) {
      setError("Maximum 8 images already selected. Remove one or Clear to add more.");
      return;
    }
    if (arr.length > remaining) {
      setError(`Only ${remaining} more frame${remaining > 1 ? "s" : ""} can be added (max 8 per inspection).`);
      setSelectedFiles((prev) => [...prev, ...arr.slice(0, remaining)]);
      return;
    }
    setSelectedFiles((prev) => [...prev, ...arr]);
  }

  function handleRemoveFile(index: number) {
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== index));
    setError(null);
  }

  async function handleRunPipeline() {
    if (selectedFiles.length === 0) {
      cameraInputRef.current?.click();
      return;
    }
    setError(null);
    try {
      setScanningStep("Uploading & running quality gate…");
      const fd = new FormData();
      selectedFiles.forEach((f) => fd.append("files", f));
      if (pdpArea.trim()) fd.append("pdp_area_cm2", pdpArea.trim());
      if (location.trim()) fd.append("location", location.trim());
      fd.append("enforce_batch_min", String(enforceMin));

      const created = await api.createInspection(token, fd);

      const hasPassing = created.images.some((img) => img.quality_status === "PASS");
      if (hasPassing) {
        setScanningStep("Running cascade OCR & field extraction…");
        await api.runOcr(token, created.id);
        setScanningStep("Evaluating LMPC statutory rules…");
        await api.evaluateInspection(token, created.id, { async_mode: false });
      }
      setScanningStep(null);
      setSelectedFiles([]);
      onScanComplete(created.id);
    } catch (err) {
      setScanningStep(null);
      setError(err instanceof Error ? err.message : "Inspection pipeline failed.");
    }
  }

  return (
    <div className="flex flex-col h-full relative" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 iris-header">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em]" style={{ color: "var(--iris-ink-muted)" }}>
            {user.role} · {user.zone || "Field Zone"}
          </p>
          <h2 className="text-base font-bold truncate font-display mt-0.5" style={{ color: "var(--iris-ink-strong)" }}>
            {user.full_name}
          </h2>
        </div>
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <button
            onClick={() => setShowNotifs(true)}
            className="relative w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer iris-press"
            style={{ background: "var(--iris-accent-soft)", border: "1px solid var(--iris-accent-border)" }}
            aria-label="Open notifications"
          >
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none">
              <path d="M9 2a5 5 0 015 5v3l2 2H2l2-2V7a5 5 0 015-5z" stroke="var(--iris-accent)" strokeWidth="1.4" />
              <path d="M7.5 14a1.5 1.5 0 003 0" stroke="var(--iris-accent)" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            {notifications.length > 0 && (
              <div
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-white font-bold tabular-nums"
                style={{ background: "#dc2626", fontSize: 9, boxShadow: "0 0 0 2px var(--iris-bg)" }}
              >
                {notifications.length}
              </div>
            )}
          </button>

          <div className="relative">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm font-display"
              style={{
                background: "linear-gradient(135deg,#0f5f6e,#1a7f92)",
                color: "#fff",
                boxShadow: "0 6px 14px -6px rgba(15,95,110,0.6)",
              }}
            >
              {getInitials(user.full_name)}
            </div>
            <div
              className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2"
              style={{ background: "#16a34a", borderColor: "var(--iris-bg)" }}
            />
          </div>
        </div>
      </div>

      {/* Theme Mode Strip + Quick Stats */}
      <div className="flex items-center justify-between px-5 pt-2.5">
        <span className="text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: "var(--iris-ink-subtle)" }}>
          Today&apos;s Overview
        </span>
        <ThemeSwitcher variant="pill" />
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-2.5 px-5 pt-2 pb-2.5">
        {[
          { label: "Scanned Today", value: String(stats.total), color: "var(--iris-accent)" },
          { label: "Compliant", value: String(stats.compliant), color: "#15803d" },
          { label: "Violations", value: String(stats.violations), color: "#dc2626" },
        ].map((stat, idx) => (
          <div
            key={stat.label}
            className="rounded-2xl px-3 py-2.5 flex flex-col gap-0.5 iris-card anim-fade-up"
            style={{ animationDelay: `${idx * 40}ms` }}
          >
            <span className="text-lg font-bold tabular-nums font-display" style={{ color: stat.color, lineHeight: 1.1 }}>
              {stat.value}
            </span>
            <span className="text-[11px] font-medium truncate" style={{ color: "var(--iris-ink-muted)", lineHeight: 1.2 }}>
              {stat.label}
            </span>
          </div>
        ))}
      </div>

      {error && (
        <div
          className="mx-5 mb-2 rounded-xl px-3.5 py-2 text-xs font-medium anim-pop"
          style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}
        >
          {error}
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

      {/* Viewfinder */}
      <div className="px-5 flex-1 flex flex-col min-h-0">
        <div
          className="relative rounded-[26px] overflow-hidden flex-1 flex flex-col items-center justify-center p-4"
          style={{
            background: "radial-gradient(circle at 50% 30%, #102536 0%, #07121c 100%)",
            minHeight: 0,
            boxShadow: "0 18px 36px -14px rgba(10,37,51,0.58)",
            border: "1px solid rgba(77,217,240,0.2)",
          }}
        >
          {/* Optical Calibration Brackets */}
          <div className="absolute top-3.5 left-3.5 w-4 h-4 border-t-2 border-l-2 rounded-tl border-[#4dd9f0]/55 pointer-events-none" />
          <div className="absolute top-3.5 right-3.5 w-4 h-4 border-t-2 border-r-2 rounded-tr border-[#4dd9f0]/55 pointer-events-none" />
          <div className="absolute bottom-3.5 left-3.5 w-4 h-4 border-b-2 border-l-2 rounded-bl border-[#4dd9f0]/55 pointer-events-none" />
          <div className="absolute bottom-3.5 right-3.5 w-4 h-4 border-b-2 border-r-2 rounded-br border-[#4dd9f0]/55 pointer-events-none" />

          {scanningStep && (
            <div
              className="absolute inset-x-4 h-0.5 pointer-events-none anim-scan-beam"
              style={{
                background: "linear-gradient(90deg, transparent 0%, #4dd9f0 50%, transparent 100%)",
                boxShadow: "0 0 12px rgba(77,217,240,0.8)",
              }}
            />
          )}
          {selectedFiles.length === 0 ? (
            <div className="flex flex-col items-center gap-2.5 text-center">
              <div
                className="w-16 h-16 rounded-2xl border-2 flex items-center justify-center"
                style={{
                  borderColor: scanningStep ? "#00d4ff" : "rgba(26,127,146,0.6)",
                  background: "rgba(26,127,146,0.08)",
                }}
              >
                <svg width="32" height="32" viewBox="0 0 40 40" fill="none">
                  <rect x="4" y="4" width="12" height="12" rx="2" stroke="rgba(255,255,255,0.8)" strokeWidth="1.5" />
                  <rect x="24" y="4" width="12" height="12" rx="2" stroke="rgba(255,255,255,0.8)" strokeWidth="1.5" />
                  <rect x="4" y="24" width="12" height="12" rx="2" stroke="rgba(255,255,255,0.8)" strokeWidth="1.5" />
                  <path d="M24 28h4m4 0h-4m0 0v-4m0 4v4" stroke="rgba(255,255,255,0.8)" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </div>
              <p className="text-xs px-3" style={{ color: "rgba(255,255,255,0.8)", fontFamily: "Inter" }}>
                {scanningStep ? scanningStep : "Capture or add 1–8 close-up label frames (JPEG/PNG/WEBP, max 15MB)"}
              </p>
              <div className="flex flex-wrap justify-center gap-1.5 px-2">
                {["1. Product/Commodity", "2. MRP/Net Wt/Dates", "3. Mfg/FSSAI/Care"].map((tip) => (
                  <span
                    key={tip}
                    className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                    style={{
                      background: "rgba(26,127,146,0.18)",
                      color: "#67e8f9",
                      border: "1px solid rgba(103,232,249,0.25)",
                    }}
                  >
                    {tip}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="w-full flex flex-col items-center gap-2">
              <div className="w-full flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold tracking-wide uppercase" style={{ color: "#67e8f9" }}>
                  {scanningStep ? scanningStep : `Captured Frames (${selectedFiles.length}/8)`}
                </span>
                <span className="text-[10px]" style={{ color: "rgba(255,255,255,0.55)" }}>
                  Auto-merged via Stage 5 Fusion
                </span>
              </div>
              <div className="w-full flex items-center gap-2 overflow-x-auto py-1 px-1">
                {selectedFiles.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="relative shrink-0 w-16 h-16 rounded-xl overflow-hidden"
                    style={{
                      border: "1.5px solid rgba(103,232,249,0.45)",
                      background: "rgba(255,255,255,0.06)",
                    }}
                  >
                    {previewUrls[idx] && (
                      <img
                        src={previewUrls[idx]}
                        alt={`Frame ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <span
                      className="absolute bottom-1 left-1 px-1 py-0.5 rounded text-[9px] font-bold"
                      style={{ background: "rgba(10,21,32,0.8)", color: "#fff" }}
                    >
                      #{idx + 1}
                    </span>
                    {!scanningStep && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(idx)}
                        aria-label={`Remove frame ${idx + 1}`}
                        className="absolute top-1 right-1 w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold cursor-pointer"
                        style={{ background: "rgba(220,38,38,0.9)", color: "#fff" }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
                {selectedFiles.length < 8 && !scanningStep && (
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="shrink-0 w-16 h-16 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                    style={{
                      border: "1.5px dashed rgba(103,232,249,0.45)",
                      background: "rgba(26,127,146,0.12)",
                      color: "#67e8f9",
                    }}
                  >
                    <span className="text-lg leading-none">+</span>
                    <span className="text-[9px] font-semibold">Camera</span>
                  </button>
                )}
              </div>
              <p className="text-[10px] text-center px-2" style={{ color: "rgba(255,255,255,0.6)" }}>
                Tip: Add close-ups of Manufacturer &amp; Commodity name if blurred on wide shot
              </p>
            </div>
          )}

          {/* Scan options bar */}
          <div className="w-full flex gap-2 mt-3 px-2">
            <input
              type="number"
              placeholder="PDP cm²"
              value={pdpArea}
              onChange={(e) => setPdpArea(e.target.value)}
              className="w-24 px-2.5 py-1.5 rounded-lg text-xs outline-none"
              style={{ background: "rgba(255,255,255,0.1)", color: "#fff", border: "1px solid rgba(255,255,255,0.15)" }}
            />
            <input
              type="text"
              placeholder="Inspection location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="flex-1 px-2.5 py-1.5 rounded-lg text-xs outline-none"
              style={{ background: "rgba(255,255,255,0.1)", color: "#fff", border: "1px solid rgba(255,255,255,0.15)" }}
            />
          </div>

          <label className="flex items-center gap-2 mt-2 text-xs cursor-pointer" style={{ color: "rgba(255,255,255,0.65)" }}>
            <input
              type="checkbox"
              checked={enforceMin}
              onChange={(e) => setEnforceMin(e.target.checked)}
            />
            Enforce 6-of-8 frame batch minimum
          </label>

          {/* Primary CTA */}
          <div className="mt-3 flex items-center justify-center gap-2 flex-wrap">
            <button
              onClick={handleRunPipeline}
              disabled={Boolean(scanningStep)}
              className="rounded-full font-bold text-sm flex items-center gap-2 px-5 cursor-pointer iris-press font-display"
              style={{
                height: 40,
                background: scanningStep ? "rgba(26,127,146,0.45)" : "linear-gradient(135deg,#0f5f6e,#1a7f92)",
                color: "#fff",
                boxShadow: "0 8px 20px -6px rgba(26,127,146,0.6)",
              }}
            >
              {scanningStep ? (
                <>
                  <svg className="animate-spin" width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="6" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                    <path d="M8 2a6 6 0 016 6" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  Processing…
                </>
              ) : selectedFiles.length > 0 ? (
                `Upload & Inspect (${selectedFiles.length})`
              ) : (
                "Capture Photo"
              )}
            </button>
            {selectedFiles.length > 0 && selectedFiles.length < 8 && !scanningStep && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-full font-semibold text-xs px-3.5 cursor-pointer iris-press"
                style={{
                  height: 40,
                  background: "rgba(255,255,255,0.12)",
                  color: "#fff",
                  border: "1px solid rgba(255,255,255,0.22)",
                }}
              >
                + Add Frame
              </button>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 py-3">
          <ActionBtn
            icon={
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <rect x="2" y="3" width="14" height="12" rx="2" stroke="var(--iris-accent)" strokeWidth="1.4" />
                <path d="M6 9l2 2 4-4" stroke="var(--iris-accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            }
            label={selectedFiles.length > 0 ? `Add (${selectedFiles.length}/8)` : "Gallery"}
            active={selectedFiles.length > 0}
            onClick={() => fileInputRef.current?.click()}
          />
          <ActionBtn
            icon={
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M3 3l12 12M15 3L3 15" stroke="var(--iris-accent)" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            }
            label="Clear"
            onClick={() => {
              setSelectedFiles([]);
              setError(null);
            }}
          />
          <ActionBtn
            icon={
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M3 5h12M3 9h8M3 13h6" stroke="var(--iris-accent)" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            }
            label="Manual"
            onClick={() => setShowManual(true)}
          />
        </div>
      </div>

      <BottomNav active={activeTab} onNav={onNav} />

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
        <NotificationsPanel items={notifications} onClose={() => setShowNotifs(false)} />
      )}
    </div>
  );
}

function ActionBtn({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex-1 flex flex-col items-center gap-1 py-2.5 rounded-2xl cursor-pointer iris-press"
      style={{
        background: active ? "var(--iris-accent-soft)" : "var(--iris-surface)",
        border: `1.5px solid ${active ? "var(--iris-accent)" : "var(--iris-border)"}`,
        boxShadow: "0 2px 10px -6px rgba(10,61,71,0.16)",
      }}
    >
      {icon}
      <span className="text-xs font-semibold tabular-nums" style={{ color: active ? "var(--iris-accent)" : "var(--iris-ink-body)" }}>
        {label}
      </span>
    </button>
  );
}
