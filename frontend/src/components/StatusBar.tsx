"use client";

import { useEffect, useState } from "react";
import { useTheme } from "@/lib/theme";

export default function StatusBar({ dark }: { dark?: boolean }) {
  const { resolved } = useTheme();
  const isDark = dark ?? resolved === "dark";
  const [timeStr, setTimeStr] = useState("09:41");
  const [isNativeShell, setIsNativeShell] = useState(false);

  useEffect(() => {
    const standalone =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(display-mode: standalone)")?.matches ||
        "Capacitor" in window);
    setIsNativeShell(Boolean(standalone));

    const update = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false }));
    };
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);

  if (isNativeShell) {
    return (
      <div
        className="flex-shrink-0 no-print"
        style={{ paddingTop: "max(8px, env(safe-area-inset-top))" }}
      />
    );
  }

  const fg = isDark ? "rgba(255,255,255,0.68)" : "#0f172a";

  return (
    <>
      {/* On real phones (< 640px), yield to the OS status bar + notch safe area */}
      <div
        className="sm:hidden flex-shrink-0 no-print"
        style={{ paddingTop: "max(8px, env(safe-area-inset-top))" }}
      />

      {/* Simulated status bar inside the 390x844 desktop preview shell */}
      <div className="hidden sm:flex justify-between items-center px-6 pt-3.5 pb-1.5 flex-shrink-0 no-print select-none">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold tabular-nums tracking-tight" style={{ color: fg }}>
            {timeStr}
          </span>
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: isDark ? "#4dd9f0" : "#16a34a", opacity: 0.85 }}
            title="IRIS Node Connected"
          />
        </div>
        <div className={`flex gap-1.5 items-center ${isDark ? "opacity-70" : "opacity-85"}`}>
          <svg width="15" height="11" viewBox="0 0 16 12" fill={isDark ? "white" : "#0f172a"}>
            <rect x="0" y="8" width="2.4" height="4" rx="0.6" />
            <rect x="4" y="5" width="2.4" height="7" rx="0.6" />
            <rect x="8" y="2" width="2.4" height="10" rx="0.6" />
            <rect x="12" y="0" width="2.4" height="12" rx="0.6" opacity="0.28" />
          </svg>
          <svg width="15" height="11" viewBox="0 0 16 12" fill="none">
            <path d="M1 4.5C3.5 2 6.5 0.5 8 0.5s4.5 1.5 7 4" stroke={fg} strokeWidth="1.3" strokeLinecap="round" />
            <path d="M3.5 7C5 5.5 6.5 4.5 8 4.5s3 1 4.5 2.5" stroke={fg} strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="8" cy="11.2" r="0.9" fill={fg} />
          </svg>
          <svg width="22" height="11" viewBox="0 0 24 12" fill="none">
            <rect x="0.5" y="0.5" width="20" height="11" rx="3" stroke={fg} strokeWidth="1.1" />
            <rect x="2" y="2" width="15" height="8" rx="1.6" fill={fg} />
            <path d="M21.5 4v4a1.5 1.5 0 000-4z" fill={fg} />
          </svg>
        </div>
      </div>
    </>
  );
}
