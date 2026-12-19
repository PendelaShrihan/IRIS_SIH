import { useState } from 'react'
import type { NavTab } from '../App'
import BottomNav from '../components/BottomNav'

interface Props {
  onNav: (tab: NavTab) => void
  activeTab: NavTab
  onLogout: () => void
}

type Section = { title: string; items: SettingItem[] }
type SettingItem =
  | { kind: 'toggle'; label: string; sub: string; key: string }
  | { kind: 'nav'; label: string; sub: string; badge?: string }
  | { kind: 'destructive'; label: string; sub: string }

const SECTIONS: Section[] = [
  {
    title: 'Profile',
    items: [
      { kind: 'nav', label: 'Officer Details', sub: 'LMO-2024-0847 · Zone 3, Delhi' },
      { kind: 'nav', label: 'Digital Certificate', sub: 'Valid until 31 Mar 2025', badge: 'Active' },
      { kind: 'nav', label: 'Change Password', sub: 'Last changed 90 days ago' },
    ],
  },
  {
    title: 'Scan Preferences',
    items: [
      { kind: 'toggle', label: 'Auto-Flash in Low Light', sub: 'Enable flash automatically', key: 'autoFlash' },
      { kind: 'toggle', label: 'Haptic Feedback', sub: 'Vibrate on scan complete', key: 'haptic' },
      { kind: 'toggle', label: 'GPS Tagging', sub: 'Attach location to every scan', key: 'gps' },
      { kind: 'toggle', label: 'Auto-Save to Cloud', sub: 'Sync reports via NIC servers', key: 'cloudSync' },
    ],
  },
  {
    title: 'Compliance Rules',
    items: [
      { kind: 'nav', label: 'Rule Set Version', sub: 'LMR 2011 · Amendment 2023', badge: 'Up to date' },
      { kind: 'nav', label: 'Commodity Categories', sub: 'Manage active inspection types' },
      { kind: 'nav', label: 'Tolerance Thresholds', sub: 'Configure pass/warn/fail limits' },
    ],
  },
  {
    title: 'Reports & Export',
    items: [
      { kind: 'toggle', label: 'Digital Signature on Reports', sub: 'Auto-sign with officer credentials', key: 'sign' },
      { kind: 'nav', label: 'Export Format', sub: 'PDF (Default) · CSV available' },
      { kind: 'nav', label: 'Report Language', sub: 'English (Official)' },
    ],
  },
  {
    title: 'About',
    items: [
      { kind: 'nav', label: 'App Version', sub: 'v2.4.1 · Build 20241019' },
      { kind: 'nav', label: 'Licenses & Compliance', sub: 'Open source & legal notices' },
      { kind: 'nav', label: 'Help & Support', sub: '1800-11-4000 · helpdesk@lmcell.nic.in' },
    ],
  },
]

