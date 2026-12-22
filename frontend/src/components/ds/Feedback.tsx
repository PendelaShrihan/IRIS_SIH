"use client";

import type React from "react";
import { Button } from "./Button";

export type SemanticTone = "pass" | "fail" | "warn" | "info" | "brand" | "neutral";

const TONE_MAP: Record<SemanticTone, { bg: string; fg: string; border: string }> = {
  pass: { bg: "var(--iris-pass-soft)", fg: "var(--iris-pass-fg)", border: "var(--iris-pass-border)" },
  fail: { bg: "var(--iris-fail-soft)", fg: "var(--iris-fail-fg)", border: "var(--iris-fail-border)" },
  warn: { bg: "var(--iris-warn-soft)", fg: "var(--iris-warn-fg)", border: "var(--iris-warn-border)" },
  info: { bg: "var(--iris-info-soft)", fg: "var(--iris-info-fg)", border: "var(--iris-info-border)" },
  brand: { bg: "var(--iris-brand-soft)", fg: "var(--iris-brand)", border: "var(--iris-info-border)" },
  neutral: { bg: "var(--iris-surface-2)", fg: "var(--iris-ink-muted)", border: "var(--iris-border)" },
};

export function Badge({
  tone = "neutral",
  mono = false,
  children,
  className = "",
}: {
  tone?: SemanticTone;
  mono?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const c = TONE_MAP[tone];
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-[var(--radius-pill)] text-[11px] font-semibold leading-tight flex-shrink-0 tabular-nums ${
        mono ? "font-mono" : ""
      } ${className}`}
      style={{
        background: c.bg,
        color: c.fg,
        border: `1px solid ${c.border}`,
      }}
    >
      {children}
    </span>
  );
}

export function Banner({
  tone = "info",
  children,
  onDismiss,
  className = "",
}: {
  tone?: Exclude<SemanticTone, "brand">;
  children: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}) {
  const c = TONE_MAP[tone];
  return (
    <div
      role={tone === "fail" ? "alert" : "status"}
      className={`rounded-[var(--radius-sm)] px-3.5 py-2.5 t-caption flex items-center justify-between gap-2 anim-pop shrink-0 ${className}`}
      style={{
        background: c.bg,
        color: c.fg,
        border: `1px solid ${c.border}`,
      }}
    >
      <span className="flex-1 leading-snug">{children}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notice"
          className="w-7 h-7 rounded-[var(--radius-pill)] flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer flex-shrink-0"
        >
          ×
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-[var(--radius-md)] iris-card p-6 flex flex-col items-center justify-center text-center gap-2.5 shrink-0">
      {icon && (
        <div
          className="w-11 h-11 rounded-[var(--radius-sm)] flex items-center justify-center"
          style={{ background: "var(--iris-surface-2)", color: "var(--iris-ink-muted)", border: "1px solid var(--iris-border)" }}
        >
          {icon}
        </div>
      )}
      <p className="t-headline" style={{ color: "var(--iris-ink-strong)" }}>
        {title}
      </p>
      <p className="t-caption max-w-[260px]" style={{ color: "var(--iris-ink-muted)" }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <Button size="sm" onClick={onAction} className="mt-1">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function SkeletonBlock({ className = "h-24 w-full rounded-[var(--radius-md)]" }: { className?: string }) {
  return <div className={`iris-skeleton shrink-0 ${className}`} aria-hidden="true" />;
}

export function SkeletonListCard({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="rounded-[var(--radius-md)] p-4 iris-card flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-[var(--radius-sm)] iris-skeleton flex-shrink-0" />
            <div className="flex-1 flex flex-col gap-2">
              <div className="h-3.5 w-3/4 rounded iris-skeleton" />
              <div className="h-2.5 w-1/2 rounded iris-skeleton" />
            </div>
          </div>
          <div className="h-1.5 w-full rounded-full iris-skeleton" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonKpiGrid() {
  return (
    <div className="grid grid-cols-2 gap-3 shrink-0">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="rounded-[var(--radius-md)] p-4 iris-card flex flex-col gap-2">
          <div className="h-6 w-14 rounded iris-skeleton" />
          <div className="h-3 w-20 rounded iris-skeleton" />
        </div>
      ))}
    </div>
  );
}
