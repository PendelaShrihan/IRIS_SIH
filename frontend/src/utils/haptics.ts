export type HapticKind = "light" | "success" | "warning" | "error";

const PREFS_KEY = "iris_scan_prefs";

const VIBRATE_PATTERNS: Record<HapticKind, number[]> = {
  light: [15],
  success: [20, 40, 20],
  warning: [35, 50, 35],
  error: [50, 60, 50],
};

function isHapticEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return parsed?.haptic !== false;
  } catch {
    return true;
  }
}

interface CapacitorHapticsBridge {
  impact?: (options: { style: "LIGHT" | "MEDIUM" | "HEAVY" }) => Promise<void> | void;
  notification?: (options: { type: "SUCCESS" | "WARNING" | "ERROR" }) => Promise<void> | void;
}

/**
 * Trigger tactile haptic feedback when enabled in user scan preferences.
 * Prefers Capacitor native Haptics bridge if present, with a safe navigator.vibrate fallback.
 */
export function triggerHaptic(kind: HapticKind = "light"): void {
  if (typeof window === "undefined" || !isHapticEnabled()) return;

  try {
    const win = window as unknown as {
      Capacitor?: { Plugins?: { Haptics?: CapacitorHapticsBridge } };
    };
    const nativeHaptics = win.Capacitor?.Plugins?.Haptics;
    if (nativeHaptics) {
      if (kind === "light" && typeof nativeHaptics.impact === "function") {
        void nativeHaptics.impact({ style: "LIGHT" });
        return;
      }
      if (kind !== "light" && typeof nativeHaptics.notification === "function") {
        const type = kind.toUpperCase() as "SUCCESS" | "WARNING" | "ERROR";
        void nativeHaptics.notification({ type });
        return;
      }
    }
  } catch {
    /* ignore native bridge errors and try Web Vibration API */
  }

  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(VIBRATE_PATTERNS[kind]);
    }
  } catch {
    /* unsupported browsers (e.g. desktop or iOS Safari) silently no-op */
  }
}
