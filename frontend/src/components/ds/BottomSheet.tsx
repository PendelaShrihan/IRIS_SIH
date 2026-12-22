"use client";

import { useEffect } from "react";
import type React from "react";
import { IconButton } from "./Button";

interface BottomSheetProps {
  open?: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  maxHeight?: string;
  children: React.ReactNode;
}

/** Accessible standard bottom sheet with handle, Escape dismissal, and tokenized backdrop. */
export function BottomSheet({
  open = true,
  title,
  subtitle,
  onClose,
  footer,
  maxHeight = "88%",
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 flex flex-col iris-backdrop"
      style={{ zIndex: 55 }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="flex-1" onClick={onClose} />
      <div
        className="rounded-t-[var(--radius-sheet)] flex flex-col overflow-hidden anim-sheet-up"
        style={{
          background: "var(--iris-surface)",
          borderTop: "1px solid var(--iris-border)",
          boxShadow: "var(--iris-shadow-sheet)",
          maxHeight,
        }}
      >
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0 no-print">
          <div className="w-10 h-1 rounded-full" style={{ background: "var(--iris-border-strong)" }} />
        </div>

        <div
          className="flex items-center justify-between gap-3 px-5 py-3 flex-shrink-0 no-print"
          style={{ borderBottom: "1px solid var(--iris-divider)" }}
        >
          <div className="min-w-0">
            <h3 className="t-headline truncate" style={{ color: "var(--iris-ink-strong)" }}>
              {title}
            </h3>
            {subtitle && (
              <p className="t-caption truncate mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
                {subtitle}
              </p>
            )}
          </div>
          <IconButton label={`Close ${title}`} variant="subtle" size="sm" onClick={onClose}>
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </IconButton>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3.5">{children}</div>

        {footer && (
          <div
            className="px-5 pb-6 pt-3 flex-shrink-0 iris-header no-print"
            style={{ borderTop: "1px solid var(--iris-border)", borderBottom: "none" }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
