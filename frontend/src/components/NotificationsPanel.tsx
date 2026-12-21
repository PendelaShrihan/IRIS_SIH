import { useState } from "react";

export type NotifKind = "approval" | "violation" | "rule" | "sync" | "alert";

export interface NotifItem {
  id: string;
  kind: NotifKind;
  title: string;
  body: string;
  time: string;
  read: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

const KIND_CFG: Record<NotifKind, { icon: string; bg: string; color: string }> = {
  approval: { icon: "✓", bg: "rgba(52,211,153,0.15)", color: "#34d399" },
  violation: { icon: "!", bg: "rgba(248,113,113,0.15)", color: "#f87171" },
  rule: { icon: "≡", bg: "rgba(167,139,250,0.15)", color: "#a78bfa" },
  sync: { icon: "↻", bg: "rgba(77,217,240,0.15)", color: "#4dd9f0" },
  alert: { icon: "▲", bg: "rgba(245,158,11,0.15)", color: "#f59e0b" },
};

interface Props {
  isAdmin?: boolean;
  items: NotifItem[];
  onClose: () => void;
}

export default function NotificationsPanel({ isAdmin, items, onClose }: Props) {
  const [notifs, setNotifs] = useState<NotifItem[]>(items);

  const unread = notifs.filter((n) => !n.read).length;

  function markAllRead() {
    setNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  function markRead(id: string) {
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }

  function dismiss(id: string) {
    setNotifs((prev) => prev.filter((n) => n.id !== id));
  }

  const bg = isAdmin ? "#0d1b26" : "var(--iris-surface)";
  const border = isAdmin ? "rgba(255,255,255,0.07)" : "var(--iris-border)";
  const textPrimary = isAdmin ? "#fff" : "var(--iris-ink-strong)";
  const textSub = isAdmin ? "rgba(255,255,255,0.45)" : "var(--iris-ink-muted)";
  const cardBg = isAdmin ? "rgba(255,255,255,0.04)" : "var(--iris-surface-2)";
  const cardBorder = isAdmin ? "rgba(255,255,255,0.07)" : "var(--iris-border)";

  return (
    <div className="absolute inset-0 flex flex-col iris-backdrop" style={{ zIndex: 60 }}>
      <div className="absolute inset-0" onClick={onClose} />

      <div
        className="relative flex flex-col anim-panel-down"
        style={{
          background: bg,
          borderBottom: `1px solid ${border}`,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          maxHeight: "82%",
          boxShadow: "0 24px 60px rgba(0,0,0,0.32)",
        }}
      >
        <div className="h-10" />

        <div className="flex items-center justify-between px-5 pb-3" style={{ borderBottom: `1px solid ${border}` }}>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-base" style={{ color: textPrimary, fontFamily: "Outfit" }}>
                Notifications
              </h3>
              {unread > 0 && (
                <div
                  className="px-2 py-0.5 rounded-full text-xs font-bold"
                  style={{ background: isAdmin ? "#f59e0b" : "#0f5f6e", color: isAdmin ? "#0d1b26" : "#fff" }}
                >
                  {unread} new
                </div>
              )}
            </div>
            <p className="text-xs" style={{ color: textSub }}>
              {notifs.length} live activity alerts
            </p>
          </div>
          <div className="flex items-center gap-2">
            {unread > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs font-semibold px-3 py-1.5 rounded-xl cursor-pointer"
                style={{
                  background: isAdmin ? "rgba(255,255,255,0.07)" : "#e0f2f7",
                  color: isAdmin ? "rgba(255,255,255,0.6)" : "#0f5f6e",
                }}
              >
                Mark all read
              </button>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
              style={{ background: isAdmin ? "rgba(255,255,255,0.08)" : "#f4f6f8" }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M3 3l8 8M11 3l-8 8" stroke={isAdmin ? "rgba(255,255,255,0.5)" : "#64748b"} strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-3 flex flex-col gap-2.5">
          {notifs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2">
              <p className="text-sm" style={{ color: textSub }}>
                All caught up!
              </p>
            </div>
          ) : (
            notifs.map((n, idx) => {
              const cfg = KIND_CFG[n.kind];
              return (
                <div
                  key={n.id}
                  onClick={() => markRead(n.id)}
                  className="relative rounded-2xl p-3.5 cursor-pointer transition-all duration-150 iris-press anim-fade-up"
                  style={{
                    animationDelay: `${idx * 35}ms`,
                    background: n.read ? cardBg : isAdmin ? "rgba(255,255,255,0.075)" : "#fff",
                    border: `1px solid ${n.read ? cardBorder : isAdmin ? "rgba(77,217,240,0.22)" : "#b7dce8"}`,
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-xs"
                      style={{ background: cfg.bg, color: cfg.color }}
                    >
                      {cfg.icon}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-0.5">
                        <p className="text-sm font-bold" style={{ color: textPrimary, fontFamily: "Outfit", lineHeight: 1.3 }}>
                          {n.title}
                        </p>
                        {!n.read && (
                          <div
                            className="w-2 h-2 rounded-full flex-shrink-0 mt-1"
                            style={{ background: isAdmin ? "#f59e0b" : "#0f5f6e" }}
                          />
                        )}
                      </div>
                      <p className="text-xs leading-relaxed mb-1.5" style={{ color: textSub }}>
                        {n.body}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs" style={{ color: isAdmin ? "rgba(255,255,255,0.25)" : "#94a3b8" }}>
                          {n.time}
                        </span>
                        {n.actionLabel && n.onAction && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              n.onAction?.();
                              onClose();
                            }}
                            className="text-xs font-bold cursor-pointer"
                            style={{ color: cfg.color }}
                          >
                            {n.actionLabel} →
                          </button>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        dismiss(n.id);
                      }}
                      className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center opacity-60 hover:opacity-100 cursor-pointer"
                      style={{ background: isAdmin ? "rgba(255,255,255,0.08)" : "#f4f6f8" }}
                    >
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2 2l6 6M8 2l-6 6" stroke={textSub} strokeWidth="1.3" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })
          )}
          <div className="h-3" />
        </div>
      </div>
    </div>
  );
}
