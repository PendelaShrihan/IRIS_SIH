"use client";

import type React from "react";

export interface FloatingTabItem<T extends string> {
  id: T;
  label: string;
  Icon: React.FC<{ active: boolean; isDark: boolean }>;
}

interface Props<T extends string> {
  tabs: FloatingTabItem<T>[];
  active: T;
  onNav: (tab: T) => void;
  isDark: boolean;
  ariaLabel: string;
}

/** Shared floating frosted-capsule bottom navigation bar driven strictly by CSS tokens. */
export default function FloatingTabBar<T extends string>({
  tabs,
  active,
  onNav,
  isDark,
  ariaLabel,
}: Props<T>) {
  return (
    <nav
      aria-label={ariaLabel}
      className="absolute z-30 grid grid-cols-4 items-center gap-1 no-print"
      style={{
        left: 16,
        right: 16,
        bottom: "max(12px, env(safe-area-inset-bottom, 0px))",
        height: 62,
        padding: "var(--space-1)",
        borderRadius: "var(--radius-pill)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        background: "var(--iris-nav-bg)",
        border: "1px solid var(--iris-nav-border)",
        boxShadow: "var(--iris-nav-shadow)",
      }}
    >
      {tabs.map((tab) => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onNav(tab.id)}
            aria-current={isActive ? "page" : undefined}
            className="w-full min-w-0 h-full rounded-[var(--radius-pill)] flex flex-col items-center justify-center gap-[3px] cursor-pointer iris-press"
            style={{
              background: isActive ? "var(--iris-nav-pill)" : "transparent",
              transition:
                "background-color var(--dur-fast) var(--ease-standard), color var(--dur-fast) var(--ease-standard), transform var(--dur-fast) var(--ease-standard)",
            }}
          >
            <tab.Icon active={isActive} isDark={isDark} />
            <span
              className="leading-none tracking-tight"
              style={{
                fontSize: "0.6875rem",
                fontWeight: isActive ? 600 : 500,
                color: isActive ? "var(--iris-nav-ink)" : "var(--iris-nav-ink-muted)",
                transition: "color var(--dur-fast) var(--ease-standard)",
              }}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

export function tabIconColor(active: boolean): string {
  return active ? "var(--iris-nav-ink)" : "var(--iris-nav-ink-muted)";
}

export function tabCutoutColor(): string {
  return "var(--iris-nav-pill)";
}
