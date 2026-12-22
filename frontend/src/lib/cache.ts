/**
 * Lightweight stale-while-revalidate in-memory session cache so tab navigation
 * renders existing data instantaneously and syncs silently in the background.
 */

interface CacheEntry<T> {
  data: T;
  ts: number;
}

const store = new Map<string, CacheEntry<unknown>>();

export function getCached<T>(key: string, maxAgeMs = 5 * 60 * 1000): T | undefined {
  const hit = store.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.ts > maxAgeMs) {
    store.delete(key);
    return undefined;
  }
  return hit.data as T;
}

export function setCached<T>(key: string, data: T): void {
  store.set(key, { data, ts: Date.now() });
}

export function clearCache(prefix?: string): void {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}
