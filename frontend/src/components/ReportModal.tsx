"use client";

import { useState } from "react";
import type { InspectionResultsOut, ReportOut, UserOut } from "@/lib/api";
import { Badge, BottomSheet, Button, Card, ListRow, SectionLabel } from "@/components/ds";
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

  const verdictBg = isNonCompliant
    ? "var(--iris-fail-solid)"
    : isCompliant
    ? "var(--iris-pass-solid)"
    : "var(--iris-warn-solid)";

  return (
    <BottomSheet
      title="Official Compliance Report"
      subtitle={report.report_number}
      maxHeight="94%"
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <Button className="flex-1" onClick={handleDownloadJson}>
              Download JSON
            </Button>
            <Button variant="secondary" onClick={handleCopy}>
              {copied ? "Copied ✓" : "Copy"}
            </Button>
          </div>
          <Button variant="secondary" fullWidth onClick={() => window.print()}>
            Print / Save PDF Copy
          </Button>
        </div>
      }
    >
      {/* Government letterhead */}
      <Card style={{ borderColor: "var(--iris-border-strong)" }}>
        <div className="flex items-center justify-center gap-3 mb-2.5">
          <div
            className="w-10 h-10 rounded-[var(--radius-sm)] flex items-center justify-center flex-shrink-0"
            style={{ background: "var(--iris-brand-soft)", color: "var(--iris-brand)" }}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 3v14M10 3l-5 4M10 3l5 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M5 7l-2 4h4l-2-4zM15 7l-2 4h4l-2-4z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
              <path d="M3 17h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <div className="text-left">
            <p className="t-micro" style={{ color: "var(--iris-brand)" }}>
              Government of India
            </p>
            <p className="t-caption" style={{ color: "var(--iris-ink-muted)" }}>
              Ministry of Consumer Affairs
            </p>
          </div>
        </div>
        <div className="h-px w-full mb-2.5" style={{ background: "var(--iris-divider)" }} />
        <p className="t-micro text-center" style={{ color: "var(--iris-ink-strong)" }}>
          Legal Metrology Compliance Report
        </p>
        <p className="t-caption text-center mt-0.5" style={{ color: "var(--iris-ink-subtle)" }}>
          Under Legal Metrology (Packaged Commodities) Rules, 2011
        </p>
      </Card>

      {/* Verdict banner */}
      <div
        className="rounded-[var(--radius-md)] p-4 flex items-center gap-3 shrink-0"
        style={{ background: verdictBg, color: "#ffffff" }}
      >
        <div
          className="w-11 h-11 rounded-[var(--radius-sm)] flex items-center justify-center flex-shrink-0 font-bold text-lg"
          style={{ background: "rgba(255,255,255,0.2)" }}
          aria-hidden="true"
        >
          {isNonCompliant ? "!" : isCompliant ? "✓" : "?"}
        </div>
        <div className="min-w-0">
          <p className="t-headline text-white truncate">{report.terminal_status.replace(/_/g, " ")}</p>
          <p className="t-caption text-white/90 truncate mt-0.5">
            {report.summary.decision_reason || "Statutory verification summary"}
          </p>
          {findings.length > 0 && (
            <div className="flex items-center gap-2 mt-2">
              <span
                className="px-2 py-0.5 rounded-[var(--radius-pill)] text-[11px] font-semibold tabular-nums"
                style={{ background: "rgba(255,255,255,0.22)", color: "#ffffff" }}
              >
                Score: {score}%
              </span>
              <span
                className="px-2 py-0.5 rounded-[var(--radius-pill)] text-[11px] font-semibold tabular-nums"
                style={{ background: "rgba(255,255,255,0.22)", color: "#ffffff" }}
              >
                {passCount}/{findings.length} passed
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Inspection details */}
      <div>
        <SectionLabel>Inspection Details</SectionLabel>
        <Card padded={false} overflowHidden>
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
              className="flex justify-between gap-3 px-4 py-2.5 t-caption"
              style={{ borderBottom: i < arr.length - 1 ? "1px solid var(--iris-divider)" : "none" }}
            >
              <span style={{ color: "var(--iris-ink-muted)" }}>{row.label}</span>
              <span className="font-semibold text-right truncate max-w-[60%]" style={{ color: "var(--iris-ink-strong)" }}>
                {row.value}
              </span>
            </div>
          ))}
        </Card>
      </div>

      {/* Rule Findings */}
      {findings.length > 0 && (
        <div>
          <SectionLabel
            rightSlot={
              <div className="flex items-center gap-2 text-[11px] font-semibold tabular-nums">
                <span style={{ color: "var(--iris-pass-fg)" }}>{passCount} PASS</span>
                <span style={{ color: "var(--iris-fail-fg)" }}>{failCount} FAIL</span>
              </div>
            }
          >
            Rule Findings
          </SectionLabel>
          <Card padded={false} overflowHidden>
            {findings.map((field, i) => (
              <ListRow
                key={`${field.rule_code}-${i}`}
                isLast={i === findings.length - 1}
                title={`${field.rule_code} · ${field.field_name}`}
                subtitle={field.message}
                trailing={
                  <Badge
                    tone={
                      field.status === "PASS" ? "pass" : field.status === "FAIL" ? "fail" : "warn"
                    }
                  >
                    {field.status}
                  </Badge>
                }
              />
            ))}
          </Card>
        </div>
      )}

      {/* Digital signature block */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <span className="t-micro" style={{ color: "var(--iris-ink-muted)" }}>
            Officer Sign-Off
          </span>
          <Badge tone="pass">✓ Verified</Badge>
        </div>
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-[var(--radius-pill)] flex items-center justify-center font-semibold t-caption flex-shrink-0"
            style={{ background: "var(--iris-accent)", color: "var(--iris-accent-fg)" }}
          >
            {getInitials(user.full_name)}
          </div>
          <div className="min-w-0">
            <p className="t-body font-semibold truncate" style={{ color: "var(--iris-ink-strong)" }}>
              {user.full_name}
            </p>
            <p className="t-caption truncate" style={{ color: "var(--iris-ink-muted)" }}>
              {user.role} · {user.zone || user.email}
            </p>
          </div>
        </div>
      </Card>
    </BottomSheet>
  );
}
