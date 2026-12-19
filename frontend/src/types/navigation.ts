export type NavTab = "scanner" | "history" | "analytics" | "settings";
export type AdminTab = "dashboard" | "users" | "rules" | "audit";

export type Screen =
  | "login"
  | "scanner"
  | "result"
  | "history"
  | "analytics"
  | "settings"
  | "consumer"
  | "admin.dashboard"
  | "admin.users"
  | "admin.rules"
  | "admin.audit";

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "IR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatShortTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}
