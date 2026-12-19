import type { AdminTab } from "@/types/navigation";

interface Props {
  active: AdminTab;
  onNav: (tab: AdminTab) => void;
}

export default function AdminNav({ active, onNav }: Props) {
  const tabs: { id: AdminTab; label: string; Icon: React.FC<{ active: boolean }> }[] = [
    { id: "dashboard", label: "Overview", Icon: DashIcon },
    { id: "users", label: "Users", Icon: UsersIcon },
    { id: "rules", label: "Rules", Icon: RulesIcon },
    { id: "audit", label: "Audit Log", Icon: AuditIcon },
  ];

  return (
    <nav
      className="flex items-center px-3 pb-5 pt-2 flex-shrink-0 no-print"
      style={{
        background: "rgba(9, 24, 34, 0.94)",
        backdropFilter: "blur(10px)",
        borderTop: "1px solid rgba(255,255,255,0.08)",
      }}
      aria-label="Admin Navigation"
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
                background: isActive ? "rgba(77,217,240,0.13)" : "transparent",
              }}
            >
              <tab.Icon active={isActive} />
            </div>
            <span
              className="transition-colors duration-200"
              style={{
                fontSize: 10.5,
                fontWeight: isActive ? 700 : 500,
                color: isActive ? "#4dd9f0" : "#64748b",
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

function DashIcon({ active }: { active: boolean }) {
  const c = active ? "#4dd9f0" : "#64748b";
  return (
    <svg width="20" height="20" viewBox="0 0 22 22" fill="none">
      <rect x="3" y="3" width="7" height="7" rx="1.5" stroke={c} strokeWidth="1.6" fill={active ? c + "22" : "none"} />
      <rect x="12" y="3" width="7" height="7" rx="1.5" stroke={c} strokeWidth="1.6" fill={active ? c + "22" : "none"} />
      <rect x="3" y="12" width="7" height="7" rx="1.5" stroke={c} strokeWidth="1.6" fill={active ? c + "22" : "none"} />
      <rect x="12" y="12" width="7" height="7" rx="1.5" stroke={c} strokeWidth="1.6" fill={active ? c + "22" : "none"} />
    </svg>
  );
}
function UsersIcon({ active }: { active: boolean }) {
  const c = active ? "#4dd9f0" : "#64748b";
  return (
    <svg width="20" height="20" viewBox="0 0 22 22" fill="none">
      <circle cx="8" cy="8" r="3" stroke={c} strokeWidth="1.6" />
      <path d="M2 18c0-3.314 2.686-5 6-5s6 1.686 6 5" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M16 8c0-1.657.895-3 2-3s2 1.343 2 3" stroke={c} strokeWidth="1.25" strokeLinecap="round" />
      <path d="M16 18c0-2.5 1-4 4-4" stroke={c} strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}
function RulesIcon({ active }: { active: boolean }) {
  const c = active ? "#4dd9f0" : "#64748b";
  return (
    <svg width="20" height="20" viewBox="0 0 22 22" fill="none">
      <rect x="4" y="3" width="14" height="16" rx="2" stroke={c} strokeWidth="1.6" />
      <path d="M8 7h6M8 11h6M8 15h4" stroke={c} strokeWidth="1.35" strokeLinecap="round" />
      <circle cx="6.5" cy="7" r="0.8" fill={c} />
      <circle cx="6.5" cy="11" r="0.8" fill={c} />
      <circle cx="6.5" cy="15" r="0.8" fill={c} />
    </svg>
  );
}
function AuditIcon({ active }: { active: boolean }) {
  const c = active ? "#4dd9f0" : "#64748b";
  return (
    <svg width="20" height="20" viewBox="0 0 22 22" fill="none">
      <path d="M11 3L4 6v6c0 4.5 3 7.5 7 8.5 4-1 7-4 7-8.5V6L11 3z" stroke={c} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M8 11l2 2 4-4" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
