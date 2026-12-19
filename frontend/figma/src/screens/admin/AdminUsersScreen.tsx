import { useState } from 'react'
import type { AdminTab, UserRole } from '../../App'
import AdminNav from '../../components/AdminNav'

interface Props {
  onNav: (tab: AdminTab) => void
  activeTab: AdminTab
}

type AccountStatus = 'active' | 'inactive' | 'pending'

interface Officer {
  id: string
  name: string
  initials: string
  role: UserRole
  zone: string
  email: string
  scans: number
  status: AccountStatus
  joined: string
  lastActive: string
}

const OFFICERS: Officer[] = [
  { id: 'LMO-2024-0912', name: 'Priya Menon', initials: 'PM', role: 'officer', zone: 'Zone 1, Mumbai', email: 'p.menon@lmc.nic.in', scans: 0, status: 'pending', joined: '19 Oct 2024', lastActive: 'Never' },
  { id: 'LMO-2024-0847', name: 'Rajan Sharma', initials: 'RS', role: 'officer', zone: 'Zone 3, Delhi', email: 'r.sharma@lmc.nic.in', scans: 1247, status: 'active', joined: '1 Mar 2024', lastActive: 'Today' },
  { id: 'AUD-2024-0034', name: 'Anita Bose', initials: 'AB', role: 'auditor', zone: 'National', email: 'a.bose@lmc.nic.in', scans: 0, status: 'active', joined: '15 Jan 2024', lastActive: '2 days ago' },
  { id: 'LMO-2024-0761', name: 'Kiran Patel', initials: 'KP', role: 'officer', zone: 'Zone 2, Ahmedabad', email: 'k.patel@lmc.nic.in', scans: 892, status: 'active', joined: '10 Feb 2024', lastActive: 'Yesterday' },
  { id: 'LMO-2023-0541', name: 'Suresh Kumar', initials: 'SK', role: 'officer', zone: 'Zone 5, Chennai', email: 's.kumar@lmc.nic.in', scans: 334, status: 'inactive', joined: '5 Jun 2023', lastActive: '1 month ago' },
  { id: 'LMO-2024-0899', name: 'Deepika Rao', initials: 'DR', role: 'officer', zone: 'Zone 4, Bengaluru', email: 'd.rao@lmc.nic.in', scans: 523, status: 'active', joined: '20 Aug 2024', lastActive: '3 hr ago' },
  { id: 'AUD-2023-0012', name: 'Mohan Iyer', initials: 'MI', role: 'auditor', zone: 'South Region', email: 'm.iyer@lmc.nic.in', scans: 0, status: 'active', joined: '12 Dec 2023', lastActive: '1 week ago' },
]

const ROLE_CFG: Record<UserRole, { label: string; bg: string; color: string }> = {
  admin:    { label: 'Admin',    bg: '#fef3c7', color: '#b45309' },
  officer:  { label: 'Officer',  bg: 'rgba(77,217,240,0.15)', color: '#4dd9f0' },
  auditor:  { label: 'Auditor',  bg: 'rgba(167,139,250,0.15)', color: '#a78bfa' },
  consumer: { label: 'Consumer', bg: 'rgba(52,211,153,0.15)', color: '#34d399' },
}

const STATUS_CFG: Record<AccountStatus, { label: string; dot: string }> = {
  active:   { label: 'Active',   dot: '#34d399' },
  inactive: { label: 'Inactive', dot: '#f87171' },
  pending:  { label: 'Pending',  dot: '#f59e0b' },
}

type FilterStatus = 'all' | AccountStatus

