import { useState } from 'react'
import type { AdminTab } from '../../App'
import AdminNav from '../../components/AdminNav'
import NotificationsPanel from '../../components/NotificationsPanel'

interface Props {
  onNav: (tab: AdminTab) => void
  activeTab: AdminTab
  onLogout: () => void
}

const STATS = [
  { label: 'Total Officers', value: '124', sub: '+3 this month', color: '#4dd9f0', icon: UsersStatIcon },
  { label: 'Active Rules', value: '38', sub: '4 pending review', color: '#a78bfa', icon: RulesStatIcon },
  { label: 'Scans (30d)', value: '3,841', sub: '+18% vs prior', color: '#34d399', icon: ScanStatIcon },
  { label: 'Violations', value: '312', sub: '8.1% rate', color: '#f87171', icon: ViolationStatIcon },
]

const RECENT_ACTIVITY = [
  { action: 'Account created', actor: 'Admin', subject: 'Priya Menon (LMO-2024-0912)', time: '2 min ago', kind: 'create' },
  { action: 'Rule updated', actor: 'Admin', subject: 'MRP Display – Font Size Min 3mm', time: '14 min ago', kind: 'edit' },
  { action: 'Account deactivated', actor: 'Admin', subject: 'Suresh Kumar (LMO-2023-0541)', time: '1 hr ago', kind: 'delete' },
  { action: 'New rule added', actor: 'Admin', subject: 'Recycled Packaging Declaration', time: '3 hr ago', kind: 'create' },
  { action: 'Role changed', actor: 'Admin', subject: 'Anita Bose → Senior Auditor', time: '5 hr ago', kind: 'edit' },
  { action: 'Bulk import', actor: 'Admin', subject: '12 officers onboarded – Zone 4', time: 'Yesterday', kind: 'create' },
]

const PENDING = [
  { label: 'Account approvals', count: 5, color: '#f59e0b' },
  { label: 'Rule review requests', count: 3, color: '#a78bfa' },
  { label: 'Role change requests', count: 2, color: '#4dd9f0' },
]

