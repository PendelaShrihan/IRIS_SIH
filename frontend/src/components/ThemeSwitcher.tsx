"use client";

import { useTheme, type ThemeMode } from "@/lib/theme";
import { triggerHaptic } from "@/utils/haptics";

interface Props {
  variant?: "pill" | "segmented";
}

const OPTIONS: { id: ThemeMode; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "auto", label: "Auto" },
];

export default function ThemeSwitcher({ variant = "segmented" }: Props) {
  const { mode, setMode } = useTheme();

  function select(next: ThemeMode) {
    triggerHaptic("light");
    setMode(next);
  }

  return (
    <div
      className={`inline-flex items-center p-1 gap-0.5 flex-shrink-0 ${
        variant === "pill" ? "rounded-[var(--radius-pill)]" : "rounded-[var(--radius-sm)]"
      }`}
      role="group"
      aria-label="Appearance theme"
      style={{
        background: "var(--iris-seg-track)",
        border: "1px solid var(--iris-seg-border)",
      }}
    >
      {OPTIONS.map((opt) => {
        const active = mode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => select(opt.id)}
            aria-pressed={active}
            className={`min-h-[30px] px-3 py-1 t-caption cursor-pointer iris-press ${
              variant === "pill" ? "rounded-[var(--radius-pill)]" : "rounded-[var(--radius-xs)]"
            }`}
            style={{
              background: active ? "var(--iris-seg-active)" : "transparent",
              color: active ? "var(--iris-seg-ink)" : "var(--iris-seg-ink-muted)",
              boxShadow: active ? "var(--iris-seg-shadow)" : "none",
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
