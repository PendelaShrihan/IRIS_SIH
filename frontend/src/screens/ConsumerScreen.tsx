import { useRef, useState } from "react";
import { api, type ConsumerScanOut } from "@/lib/api";
import StatusBar from "@/components/StatusBar";
import ThemeSwitcher from "@/components/ThemeSwitcher";

interface Props {
  token?: string | null;
  onLogout: () => void;
}

type ConsumerTab = "scan" | "result" | "faq";

const FAQS = [
  {
    q: "What is MRP?",
    a: "Maximum Retail Price (MRP) is the highest price a product can legally be sold at in India, inclusive of all taxes. No retailer can charge above MRP.",
  },
  {
    q: "Why does the expiry date matter?",
    a: "Missing or incorrect expiry dates are a violation of the FSS Act 2006. Consuming expired food products poses health risks. Always check before purchase.",
  },
  {
    q: "What is an FSSAI number?",
    a: "The Food Safety and Standards Authority of India (FSSAI) licence number certifies that a food manufacturer complies with food safety regulations. Verify it at fssai.gov.in.",
  },
  {
    q: "What should I do if MRP is wrong?",
    a: "File a consumer complaint with the National Consumer Helpline at 1800-11-4000 or visit consumerhelpline.gov.in. You may also approach the State Legal Metrology office.",
  },
  {
    q: "Can I report a violation?",
    a: 'Yes. Use the "Report Issue" button after scanning, or call 1800-11-4000. Your report goes directly into the Legal Metrology compliance queue.',
  },
];

