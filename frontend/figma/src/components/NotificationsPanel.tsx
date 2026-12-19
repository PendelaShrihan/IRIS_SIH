import { useState } from 'react'

type NotifKind = 'approval' | 'violation' | 'rule' | 'sync' | 'alert'

interface Notif {
  id: string
  kind: NotifKind
  title: string
  body: string
  time: string
  read: boolean
  actionLabel?: string
}

const OFFICER_NOTIFS: Notif[] = [
  { id: 'n1', kind: 'rule', title: 'LMPC Rule Updated', body: 'Recycled Packaging Declaration rule is now active. Update your inspection checklist.', time: '10 min ago', read: false, actionLabel: 'View Rule' },
  { id: 'n2', kind: 'alert', title: 'High-Risk Product Flagged', body: 'Maggi 2-Minute Noodles (Barcode 8901058820040) has been flagged across Zone 3 for MRP violations.', time: '1 hr ago', read: false, actionLabel: 'Open Report' },
  { id: 'n3', kind: 'sync', title: 'Rules Synced', body: 'LMR 2011 Amendment 2023 rule set synced successfully. 10 active rules loaded.', time: '3 hr ago', read: false },
  { id: 'n4', kind: 'violation', title: 'Violation Escalated', body: 'RPT-0040 (Maggi Noodles) violation report was escalated to Senior Auditor Anita Bose.', time: 'Yesterday', read: true },
  { id: 'n5', kind: 'approval', title: 'Report Approved', body: 'Your daily batch report for 18 Oct 2024 has been approved and archived.', time: '2 days ago', read: true },
]

const ADMIN_NOTIFS: Notif[] = [
  { id: 'a1', kind: 'approval', title: '5 Accounts Pending Approval', body: 'Priya Menon and 4 others are awaiting account activation. Review and approve.', time: '2 min ago', read: false, actionLabel: 'Open Users' },
  { id: 'a2', kind: 'rule', title: 'Rule Review Requested', body: 'Insp. Rajan Sharma requested review of Unit Sale Price (LMR-010) for applicability in Zone 3.', time: '25 min ago', read: false, actionLabel: 'Review' },
  { id: 'a3', kind: 'alert', title: 'Unusual Scan Volume', body: 'Zone 4, Bengaluru recorded 312 scans in 2 hours — significantly above baseline. Possible bulk inspection event.', time: '2 hr ago', read: false },
  { id: 'a4', kind: 'sync', title: 'Rule Set Deployed', body: 'LMR Amendment 2023 + EPR Guidelines 2022 have been pushed to all 124 field devices.', time: '5 hr ago', read: true },
  { id: 'a5', kind: 'violation', title: 'Violation Spike – Expiry Dates', body: '34 violations for "Missing Expiry Date" in the last 30 days — 28% above monthly average.', time: 'Yesterday', read: true, actionLabel: 'View Analytics' },
  { id: 'a6', kind: 'approval', title: 'Role Change Approved', body: 'Anita Bose has been promoted to Senior Auditor by system admin.', time: '2 days ago', read: true },
]

const KIND_CFG: Record<NotifKind, { icon: string; bg: string; color: string }> = {
  approval:  { icon: '✓', bg: 'rgba(52,211,153,0.15)',  color: '#34d399' },
  violation: { icon: '!', bg: 'rgba(248,113,113,0.15)', color: '#f87171' },
  rule:      { icon: '≡', bg: 'rgba(167,139,250,0.15)', color: '#a78bfa' },
  sync:      { icon: '↻', bg: 'rgba(77,217,240,0.15)',  color: '#4dd9f0' },
  alert:     { icon: '▲', bg: 'rgba(245,158,11,0.15)',  color: '#f59e0b' },
}

interface Props {
  isAdmin?: boolean
  onClose: () => void
}

