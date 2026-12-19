import type { NavTab } from "@/types/navigation";

interface Props {
  active: NavTab;
  onNav: (tab: NavTab) => void;
}

export default function BottomNav({ active, onNav }: Props) {
  const tabs: { id: NavTab; label: string; Icon: React.FC<{ active: boolean }> }[] = [
    { id: "scanner", label: "Scanner", Icon: ScannerIcon },
    { id: "history", label: "History", Icon: HistoryIcon },
    { id: "analytics", label: "Analytics", Icon: AnalyticsIcon },
    { id: "settings", label: "Settings", Icon: SettingsIcon },
  ];

  return (
    <nav
      className="flex items-center px-3 pb-5 pt-2 flex-shrink-0 no-print"
      style={{
        background: "rgba(255,255,255,0.92)",
        backdropFilter: "blur(10px)",
        borderTop: "1px solid rgba(226,232,240,0.9)",
      }}
      aria-label="Field Officer Navigation"
    >
      {tabs.map((tab) => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onNav(tab.id)}
            className="flex-1 flex flex-col items-center gap-1 py-1 cursor-pointer iris-press"
          >
            <div
              className="px-3.5 py-1 rounded-full transition-colors duration-200"
              style={{
                background: isActive ? "rgba(15,95,110,0.11)" : "transparent",
              }}
            >
              <tab.Icon active={isActive} />
            </div>
            <span
              className="font-semibold tracking-tight transition-colors duration-200"
              style={{
                color: isActive ? "#0f5f6e" : "#94a3b8",
                fontSize: 10.5,
              }}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

function ScannerIcon({ active }: { active: boolean }) {
  const c = active ? "#0f5f6e" : "#94a3b8";
  return (
    <svg width="20" height="20" viewBox="0 0 22 22" fill="none">
      <rect x="3" y="3" width="6" height="6" rx="1.5" stroke={c} strokeWidth={active ? "1.75" : "1.5"} />
      <rect x="13" y="3" width="6" height="6" rx="1.5" stroke={c} strokeWidth={active ? "1.75" : "1.5"} />
      <rect x="3" y="13" width="6" height="6" rx="1.5" stroke={c} strokeWidth={active ? "1.75" : "1.5"} />
      <path d="M13 16h3m3 0h-3m0 0v-3m0 3v3" stroke={c} strokeWidth={active ? "1.75" : "1.5"} strokeLinecap="round" />
    </svg>
  );
}
function HistoryIcon({ active }: { active: boolean }) {
  const c = active ? "#0f5f6e" : "#94a3b8";
  return (
    <svg width="20" height="20" viewBox="0 0 22 22" fill="none">
      <circle cx="11" cy="11" r="8" stroke={c} strokeWidth={active ? "1.75" : "1.5"} />
      <path d="M11 7v4l3 2" stroke={c} strokeWidth={active ? "1.75" : "1.5"} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function AnalyticsIcon({ active }: { active: boolean }) {
  const c = active ? "#0f5f6e" : "#94a3b8";
  return (
    <svg width="20" height="20" viewBox="0 0 22 22" fill="none">
      <path d="M4 16l4-4 4 3 5-7" stroke={c} strokeWidth={active ? "1.75" : "1.5"} strokeLinecap="round" strokeLinejoin="round" />
      <rect x="3" y="18" width="16" height="1.2" rx="0.6" fill={c} />
    </svg>
  );
}
function SettingsIcon({ active }: { active: boolean }) {
  const c = active ? "#0f5f6e" : "#94a3b8";
  return (
    <svg width="20" height="20" viewBox="0 0 22 22" fill="none">
      <circle cx="11" cy="11" r="3" stroke={c} strokeWidth={active ? "1.75" : "1.5"} />
      <path
        d="M11 3v2M11 17v2M3 11h2M17 11h2M5.636 5.636l1.414 1.414M14.95 14.95l1.414 1.414M5.636 16.364l1.414-1.414M14.95 7.05l1.414-1.414"
        stroke={c}
        strokeWidth={active ? "1.75" : "1.5"}
        strokeLinecap="round"
      />
    </svg>
  );
}