export default function ConsumerScreen({ token, onLogout }: Props) {
  const [tab, setTab] = useState<ConsumerTab>("scan");
  const [scanning, setScanning] = useState(false);
  const [barcode, setBarcode] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [scanResult, setScanResult] = useState<ConsumerScanOut | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const [showComplaint, setShowComplaint] = useState(false);
  const [issueSummary, setIssueSummary] = useState("");
  const [location, setLocation] = useState("");
  const [contact, setContact] = useState("");
  const [submittingComplaint, setSubmittingComplaint] = useState(false);
  const [complaintSuccess, setComplaintSuccess] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleScanImage(fileToSend: File) {
    setError(null);
    setScanning(true);
    try {
      const fd = new FormData();
      fd.append("file", fileToSend);
      if (barcode.trim()) fd.append("barcode", barcode.trim());
      const res = await api.consumerScan(fd, token);
      setScanResult(res);
      setTab("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed.");
    } finally {
      setScanning(false);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleScanBarcode() {
    if (!barcode.trim()) {
      setError("Enter a product barcode to verify.");
      return;
    }
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setError(null);
    setScanning(true);
    try {
      const fd = new FormData();
      fd.append("barcode", barcode.trim());
      const res = await api.consumerScan(fd, token);
      setScanResult(res);
      setTab("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Barcode lookup failed.");
    } finally {
      setScanning(false);
    }
  }

  async function handleSubmitComplaint(e: React.FormEvent) {
    e.preventDefault();
    if (!issueSummary.trim()) return;
    setSubmittingComplaint(true);
    setError(null);
    try {
      const created = await api.submitConsumerComplaint(
        {
          barcode: scanResult?.barcode || barcode.trim() || undefined,
          product_name: scanResult?.product_name || "Packaged Commodity",
          field_name: scanResult?.violations[0] || undefined,
          issue_summary: issueSummary.trim(),
          location: location.trim() || undefined,
          reporter_contact: contact.trim() || undefined,
        },
        token
      );
      setComplaintSuccess(`Complaint logged (${created.id.slice(0, 8).toUpperCase()})`);
      setShowComplaint(false);
      setIssueSummary("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit complaint.");
    } finally {
      setSubmittingComplaint(false);
    }
  }

  const isNonCompliant = scanResult?.status === "NON_COMPLIANT";
  const isCompliant = scanResult?.status === "COMPLIANT";

  return (
    <div className="flex flex-col h-full relative" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      {/* Header */}
      <div className="px-5 pt-2 pb-3.5 iris-header">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
            style={{ background: "#dcfce7", color: "#15803d", border: "1px solid #bbf7d0" }}
          >
            Public Portal
          </span>
          <ThemeSwitcher variant="pill" />
        </div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold leading-tight" style={{ color: "var(--iris-ink-strong)" }}>
              Verify Packaged Product
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
              Instant LMPC declaration check before you buy
            </p>
          </div>
          <button
            onClick={onLogout}
            className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer iris-press"
            style={{ background: "var(--iris-surface-2)", border: "1.5px solid var(--iris-border)" }}
            title="Exit Consumer Mode"
            aria-label="Exit Consumer Mode"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M6 14H3a1 1 0 01-1-1V3a1 1 0 011-1h3" stroke="var(--iris-ink-body)" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M10 11l4-3.5L10 4M14 7.5H6" stroke="var(--iris-ink-body)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {/* Segmented Control */}
        <div className="flex gap-1 mt-3 p-1 rounded-xl" style={{ background: "var(--iris-surface-chip)" }}>
          {(["scan", "result", "faq"] as ConsumerTab[]).map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                className="flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all duration-150 iris-press"
                style={{
                  background: active ? "var(--iris-surface)" : "transparent",
                  color: active ? "var(--iris-ink-strong)" : "var(--iris-ink-muted)",
                  boxShadow: active ? "0 1px 3px rgba(10,61,71,0.12)" : "none",
                }}
              >
                {t === "scan" ? "Scanner" : t === "result" ? "Last Result" : "Your Rights"}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {error && (
          <div
            className="mx-5 mt-3 rounded-xl px-3.5 py-2.5 text-xs font-medium anim-pop"
            style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}
          >
            {error}
          </div>
        )}

        {complaintSuccess && (
          <div
            className="mx-5 mt-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold anim-pop"
            style={{ background: "#f0fdf4", color: "#15803d", border: "1px solid #bbf7d0" }}
          >
            {complaintSuccess}
          </div>
        )}

        {tab === "scan" && (
          <div className="flex flex-col px-5 py-4 gap-3.5 anim-fade-up">
            <div
              className="rounded-2xl p-3.5 flex items-start gap-3"
              style={{ background: "var(--iris-accent-soft)", border: "1px solid var(--iris-accent-border)" }}
            >
              <svg width="17" height="17" viewBox="0 0 18 18" fill="none" className="flex-shrink-0 mt-0.5">
                <circle cx="9" cy="9" r="7" stroke="var(--iris-accent)" strokeWidth="1.4" />
                <path d="M9 8v5" stroke="var(--iris-accent)" strokeWidth="1.4" strokeLinecap="round" />
                <circle cx="9" cy="5.7" r="0.8" fill="var(--iris-accent)" />
              </svg>
              <p className="text-xs leading-relaxed" style={{ color: "var(--iris-ink-strong)" }}>
                Upload a <strong>clear close-up label photo</strong> or enter a <strong>barcode</strong> (e.g.{" "}
                <code className="font-mono font-medium">8901030895528</code>) to verify declarations.
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setSelectedFile(f);
                if (f) handleScanImage(f);
              }}
            />

            {/* Calibrated Viewfinder */}
            <div
              className="relative rounded-3xl overflow-hidden flex flex-col items-center justify-center p-5"
              style={{
                background: "radial-gradient(circle at 50% 35%, #112638 0%, #07121c 100%)",
                height: 224,
                boxShadow: "0 18px 34px -14px rgba(10,37,51,0.55)",
                border: "1px solid rgba(77,217,240,0.18)",
              }}
            >
              {/* Optical Corner Brackets */}
              <div className="absolute top-3.5 left-3.5 w-4 h-4 border-t-2 border-l-2 rounded-tl border-[#4dd9f0]/55 pointer-events-none" />
              <div className="absolute top-3.5 right-3.5 w-4 h-4 border-t-2 border-r-2 rounded-tr border-[#4dd9f0]/55 pointer-events-none" />
              <div className="absolute bottom-3.5 left-3.5 w-4 h-4 border-b-2 border-l-2 rounded-bl border-[#4dd9f0]/55 pointer-events-none" />
              <div className="absolute bottom-3.5 right-3.5 w-4 h-4 border-b-2 border-r-2 rounded-br border-[#4dd9f0]/55 pointer-events-none" />

              {scanning && (
                <div
                  className="absolute inset-x-4 h-0.5 pointer-events-none anim-scan-beam"
                  style={{
                    background: "linear-gradient(90deg, transparent 0%, #4dd9f0 50%, transparent 100%)",
                    boxShadow: "0 0 12px rgba(77,217,240,0.8)",
                  }}
                />
              )}

              <div className="flex flex-col items-center gap-3 text-center mb-8">
                <div
                  className="w-14 h-14 rounded-2xl border flex items-center justify-center transition-colors"
                  style={{
                    borderColor: scanning ? "#4dd9f0" : "rgba(77,217,240,0.35)",
                    background: scanning ? "rgba(77,217,240,0.12)" : "rgba(77,217,240,0.06)",
                  }}
                >
                  <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
                    <rect x="3" y="3" width="10" height="10" rx="1.5" stroke="rgba(255,255,255,0.85)" strokeWidth="1.5" />
                    <rect x="23" y="3" width="10" height="10" rx="1.5" stroke="rgba(255,255,255,0.85)" strokeWidth="1.5" />
                    <rect x="3" y="23" width="10" height="10" rx="1.5" stroke="rgba(255,255,255,0.85)" strokeWidth="1.5" />
                    <path d="M23 26h4m4 0h-4m0 0v-3m0 3v4" stroke="rgba(255,255,255,0.85)" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </div>
                <p className="text-xs font-medium px-4" style={{ color: "rgba(255,255,255,0.78)" }}>
                  {scanning
                    ? "Running OCR & LMPC checks…"
                    : selectedFile
                    ? selectedFile.name
                    : "Upload a label photo to scan"}
                </p>
              </div>

              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={scanning}
                className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full font-bold text-sm px-6 cursor-pointer whitespace-nowrap iris-press font-display"
                style={{
                  height: 40,
                  background: "linear-gradient(135deg,#0f5f6e,#1a7f92)",
                  color: "#fff",
                  boxShadow: "0 8px 20px -4px rgba(26,127,146,0.55)",
                }}
              >
                {scanning ? "Verifying…" : "Upload Label Photo"}
              </button>
            </div>

            {/* Barcode Lookup */}
            <div className="rounded-2xl p-4 flex flex-col gap-2.5 iris-card">
              <label className="text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: "var(--iris-ink-muted)" }}>
                Or Verify by Barcode / GTIN
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. 8901030895528"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  className="flex-1 px-3 py-2.5 rounded-xl text-sm outline-none font-mono iris-input-shell"
                  style={{ background: "var(--iris-surface-input)", border: "1.5px solid var(--iris-border)", color: "var(--iris-ink)" }}
                />
                <button
                  onClick={handleScanBarcode}
                  disabled={scanning || !barcode.trim()}
                  className="px-4 rounded-xl text-xs font-bold cursor-pointer iris-press font-display"
                  style={{
                    background: barcode.trim() ? "#0f5f6e" : "var(--iris-surface-chip)",
                    color: barcode.trim() ? "#fff" : "var(--iris-ink-subtle)",
                  }}
                >
                  Check
                </button>
              </div>
            </div>

            {/* Tips */}
            <div className="rounded-2xl p-4 iris-card flex flex-col gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: "var(--iris-ink-subtle)" }}>
                Capture Checklist
              </p>
              {[
                "Frame the label closely 15–20 cm from the lens",
                "Tilt slightly if foil reflects overhead flash",
                "Ensure MRP, Net Weight, and Manufacturer block are visible",
              ].map((tip, idx) => (
                <div key={tip} className="flex items-center gap-2.5 py-0.5">
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold tabular-nums flex-shrink-0"
                    style={{ background: "var(--iris-accent-soft)", color: "var(--iris-accent)" }}
                  >
                    {idx + 1}
                  </span>
                  <p className="text-xs leading-snug" style={{ color: "var(--iris-ink-body)" }}>
                    {tip}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "result" && (
          <div className="px-5 py-4 flex flex-col gap-4 anim-fade-up">
            {!scanResult ? (
              <div className="rounded-2xl p-8 text-center flex flex-col items-center gap-3 iris-card">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{ background: "rgba(15,95,110,0.08)", color: "#0f5f6e" }}
                >
                  <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                    <rect x="3" y="3" width="16" height="16" rx="3" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M7 11h8M11 7v8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </div>
                <p className="text-sm font-semibold" style={{ color: "#0a3d47" }}>
                  No product scanned yet
                </p>
                <p className="text-xs" style={{ color: "#94a3b8" }}>
                  Upload a label photo or enter a barcode in the Scanner tab.
                </p>
                <button
                  onClick={() => setTab("scan")}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer iris-press"
                  style={{ background: "#0f5f6e" }}
                >
                  Go to Scanner
                </button>
              </div>
            ) : (
              <>
                <div
                  className="rounded-2xl p-4 flex items-center gap-3 anim-pop"
                  style={{
                    background: isNonCompliant
                      ? "linear-gradient(135deg,#b91c1c,#dc2626)"
                      : isCompliant
                      ? "linear-gradient(135deg,#15803d,#16a34a)"
                      : "linear-gradient(135deg,#b45309,#d97706)",
                    boxShadow: "0 12px 26px -10px rgba(15,95,110,0.35)",
                  }}
                >
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-lg flex-shrink-0"
                    style={{ background: "rgba(255,255,255,0.2)" }}
                  >
                    {isNonCompliant ? "!" : isCompliant ? "✓" : "?"}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-white text-base font-display leading-tight">
                      {isNonCompliant ? "Issue Found" : isCompliant ? "Compliant Product" : "Verification Incomplete"}
                    </p>
                    <p className="text-xs text-white/90 font-mono truncate mt-0.5">
                      {scanResult.decision_reason || scanResult.status}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl p-4 flex flex-col gap-1 iris-card">
                  <p className="font-bold text-sm font-display" style={{ color: "var(--iris-ink-strong)" }}>
                    {scanResult.product_name || "Packaged Product"}
                  </p>
                  {scanResult.brand && (
                    <p className="text-xs" style={{ color: "var(--iris-ink-muted)" }}>
                      Brand: {scanResult.brand}
                    </p>
                  )}
                  <p className="text-xs font-mono" style={{ color: "var(--iris-ink-muted)" }}>
                    Barcode: {scanResult.barcode || "—"} {scanResult.category_id ? `· ${scanResult.category_id}` : ""}
                  </p>
                </div>

                {scanResult.fields.length > 0 && (
                  <div className="rounded-2xl overflow-hidden iris-card">
                    <div className="px-4 py-2.5" style={{ background: "var(--iris-surface-2)", borderBottom: "1px solid var(--iris-border)" }}>
                      <p className="text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: "var(--iris-ink-muted)" }}>
                        Verified Label Fields
                      </p>
                    </div>
                    {scanResult.fields.map((f, i) => (
                      <div
                        key={f.field_name}
                        className="flex items-center gap-3 px-4 py-3 anim-fade-up"
                        style={{
                          animationDelay: `${i * 35}ms`,
                          borderBottom: i < scanResult.fields.length - 1 ? "1px solid var(--iris-divider)" : "none",
                        }}
                      >
                        <span
                          className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                          style={{
                            background: f.status === "PASS" ? "#dcfce7" : f.status === "FAIL" ? "#fee2e2" : "#fef3c7",
                            color: f.status === "PASS" ? "#15803d" : f.status === "FAIL" ? "#dc2626" : "#b45309",
                          }}
                        >
                          {f.status === "PASS" ? "✓" : f.status === "FAIL" ? "✕" : "!"}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--iris-ink-muted)" }}>
                            {f.label}
                          </p>
                          <p className="text-sm font-medium truncate tabular-nums" style={{ color: f.status === "FAIL" ? "#dc2626" : "var(--iris-ink-strong)" }}>
                            {f.value ? `${f.value}${f.unit ? ` ${f.unit}` : ""}` : "Not detected"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {scanResult.status === "REVIEW_REQUIRED" && (
                  <div className="rounded-2xl p-4 flex flex-col gap-2" style={{ background: "#fffbeb", border: "1px solid #fde68a" }}>
                    <p className="text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: "#b45309" }}>
                      Why Verification Is Incomplete
                    </p>
                    <p className="text-xs leading-relaxed" style={{ color: "#78350f" }}>
                      LMPC compliance requires all mandatory declarations to be clearly visible. Missing from this frame:
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-0.5">
                      {[
                        { key: "mrp", label: "MRP" },
                        { key: "net_quantity", label: "Net Quantity" },
                        { key: "manufacturer", label: "Manufacturer" },
                        { key: "manufacture_date", label: "Mfg Date" },
                        { key: "consumer_care", label: "Customer Care" },
                      ]
                        .filter((req) => {
                          const found = scanResult.fields.find((f) => f.field_name === req.key);
                          return !found || !found.value || found.status === "FAIL";
                        })
                        .map((req) => (
                          <span
                            key={req.key}
                            className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                            style={{ background: "#fef3c7", color: "#92400e", border: "1px solid #fcd34d" }}
                          >
                            Missing: {req.label}
                          </span>
                        ))}
                    </div>
                  </div>
                )}

                {scanResult.violations.length > 0 && (
                  <div className="rounded-2xl p-4" style={{ background: "#fff7ed", border: "1px solid #fed7aa" }}>
                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] mb-1.5" style={{ color: "#c2410c" }}>
                      Detected Violations
                    </p>
                    <ul className="list-disc pl-4 text-xs space-y-1 font-mono" style={{ color: "#7c2d12" }}>
                      {scanResult.violations.map((v, idx) => (
                        <li key={idx}>{v}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex gap-3 pb-4">
                  <button
                    onClick={() => setTab("scan")}
                    className="flex-1 rounded-2xl py-3 font-bold text-sm text-white cursor-pointer iris-press font-display"
                    style={{
                      background: "linear-gradient(135deg,#0f5f6e,#1a7f92)",
                      boxShadow: "0 8px 18px -6px rgba(15,95,110,0.45)",
                    }}
                  >
                    Scan Another
                  </button>
                  <button
                    onClick={() => setShowComplaint(true)}
                    className="flex-1 rounded-2xl py-3 font-bold text-sm cursor-pointer iris-press font-display"
                    style={{ background: "#fff", color: "#dc2626", border: "1.5px solid #fecaca" }}
                  >
                    Report Issue
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {tab === "faq" && (
          <div className="px-5 py-4 flex flex-col gap-3 anim-fade-up">
            <div
              className="rounded-2xl p-4"
              style={{
                background: "linear-gradient(135deg,#0a3d47 0%,#0f5f6e 60%,#1a7f92 100%)",
                boxShadow: "0 12px 24px -10px rgba(15,95,110,0.45)",
              }}
            >
              <p className="font-bold text-white text-sm mb-1 font-display">Know Your Rights as a Consumer</p>
              <p className="text-xs text-white/80 leading-relaxed">
                Under the Legal Metrology Act 2009, every pre-packaged commodity must carry mandatory statutory declarations.
              </p>
            </div>

            {FAQS.map((faq, i) => (
              <button
                key={i}
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full text-left rounded-2xl overflow-hidden cursor-pointer iris-card iris-card-hover"
              >
                <div className="flex items-center justify-between px-4 py-3.5">
                  <p className="text-sm font-semibold flex-1 text-left pr-2 font-display" style={{ color: "var(--iris-ink-strong)" }}>
                    {faq.q}
                  </p>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    style={{ transform: openFaq === i ? "rotate(180deg)" : "none", transition: "transform 200ms ease", flexShrink: 0 }}
                  >
                    <path d="M4 6l4 4 4-4" stroke="var(--iris-ink-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                {openFaq === i && (
                  <div className="px-4 pb-4 anim-fade-up" style={{ borderTop: "1px solid var(--iris-divider)" }}>
                    <p className="text-xs leading-relaxed mt-2.5" style={{ color: "var(--iris-ink-body)" }}>
                      {faq.a}
                    </p>
                  </div>
                )}
              </button>
            ))}

            <div className="rounded-2xl p-4 flex items-center gap-3 mt-1 iris-card" style={{ borderColor: "var(--iris-accent-border)" }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "var(--iris-accent-soft)" }}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path
                    d="M3.5 3h3l1.3 3.4-1.6 1.2a9 9 0 004.2 4.2l1.2-1.6L15 11.5v3a1 1 0 01-1 1A11 11 0 012.5 4a1 1 0 011-1z"
                    stroke="var(--iris-accent)"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div>
                <p className="text-sm font-bold font-display" style={{ color: "var(--iris-ink-strong)" }}>
                  National Consumer Helpline
                </p>
                <p className="text-xs font-bold font-mono tabular-nums" style={{ color: "var(--iris-accent)" }}>
                  1800-11-4000
                </p>
                <p className="text-[11px]" style={{ color: "var(--iris-ink-subtle)" }}>
                  Toll-Free · Mon–Sat 9 AM – 6 PM
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Complaint Sheet */}
      {showComplaint && (
        <div className="absolute inset-0 flex flex-col z-50 iris-backdrop">
          <div className="flex-1" onClick={() => setShowComplaint(false)} />
          <form
            onSubmit={handleSubmitComplaint}
            className="rounded-t-[28px] p-5 flex flex-col gap-3 anim-sheet-up"
            style={{ background: "var(--iris-bg)", boxShadow: "0 -14px 40px rgba(8,22,34,0.28)" }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base font-display" style={{ color: "var(--iris-ink-strong)" }}>
                Report Packaging Violation
              </h3>
              <button
                type="button"
                onClick={() => setShowComplaint(false)}
                className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 cursor-pointer iris-press"
              >
                Close
              </button>
            </div>
            <textarea
              required
              rows={3}
              placeholder="Describe the missing declaration, over-stickering, or MRP issue…"
              value={issueSummary}
              onChange={(e) => setIssueSummary(e.target.value)}
              className="w-full p-3 rounded-xl text-sm outline-none iris-input-shell"
              style={{ background: "var(--iris-surface)", border: "1.5px solid var(--iris-border)", color: "var(--iris-ink)" }}
            />
            <input
              type="text"
              placeholder="Store / Location (optional)"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full p-3 rounded-xl text-sm outline-none iris-input-shell"
              style={{ background: "var(--iris-surface)", border: "1.5px solid var(--iris-border)", color: "var(--iris-ink)" }}
            />
            <input
              type="text"
              placeholder="Email or phone (optional)"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              className="w-full p-3 rounded-xl text-sm outline-none iris-input-shell"
              style={{ background: "var(--iris-surface)", border: "1.5px solid var(--iris-border)", color: "var(--iris-ink)" }}
            />
            <button
              type="submit"
              disabled={submittingComplaint || !issueSummary.trim()}
              className="w-full py-3.5 rounded-xl font-bold text-sm text-white cursor-pointer iris-press font-display"
              style={{ background: "#dc2626" }}
            >
              {submittingComplaint ? "Submitting…" : "Submit Complaint"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
