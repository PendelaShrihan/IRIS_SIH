"use client";

import { useRef, useState } from "react";
import { api, type ConsumerScanOut } from "@/lib/api";
import { triggerHaptic } from "@/utils/haptics";
import {
  AppHeader,
  Badge,
  Banner,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  Field,
  IconButton,
  Input,
  SectionLabel,
  TextArea,
} from "@/components/ds";
import StatusBar from "@/components/StatusBar";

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
      triggerHaptic(res.status === "COMPLIANT" ? "success" : "warning");
      setScanResult(res);
      setTab("result");
    } catch (err) {
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : "Scan failed.");
    } finally {
      setScanning(false);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleScanBarcode() {
    if (!barcode.trim()) {
      triggerHaptic("error");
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
      triggerHaptic(res.status === "COMPLIANT" ? "success" : "warning");
      setScanResult(res);
      setTab("result");
    } catch (err) {
      triggerHaptic("error");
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
      triggerHaptic("success");
      setComplaintSuccess(`Complaint logged (${created.id.slice(0, 8).toUpperCase()})`);
      setShowComplaint(false);
      setIssueSummary("");
    } catch (err) {
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : "Failed to submit complaint.");
    } finally {
      setSubmittingComplaint(false);
    }
  }

  const isNonCompliant = scanResult?.status === "NON_COMPLIANT";
  const isCompliant = scanResult?.status === "COMPLIANT";

  return (
    <div className="flex flex-col h-full w-full relative" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      <AppHeader
        title="Verify Packaged Product"
        subtitle="Instant LMPC declaration check before you buy"
        rightSlot={
          <div className="flex items-center gap-2">
            <Badge tone="pass">Public</Badge>
            <IconButton label="Exit Consumer Mode" variant="subtle" onClick={onLogout}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M6 14H3a1 1 0 01-1-1V3a1 1 0 011-1h3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M10 11l4-3.5L10 4M14 7.5H6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </IconButton>
          </div>
        }
        bottomSlot={
          <div
            className="flex gap-1 p-1 rounded-[var(--radius-sm)]"
            role="tablist"
            aria-label="Consumer sections"
            style={{ background: "var(--iris-seg-track)", border: "1px solid var(--iris-seg-border)" }}
          >
            {(["scan", "result", "faq"] as ConsumerTab[]).map((t) => {
              const active = tab === t;
              return (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t)}
                  className="flex-1 min-h-[34px] py-1.5 rounded-[var(--radius-xs)] t-caption font-semibold cursor-pointer iris-press"
                  style={{
                    background: active ? "var(--iris-seg-active)" : "transparent",
                    color: active ? "var(--iris-seg-ink)" : "var(--iris-seg-ink-muted)",
                    boxShadow: active ? "var(--iris-seg-shadow)" : "none",
                  }}
                >
                  {t === "scan" ? "Scanner" : t === "result" ? "Last Result" : "Your Rights"}
                </button>
              );
            })}
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        {error && (
          <div className="px-5 pt-3">
            <Banner tone="fail" onDismiss={() => setError(null)}>
              {error}
            </Banner>
          </div>
        )}

        {complaintSuccess && (
          <div className="px-5 pt-3">
            <Banner tone="pass" onDismiss={() => setComplaintSuccess(null)}>
              {complaintSuccess}
            </Banner>
          </div>
        )}

        {tab === "scan" && (
          <div className="flex flex-col px-5 py-4 gap-3.5 anim-fade-up">
            <Banner tone="info">
              Upload a <strong>clear close-up label photo</strong> or enter a <strong>barcode</strong> (e.g.{" "}
              <code className="font-mono font-semibold">8901030895528</code>) to verify declarations.
            </Banner>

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

            {/* Viewfinder */}
            <div
              className="relative rounded-[var(--radius-xl)] overflow-hidden flex flex-col items-center justify-center p-5"
              style={{
                background: "var(--iris-lens-bg)",
                height: 224,
                border: "1px solid var(--iris-border)",
              }}
            >
              <div className="absolute top-3.5 left-3.5 w-6 h-6 rounded-tl-xl pointer-events-none" style={{ borderTop: "2.5px solid var(--iris-brand)", borderLeft: "2.5px solid var(--iris-brand)" }} />
              <div className="absolute top-3.5 right-3.5 w-6 h-6 rounded-tr-xl pointer-events-none" style={{ borderTop: "2.5px solid var(--iris-brand)", borderRight: "2.5px solid var(--iris-brand)" }} />
              <div className="absolute bottom-3.5 left-3.5 w-6 h-6 rounded-bl-xl pointer-events-none" style={{ borderBottom: "2.5px solid var(--iris-brand)", borderLeft: "2.5px solid var(--iris-brand)" }} />
              <div className="absolute bottom-3.5 right-3.5 w-6 h-6 rounded-br-xl pointer-events-none" style={{ borderBottom: "2.5px solid var(--iris-brand)", borderRight: "2.5px solid var(--iris-brand)" }} />

              {scanning && (
                <div
                  className="absolute inset-x-6 h-0.5 pointer-events-none anim-scan-beam"
                  style={{ background: "var(--iris-brand)" }}
                  aria-hidden="true"
                />
              )}

              <div className="flex flex-col items-center gap-3 text-center mb-10">
                <p className="t-caption px-4" style={{ color: "var(--iris-lens-fg-muted)" }}>
                  {scanning
                    ? "Running OCR & LMPC checks…"
                    : selectedFile
                    ? selectedFile.name
                    : "Align label inside frame"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={scanning}
                className="absolute bottom-4 left-1/2 -translate-x-1/2 min-h-[40px] rounded-[var(--radius-pill)] t-caption font-semibold px-5 cursor-pointer whitespace-nowrap iris-press"
                style={{
                  background: "var(--iris-lens-fg)",
                  color: "var(--iris-lens-bg)",
                }}
              >
                {scanning ? "Verifying…" : "Upload Label Photo"}
              </button>
            </div>

            <Card className="flex flex-col gap-2.5">
              <Field label="Or Verify by Barcode / GTIN">
                <div className="flex gap-2">
                  <div className="flex-1 min-w-0">
                    <Input
                      type="text"
                      placeholder="e.g. 8901030895528"
                      value={barcode}
                      onChange={(e) => setBarcode(e.target.value)}
                      className="font-mono"
                    />
                  </div>
                  <Button size="md" disabled={scanning || !barcode.trim()} onClick={handleScanBarcode}>
                    Check
                  </Button>
                </div>
              </Field>
            </Card>

            <Card className="flex flex-col gap-2.5">
              <SectionLabel className="mb-0 px-0">Capture Checklist</SectionLabel>
              {[
                "Frame the label closely 15–20 cm from the lens",
                "Tilt slightly if foil reflects overhead flash",
                "Ensure MRP, Net Weight, and Manufacturer block are visible",
              ].map((tip, idx) => (
                <div key={tip} className="flex items-center gap-2.5 py-0.5">
                  <span
                    className="w-5 h-5 rounded-[var(--radius-pill)] flex items-center justify-center text-[10px] font-bold tabular-nums flex-shrink-0"
                    style={{ background: "var(--iris-brand-soft)", color: "var(--iris-brand)" }}
                  >
                    {idx + 1}
                  </span>
                  <p className="t-caption leading-snug" style={{ color: "var(--iris-ink-body)" }}>
                    {tip}
                  </p>
                </div>
              ))}
            </Card>
          </div>
        )}

        {tab === "result" && (
          <div className="px-5 py-4 flex flex-col gap-4 anim-fade-up">
            {!scanResult ? (
              <EmptyState
                title="No product scanned yet"
                description="Upload a label photo or enter a barcode in the Scanner tab."
                actionLabel="Go to Scanner"
                onAction={() => setTab("scan")}
              />
            ) : (
              <>
                <div
                  className="rounded-[var(--radius-md)] p-4 flex items-center gap-3 anim-pop shrink-0"
                  style={{
                    background: isNonCompliant
                      ? "var(--iris-fail-solid)"
                      : isCompliant
                      ? "var(--iris-pass-solid)"
                      : "var(--iris-warn-solid)",
                    color: "#ffffff",
                  }}
                >
                  <div
                    className="w-11 h-11 rounded-[var(--radius-sm)] flex items-center justify-center font-bold text-lg flex-shrink-0"
                    style={{ background: "rgba(255,255,255,0.2)" }}
                    aria-hidden="true"
                  >
                    {isNonCompliant ? "!" : isCompliant ? "✓" : "?"}
                  </div>
                  <div className="min-w-0">
                    <p className="t-headline text-white leading-tight">
                      {isNonCompliant ? "Issue Found" : isCompliant ? "Compliant Product" : "Verification Incomplete"}
                    </p>
                    <p className="t-caption text-white/90 font-mono truncate mt-0.5">
                      {scanResult.decision_reason || scanResult.status}
                    </p>
                  </div>
                </div>

                <Card className="flex flex-col gap-1">
                  <p className="t-headline" style={{ color: "var(--iris-ink-strong)" }}>
                    {scanResult.product_name || "Packaged Product"}
                  </p>
                  {scanResult.brand && (
                    <p className="t-caption" style={{ color: "var(--iris-ink-muted)" }}>
                      Brand: {scanResult.brand}
                    </p>
                  )}
                  <p className="t-caption font-mono" style={{ color: "var(--iris-ink-muted)" }}>
                    Barcode: {scanResult.barcode || "—"} {scanResult.category_id ? `· ${scanResult.category_id}` : ""}
                  </p>
                </Card>

                {scanResult.fields.length > 0 && (
                  <Card padded={false} overflowHidden>
                    <div
                      className="px-4 py-2.5"
                      style={{ background: "var(--iris-surface-2)", borderBottom: "1px solid var(--iris-divider)" }}
                    >
                      <p className="t-micro" style={{ color: "var(--iris-ink-muted)" }}>
                        Verified Label Fields
                      </p>
                    </div>
                    {scanResult.fields.map((f, i) => (
                      <div
                        key={f.field_name}
                        className="flex items-center gap-3 px-4 py-3 anim-fade-up"
                        style={{
                          animationDelay: `${i * 30}ms`,
                          borderBottom: i < scanResult.fields.length - 1 ? "1px solid var(--iris-divider)" : "none",
                        }}
                      >
                        <span
                          className="w-6 h-6 rounded-[var(--radius-pill)] flex items-center justify-center t-caption font-bold flex-shrink-0"
                          style={{
                            background:
                              f.status === "PASS"
                                ? "var(--iris-pass-soft)"
                                : f.status === "FAIL"
                                ? "var(--iris-fail-soft)"
                                : "var(--iris-warn-soft)",
                            color:
                              f.status === "PASS"
                                ? "var(--iris-pass-fg)"
                                : f.status === "FAIL"
                                ? "var(--iris-fail-fg)"
                                : "var(--iris-warn-fg)",
                          }}
                          aria-hidden="true"
                        >
                          {f.status === "PASS" ? "✓" : f.status === "FAIL" ? "✕" : "!"}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="t-micro" style={{ color: "var(--iris-ink-muted)" }}>
                            {f.label}
                          </p>
                          <p
                            className="t-body font-medium truncate tabular-nums"
                            style={{ color: f.status === "FAIL" ? "var(--iris-fail-fg)" : "var(--iris-ink-strong)" }}
                          >
                            {f.value ? `${f.value}${f.unit ? ` ${f.unit}` : ""}` : "Not detected"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </Card>
                )}

                {scanResult.status === "REVIEW_REQUIRED" && (
                  <Card
                    style={{ background: "var(--iris-warn-soft)", borderColor: "var(--iris-warn-border)" }}
                    className="flex flex-col gap-2"
                  >
                    <p className="t-micro" style={{ color: "var(--iris-warn-fg)" }}>
                      Why Verification Is Incomplete
                    </p>
                    <p className="t-caption leading-relaxed" style={{ color: "var(--iris-ink-body)" }}>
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
                          <Badge key={req.key} tone="warn">
                            Missing: {req.label}
                          </Badge>
                        ))}
                    </div>
                  </Card>
                )}

                {scanResult.violations.length > 0 && (
                  <Card style={{ background: "var(--iris-fail-soft)", borderColor: "var(--iris-fail-border)" }}>
                    <p className="t-micro mb-1.5" style={{ color: "var(--iris-fail-fg)" }}>
                      Detected Violations
                    </p>
                    <ul className="list-disc pl-4 t-caption space-y-1 font-mono" style={{ color: "var(--iris-ink-strong)" }}>
                      {scanResult.violations.map((v, idx) => (
                        <li key={idx}>{v}</li>
                      ))}
                    </ul>
                  </Card>
                )}

                <div className="flex gap-3 pb-4">
                  <Button className="flex-1" size="lg" onClick={() => setTab("scan")}>
                    Scan Another
                  </Button>
                  <Button variant="outlineDanger" className="flex-1" size="lg" onClick={() => setShowComplaint(true)}>
                    Report Issue
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        {tab === "faq" && (
          <div className="px-5 py-4 flex flex-col gap-3 anim-fade-up">
            <Card>
              <p className="t-headline mb-1" style={{ color: "var(--iris-ink-strong)" }}>
                Know Your Rights as a Consumer
              </p>
              <p className="t-caption leading-relaxed" style={{ color: "var(--iris-ink-muted)" }}>
                Under the Legal Metrology Act 2009, every pre-packaged commodity must carry mandatory statutory declarations.
              </p>
            </Card>

            {FAQS.map((faq, i) => {
              const expanded = openFaq === i;
              return (
                <Card key={faq.q} padded={false} overflowHidden interactive>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenFaq(expanded ? null : i)}
                    className="w-full text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between px-4 py-3.5">
                      <p className="t-body font-semibold flex-1 pr-2" style={{ color: "var(--iris-ink-strong)" }}>
                        {faq.q}
                      </p>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                        aria-hidden="true"
                        style={{
                          transform: expanded ? "rotate(180deg)" : "none",
                          transition: "transform var(--dur-base) var(--ease-standard)",
                          flexShrink: 0,
                          color: "var(--iris-ink-muted)",
                        }}
                      >
                        <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    {expanded && (
                      <div className="px-4 pb-4 anim-fade-up" style={{ borderTop: "1px solid var(--iris-divider)" }}>
                        <p className="t-caption leading-relaxed mt-2.5" style={{ color: "var(--iris-ink-body)" }}>
                          {faq.a}
                        </p>
                      </div>
                    )}
                  </button>
                </Card>
              );
            })}

            <Card className="flex items-center gap-3 mt-1" style={{ borderColor: "var(--iris-border-strong)" }}>
              <div
                className="w-10 h-10 rounded-[var(--radius-sm)] flex items-center justify-center flex-shrink-0"
                style={{ background: "var(--iris-brand-soft)", color: "var(--iris-brand)" }}
                aria-hidden="true"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path
                    d="M3.5 3h3l1.3 3.4-1.6 1.2a9 9 0 004.2 4.2l1.2-1.6L15 11.5v3a1 1 0 01-1 1A11 11 0 012.5 4a1 1 0 011-1z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div>
                <p className="t-headline" style={{ color: "var(--iris-ink-strong)" }}>
                  National Consumer Helpline
                </p>
                <p className="t-caption font-bold font-mono tabular-nums" style={{ color: "var(--iris-brand)" }}>
                  1800-11-4000
                </p>
                <p className="text-[11px]" style={{ color: "var(--iris-ink-subtle)" }}>
                  Toll-Free · Mon–Sat 9 AM – 6 PM
                </p>
              </div>
            </Card>
          </div>
        )}
      </div>

      <BottomSheet
        open={showComplaint}
        title="Report Packaging Violation"
        subtitle="Goes directly to Legal Metrology queue"
        onClose={() => setShowComplaint(false)}
        footer={
          <Button
            type="submit"
            form="complaint-form"
            variant="danger"
            fullWidth
            size="lg"
            loading={submittingComplaint}
            disabled={!issueSummary.trim()}
            style={{ background: "var(--iris-fail-solid)", color: "#ffffff", border: "none" }}
          >
            Submit Complaint
          </Button>
        }
      >
        <form id="complaint-form" onSubmit={handleSubmitComplaint} className="flex flex-col gap-3">
          <Field label="Issue Description">
            <TextArea
              required
              rows={3}
              placeholder="Describe the missing declaration, over-stickering, or MRP issue…"
              value={issueSummary}
              onChange={(e) => setIssueSummary(e.target.value)}
            />
          </Field>
          <Field label="Store / Location" hint="Optional">
            <Input
              type="text"
              placeholder="Store name & city"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </Field>
          <Field label="Contact Info" hint="Optional">
            <Input
              type="text"
              placeholder="Email or phone"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />
          </Field>
        </form>
      </BottomSheet>
    </div>
  );
}
