"use client";

import { useTheme, type ThemeMode } from "@/lib/theme";

interface Props {
  variant?: "pill" | "card";
  forceDarkSurface?: boolean;
}

const OPTIONS: { id: ThemeMode; label: string; desc: string }[] = [
  { id: "light", label: "Light", desc: "Bright daylight UI" },
  { id: "dark", label: "Dark", desc: "Low-light console" },
  { id: "auto", label: "Auto", desc: "Follow device theme" },
];

function ThemeIcon({ id, color }: { id: ThemeMode; color: string }) {
  if (id === "light") {
    return (
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="3" stroke={color} strokeWidth="1.5" />
        <path
          d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"
          stroke={color}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (id === "dark") {
    return (
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M13.5 9.8A5.6 5.6 0 016.2 2.5a5.6 5.6 0 107.3 7.3z"
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="2.5" width="12" height="8.5" rx="1.7" stroke={color} strokeWidth="1.4" />
      <path d="M5.5 13.5h5M8 11v2.5" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default function ThemeSwitcher({ variant = "pill", forceDarkSurface = false }: Props) {
  const { mode, resolved, systemTheme, setMode } = useTheme();
  const isDark = forceDarkSurface || resolved === "dark";

  if (variant === "card") {
    return (
      <div className="flex flex-col gap-2.5">
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Theme mode">
          {OPTIONS.map((opt) => {
            const active = mode === opt.id;
            const iconColor = active
              ? "#ffffff"
              : isDark
              ? "#94a3b8"
              : "#475569";
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                aria-pressed={active}
                className="flex flex-col items-center gap-1.5 px-2.5 py-3 rounded-xl cursor-pointer iris-press text-center"
                style={{
                  background: active
                    ? "linear-gradient(135deg, #0f5f6e 0%, #1a7f92 100%)"
                    : isDark
                    ? "rgba(255,255,255,0.04)"
                    : "#f8fafc",
                  border: active
                    ? "1.5px solid #1a7f92"
                    : isDark
                    ? "1.5px solid rgba(148,163,184,0.18)"
                    : "1.5px solid #e2e8f0",
                  boxShadow: active ? "0 8px 18px -8px rgba(15,95,110,0.65)" : "none",
                }}
              >
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{
                    background: active
                      ? "rgba(255,255,255,0.18)"
                      : isDark
                      ? "rgba(255,255,255,0.07)"
                      : "#e2e8f0",
                  }}
                >
                  <ThemeIcon id={opt.id} color={iconColor} />
                </div>
                <span
                  className="text-xs font-bold font-display"
                  style={{
                    color: active ? "#ffffff" : isDark ? "#e2e8f0" : "#0a3d47",
                  }}
                >
                  {opt.label}
                </span>
                <span
                  className="text-[10px] leading-tight"
                  style={{
                    color: active ? "rgba(255,255,255,0.8)" : isDark ? "#94a3b8" : "#64748b",
                  }}
                >
                  {opt.id === "auto" ? `Sys: ${systemTheme === "dark" ? "Dark" : "Light"}` : opt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className="inline-flex items-center p-0.5 rounded-xl gap-0.5 flex-shrink-0"
      role="group"
      aria-label="Theme switcher"
      style={{
        background: isDark ? "rgba(255,255,255,0.07)" : "rgba(15,95,110,0.08)",
        border: isDark ? "1px solid rgba(148,163,184,0.16)" : "1px solid rgba(15,95,110,0.14)",
      }}
    >
      {OPTIONS.map((opt) => {
        const active = mode === opt.id;
        const iconColor = active
          ? "#ffffff"
          : isDark
          ? "#94a3b8"
          : "#475569";
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setMode(opt.id)}
            aria-pressed={active}
            title={`${opt.label} theme (${opt.desc})`}
            className="flex items-center gap-1 px-2 py-1 rounded-[10px] text-[10.5px] font-semibold cursor-pointer iris-press"
            style={{
              background: active
                ? isDark
                  ? "#1a7f92"
                  : "#0f5f6e"
                : "transparent",
              color: active ? "#ffffff" : isDark ? "#94a3b8" : "#475569",
              boxShadow: active ? "0 1px 4px rgba(10,61,71,0.28)" : "none",
            }}
          >
            <ThemeIcon id={opt.id} color={iconColor} />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
