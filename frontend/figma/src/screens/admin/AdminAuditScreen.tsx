import { useState } from 'react'
import type { AdminTab } from '../../App'
import AdminNav from '../../components/AdminNav'

interface Props {
  onNav: (tab: AdminTab) => void
  activeTab: AdminTab
}

type AuditAction = 'create' | 'edit' | 'delete' | 'login' | 'approve' | 'deploy' | 'export'

interface AuditEntry {
  id: string
  action: AuditAction
  actor: string
  actorId: string
  target: string
  detail: string
  timestamp: string
  ip: string
  severity: 'info' | 'warn' | 'critical'
}

const AUDIT_LOG: AuditEntry[] = [
  { id: 'AUD-1019-047', action: 'approve', actor: 'Admin', actorId: 'ADMIN-0001', target: 'Priya Menon (LMO-2024-0912)', detail: 'Account activated, role set to Field Officer, Zone 1 Mumbai.', timestamp: '19 Oct 2024, 09:41 AM', ip: '10.0.3.22', severity: 'info' },
  { id: 'AUD-1019-046', action: 'edit', actor: 'Admin', actorId: 'ADMIN-0001', target: 'LMR-009 – Recycled Packaging Declaration', detail: 'Rule status changed from Disabled → Active. Auto-check kept off.', timestamp: '19 Oct 2024, 09:28 AM', ip: '10.0.3.22', severity: 'info' },
  { id: 'AUD-1019-045', action: 'deploy', actor: 'System', actorId: 'SYS', target: 'Rule Set – All Zones', detail: 'LMR Amendment 2023 + EPR Guidelines 2022 pushed to 124 field devices.', timestamp: '19 Oct 2024, 08:00 AM', ip: '10.0.0.1', severity: 'info' },
  { id: 'AUD-1018-044', action: 'delete', actor: 'Admin', actorId: 'ADMIN-0001', target: 'Suresh Kumar (LMO-2023-0541)', detail: 'Account deactivated. Reason: 90-day inactivity policy.', timestamp: '18 Oct 2024, 06:30 PM', ip: '10.0.3.22', severity: 'warn' },
  { id: 'AUD-1018-043', action: 'create', actor: 'Admin', actorId: 'ADMIN-0001', target: 'LMR-010 – Unit Sale Price (e-commerce)', detail: 'New rule created. Severity: Minor. Category: Pricing. Status: Disabled pending review.', timestamp: '18 Oct 2024, 05:12 PM', ip: '10.0.3.22', severity: 'info' },
  { id: 'AUD-1018-042', action: 'edit', actor: 'Admin', actorId: 'ADMIN-0001', target: 'Anita Bose (AUD-2024-0034)', detail: 'Role changed from Junior Auditor → Senior Auditor. Permissions scope expanded.', timestamp: '18 Oct 2024, 04:45 PM', ip: '10.0.3.22', severity: 'warn' },
  { id: 'AUD-1018-041', action: 'export', actor: 'Admin', actorId: 'ADMIN-0001', target: 'District Report – Zone 3, Oct 2024', detail: 'Official PDF report generated and uploaded to NIC portal. 264 pages.', timestamp: '18 Oct 2024, 02:00 PM', ip: '10.0.3.22', severity: 'info' },
  { id: 'AUD-1018-040', action: 'login', actor: 'Admin', actorId: 'ADMIN-0001', target: 'Admin Portal', detail: 'Successful login from mobile device. Biometric verified.', timestamp: '18 Oct 2024, 08:15 AM', ip: '10.0.3.22', severity: 'info' },
  { id: 'AUD-1017-039', action: 'create', actor: 'Admin', actorId: 'ADMIN-0001', target: 'Bulk Import – Zone 4', detail: '12 new officer accounts created via bulk CSV import. All set to Pending Approval.', timestamp: '17 Oct 2024, 11:30 AM', ip: '10.0.3.14', severity: 'info' },
  { id: 'AUD-1017-038', action: 'edit', actor: 'Admin', actorId: 'ADMIN-0001', target: 'LMR-004 – Expiry / Best Before Date', detail: 'Legal reference updated: Added FSS Act 2006 cross-reference. Description clarified.', timestamp: '17 Oct 2024, 10:02 AM', ip: '10.0.3.14', severity: 'info' },
  { id: 'AUD-1016-037', action: 'delete', actor: 'Admin', actorId: 'ADMIN-0001', target: 'LMR-DRAFT-003 – Colour Coding (Draft)', detail: 'Draft rule permanently deleted. Never published.', timestamp: '16 Oct 2024, 03:20 PM', ip: '10.0.3.22', severity: 'critical' },
  { id: 'AUD-1016-036', action: 'approve', actor: 'Admin', actorId: 'ADMIN-0001', target: 'Deepika Rao (LMO-2024-0899)', detail: 'Account approved and activated. First login triggered.', timestamp: '16 Oct 2024, 09:00 AM', ip: '10.0.3.22', severity: 'info' },
]