export default function NotificationsPanel({ isAdmin, onClose }: Props) {
  const initial = isAdmin ? ADMIN_NOTIFS : OFFICER_NOTIFS
  const [notifs, setNotifs] = useState<Notif[]>(initial)

  const unread = notifs.filter(n => !n.read).length

  function markAllRead() {
    setNotifs(prev => prev.map(n => ({ ...n, read: true })))
  }

  function markRead(id: string) {
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
  }

  function dismiss(id: string) {
    setNotifs(prev => prev.filter(n => n.id !== id))
  }

  const bg = isAdmin ? '#0d1b26' : '#fff'
  const border = isAdmin ? 'rgba(255,255,255,0.07)' : '#e2e8f0'
  const textPrimary = isAdmin ? '#fff' : '#0a3d47'
  const textSub = isAdmin ? 'rgba(255,255,255,0.4)' : '#64748b'
  const cardBg = isAdmin ? 'rgba(255,255,255,0.04)' : '#f8fafc'
  const cardBorder = isAdmin ? 'rgba(255,255,255,0.07)' : '#e2e8f0'

  return (
    <div className="absolute inset-0 flex flex-col" style={{ zIndex: 60 }}>
      {/* Backdrop */}
      <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.4)' }} onClick={onClose} />

      {/* Panel slides down from top */}
      <div
        className="relative flex flex-col"
        style={{
          background: bg,
          borderBottom: `1px solid ${border}`,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          maxHeight: '82%',
          boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
        }}
      >
        {/* Status bar space */}
        <div className="h-12" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-3" style={{ borderBottom: `1px solid ${border}` }}>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-base" style={{ color: textPrimary, fontFamily: 'Outfit' }}>Notifications</h3>
              {unread > 0 && (
                <div className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: isAdmin ? '#f59e0b' : '#0f5f6e', color: isAdmin ? '#0d1b26' : '#fff' }}>
                  {unread} new
                </div>
              )}
            </div>
            <p className="text-xs" style={{ color: textSub }}>{notifs.length} total notifications</p>
          </div>
          <div className="flex items-center gap-2">
            {unread > 0 && (
              <button onClick={markAllRead} className="text-xs font-semibold px-3 py-1.5 rounded-xl" style={{ background: isAdmin ? 'rgba(255,255,255,0.07)' : '#e0f2f7', color: isAdmin ? 'rgba(255,255,255,0.6)' : '#0f5f6e' }}>
                Mark all read
              </button>
            )}
            <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: isAdmin ? 'rgba(255,255,255,0.08)' : '#f4f6f8' }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M3 3l8 8M11 3l-8 8" stroke={isAdmin ? 'rgba(255,255,255,0.5)' : '#64748b'} strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        {/* List */}
        <div className="overflow-y-auto flex-1 px-5 py-3 flex flex-col gap-2.5">
          {notifs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-3">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: isAdmin ? 'rgba(255,255,255,0.06)' : '#f4f6f8' }}>
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                  <path d="M11 4a6 6 0 016 6v3l2 2H3l2-2v-3a6 6 0 016-6z" stroke={textSub} strokeWidth="1.4" />
                  <path d="M9 17a2 2 0 004 0" stroke={textSub} strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </div>
              <p className="text-sm" style={{ color: textSub }}>All caught up!</p>
            </div>
          ) : (
            notifs.map(n => {
              const cfg = KIND_CFG[n.kind]
              return (
                <div
                  key={n.id}
                  onClick={() => markRead(n.id)}
                  className="relative rounded-2xl p-3.5 cursor-pointer"
                  style={{
                    background: n.read ? cardBg : (isAdmin ? 'rgba(255,255,255,0.07)' : '#fff'),
                    border: `1px solid ${n.read ? cardBorder : (isAdmin ? 'rgba(255,255,255,0.12)' : '#c7e4ef')}`,
                    transition: 'all 0.15s',
                  }}
                >
                  <div className="flex items-start gap-3">
                    {/* Kind icon */}
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-xs" style={{ background: cfg.bg, color: cfg.color }}>
                      {cfg.icon}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-0.5">
                        <p className="text-sm font-bold" style={{ color: textPrimary, fontFamily: 'Outfit', lineHeight: 1.3 }}>{n.title}</p>
                        {!n.read && (
                          <div className="w-2 h-2 rounded-full flex-shrink-0 mt-1" style={{ background: isAdmin ? '#f59e0b' : '#0f5f6e' }} />
                        )}
                      </div>
                      <p className="text-xs leading-relaxed mb-1.5" style={{ color: textSub }}>{n.body}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs" style={{ color: isAdmin ? 'rgba(255,255,255,0.25)' : '#94a3b8' }}>{n.time}</span>
                        {n.actionLabel && (
                          <button className="text-xs font-bold" style={{ color: cfg.color }}>{n.actionLabel} →</button>
                        )}
                      </div>
                    </div>

                    {/* Dismiss */}
                    <button
                      onClick={e => { e.stopPropagation(); dismiss(n.id) }}
                      className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center opacity-0 hover:opacity-100"
                      style={{ background: isAdmin ? 'rgba(255,255,255,0.08)' : '#f4f6f8', transition: 'opacity 0.15s' }}
                    >
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2 2l6 6M8 2l-6 6" stroke={textSub} strokeWidth="1.3" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                </div>
              )
            })
          )}
          <div className="h-3" />
        </div>
      </div>
    </div>
  )
}
