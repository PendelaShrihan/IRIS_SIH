"use client";

import type React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success" | "warning" | "outlineDanger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  fullWidth?: boolean;
}

const VARIANT_STYLES: Record<NonNullable<ButtonProps["variant"]>, React.CSSProperties> = {
  primary: {
    background: "var(--iris-accent)",
    color: "var(--iris-accent-fg)",
    border: "1px solid transparent",
  },
  secondary: {
    background: "var(--iris-surface-2)",
    color: "var(--iris-ink-strong)",
    border: "1px solid var(--iris-border)",
  },
  ghost: {
    background: "transparent",
    color: "var(--iris-ink-strong)",
    border: "1px solid transparent",
  },
  danger: {
    background: "var(--iris-fail-soft)",
    color: "var(--iris-fail-fg)",
    border: "1px solid var(--iris-fail-border)",
  },
  outlineDanger: {
    background: "var(--iris-surface)",
    color: "var(--iris-fail-fg)",
    border: "1px solid var(--iris-fail-border)",
  },
  success: {
    background: "var(--iris-pass-soft)",
    color: "var(--iris-pass-fg)",
    border: "1px solid var(--iris-pass-border)",
  },
  warning: {
    background: "var(--iris-warn-soft)",
    color: "var(--iris-warn-fg)",
    border: "1px solid var(--iris-warn-border)",
  },
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "min-h-[36px] px-3 text-xs rounded-[var(--radius-sm)]",
  md: "min-h-[44px] px-4 text-sm rounded-[var(--radius-sm)]",
  lg: "min-h-[48px] px-5 text-sm rounded-[var(--radius-md)]",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  disabled,
  className = "",
  style,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);
  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center gap-2 font-semibold cursor-pointer iris-press disabled:opacity-45 disabled:cursor-not-allowed ${
        SIZE_CLASSES[size]
      } ${fullWidth ? "w-full" : ""} ${className}`}
      style={{ ...VARIANT_STYLES[variant], ...style }}
      {...rest}
    >
      {loading && (
        <svg className="animate-spin flex-shrink-0" width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.2" />
          <path d="M10 2.5a7.5 7.5 0 017.5 7.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )}
      {children}
    </button>
  );
}

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: "surface" | "subtle" | "ghost";
  size?: "sm" | "md";
}

export function IconButton({
  label,
  variant = "surface",
  size = "md",
  className = "",
  style,
  children,
  type = "button",
  ...rest
}: IconButtonProps) {
  const sizeClass = size === "sm" ? "w-9 h-9" : "w-11 h-11";
  const bgStyle: React.CSSProperties =
    variant === "surface"
      ? { background: "var(--iris-surface)", border: "1px solid var(--iris-border)" }
      : variant === "subtle"
      ? { background: "var(--iris-surface-input)", border: "1px solid var(--iris-border)" }
      : { background: "transparent", border: "1px solid transparent" };

  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`${sizeClass} rounded-[var(--radius-pill)] inline-flex items-center justify-center flex-shrink-0 cursor-pointer iris-press disabled:opacity-45 ${className}`}
      style={{ color: "var(--iris-ink-strong)", ...bgStyle, ...style }}
      {...rest}
    >
      {children}
    </button>
  );
}
