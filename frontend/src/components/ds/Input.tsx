"use client";

import type React from "react";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="t-micro" style={{ color: "var(--iris-ink-muted)" }}>
          {label}
        </label>
        {hint && (
          <span className="text-[11px]" style={{ color: "var(--iris-ink-subtle)" }}>
            {hint}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}

export function Input({
  leading,
  trailing,
  className = "",
  value,
  style,
  ...rest
}: InputProps) {
  const hasValue = Boolean(value && String(value).length > 0);
  return (
    <div
      className={`flex items-center gap-2.5 px-3.5 rounded-[var(--radius-sm)] iris-input-shell min-h-[44px] ${className}`}
      style={{
        background: "var(--iris-surface-input)",
        border: `1px solid ${hasValue ? "var(--iris-border-strong)" : "var(--iris-border)"}`,
      }}
    >
      {leading && (
        <span className="flex-shrink-0" style={{ color: "var(--iris-ink-muted)" }}>
          {leading}
        </span>
      )}
      <input
        value={value}
        className="flex-1 min-w-0 bg-transparent t-body outline-none"
        style={{ color: "var(--iris-ink)", ...style }}
        {...rest}
      />
      {trailing && <span className="flex-shrink-0">{trailing}</span>}
    </div>
  );
}

export function TextArea({
  className = "",
  style,
  ...rest
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full p-3 rounded-[var(--radius-sm)] t-body outline-none resize-none iris-input-shell ${className}`}
      style={{
        background: "var(--iris-surface-input)",
        border: "1px solid var(--iris-border)",
        color: "var(--iris-ink)",
        ...style,
      }}
      {...rest}
    />
  );
}

export function Select({
  className = "",
  style,
  children,
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`w-full min-h-[44px] px-3 rounded-[var(--radius-sm)] t-subhead outline-none iris-input-shell ${className}`}
      style={{
        background: "var(--iris-surface-input)",
        border: "1px solid var(--iris-border)",
        color: "var(--iris-ink-strong)",
        ...style,
      }}
      {...rest}
    >
      {children}
    </select>
  );
}

export function SearchBar({
  value,
  onChange,
  placeholder = "Search…",
  ariaLabel = "Search",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      className="flex items-center gap-2 pl-3 pr-1.5 rounded-[var(--radius-sm)] iris-input-shell min-h-[42px]"
      style={{
        background: "var(--iris-surface-input)",
        border: `1px solid ${value ? "var(--iris-border-strong)" : "var(--iris-border)"}`,
      }}
    >
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="flex-shrink-0" aria-hidden="true">
        <circle cx="7" cy="7" r="5" stroke="var(--iris-ink-muted)" strokeWidth="1.4" />
        <path d="M11 11l3 3" stroke="var(--iris-ink-muted)" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 min-w-0 t-body bg-transparent outline-none"
        style={{ color: "var(--iris-ink)" }}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="w-8 h-8 rounded-[var(--radius-pill)] flex items-center justify-center cursor-pointer iris-press"
          style={{ color: "var(--iris-ink-muted)" }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
}

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ id: T; label: string }>;
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: "none" }}>
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            className="min-h-[34px] px-3 rounded-[var(--radius-pill)] t-caption font-semibold whitespace-nowrap cursor-pointer iris-press tabular-nums"
            style={{
              background: active ? "var(--iris-accent)" : "var(--iris-surface)",
              color: active ? "var(--iris-accent-fg)" : "var(--iris-ink-body)",
              border: `1px solid ${active ? "var(--iris-accent)" : "var(--iris-border)"}`,
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
