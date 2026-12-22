"use client";

import type { AdminTab } from "@/types/navigation";
import { useTheme } from "@/lib/theme";
import FloatingTabBar, {
  tabCutoutColor,
  tabIconColor,
  type FloatingTabItem,
} from "@/components/FloatingTabBar";

interface Props {
  active: AdminTab;
  onNav: (tab: AdminTab) => void;
}

const TABS: FloatingTabItem<AdminTab>[] = [
  { id: "dashboard", label: "Overview", Icon: DashIcon },
  { id: "users", label: "Users", Icon: UsersIcon },
  { id: "rules", label: "Rules", Icon: RulesIcon },
  { id: "audit", label: "Audit Log", Icon: AuditIcon },
];

export default function AdminNav({ active, onNav }: Props) {
  const { resolved } = useTheme();
  return (
    <FloatingTabBar
      tabs={TABS}
      active={active}
      onNav={onNav}
      isDark={resolved === "dark"}
      ariaLabel="Admin Navigation"
    />
  );
}

function DashIcon({ active }: { active: boolean }) {
  const c = tabIconColor(active);
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="7" height="7" rx="1.8" fill={active ? c : "none"} stroke={active ? "none" : c} strokeWidth="1.75" />
      <rect x="13" y="4" width="7" height="7" rx="1.8" fill={active ? c : "none"} stroke={active ? "none" : c} strokeWidth="1.75" />
      <rect x="4" y="13" width="7" height="7" rx="1.8" fill={active ? c : "none"} stroke={active ? "none" : c} strokeWidth="1.75" />
      <rect x="13" y="13" width="7" height="7" rx="1.8" fill={active ? c : "none"} stroke={active ? "none" : c} strokeWidth="1.75" />
    </svg>
  );
}

function UsersIcon({ active }: { active: boolean }) {
  const c = tabIconColor(active);
  if (active) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="9.5" cy="8.5" r="3.5" fill={c} />
        <path d="M3 19.5c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5" fill={c} />
        <circle cx="17" cy="9" r="2.3" fill={c} />
        <path d="M16.5 14.5c2.6.3 4.5 2 4.5 5h-3.5" fill={c} />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="9.5" cy="8.5" r="3.2" stroke={c} strokeWidth="1.75" />
      <path d="M3.5 19.5c0-3 2.686-5.2 6-5.2s6 2.2 6 5.2" stroke={c} strokeWidth="1.75" strokeLinecap="round" />
      <path d="M16.5 6.2a2.5 2.5 0 010 4.8" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M17 14.6c2.2.4 3.8 2 3.8 4.9" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function RulesIcon({ active }: { active: boolean }) {
  const c = tabIconColor(active);
  const bg = tabCutoutColor();
  if (active) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4.5" y="3" width="15" height="18" rx="2.5" fill={c} />
        <path d="M8.5 8h7M8.5 12h7M8.5 16h4.5" stroke={bg} strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4.5" y="3.5" width="15" height="17" rx="2.2" stroke={c} strokeWidth="1.75" />
      <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function AuditIcon({ active }: { active: boolean }) {
  const c = tabIconColor(active);
  const bg = tabCutoutColor();
  if (active) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3L4.5 6.2v6c0 4.6 3.2 7.8 7.5 8.8 4.3-1 7.5-4.2 7.5-8.8v-6L12 3z" fill={c} />
        <path d="M8.8 12l2.2 2.2 4.4-4.4" stroke={bg} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.2L4.8 6.3v5.9c0 4.4 3 7.4 7.2 8.4 4.2-1 7.2-4 7.2-8.4V6.3L12 3.2z"
        stroke={c}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M9 12l2 2 4.2-4.2" stroke={c} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