export default function SettingsScreen({ onNav, activeTab, onLogout }: Props) {
  const [toggles, setToggles] = useState<Record<string, boolean>>({
    autoFlash: true,
    haptic: true,
    gps: true,
    cloudSync: false,
    sign: true,
  })

  function toggle(key: string) {
    setToggles(t => ({ ...t, [key]: !t[key] }))
  }

  return (
    <div className="flex flex-col h-full" style={{ background: '#f4f6f8' }}>
      {/* Status bar */}
      <div className="flex justify-between items-center px-6 pt-4 pb-1">
        <span className="text-xs font-medium" style={{ color: '#1a1a2e' }}>9:41</span>
        <div className="flex gap-1.5 items-center">
          <svg width="16" height="12" viewBox="0 0 16 12" fill="#1a1a2e"><rect x="0" y="8" width="2.5" height="4" rx="0.5"/><rect x="4" y="5" width="2.5" height="7" rx="0.5"/><rect x="8" y="2" width="2.5" height="10" rx="0.5"/></svg>
          <svg width="24" height="12" viewBox="0 0 24 12" fill="none"><rect x="0.5" y="0.5" width="20" height="11" rx="2.5" stroke="#1a1a2e"/><rect x="2" y="2" width="15" height="8" rx="1.5" fill="#1a1a2e"/><path d="M21.5 4v4a1.5 1.5 0 000-4z" fill="#1a1a2e"/></svg>
        </div>
      </div>

      {/* Header */}
      <div className="px-5 pt-3 pb-4" style={{ borderBottom: '1px solid #e2e8f0' }}>
        <h2 className="text-lg font-bold" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>Settings</h2>
        <p className="text-xs" style={{ color: '#94a3b8' }}>App configuration & preferences</p>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-5">

        {/* Profile card */}
        <div
          className="rounded-2xl p-4 flex items-center gap-4"
          style={{ background: 'linear-gradient(135deg, #0f5f6e, #1a7f92)', boxShadow: '0 4px 20px rgba(15,95,110,0.25)' }}
        >
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-lg flex-shrink-0"
            style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', fontFamily: 'Outfit' }}
          >
            RS
          </div>
          <div className="flex-1">
            <p className="font-bold text-white" style={{ fontFamily: 'Outfit' }}>Insp. Rajan Sharma</p>
            <p className="text-xs opacity-80 text-white">Senior Legal Metrology Officer</p>
            <div className="flex items-center gap-2 mt-1.5">
              <div className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}>
                Zone 3 · New Delhi
              </div>
              <div className="w-2 h-2 rounded-full" style={{ background: '#4ade80' }} />
              <span className="text-xs text-white opacity-70">On duty</span>
            </div>
          </div>
          <button className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.2)' }}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M9 3l2 2-7 7H2v-2L9 3z" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>

        {/* Sections */}
        {SECTIONS.map(section => (
          <div key={section.title}>
            <p className="text-xs font-bold uppercase tracking-widest mb-2 px-1" style={{ color: '#94a3b8' }}>
              {section.title}
            </p>
            <div className="rounded-2xl overflow-hidden" style={{ background: '#fff', boxShadow: '0 1px 8px rgba(0,0,0,0.05)' }}>
              {section.items.map((item, i) => (
                <div
                  key={item.label}
                  className="flex items-center gap-3 px-4 py-3.5"
                  style={{ borderBottom: i < section.items.length - 1 ? '1px solid #f1f5f9' : 'none' }}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: '#0a3d47' }}>{item.label}</p>
                    <p className="text-xs truncate mt-0.5" style={{ color: '#94a3b8' }}>{item.sub}</p>
                  </div>

                  {item.kind === 'toggle' && (
                    <button
                      onClick={() => toggle(item.key)}
                      className="flex-shrink-0 w-11 h-6 rounded-full relative"
                      style={{
                        background: toggles[item.key] ? '#0f5f6e' : '#e2e8f0',
                        transition: 'background 0.2s',
                      }}
                    >
                      <div
                        className="absolute top-0.5 w-5 h-5 rounded-full shadow"
                        style={{
                          background: '#fff',
                          left: toggles[item.key] ? 'calc(100% - 22px)' : 2,
                          transition: 'left 0.2s',
                        }}
                      />
                    </button>
                  )}

                  {item.kind === 'nav' && (
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {item.badge && (
                        <span
                          className="px-2 py-0.5 rounded-full text-xs font-semibold"
                          style={{ background: '#dcfce7', color: '#16a34a' }}
                        >
                          {item.badge}
                        </span>
                      )}
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M6 4l4 4-4 4" stroke="#c8d0d8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Logout */}
        <button
          onClick={onLogout}
          className="w-full rounded-2xl py-4 flex items-center justify-center gap-2 font-bold text-sm"
          style={{ background: '#fee2e2', color: '#dc2626', fontFamily: 'Outfit', border: '1.5px solid #fca5a5' }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M6 14H3a1 1 0 01-1-1V3a1 1 0 011-1h3" stroke="#dc2626" strokeWidth="1.4" strokeLinecap="round"/>
            <path d="M10 11l4-3.5L10 4M14 7.5H6" stroke="#dc2626" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Sign Out
        </button>

        <p className="text-center text-xs pb-2" style={{ color: '#c8d0d8' }}>
          Ministry of Consumer Affairs, Food & Public Distribution · GoI
        </p>
      </div>

      <BottomNav active={activeTab} onNav={onNav} />
    </div>
  )
}
