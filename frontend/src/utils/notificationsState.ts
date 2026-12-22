"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { NotifItem } from "@/components/NotificationsPanel";

const NOTIF_STATE_KEY = "iris_notif_state";

export interface StoredNotifState {
  readIds: string[];
  dismissedIds: string[];
}

const EMPTY_STATE: StoredNotifState = { readIds: [], dismissedIds: [] };

function readNotifState(): StoredNotifState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(NOTIF_STATE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<StoredNotifState>;
    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds.filter((x): x is string => typeof x === "string") : [],
      dismissedIds: Array.isArray(parsed.dismissedIds)
        ? parsed.dismissedIds.filter((x): x is string => typeof x === "string")
        : [],
    };
  } catch {
    return EMPTY_STATE;
  }
}

function writeNotifState(state: StoredNotifState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(NOTIF_STATE_KEY, JSON.stringify(state));
  } catch {
    /* ignore storage quota errors */
  }
}

/**
 * Syncs notification read & dismissed IDs with localStorage["iris_notif_state"]
 * so panel closes and page reloads preserve alert status and unread badge counts.
 */
export function useNotificationState(rawItems: NotifItem[]) {
  const [stored, setStored] = useState<StoredNotifState>(EMPTY_STATE);

  useEffect(() => {
    setStored(readNotifState());
  }, []);

  const items = useMemo<NotifItem[]>(() => {
    const dismissedSet = new Set(stored.dismissedIds);
    const readSet = new Set(stored.readIds);
    return rawItems
      .filter((item) => !dismissedSet.has(item.id))
      .map((item) => ({
        ...item,
        read: item.read || readSet.has(item.id),
      }));
  }, [rawItems, stored]);

  const unreadCount = useMemo(() => items.filter((item) => !item.read).length, [items]);

  const markRead = useCallback((id: string) => {
    setStored((prev) => {
      if (prev.readIds.includes(id)) return prev;
      const next: StoredNotifState = {
        ...prev,
        readIds: [...prev.readIds, id],
      };
      writeNotifState(next);
      return next;
    });
  }, []);

  const markAllRead = useCallback(() => {
    setStored((prev) => {
      const merged = new Set(prev.readIds);
      let changed = false;
      for (const item of items) {
        if (!merged.has(item.id)) {
          merged.add(item.id);
          changed = true;
        }
      }
      if (!changed) return prev;
      const next: StoredNotifState = {
        ...prev,
        readIds: Array.from(merged),
      };
      writeNotifState(next);
      return next;
    });
  }, [items]);

  const dismiss = useCallback((id: string) => {
    setStored((prev) => {
      if (prev.dismissedIds.includes(id)) return prev;
      const next: StoredNotifState = {
        ...prev,
        dismissedIds: [...prev.dismissedIds, id],
      };
      writeNotifState(next);
      return next;
    });
  }, []);

  return { items, unreadCount, markRead, markAllRead, dismiss };
}