export default function AdminDashboard({ onNav, activeTab, onLogout }: Props) {
  const [showNotifs, setShowNotifs] = useState(false)
  return (
    <div className="flex flex-col h-full" style={{ background: '#0d1b26' }}>
      {/* Status bar */}
      <div className="flex justify-between items-center px-6 pt-4 pb-1">
        <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.6)' }}>9:41</span>
        <div className="flex gap-1.5 items-center opacity-60">
          <svg width="16" height="12" viewBox="0 0 16 12" fill="white"><rect x="0" y="8" width="2.5" height="4" rx="0.5"/><rect x="4" y="5" width="2.5" height="7" rx="0.5"/><rect x="8" y="2" width="2.5" height="10" rx="0.5"/></svg>
          <svg width="24" height="12" viewBox="0 0 24 12" fill="none"><rect x="0.5" y="0.5" width="20" height="11" rx="2.5" stroke="white"/><rect x="2" y="2" width="15" height="8" rx="1.5" fill="white"/><path d="M21.5 4v4a1.5 1.5 0 000-4z" fill="white"/></svg>
        </div>
      </div>

      {/* Header */}
      <div className="px-5 pt-2 pb-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: '#b45309', color: '#fef3c7' }}>
                ADMIN
              </div>
              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>Control Panel</span>
            </div>
            <h2 className="text-lg font-bold text-white" style={{ fontFamily: 'Outfit' }}>Admin Dashboard</h2>
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>Ministry of Consumer Affairs · All Zones</p>
          </div>
          <div className="flex items-center gap-2">
            {/* Notification bell */}
            <button onClick={() => setShowNotifs(true)} className="relative w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.07)' }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M9 2a5 5 0 015 5v3l2 2H2l2-2V7a5 5 0 015-5z" stroke="rgba(255,255,255,0.7)" strokeWidth="1.4"/>
                <path d="M7.5 14a1.5 1.5 0 003 0" stroke="rgba(255,255,255,0.7)" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
              <div className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center font-bold" style={{ background: '#f59e0b', color: '#0d1b26', fontSize: 8 }}>6</div>
            </button>
            <div className="relative">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm" style={{ background: 'linear-gradient(135deg,#b45309,#d97706)', color: '#fff', fontFamily: 'Outfit' }}>
                AD
              </div>
              <div className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center" style={{ background: '#f59e0b', borderColor: '#0d1b26' }}>
                <svg width="7" height="7" viewBox="0 0 7 7" fill="none"><path d="M1 3.5L3 5.5L6 2" stroke="#fff" strokeWidth="1.2" strokeLinecap="round"/></svg>
              </div>
            </div>
            <button onClick={onLogout} className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.07)' }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M6 14H3a1 1 0 01-1-1V3a1 1 0 011-1h3" stroke="rgba(255,255,255,0.5)" strokeWidth="1.4" strokeLinecap="round"/>
                <path d="M10 11l4-3.5L10 4M14 7.5H6" stroke="rgba(255,255,255,0.5)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">

        {/* Pending actions */}
        {PENDING.some(p => p.count > 0) && (
          <div className="rounded-2xl p-4" style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)' }}>
            <div className="flex items-center gap-2 mb-3">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 2L2 13h12L8 2z" stroke="#f59e0b" strokeWidth="1.3" strokeLinejoin="round"/>
                <path d="M8 7v3" stroke="#f59e0b" strokeWidth="1.3" strokeLinecap="round"/>
                <circle cx="8" cy="11.5" r="0.6" fill="#f59e0b"/>
              </svg>
              <span className="text-xs font-bold" style={{ color: '#f59e0b' }}>Pending Actions</span>
            </div>
            <div className="flex flex-col gap-2">
              {PENDING.map(p => (
                <div key={p.label} className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: 'rgba(255,255,255,0.7)' }}>{p.label}</span>
                  <div className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: p.color + '30', color: p.color }}>{p.count}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* KPI grid */}
        <div className="grid grid-cols-2 gap-3">
          {STATS.map(stat => (
            <div key={stat.label} className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="w-8 h-8 rounded-xl flex items-center justify-center mb-3" style={{ background: stat.color + '20' }}>
                <stat.icon color={stat.color} />
              </div>
              <p className="text-xl font-bold text-white" style={{ fontFamily: 'Outfit', lineHeight: 1 }}>{stat.value}</p>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>{stat.label}</p>
              <p className="text-xs mt-1 font-medium" style={{ color: stat.color }}>{stat.sub}</p>
            </div>
          ))}
        </div>

        {/* Quick actions */}
        <div>
          <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: 'rgba(255,255,255,0.3)' }}>Quick Actions</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onNav('users')}
              className="rounded-2xl p-4 flex flex-col gap-2 text-left"
              style={{ background: 'linear-gradient(135deg, rgba(77,217,240,0.15), rgba(77,217,240,0.05))', border: '1px solid rgba(77,217,240,0.2)' }}
            >
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(77,217,240,0.2)' }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="6" cy="6" r="3" stroke="#4dd9f0" strokeWidth="1.3"/>
                  <path d="M1 14c0-2.761 2.239-4 5-4s5 1.239 5 4" stroke="#4dd9f0" strokeWidth="1.3" strokeLinecap="round"/>
                  <path d="M13 5v4M11 7h4" stroke="#4dd9f0" strokeWidth="1.3" strokeLinecap="round"/>
                </svg>
              </div>
              <span className="text-sm font-bold text-white" style={{ fontFamily: 'Outfit' }}>Create Account</span>
              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>Add officer or auditor</span>
            </button>
            <button
              onClick={() => onNav('rules')}
              className="rounded-2xl p-4 flex flex-col gap-2 text-left"
              style={{ background: 'linear-gradient(135deg, rgba(167,139,250,0.15), rgba(167,139,250,0.05))', border: '1px solid rgba(167,139,250,0.2)' }}
            >
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(167,139,250,0.2)' }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="2" y="2" width="12" height="12" rx="2" stroke="#a78bfa" strokeWidth="1.3"/>
                  <path d="M5 8h6M8 5v6" stroke="#a78bfa" strokeWidth="1.3" strokeLinecap="round"/>
                </svg>
              </div>
              <span className="text-sm font-bold text-white" style={{ fontFamily: 'Outfit' }}>Add LMPC Rule</span>
              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>New compliance parameter</span>
            </button>
          </div>
        </div>

        {/* Recent activity */}
        <div>
          <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: 'rgba(255,255,255,0.3)' }}>Recent Activity</p>
          <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
            {RECENT_ACTIVITY.map((act, i) => (
              <div
                key={i}
                className="flex items-start gap-3 px-4 py-3"
                style={{ borderBottom: i < RECENT_ACTIVITY.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}
              >
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{
                    background: act.kind === 'create' ? 'rgba(52,211,153,0.2)' : act.kind === 'delete' ? 'rgba(248,113,113,0.2)' : 'rgba(167,139,250,0.2)',
                  }}
                >
                  {act.kind === 'create' ? (
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 2v8M2 6h8" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round"/></svg>
                  ) : act.kind === 'delete' ? (
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 3l6 6M9 3l-6 6" stroke="#f87171" strokeWidth="1.5" strokeLinecap="round"/></svg>
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M7 2.5l2.5 2.5-6.5 6.5H0.5V9L7 2.5z" stroke="#a78bfa" strokeWidth="1.2"/></svg>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-white">{act.action}</p>
                  <p className="text-xs truncate" style={{ color: 'rgba(255,255,255,0.4)' }}>{act.subject}</p>
                </div>
                <span className="text-xs flex-shrink-0" style={{ color: 'rgba(255,255,255,0.3)' }}>{act.time}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="h-2" />
      </div>

      <AdminNav active={activeTab} onNav={onNav} />
      {showNotifs && <NotificationsPanel isAdmin onClose={() => setShowNotifs(false)} />}
    </div>
  )
}

function UsersStatIcon({ color }: { color: string }) {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="6" cy="6" r="2.5" stroke={color} strokeWidth="1.3"/><path d="M1 14c0-2.5 2.2-4 5-4s5 1.5 5 4" stroke={color} strokeWidth="1.3" strokeLinecap="round"/><path d="M13 5v4M11 7h4" stroke={color} strokeWidth="1.3" strokeLinecap="round"/></svg>
}
function RulesStatIcon({ color }: { color: string }) {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="3" y="2" width="10" height="12" rx="1.5" stroke={color} strokeWidth="1.3"/><path d="M6 5h4M6 8h4M6 11h2" stroke={color} strokeWidth="1.2" strokeLinecap="round"/></svg>
}
function ScanStatIcon({ color }: { color: string }) {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="2" width="5" height="5" rx="1" stroke={color} strokeWidth="1.3"/><rect x="9" y="2" width="5" height="5" rx="1" stroke={color} strokeWidth="1.3"/><rect x="2" y="9" width="5" height="5" rx="1" stroke={color} strokeWidth="1.3"/><path d="M9 12h4M11 9v6" stroke={color} strokeWidth="1.3" strokeLinecap="round"/></svg>
}
function ViolationStatIcon({ color }: { color: string }) {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2L2 13h12L8 2z" stroke={color} strokeWidth="1.3" strokeLinejoin="round"/><path d="M8 7v3" stroke={color} strokeWidth="1.3" strokeLinecap="round"/><circle cx="8" cy="11.5" r="0.6" fill={color}/></svg>
}
