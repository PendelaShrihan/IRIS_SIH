"use client";

import type React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  interactive?: boolean;
  overflowHidden?: boolean;
}

export function Card({
  padded = true,
  interactive = false,
  overflowHidden = false,
  className = "",
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`rounded-[var(--radius-md)] iris-card shrink-0 w-full min-w-0 ${
        padded ? "p-4" : ""
      } ${interactive ? "iris-card-hover iris-press cursor-pointer" : ""} ${
        overflowHidden ? "overflow-hidden" : ""
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export function SectionLabel({
  children,
  rightSlot,
  className = "",
}: {
  children: React.ReactNode;
  rightSlot?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-between px-1 mb-2 ${className}`}>
      <p className="t-micro" style={{ color: "var(--iris-ink-subtle)" }}>
        {children}
      </p>
      {rightSlot}
    </div>
  );
}

interface ListRowProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  showChevron?: boolean;
  isLast?: boolean;
  onClick?: () => void;
  className?: string;
}

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  showChevron = false,
  isLast = false,
  onClick,
  className = "",
}: ListRowProps) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      {...(onClick ? { type: "button" as const, onClick } : {})}
      className={`w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left ${
        onClick ? "cursor-pointer iris-row-interactive" : ""
      } ${className}`}
      style={{
        borderBottom: isLast ? "none" : "1px solid var(--iris-divider)",
      }}
    >
      {leading && <div className="flex-shrink-0">{leading}</div>}
      <div className="flex-1 min-w-0">
        <div className="t-body font-semibold truncate" style={{ color: "var(--iris-ink-strong)" }}>
          {title}
        </div>
        {subtitle && (
          <div className="t-caption truncate mt-0.5" style={{ color: "var(--iris-ink-muted)" }}>
            {subtitle}
          </div>
        )}
      </div>
      {trailing && <div className="flex-shrink-0">{trailing}</div>}
      {showChevron && (
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="flex-shrink-0" aria-hidden="true">
          <path
            d="M6 3.5L10.5 8 6 12.5"
            stroke="var(--iris-ink-subtle)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </Tag>
  );
}
