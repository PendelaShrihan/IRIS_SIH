import { useState } from "react";
import type { InspectionResultsOut, ReportOut, UserOut } from "@/lib/api";
import { formatShortDate, formatShortTime, getInitials } from "@/types/navigation";

interface Props {
  report: ReportOut;
  results: InspectionResultsOut;
  user: UserOut;
  onClose: () => void;
}

export default function ReportModal({ report, results, user, onClose }: Props) {
  const [copied, setCopied] = useState(false);

  const isNonCompliant = report.terminal_status === "NON_COMPLIANT";
  const isCompliant = report.terminal_status === "COMPLIANT";
  const findings = report.summary.findings || [];
  const passCount = findings.filter((f) => f.status === "PASS").length;
  const failCount = findings.filter((f) => f.status === "FAIL").length;
  const score = findings.length > 0 ? Math.round((passCount / findings.length) * 100) : results.score_pct ?? 0;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard may be blocked */
    }
  }

  function handleDownloadJson() {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.report_number}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="absolute inset-0 flex flex-col iris-backdrop" style={{ zIndex: 50 }}>
      <div className="flex-1 no-print" onClick={onClose} />

      <div
        className="rounded-t-[28px] flex flex-col overflow-hidden anim-sheet-up"
        style={{ background: "var(--iris-bg)", maxHeight: "94%", boxShadow: "0 -14px 44px rgba(8,22,34,0.28)" }}
      >
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0 no-print">
          <div className="w-10 h-1 rounded-full" style={{ background: "var(--iris-border-strong)" }} />
        </div>

        {/* Modal header */}
        <div className="flex items-center justify-between px-5 py-3 flex-shrink-0 no-print" style={{ borderBottom: "1px solid var(--iris-border)" }}>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "var(--iris-accent-soft)" }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="2" y="1" width="10" height="12" rx="1.5" stroke="var(--iris-accent)" strokeWidth="1.3" />
                <path d="M4.5 4.5h5M4.5 7h5M4.5 9.5h3" stroke="var(--iris-accent)" strokeWidth="1" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-bold" style={{ color: "var(--iris-ink-strong)", fontFamily: "Outfit" }}>
                Official Compliance Report
              </h3>
              <p className="text-xs font-mono" style={{ color: "var(--iris-ink-subtle)" }}>
                {report.report_number}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
            style={{ background: "var(--iris-surface-chip)" }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 2l8 8M10 2l-8 8" stroke="var(--iris-ink-muted)" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Scrollable report body */}
        <div className="overflow-y-auto flex-1 px-5 py-4 flex flex-col gap-4">
          {/* Government letterhead */}
          <div className="rounded-2xl p-4 text-center" style={{ background: "#fff", border: "2px solid #0f5f6e" }}>
            <div className="flex items-center justify-center gap-3 mb-2">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: "linear-gradient(135deg,#0f5f6e,#1a7f92)" }}
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M10 3v14M10 3l-5 4M10 3l5 4" stroke="rgba(255,255,255,0.9)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M5 7l-2 4h4l-2-4zM15 7l-2 4h4l-2-4z" stroke="rgba(255,255,255,0.9)" strokeWidth="1" strokeLinejoin="round" />
                  <path d="M3 17h14" stroke="rgba(255,255,255,0.9)" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </div>
              <div className="text-left">
                <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#0f5f6e" }}>
                  Government of India
                </p>
                <p className="text-xs" style={{ color: "#64748b" }}>
                  Ministry of Consumer Affairs
                </p>
              </div>
            </div>
            <div className="h-px w-full mb-2" style={{ background: "#e2e8f0" }} />
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#0a3d47" }}>
              Legal Metrology Compliance Report
            </p>
            <p className="text-xs mt-0.5" style={{ color: "#94a3b8" }}>
              Under Legal Metrology (Packaged Commodities) Rules, 2011
            </p>
          </div>

          {/* Verdict banner */}
          <div
            className="rounded-2xl p-4 flex items-center gap-3"
            style={{
              background: isNonCompliant
                ? "linear-gradient(135deg,#dc2626,#ef4444)"
                : isCompliant
                ? "linear-gradient(135deg,#15803d,#16a34a)"
                : "linear-gradient(135deg,#d97706,#f59e0b)",
            }}
          >
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-white font-bold text-lg"
              style={{ background: "rgba(255,255,255,0.2)" }}
            >
              {isNonCompliant ? "!" : isCompliant ? "✓" : "?"}
            </div>
            <div>
              <p className="text-base font-bold text-white" style={{ fontFamily: "Outfit" }}>
                {report.terminal_status}
              </p>
              <p className="text-xs text-white opacity-85">
                {report.summary.decision_reason || "Statutory verification summary"}
              </p>
              {findings.length > 0 && (
                <div className="flex items-center gap-2 mt-1.5">
                  <div className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: "rgba(255,255,255,0.25)", color: "#fff" }}>
                    Score: {score}%
                  </div>
                  <div className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: "rgba(255,255,255,0.25)", color: "#fff" }}>
                    {passCount}/{findings.length} passed
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Inspection details */}
          <div className="rounded-2xl overflow-hidden" style={{ background: "#fff", boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
            <div className="px-4 py-3" style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#64748b" }}>
                Inspection Details
              </p>
            </div>
            {[
              { label: "Report ID", value: report.report_number },
              { label: "Generated", value: `${formatShortDate(report.created_at)}, ${formatShortTime(report.created_at)}` },
              { label: "Inspecting Officer", value: user.full_name },
              { label: "Zone", value: user.zone || "Unspecified" },
              { label: "Category", value: results.category_id || "Unassigned" },
              { label: "Rule Version", value: results.locked_rule_version_id?.slice(0, 8) || "—" },
              { label: "Site / Location", value: results.location || "—" },
            ].map((row, i, arr) => (
              <div
                key={row.label}
                className="flex justify-between px-4 py-2.5"
                style={{ borderBottom: i < arr.length - 1 ? "1px solid #f1f5f9" : "none" }}
              >
                <span className="text-xs" style={{ color: "#64748b" }}>{row.label}</span>
                <span className="text-xs font-semibold text-right" style={{ color: "#0a3d47", maxWidth: "58%" }}>
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          {/* Rule Findings */}
          {findings.length > 0 && (
            <div className="rounded-2xl overflow-hidden" style={{ background: "#fff", boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
              <div className="px-4 py-3 flex items-center justify-between" style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#64748b" }}>
                  Rule Findings
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold" style={{ color: "#16a34a" }}>{passCount} PASS</span>
                  <span className="text-xs font-bold" style={{ color: "#dc2626" }}>{failCount} FAIL</span>
                </div>
              </div>
              {findings.map((field, i) => (
                <div
                  key={`${field.rule_code}-${i}`}
                  className="flex items-center gap-3 px-4 py-3"
                  style={{ borderBottom: i < findings.length - 1 ? "1px solid #f1f5f9" : "none" }}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold" style={{ color: "#0a3d47" }}>
                      {field.rule_code} ({field.field_name})
                    </p>
                    <p className="text-xs" style={{ color: field.status === "FAIL" ? "#dc2626" : "#64748b" }}>
                      {field.message}
                    </p>
                  </div>
                  <div
                    className="px-2 py-0.5 rounded-full text-xs font-bold flex-shrink-0"
                    style={{
                      background: field.status === "PASS" ? "#dcfce7" : field.status === "FAIL" ? "#fee2e2" : "#fef3c7",
                      color: field.status === "PASS" ? "#16a34a" : field.status === "FAIL" ? "#dc2626" : "#d97706",
                    }}
                  >
                    {field.status}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Digital signature block */}
          <div className="rounded-2xl p-4" style={{ background: "#fff", border: "1.5px solid #0f5f6e" }}>
            <div className="flex items-start justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#64748b" }}>
                Officer Sign-Off
              </p>
              <div className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: "#dcfce7", color: "#16a34a" }}>
                ✓ Verified
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm"
                style={{ background: "linear-gradient(135deg,#0f5f6e,#1a7f92)", color: "#fff", fontFamily: "Outfit" }}
              >
                {getInitials(user.full_name)}
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color: "#0a3d47", fontFamily: "Outfit" }}>
                  {user.full_name}
                </p>
                <p className="text-xs" style={{ color: "#64748b" }}>
                  {user.role} · {user.zone || user.email}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action strip */}
        <div className="px-5 py-4 flex flex-col gap-2.5 flex-shrink-0 no-print bg-white/95 backdrop-blur-sm" style={{ borderTop: "1px solid #e2e8f0" }}>
          <div className="flex gap-2">
            <button
              onClick={handleDownloadJson}
              className="flex-1 rounded-xl flex items-center justify-center gap-2 font-bold text-sm cursor-pointer iris-press font-display"
              style={{
                height: 44,
                background: "linear-gradient(135deg,#0f5f6e,#1a7f92)",
                color: "#fff",
                boxShadow: "0 8px 18px -6px rgba(15,95,110,0.45)",
              }}
            >
              Download JSON
            </button>
            <button
              onClick={handleCopy}
              className="px-4 rounded-xl flex items-center justify-center text-xs font-bold cursor-pointer iris-press"
              style={{ background: "#f4f7f9", border: "1.5px solid #cbd5e1", color: "#0a3d47" }}
            >
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>

          <button
            onClick={() => window.print()}
            className="w-full rounded-xl flex items-center justify-center gap-2 font-bold text-sm cursor-pointer iris-press font-display"
            style={{ height: 42, background: "#fff", border: "1.5px solid #cbd5e1", color: "#0a3d47" }}
          >
            Print / Save PDF Copy
          </button>
        </div>
      </div>
    </div>
  );
}
