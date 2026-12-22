"use client";

import type React from "react";
import { IconButton } from "./Button";

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  onBack?: () => void;
  backLabel?: string;
  syncing?: boolean;
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  bottomSlot?: React.ReactNode;
  brandDot?: boolean;
}

/** Shared sticky screen header obeying spacing, type scale, and sync feedback tokens. */
export function AppHeader({
  title,
  subtitle,
  eyebrow,
  onBack,
  backLabel = "Go back",
  syncing = false,
  leftSlot,
  rightSlot,
  bottomSlot,
  brandDot = false,
}: AppHeaderProps) {
  return (
    <header className="px-5 pt-2.5 pb-3.5 iris-header flex-shrink-0">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {onBack && (
            <IconButton label={backLabel} variant="surface" size="sm" onClick={onBack}>
              <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path
                  d="M11 5L7 9l4 4"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </IconButton>
          )}
          {leftSlot}
          <div className="min-w-0 flex-1">
            {eyebrow && (
              <p className="t-micro truncate" style={{ color: "var(--iris-ink-muted)" }}>
                {eyebrow}
              </p>
            )}
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="t-title truncate" style={{ color: "var(--iris-ink-strong)" }}>
                {title}
              </h2>
              {brandDot && (
                <span className="inline-flex items-center gap-1.5 flex-shrink-0">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ background: "var(--iris-brand)" }}
                  />
                  <span className="t-micro font-mono" style={{ color: "var(--iris-ink-muted)" }}>
                    IRIS
                  </span>
                </span>
              )}
              {syncing && (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--radius-pill)] text-[10px] font-medium flex-shrink-0"
                  style={{
                    background: "var(--iris-surface-2)",
                    color: "var(--iris-ink-muted)",
                    border: "1px solid var(--iris-border)",
                  }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full animate-pulse"
                    style={{ background: "var(--iris-brand)" }}
                  />
                  Syncing
                </span>
              )}
            </div>
            {subtitle && (
              <p className="t-caption truncate mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {rightSlot && <div className="flex items-center gap-2 flex-shrink-0">{rightSlot}</div>}
      </div>
      {bottomSlot && <div className="mt-3">{bottomSlot}</div>}
    </header>
  );
}
