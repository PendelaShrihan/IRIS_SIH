"use client";

import { useEffect, useState } from "react";
import { Button, EmptyState, IconButton } from "@/components/ds";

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

const KIND_CFG: Record<NotifKind, { icon: string; bg: string; fg: string }> = {
  approval: { icon: "✓", bg: "var(--iris-pass-soft)", fg: "var(--iris-pass-fg)" },
  violation: { icon: "!", bg: "var(--iris-fail-soft)", fg: "var(--iris-fail-fg)" },
  rule: { icon: "≡", bg: "var(--iris-info-soft)", fg: "var(--iris-info-fg)" },
  sync: { icon: "↻", bg: "var(--iris-brand-soft)", fg: "var(--iris-brand)" },
  alert: { icon: "▲", bg: "var(--iris-warn-soft)", fg: "var(--iris-warn-fg)" },
};

interface Props {
  isAdmin?: boolean;
  items: NotifItem[];
  onMarkRead?: (id: string) => void;
  onMarkAllRead?: () => void;
  onDismiss?: (id: string) => void;
  onClose: () => void;
}

export default function NotificationsPanel({
  items,
  onMarkRead,
  onMarkAllRead,
  onDismiss,
  onClose,
}: Props) {
  const [localNotifs, setLocalNotifs] = useState<NotifItem[]>(items);

  useEffect(() => {
    setLocalNotifs(items);
  }, [items]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const controlled = Boolean(onMarkRead && onMarkAllRead && onDismiss);
  const notifs = controlled ? items : localNotifs;
  const unread = notifs.filter((n) => !n.read).length;

  function handleMarkAllRead() {
    if (onMarkAllRead) onMarkAllRead();
    else setLocalNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  function handleMarkRead(id: string) {
    if (onMarkRead) onMarkRead(id);
    else setLocalNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }

  function handleDismiss(id: string) {
    if (onDismiss) onDismiss(id);
    else setLocalNotifs((prev) => prev.filter((n) => n.id !== id));
  }

  return (
    <div
      className="absolute inset-0 flex flex-col iris-backdrop"
      style={{ zIndex: 60 }}
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
    >
      <div className="absolute inset-0" onClick={onClose} />

      <div
        className="relative flex flex-col anim-panel-down rounded-b-[var(--radius-sheet)] overflow-hidden"
        style={{
          background: "var(--iris-surface)",
          borderBottom: "1px solid var(--iris-border)",
          maxHeight: "82%",
          boxShadow: "var(--iris-shadow-md)",
        }}
      >
        <div style={{ paddingTop: "max(var(--space-6), env(safe-area-inset-top))" }} />

        <div
          className="flex items-center justify-between gap-2 px-5 pb-3"
          style={{ borderBottom: "1px solid var(--iris-divider)" }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="t-headline" style={{ color: "var(--iris-ink-strong)" }}>
                Notifications
              </h3>
              {unread > 0 && (
                <span
                  className="px-2 py-0.5 rounded-[var(--radius-pill)] text-[11px] font-semibold tabular-nums"
                  style={{ background: "var(--iris-accent)", color: "var(--iris-accent-fg)" }}
                >
                  {unread} new
                </span>
              )}
            </div>
            <p className="t-caption mt-0.5 tabular-nums" style={{ color: "var(--iris-ink-muted)" }}>
              {notifs.length} live activity alerts
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {unread > 0 && (
              <Button variant="secondary" size="sm" onClick={handleMarkAllRead}>
                Mark all read
              </Button>
            )}
            <IconButton label="Close notifications" variant="subtle" size="sm" onClick={onClose}>
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </IconButton>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-3 flex flex-col gap-2.5">
          {notifs.length === 0 ? (
            <EmptyState
              title="All caught up"
              description="New non-compliant findings, review requests, and system notices appear here."
            />
          ) : (
            notifs.map((n, idx) => {
              const cfg = KIND_CFG[n.kind];
              return (
                <div
                  key={n.id}
                  onClick={() => handleMarkRead(n.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleMarkRead(n.id);
                    }
                  }}
                  className="relative rounded-[var(--radius-md)] p-3.5 cursor-pointer iris-press anim-fade-up"
                  style={{
                    animationDelay: `${idx * 30}ms`,
                    background: n.read ? "var(--iris-surface-2)" : "var(--iris-surface)",
                    border: `1px solid ${n.read ? "var(--iris-border)" : "var(--iris-border-strong)"}`,
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-8 h-8 rounded-[var(--radius-sm)] flex items-center justify-center flex-shrink-0 t-caption font-bold"
                      style={{ background: cfg.bg, color: cfg.fg }}
                      aria-hidden="true"
                    >
                      {cfg.icon}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-0.5">
                        <p className="t-body font-semibold" style={{ color: "var(--iris-ink-strong)" }}>
                          {n.title}
                        </p>
                        {!n.read && (
                          <span
                            className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5"
                            style={{ background: "var(--iris-brand)" }}
                            aria-label="Unread"
                          />
                        )}
                      </div>
                      <p className="t-caption leading-relaxed mb-1.5" style={{ color: "var(--iris-ink-muted)" }}>
                        {n.body}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] tabular-nums" style={{ color: "var(--iris-ink-subtle)" }}>
                          {n.time}
                        </span>
                        {n.actionLabel && n.onAction && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMarkRead(n.id);
                              n.onAction?.();
                              onClose();
                            }}
                            className="t-caption font-semibold cursor-pointer py-1 px-1"
                            style={{ color: cfg.fg }}
                          >
                            {n.actionLabel} →
                          </button>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDismiss(n.id);
                      }}
                      aria-label={`Dismiss ${n.title}`}
                      className="flex-shrink-0 w-8 h-8 rounded-[var(--radius-pill)] flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer iris-press"
                      style={{ background: "var(--iris-surface-input)", color: "var(--iris-ink-muted)" }}
                    >
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                        <path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
