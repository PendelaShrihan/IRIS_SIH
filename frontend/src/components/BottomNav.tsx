"use client";

import type { NavTab } from "@/types/navigation";
import { useTheme } from "@/lib/theme";
import FloatingTabBar, {
  tabCutoutColor,
  tabIconColor,
  type FloatingTabItem,
} from "@/components/FloatingTabBar";

interface Props {
  active: NavTab;
  onNav: (tab: NavTab) => void;
}

const TABS: FloatingTabItem<NavTab>[] = [
  { id: "scanner", label: "Scanner", Icon: ScannerIcon },
  { id: "history", label: "History", Icon: HistoryIcon },
  { id: "analytics", label: "Analytics", Icon: AnalyticsIcon },
  { id: "settings", label: "Settings", Icon: SettingsIcon },
];

export default function BottomNav({ active, onNav }: Props) {
  const { resolved } = useTheme();
  return (
    <FloatingTabBar
      tabs={TABS}
      active={active}
      onNav={onNav}
      isDark={resolved === "dark"}
      ariaLabel="Field Officer Navigation"
    />
  );
}

function ScannerIcon({ active }: { active: boolean }) {
  const c = tabIconColor(active);
  if (active) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M9.4 4a1.5 1.5 0 00-1.24.66L7.05 6.3A1 1 0 016.22 6.75H5.5A2.5 2.5 0 003 9.25v8.25A2.5 2.5 0 005.5 20h13a2.5 2.5 0 002.5-2.5V9.25a2.5 2.5 0 00-2.5-2.5h-.72a1 1 0 01-.83-.44l-1.11-1.65A1.5 1.5 0 0014.6 4H9.4zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z"
          fill={c}
        />
        <circle cx="12" cy="13" r="1.6" fill={c} />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5.5 6.75h.72a1 1 0 00.83-.44l1.11-1.65A1.5 1.5 0 019.4 4h5.2a1.5 1.5 0 011.24.66l1.11 1.65a1 1 0 00.83.44h.72A2.5 2.5 0 0121 9.25v8.25A2.5 2.5 0 0118.5 20h-13A2.5 2.5 0 013 17.5V9.25a2.5 2.5 0 012.5-2.5z"
        stroke={c}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13" r="3.25" stroke={c} strokeWidth="1.75" />
    </svg>
  );
}

function HistoryIcon({ active }: { active: boolean }) {
  const c = tabIconColor(active);
  const bg = tabCutoutColor();
  if (active) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill={c} />
        <path d="M12 7.5V12l3 1.8" stroke={bg} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke={c} strokeWidth="1.75" />
      <path d="M12 7.75V12l2.8 1.7" stroke={c} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AnalyticsIcon({ active }: { active: boolean }) {
  const c = tabIconColor(active);
  if (active) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="12" width="4" height="8" rx="1.4" fill={c} />
        <rect x="10" y="5" width="4" height="15" rx="1.4" fill={c} />
        <rect x="16" y="9" width="4" height="11" rx="1.4" fill={c} />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4.5" y="12" width="3.5" height="7.5" rx="1.2" stroke={c} strokeWidth="1.75" />
      <rect x="10.25" y="5.5" width="3.5" height="14" rx="1.2" stroke={c} strokeWidth="1.75" />
      <rect x="16" y="9" width="3.5" height="10.5" rx="1.2" stroke={c} strokeWidth="1.75" />
    </svg>
  );
}

function SettingsIcon({ active }: { active: boolean }) {
  const c = tabIconColor(active);
  const cogPath =
    "M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.49.49 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 00-.59.22L2.74 8.87a.49.49 0 00.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58z";
  if (active) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d={`${cogPath}M12 15.2A3.2 3.2 0 1112 8.8a3.2 3.2 0 010 6.4z`}
          fill={c}
        />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={cogPath} stroke={c} strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.9" stroke={c} strokeWidth="1.7" />
    </svg>
  );
}