export default function AdminUsersScreen({ onNav, activeTab }: Props) {
  const [officers, setOfficers] = useState<Officer[]>(OFFICERS)
  const [filter, setFilter] = useState<FilterStatus>('all')
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [selected, setSelected] = useState<Officer | null>(null)

  const visible = officers.filter(o => {
    const matchFilter = filter === 'all' || o.status === filter
    const matchSearch = !search || o.name.toLowerCase().includes(search.toLowerCase()) || o.id.includes(search) || o.zone.toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  function toggleStatus(id: string) {
    setOfficers(prev => prev.map(o =>
      o.id === id ? { ...o, status: o.status === 'active' ? 'inactive' : 'active' } : o
    ))
  }

  function approveUser(id: string) {
    setOfficers(prev => prev.map(o => o.id === id ? { ...o, status: 'active' } : o))
  }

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
            <h2 className="text-lg font-bold text-white" style={{ fontFamily: 'Outfit' }}>User Management</h2>
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>{officers.length} accounts · {officers.filter(o => o.status === 'pending').length} pending</p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl font-bold text-xs"
            style={{ background: 'linear-gradient(135deg,#0f5f6e,#1a7f92)', color: '#fff', fontFamily: 'Outfit', boxShadow: '0 4px 16px rgba(15,95,110,0.4)' }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 2v8M2 6h8" stroke="#fff" strokeWidth="1.5" strokeLinecap="round"/></svg>
            Create
          </button>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 px-3 rounded-xl mb-3" style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', height: 38 }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.5" stroke="rgba(255,255,255,0.3)" strokeWidth="1.3"/><path d="M10 10l2.5 2.5" stroke="rgba(255,255,255,0.3)" strokeWidth="1.3" strokeLinecap="round"/></svg>
          <input
            type="text"
            placeholder="Search name, ID, or zone…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 text-xs bg-transparent outline-none"
            style={{ color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter' }}
          />
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {(['all', 'active', 'pending', 'inactive'] as FilterStatus[]).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap"
              style={{
                background: filter === f ? '#4dd9f0' : 'rgba(255,255,255,0.07)',
                color: filter === f ? '#0d1b26' : 'rgba(255,255,255,0.5)',
                transition: 'all 0.15s',
              }}
            >
              {f === 'all' ? `All (${officers.length})` : `${f.charAt(0).toUpperCase() + f.slice(1)} (${officers.filter(o => o.status === f).length})`}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-5 py-3 flex flex-col gap-2.5">
        {visible.map(officer => {
          const roleCfg = ROLE_CFG[officer.role]
          const statusCfg = STATUS_CFG[officer.status]
          return (
            <button
              key={officer.id}
              onClick={() => setSelected(officer)}
              className="w-full text-left rounded-2xl p-4"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.07)', transition: 'all 0.15s' }}
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0" style={{ background: roleCfg.bg, color: roleCfg.color, fontFamily: 'Outfit' }}>
                  {officer.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-sm font-bold text-white truncate" style={{ fontFamily: 'Outfit' }}>{officer.name}</p>
                    {officer.status === 'pending' && (
                      <div className="w-2 h-2 rounded-full flex-shrink-0 animate-pulse" style={{ background: '#f59e0b' }} />
                    )}
                  </div>
                  <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>{officer.id}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>{officer.zone}</p>
                </div>
                <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                  <div className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: roleCfg.bg, color: roleCfg.color }}>{roleCfg.label}</div>
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: statusCfg.dot }} />
                    <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{statusCfg.label}</span>
                  </div>
                </div>
              </div>

              {officer.status === 'pending' && (
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={e => { e.stopPropagation(); approveUser(officer.id) }}
                    className="flex-1 rounded-xl py-2 text-xs font-bold"
                    style={{ background: 'rgba(52,211,153,0.2)', color: '#34d399', border: '1px solid rgba(52,211,153,0.3)' }}
                  >
                    ✓ Approve Account
                  </button>
                  <button
                    onClick={e => { e.stopPropagation(); toggleStatus(officer.id) }}
                    className="flex-1 rounded-xl py-2 text-xs font-bold"
                    style={{ background: 'rgba(248,113,113,0.15)', color: '#f87171', border: '1px solid rgba(248,113,113,0.3)' }}
                  >
                    ✕ Reject
                  </button>
                </div>
              )}

              {officer.status !== 'pending' && (
                <div className="flex items-center justify-between mt-2.5 pt-2.5" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    {officer.scans > 0 ? `${officer.scans.toLocaleString()} scans` : 'No scans'}
                    {' · '}Last: {officer.lastActive}
                  </span>
                  <button
                    onClick={e => { e.stopPropagation(); toggleStatus(officer.id) }}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold"
                    style={{
                      background: officer.status === 'active' ? 'rgba(248,113,113,0.15)' : 'rgba(52,211,153,0.15)',
                      color: officer.status === 'active' ? '#f87171' : '#34d399',
                    }}
                  >
                    {officer.status === 'active' ? 'Deactivate' : 'Reactivate'}
                  </button>
                </div>
              )}
            </button>
          )
        })}
        <div className="h-2" />
      </div>

      <AdminNav active={activeTab} onNav={onNav} />

      {showCreate && <CreateUserModal onClose={() => setShowCreate(false)} onCreate={u => { setOfficers(prev => [u, ...prev]); setShowCreate(false) }} />}
      {selected && <UserDetailModal officer={selected} onClose={() => setSelected(null)} onToggle={() => { toggleStatus(selected.id); setSelected(null) }} />}
    </div>
  )
}

/* ─── Create User Modal ─── */
function CreateUserModal({ onClose, onCreate }: { onClose: () => void; onCreate: (u: Officer) => void }) {
  const [form, setForm] = useState({ name: '', email: '', zone: '', role: 'officer' as UserRole })
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value }))
  const valid = form.name && form.email && form.zone

  function submit() {
    if (!valid) return
    const initials = form.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    const id = `${form.role === 'auditor' ? 'AUD' : 'LMO'}-2024-${String(Math.floor(Math.random() * 9000) + 1000)}`
    onCreate({ id, name: form.name, initials, role: form.role, zone: form.zone, email: form.email, scans: 0, status: 'pending', joined: 'Today', lastActive: 'Never' })
  }

  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: 'rgba(0,0,0,0.7)', zIndex: 50 }}>
      <div className="flex-1" onClick={onClose} />
      <div className="rounded-t-3xl flex flex-col" style={{ background: '#0d1b26', border: '1px solid rgba(255,255,255,0.1)', maxHeight: '88%' }}>
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: 'rgba(255,255,255,0.15)' }} />
        </div>
        <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div>
            <h3 className="font-bold text-white" style={{ fontFamily: 'Outfit' }}>Create Account</h3>
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>New officer or auditor registration</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 2l8 8M10 2l-8 8" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" strokeLinecap="round"/></svg>
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 flex flex-col gap-4">
          {/* Role selector */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider block mb-2" style={{ color: 'rgba(255,255,255,0.4)' }}>Role</label>
            <div className="flex gap-2">
              {(['officer', 'auditor', 'consumer'] as UserRole[]).map(r => (
                <button
                  key={r}
                  onClick={() => setForm(f => ({ ...f, role: r }))}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold"
                  style={{
                    background: form.role === r ? (r === 'officer' ? 'rgba(77,217,240,0.2)' : r === 'auditor' ? 'rgba(167,139,250,0.2)' : 'rgba(52,211,153,0.15)') : 'rgba(255,255,255,0.06)',
                    color: form.role === r ? (r === 'officer' ? '#4dd9f0' : r === 'auditor' ? '#a78bfa' : '#34d399') : 'rgba(255,255,255,0.35)',
                    border: `1px solid ${form.role === r ? (r === 'officer' ? 'rgba(77,217,240,0.35)' : r === 'auditor' ? 'rgba(167,139,250,0.35)' : 'rgba(52,211,153,0.3)') : 'rgba(255,255,255,0.08)'}`,
                    transition: 'all 0.15s',
                  }}
                >
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {[
            { key: 'name' as const, label: 'Full Name', placeholder: 'Priya Menon' },
            { key: 'email' as const, label: 'Official Email', placeholder: 'p.menon@lmc.nic.in' },
            { key: 'zone' as const, label: 'Zone / Location', placeholder: 'Zone 1, Mumbai' },
          ].map(f => (
            <div key={f.key}>
              <label className="text-xs font-bold uppercase tracking-wider block mb-1.5" style={{ color: 'rgba(255,255,255,0.4)' }}>{f.label}</label>
              <div className="flex items-center px-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.07)', border: `1px solid ${form[f.key] ? 'rgba(77,217,240,0.4)' : 'rgba(255,255,255,0.1)'}`, height: 46, transition: 'border-color 0.2s' }}>
                <input
                  type="text"
                  placeholder={f.placeholder}
                  value={form[f.key]}
                  onChange={set(f.key)}
                  className="flex-1 bg-transparent text-sm outline-none"
                  style={{ color: 'rgba(255,255,255,0.9)', fontFamily: 'Inter' }}
                />
              </div>
            </div>
          ))}

          {/* Permissions preview */}
          <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <p className="text-xs font-bold mb-2" style={{ color: 'rgba(255,255,255,0.4)' }}>Permissions for {form.role}</p>
            {ROLE_PERMISSIONS[form.role].map(p => (
              <div key={p} className="flex items-center gap-2 py-1">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="5.5" fill="rgba(52,211,153,0.2)"/><path d="M3 6l2 2 4-4" stroke="#34d399" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.55)' }}>{p}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="px-5 pb-8 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
          <button
            onClick={submit}
            disabled={!valid}
            className="w-full rounded-xl font-bold text-sm flex items-center justify-center gap-2"
            style={{
              height: 52,
              background: valid ? 'linear-gradient(135deg,#0f5f6e,#1a7f92)' : 'rgba(255,255,255,0.07)',
              color: valid ? '#fff' : 'rgba(255,255,255,0.3)',
              fontFamily: 'Outfit',
              boxShadow: valid ? '0 4px 20px rgba(15,95,110,0.4)' : 'none',
              transition: 'all 0.2s',
            }}
          >
            Create Account (Pending Approval)
          </button>
        </div>
      </div>
    </div>
  )
}

/* ─── User Detail Modal ─── */
function UserDetailModal({ officer, onClose, onToggle }: { officer: Officer; onClose: () => void; onToggle: () => void }) {
  const roleCfg = ROLE_CFG[officer.role]
  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: 'rgba(0,0,0,0.7)', zIndex: 50 }}>
      <div className="flex-1" onClick={onClose} />
      <div className="rounded-t-3xl flex flex-col" style={{ background: '#0d1b26', border: '1px solid rgba(255,255,255,0.1)', maxHeight: '70%' }}>
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: 'rgba(255,255,255,0.15)' }} />
        </div>
        <div className="px-5 py-4 flex flex-col gap-4 overflow-y-auto">
          {/* Profile */}
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-lg flex-shrink-0" style={{ background: roleCfg.bg, color: roleCfg.color, fontFamily: 'Outfit' }}>{officer.initials}</div>
            <div>
              <h3 className="font-bold text-white text-base" style={{ fontFamily: 'Outfit' }}>{officer.name}</h3>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{officer.id}</p>
              <div className="flex gap-2 mt-1.5">
                <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: roleCfg.bg, color: roleCfg.color }}>{roleCfg.label}</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: officer.status === 'active' ? 'rgba(52,211,153,0.2)' : 'rgba(248,113,113,0.2)', color: officer.status === 'active' ? '#34d399' : '#f87171' }}>{officer.status}</span>
              </div>
            </div>
          </div>

          {/* Details grid */}
          <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
            {[
              { label: 'Email', value: officer.email },
              { label: 'Zone', value: officer.zone },
              { label: 'Total Scans', value: officer.scans.toLocaleString() },
              { label: 'Joined', value: officer.joined },
              { label: 'Last Active', value: officer.lastActive },
            ].map((row, i, arr) => (
              <div key={row.label} className="flex justify-between px-4 py-3" style={{ borderBottom: i < arr.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>{row.label}</span>
                <span className="text-xs font-semibold text-white">{row.value}</span>
              </div>
            ))}
          </div>

          {/* Permissions */}
          <div className="rounded-2xl p-3" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <p className="text-xs font-bold mb-2" style={{ color: 'rgba(255,255,255,0.4)' }}>Permissions</p>
            {ROLE_PERMISSIONS[officer.role].map(p => (
              <div key={p} className="flex items-center gap-2 py-1">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="5.5" fill="rgba(77,217,240,0.15)"/><path d="M3 6l2 2 4-4" stroke="#4dd9f0" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.55)' }}>{p}</span>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex gap-2 pb-4">
            <button className="flex-1 rounded-xl py-3 text-xs font-bold" style={{ background: 'rgba(167,139,250,0.15)', color: '#a78bfa', border: '1px solid rgba(167,139,250,0.3)' }}>
              Change Role
            </button>
            <button
              onClick={onToggle}
              className="flex-1 rounded-xl py-3 text-xs font-bold"
              style={{
                background: officer.status === 'active' ? 'rgba(248,113,113,0.15)' : 'rgba(52,211,153,0.15)',
                color: officer.status === 'active' ? '#f87171' : '#34d399',
                border: `1px solid ${officer.status === 'active' ? 'rgba(248,113,113,0.3)' : 'rgba(52,211,153,0.3)'}`,
              }}
            >
              {officer.status === 'active' ? 'Deactivate' : 'Reactivate'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  admin:   ['Create & manage accounts', 'Define LMPC rules', 'View all district data', 'Export official reports', 'System configuration'],
  officer: ['Scan products', 'View own scan history', 'Generate field reports', 'Flag violations'],
  auditor: ['View all scan reports', 'Audit compliance data', 'Generate district reports', 'Flag for review'],
  consumer: ['Scan products (read-only)', 'View public compliance data'],
}