const ACTION_CFG: Record<AuditAction, { label: string; bg: string; color: string; icon: string }> = {
  create:  { label: 'Create',  bg: 'rgba(52,211,153,0.15)',  color: '#34d399', icon: '+' },
  edit:    { label: 'Edit',    bg: 'rgba(167,139,250,0.15)', color: '#a78bfa', icon: '✎' },
  delete:  { label: 'Delete',  bg: 'rgba(248,113,113,0.15)', color: '#f87171', icon: '✕' },
  login:   { label: 'Login',   bg: 'rgba(77,217,240,0.15)',  color: '#4dd9f0', icon: '→' },
  approve: { label: 'Approve', bg: 'rgba(52,211,153,0.15)',  color: '#34d399', icon: '✓' },
  deploy:  { label: 'Deploy',  bg: 'rgba(245,158,11,0.15)',  color: '#f59e0b', icon: '↑' },
  export:  { label: 'Export',  bg: 'rgba(96,165,250,0.15)',  color: '#60a5fa', icon: '⬇' },
}

const SEV_CFG = {
  info:     { dot: '#4dd9f0' },
  warn:     { dot: '#f59e0b' },
  critical: { dot: '#f87171' },
}

type FilterAction = 'all' | AuditAction

export default function AdminAuditScreen({ onNav, activeTab }: Props) {
  const [filter, setFilter] = useState<FilterAction>('all')
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)

  const visible = AUDIT_LOG.filter(e => {
    const matchFilter = filter === 'all' || e.action === filter
    const matchSearch = !search || e.target.toLowerCase().includes(search.toLowerCase()) || e.id.toLowerCase().includes(search.toLowerCase()) || e.actor.toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  // Group by date prefix
  const grouped: { date: string; entries: AuditEntry[] }[] = []
  visible.forEach(entry => {
    const date = entry.timestamp.split(',')[0]
    const last = grouped[grouped.length - 1]
    if (last && last.date === date) { last.entries.push(entry) }
    else { grouped.push({ date, entries: [entry] }) }
  })

  return (
    <div className="flex flex-col h-full" style={{ background: '#0d1b26' }}>
      {/* Status bar */}
      <div className="flex justify-between items-center px-6 pt-4 pb-1">
        <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.5)' }}>9:41</span>
        <div className="flex gap-1.5 items-center opacity-50">
          <svg width="16" height="12" viewBox="0 0 16 12" fill="white"><rect x="0" y="8" width="2.5" height="4" rx="0.5"/><rect x="4" y="5" width="2.5" height="7" rx="0.5"/><rect x="8" y="2" width="2.5" height="10" rx="0.5"/></svg>
          <svg width="24" height="12" viewBox="0 0 24 12" fill="none"><rect x="0.5" y="0.5" width="20" height="11" rx="2.5" stroke="white"/><rect x="2" y="2" width="15" height="8" rx="1.5" fill="white"/></svg>
        </div>
      </div>

      {/* Header */}
      <div className="px-5 pt-2 pb-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold text-white" style={{ fontFamily: 'Outfit' }}>Audit Log</h2>
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>{AUDIT_LOG.length} entries · Immutable record</p>
          </div>
          <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold" style={{ background: 'rgba(96,165,250,0.15)', color: '#60a5fa', border: '1px solid rgba(96,165,250,0.3)' }}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 10h8M6 2v6M6 8l-2-2M6 8l2-2" stroke="#60a5fa" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Export
          </button>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 px-3 rounded-xl mb-3" style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', height: 38 }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.5" stroke="rgba(255,255,255,0.3)" strokeWidth="1.3"/><path d="M10 10l2.5 2.5" stroke="rgba(255,255,255,0.3)" strokeWidth="1.3" strokeLinecap="round"/></svg>
          <input
            type="text"
            placeholder="Search target, actor, or entry ID…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 text-xs bg-transparent outline-none"
            style={{ color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter' }}
          />
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
          <button onClick={() => setFilter('all')} className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap" style={{ background: filter === 'all' ? '#4dd9f0' : 'rgba(255,255,255,0.07)', color: filter === 'all' ? '#0d1b26' : 'rgba(255,255,255,0.45)', transition: 'all 0.15s' }}>
            All ({AUDIT_LOG.length})
          </button>
          {(Object.keys(ACTION_CFG) as AuditAction[]).map(a => (
            <button key={a} onClick={() => setFilter(a)} className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap"
              style={{ background: filter === a ? ACTION_CFG[a].color : 'rgba(255,255,255,0.07)', color: filter === a ? '#0d1b26' : 'rgba(255,255,255,0.45)', transition: 'all 0.15s' }}>
              {ACTION_CFG[a].label} ({AUDIT_LOG.filter(e => e.action === a).length})
            </button>
          ))}
        </div>
      </div>

      {/* Log entries */}
      <div className="flex-1 overflow-y-auto px-5 py-3 flex flex-col gap-1">
        {grouped.map(group => (
          <div key={group.date}>
            <p className="text-xs font-bold uppercase tracking-widest py-2" style={{ color: 'rgba(255,255,255,0.25)' }}>{group.date}</p>
            <div className="flex flex-col gap-2">
              {group.entries.map(entry => {
                const cfg = ACTION_CFG[entry.action]
                const sevCfg = SEV_CFG[entry.severity]
                const isExpanded = expanded === entry.id
                return (
                  <button
                    key={entry.id}
                    onClick={() => setExpanded(isExpanded ? null : entry.id)}
                    className="w-full text-left rounded-2xl overflow-hidden"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', transition: 'all 0.15s' }}
                  >
                    <div className="flex items-start gap-3 p-3.5">
                      {/* Action badge */}
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-sm" style={{ background: cfg.bg, color: cfg.color }}>
                        {cfg.icon}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <div className="px-1.5 py-0.5 rounded text-xs font-bold" style={{ background: cfg.bg, color: cfg.color }}>{cfg.label}</div>
                          <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: sevCfg.dot }} />
                          <span className="text-xs font-bold" style={{ color: 'rgba(255,255,255,0.25)', fontFamily: 'DM Mono, monospace' }}>{entry.id}</span>
                        </div>
                        <p className="text-xs font-semibold text-white truncate">{entry.target}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>{entry.actor}</span>
                          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>·</span>
                          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>{entry.timestamp.split(',')[1]?.trim()}</span>
                        </div>
                      </div>

                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="flex-shrink-0 mt-1" style={{ transform: isExpanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                        <path d="M3 5l4 4 4-4" stroke="rgba(255,255,255,0.3)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>

                    {/* Expanded detail */}
                    {isExpanded && (
                      <div className="px-3.5 pb-3.5 flex flex-col gap-2.5" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                        <p className="text-xs leading-relaxed pt-2.5" style={{ color: 'rgba(255,255,255,0.55)' }}>{entry.detail}</p>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { label: 'Actor ID', value: entry.actorId },
                            { label: 'IP Address', value: entry.ip },
                            { label: 'Severity', value: entry.severity.toUpperCase() },
                            { label: 'Full Timestamp', value: entry.timestamp },
                          ].map(row => (
                            <div key={row.label} className="rounded-xl p-2.5" style={{ background: 'rgba(255,255,255,0.04)' }}>
                              <p className="text-xs mb-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>{row.label}</p>
                              <p className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.7)', fontFamily: row.label.includes('IP') || row.label.includes('ID') ? 'DM Mono, monospace' : 'Inter' }}>{row.value}</p>
                            </div>
                          ))}
                        </div>
                        {entry.severity === 'critical' && (
                          <div className="rounded-xl p-2.5" style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)' }}>
                            <p className="text-xs" style={{ color: '#f87171' }}>⚠ This action is flagged as high-impact and may require supervisor review.</p>
                          </div>
                        )}
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
        <div className="h-4" />
      </div>

      <AdminNav active={activeTab} onNav={onNav} />
    </div>
  )
}
