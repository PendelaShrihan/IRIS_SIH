import { useState } from 'react'
import type { AdminTab } from '../../App'
import AdminNav from '../../components/AdminNav'

interface Props {
  onNav: (tab: AdminTab) => void
  activeTab: AdminTab
}

type Severity = 'critical' | 'major' | 'minor'
type RuleCategory = 'labelling' | 'quantity' | 'pricing' | 'date' | 'contact' | 'certification'

interface LMPCRule {
  id: string
  name: string
  description: string
  legalRef: string
  category: RuleCategory
  severity: Severity
  active: boolean
  autoCheck: boolean
  addedDate: string
  violations30d: number
}

const INITIAL_RULES: LMPCRule[] = [
  { id: 'LMR-001', name: 'MRP Mandatory Display', description: 'Maximum Retail Price must be printed on every pack, inclusive of all taxes.', legalRef: 'LMR 2011 – Rule 6(1)', category: 'pricing', severity: 'critical', active: true, autoCheck: true, addedDate: '1 Jan 2023', violations30d: 28 },
  { id: 'LMR-002', name: 'Net Quantity Declaration', description: 'Net quantity in metric units must be declared on the label with minimum 3mm font.', legalRef: 'LMR 2011 – Rule 7', category: 'quantity', severity: 'critical', active: true, autoCheck: true, addedDate: '1 Jan 2023', violations30d: 19 },
  { id: 'LMR-003', name: 'Date of Manufacture', description: 'Month and year of manufacture must be shown in MM/YYYY format.', legalRef: 'LMR 2011 – Rule 6(2)(d)', category: 'date', severity: 'major', active: true, autoCheck: true, addedDate: '1 Jan 2023', violations30d: 11 },
  { id: 'LMR-004', name: 'Expiry / Best Before Date', description: 'Expiry date mandatory for food, pharma, and perishable goods.', legalRef: 'FSS Act 2006 + LMR 2011 – Rule 6(2)(e)', category: 'date', severity: 'critical', active: true, autoCheck: true, addedDate: '15 Mar 2023', violations30d: 34 },
  { id: 'LMR-005', name: 'Manufacturer Name & Address', description: 'Full name and address of manufacturer including PIN code.', legalRef: 'LMR 2011 – Rule 6(2)(a)', category: 'labelling', severity: 'major', active: true, autoCheck: true, addedDate: '1 Jan 2023', violations30d: 7 },
  { id: 'LMR-006', name: 'Customer Care Number', description: 'A consumer helpline or local phone number must be displayed.', legalRef: 'LMR 2011 – Rule 6(2)(h)', category: 'contact', severity: 'minor', active: true, autoCheck: false, addedDate: '1 Jun 2023', violations30d: 15 },
  { id: 'LMR-007', name: 'FSSAI License Number', description: '14-digit FSSAI license number required for food products.', legalRef: 'FSS Act 2006 – Sec 31', category: 'certification', severity: 'critical', active: true, autoCheck: true, addedDate: '20 Aug 2023', violations30d: 9 },
  { id: 'LMR-008', name: 'Country of Origin', description: 'Country of origin mandatory for imported goods.', legalRef: 'LMR 2011 – Rule 6(2)(k)', category: 'labelling', severity: 'major', active: true, autoCheck: false, addedDate: '1 Jan 2023', violations30d: 2 },
  { id: 'LMR-009', name: 'Recycled Packaging Declaration', description: 'Recycled / post-consumer material % must be declared per EPR norms.', legalRef: 'EPR Guidelines 2022 – Para 4', category: 'labelling', severity: 'minor', active: false, autoCheck: false, addedDate: '1 Oct 2024', violations30d: 0 },
  { id: 'LMR-010', name: 'Unit Sale Price (e-commerce)', description: 'Per-unit price (price per kg/litre) to be shown for e-commerce listings.', legalRef: 'LMR Amendment 2023 – Rule 18A', category: 'pricing', severity: 'minor', active: false, autoCheck: false, addedDate: '15 Jan 2024', violations30d: 0 },
]

const SEVERITY_CFG: Record<Severity, { bg: string; color: string; label: string }> = {
  critical: { bg: 'rgba(248,113,113,0.15)', color: '#f87171', label: 'Critical' },
  major:    { bg: 'rgba(245,158,11,0.15)',  color: '#f59e0b', label: 'Major' },
  minor:    { bg: 'rgba(100,116,139,0.2)',   color: '#94a3b8', label: 'Minor' },
}

const CAT_CFG: Record<RuleCategory, { label: string; color: string }> = {
  labelling:     { label: 'Labelling',     color: '#4dd9f0' },
  quantity:      { label: 'Quantity',      color: '#a78bfa' },
  pricing:       { label: 'Pricing',       color: '#34d399' },
  date:          { label: 'Date',          color: '#f59e0b' },
  contact:       { label: 'Contact',       color: '#f87171' },
  certification: { label: 'Certification', color: '#60a5fa' },
}

type FilterCat = 'all' | RuleCategory

export default function AdminRulesScreen({ onNav, activeTab }: Props) {
  const [rules, setRules] = useState<LMPCRule[]>(INITIAL_RULES)
  const [filter, setFilter] = useState<FilterCat>('all')
  const [showActive, setShowActive] = useState<boolean | null>(null)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState<LMPCRule | null>(null)

  const visible = rules.filter(r => {
    const matchCat = filter === 'all' || r.category === filter
    const matchActive = showActive === null || r.active === showActive
    const matchSearch = !search || r.name.toLowerCase().includes(search.toLowerCase()) || r.legalRef.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchActive && matchSearch
  })

  function toggleActive(id: string) {
    setRules(prev => prev.map(r => r.id === id ? { ...r, active: !r.active } : r))
  }
  function toggleAutoCheck(id: string) {
    setRules(prev => prev.map(r => r.id === id ? { ...r, autoCheck: !r.autoCheck } : r))
  }
  function addRule(rule: LMPCRule) {
    setRules(prev => [rule, ...prev])
    setShowAdd(false)
  }

  const activeCount = rules.filter(r => r.active).length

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
            <h2 className="text-lg font-bold text-white" style={{ fontFamily: 'Outfit' }}>LMPC Rules</h2>
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>{activeCount} active · {rules.length - activeCount} disabled</p>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl font-bold text-xs"
            style={{ background: 'linear-gradient(135deg,#7c3aed,#a78bfa)', color: '#fff', fontFamily: 'Outfit', boxShadow: '0 4px 16px rgba(124,58,237,0.35)' }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 2v8M2 6h8" stroke="#fff" strokeWidth="1.5" strokeLinecap="round"/></svg>
            Add Rule
          </button>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 px-3 rounded-xl mb-3" style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', height: 38 }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.5" stroke="rgba(255,255,255,0.3)" strokeWidth="1.3"/><path d="M10 10l2.5 2.5" stroke="rgba(255,255,255,0.3)" strokeWidth="1.3" strokeLinecap="round"/></svg>
          <input
            type="text"
            placeholder="Search rule name or legal reference…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 text-xs bg-transparent outline-none"
            style={{ color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter' }}
          />
        </div>

        {/* Active filter toggle */}
        <div className="flex gap-2 mb-2.5">
          {([null, true, false] as (boolean | null)[]).map(v => (
            <button
              key={String(v)}
              onClick={() => setShowActive(v)}
              className="px-3 py-1 rounded-full text-xs font-semibold"
              style={{
                background: showActive === v ? '#a78bfa' : 'rgba(255,255,255,0.07)',
                color: showActive === v ? '#0d1b26' : 'rgba(255,255,255,0.45)',
                transition: 'all 0.15s',
              }}
            >
              {v === null ? `All (${rules.length})` : v ? `Active (${activeCount})` : `Disabled (${rules.length - activeCount})`}
            </button>
          ))}
        </div>

        {/* Category chips */}
        <div className="flex gap-2 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
          <button onClick={() => setFilter('all')} className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap" style={{ background: filter === 'all' ? '#4dd9f0' : 'rgba(255,255,255,0.07)', color: filter === 'all' ? '#0d1b26' : 'rgba(255,255,255,0.45)', transition: 'all 0.15s' }}>
            All Categories
          </button>
          {(Object.keys(CAT_CFG) as RuleCategory[]).map(cat => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap"
              style={{
                background: filter === cat ? CAT_CFG[cat].color : 'rgba(255,255,255,0.07)',
                color: filter === cat ? '#0d1b26' : 'rgba(255,255,255,0.45)',
                transition: 'all 0.15s',
              }}
            >
              {CAT_CFG[cat].label}
            </button>
          ))}
        </div>
      </div>

      {/* Rules list */}
      <div className="flex-1 overflow-y-auto px-5 py-3 flex flex-col gap-3">
        {visible.map(rule => {
          const sevCfg = SEVERITY_CFG[rule.severity]
          const catCfg = CAT_CFG[rule.category]
          return (
            <div
              key={rule.id}
              className="rounded-2xl p-4"
              style={{
                background: rule.active ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.025)',
                border: `1px solid ${rule.active ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)'}`,
                opacity: rule.active ? 1 : 0.65,
                transition: 'all 0.2s',
              }}
            >
              {/* Top row */}
              <div className="flex items-start gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-xs font-bold" style={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'DM Mono, monospace' }}>{rule.id}</span>
                    <div className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: sevCfg.bg, color: sevCfg.color }}>{sevCfg.label}</div>
                    <div className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: catCfg.color + '20', color: catCfg.color }}>{catCfg.label}</div>
                  </div>
                  <h4 className="text-sm font-bold text-white mb-1" style={{ fontFamily: 'Outfit' }}>{rule.name}</h4>
                  <p className="text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.45)' }}>{rule.description}</p>
                </div>

                {/* Active toggle */}
                <button
                  onClick={() => toggleActive(rule.id)}
                  className="flex-shrink-0 w-11 h-6 rounded-full relative"
                  style={{ background: rule.active ? '#0f5f6e' : 'rgba(255,255,255,0.12)', transition: 'background 0.2s' }}
                >
                  <div className="absolute top-0.5 w-5 h-5 rounded-full shadow" style={{ background: '#fff', left: rule.active ? 'calc(100% - 22px)' : 2, transition: 'left 0.2s' }} />
                </button>
              </div>

              {/* Legal ref */}
              <div className="flex items-center gap-2 mb-3">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="1.5" y="1.5" width="9" height="9" rx="1.5" stroke="rgba(255,255,255,0.25)" strokeWidth="1"/><path d="M3.5 4h5M3.5 6h5M3.5 8h3" stroke="rgba(255,255,255,0.25)" strokeWidth="0.9" strokeLinecap="round"/></svg>
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'DM Mono, monospace' }}>{rule.legalRef}</span>
              </div>

              {/* Bottom row */}
              <div className="flex items-center justify-between pt-2.5" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="flex items-center gap-3">
                  {/* Auto-check toggle */}
                  <button
                    onClick={() => toggleAutoCheck(rule.id)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                    style={{
                      background: rule.autoCheck ? 'rgba(52,211,153,0.15)' : 'rgba(255,255,255,0.07)',
                      color: rule.autoCheck ? '#34d399' : 'rgba(255,255,255,0.35)',
                      border: `1px solid ${rule.autoCheck ? 'rgba(52,211,153,0.3)' : 'rgba(255,255,255,0.1)'}`,
                      transition: 'all 0.15s',
                    }}
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <circle cx="5" cy="5" r="4" stroke={rule.autoCheck ? '#34d399' : 'rgba(255,255,255,0.35)'} strokeWidth="1"/>
                      {rule.autoCheck && <path d="M2.5 5l1.5 1.5L7.5 3" stroke="#34d399" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>}
                    </svg>
                    Auto-check
                  </button>

                  {/* Violations count */}
                  {rule.violations30d > 0 && (
                    <div className="flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#f87171' }} />
                      <span className="text-xs" style={{ color: '#f87171' }}>{rule.violations30d} violations / 30d</span>
                    </div>
                  )}
                </div>

                <button onClick={() => setEditing(rule)} className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.07)' }}>
                  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                    <path d="M8.5 2.5l2 2-7 7H1.5v-2l7-7z" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </div>
            </div>
          )
        })}

        <div className="h-2" />
      </div>

      <AdminNav active={activeTab} onNav={onNav} />

      {showAdd && <AddRuleModal onClose={() => setShowAdd(false)} onAdd={addRule} existingCount={rules.length} />}
      {editing && <EditRuleModal rule={editing} onClose={() => setEditing(null)} onSave={updated => { setRules(prev => prev.map(r => r.id === updated.id ? updated : r)); setEditing(null) }} />}
    </div>
  )
}

/* ─── Add Rule Modal ─── */
function AddRuleModal({ onClose, onAdd, existingCount }: { onClose: () => void; onAdd: (r: LMPCRule) => void; existingCount: number }) {
  const [form, setForm] = useState({
    name: '', description: '', legalRef: '', category: 'labelling' as RuleCategory, severity: 'major' as Severity,
  })
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))
  const valid = form.name && form.description && form.legalRef

  function submit() {
    if (!valid) return
    const id = `LMR-${String(existingCount + 1).padStart(3, '0')}`
    onAdd({ ...form, id, active: true, autoCheck: false, addedDate: 'Today', violations30d: 0 })
  }

  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: 'rgba(0,0,0,0.75)', zIndex: 50 }}>
      <div className="flex-1" onClick={onClose} />
      <div className="rounded-t-3xl flex flex-col" style={{ background: '#0d1b26', border: '1px solid rgba(255,255,255,0.1)', maxHeight: '92%' }}>
        <div className="flex justify-center pt-3 pb-1"><div className="w-10 h-1 rounded-full" style={{ background: 'rgba(255,255,255,0.15)' }} /></div>
        <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div>
            <h3 className="font-bold text-white" style={{ fontFamily: 'Outfit' }}>Add LMPC Rule</h3>
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>New compliance parameter</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 2l8 8M10 2l-8 8" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" strokeLinecap="round"/></svg>
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 flex flex-col gap-4">
          {/* Rule name */}
          <FormField label="Rule Name" placeholder="e.g. Unit Sale Price Declaration">
            <input type="text" value={form.name} onChange={set('name')} placeholder="e.g. Unit Sale Price Declaration" className="flex-1 bg-transparent text-sm outline-none" style={{ color: 'rgba(255,255,255,0.9)', fontFamily: 'Inter' }} />
          </FormField>

          {/* Legal ref */}
          <FormField label="Legal Reference" placeholder="">
            <input type="text" value={form.legalRef} onChange={set('legalRef')} placeholder="e.g. LMR 2011 – Rule 18A" className="flex-1 bg-transparent text-sm outline-none" style={{ color: 'rgba(255,255,255,0.9)', fontFamily: 'Inter', fontFamily2: 'DM Mono, monospace' } as React.CSSProperties} />
          </FormField>

          {/* Description */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider block mb-1.5" style={{ color: 'rgba(255,255,255,0.4)' }}>Description</label>
            <textarea
              value={form.description}
              onChange={set('description')}
              placeholder="Describe what this rule checks and why it's required…"
              rows={3}
              className="w-full px-3 py-3 rounded-xl text-sm outline-none resize-none"
              style={{ background: 'rgba(255,255,255,0.07)', border: `1px solid ${form.description ? 'rgba(167,139,250,0.4)' : 'rgba(255,255,255,0.1)'}`, color: 'rgba(255,255,255,0.9)', fontFamily: 'Inter', lineHeight: 1.6 }}
            />
          </div>

          {/* Category */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider block mb-2" style={{ color: 'rgba(255,255,255,0.4)' }}>Category</label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(CAT_CFG) as RuleCategory[]).map(cat => (
                <button
                  key={cat}
                  onClick={() => setForm(f => ({ ...f, category: cat }))}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold"
                  style={{
                    background: form.category === cat ? CAT_CFG[cat].color + '30' : 'rgba(255,255,255,0.07)',
                    color: form.category === cat ? CAT_CFG[cat].color : 'rgba(255,255,255,0.45)',
                    border: `1px solid ${form.category === cat ? CAT_CFG[cat].color + '50' : 'rgba(255,255,255,0.1)'}`,
                    transition: 'all 0.15s',
                  }}
                >
                  {CAT_CFG[cat].label}
                </button>
              ))}
            </div>
          </div>

          {/* Severity */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider block mb-2" style={{ color: 'rgba(255,255,255,0.4)' }}>Severity</label>
            <div className="flex gap-2">
              {(['critical', 'major', 'minor'] as Severity[]).map(s => {
                const cfg = SEVERITY_CFG[s]
                return (
                  <button
                    key={s}
                    onClick={() => setForm(f => ({ ...f, severity: s }))}
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold"
                    style={{
                      background: form.severity === s ? cfg.bg : 'rgba(255,255,255,0.06)',
                      color: form.severity === s ? cfg.color : 'rgba(255,255,255,0.35)',
                      border: `1px solid ${form.severity === s ? cfg.color + '40' : 'rgba(255,255,255,0.08)'}`,
                      transition: 'all 0.15s',
                    }}
                  >
                    {cfg.label}
                  </button>
                )
              })}
            </div>
            <p className="text-xs mt-2" style={{ color: 'rgba(255,255,255,0.3)' }}>
              {form.severity === 'critical' ? '🔴 Failure = automatic violation flag' : form.severity === 'major' ? '🟡 Failure = warning requiring officer sign-off' : '⚪ Failure = logged, no automatic escalation'}
            </p>
          </div>
        </div>

        <div className="px-5 pb-8 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
          <button
            onClick={submit}
            disabled={!valid}
            className="w-full rounded-xl font-bold text-sm flex items-center justify-center gap-2"
            style={{
              height: 52,
              background: valid ? 'linear-gradient(135deg,#7c3aed,#a78bfa)' : 'rgba(255,255,255,0.07)',
              color: valid ? '#fff' : 'rgba(255,255,255,0.3)',
              fontFamily: 'Outfit',
              boxShadow: valid ? '0 4px 20px rgba(124,58,237,0.4)' : 'none',
              transition: 'all 0.2s',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2v12M2 8h12" stroke={valid ? '#fff' : 'rgba(255,255,255,0.3)'} strokeWidth="1.5" strokeLinecap="round"/></svg>
            Publish Rule
          </button>
        </div>
      </div>
    </div>
  )
}

/* ─── Edit Rule Modal ─── */
function EditRuleModal({ rule, onClose, onSave }: { rule: LMPCRule; onClose: () => void; onSave: (r: LMPCRule) => void }) {
  const [form, setForm] = useState({ name: rule.name, description: rule.description, legalRef: rule.legalRef, severity: rule.severity })
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: 'rgba(0,0,0,0.75)', zIndex: 50 }}>
      <div className="flex-1" onClick={onClose} />
      <div className="rounded-t-3xl flex flex-col" style={{ background: '#0d1b26', border: '1px solid rgba(255,255,255,0.1)', maxHeight: '85%' }}>
        <div className="flex justify-center pt-3 pb-1"><div className="w-10 h-1 rounded-full" style={{ background: 'rgba(255,255,255,0.15)' }} /></div>
        <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div>
            <h3 className="font-bold text-white" style={{ fontFamily: 'Outfit' }}>Edit Rule</h3>
            <p className="text-xs font-bold" style={{ color: '#a78bfa', fontFamily: 'DM Mono, monospace' }}>{rule.id}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 2l8 8M10 2l-8 8" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" strokeLinecap="round"/></svg>
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 flex flex-col gap-4">
          <FormField label="Rule Name" placeholder="">
            <input type="text" value={form.name} onChange={set('name')} className="flex-1 bg-transparent text-sm outline-none" style={{ color: 'rgba(255,255,255,0.9)', fontFamily: 'Inter' }} />
          </FormField>
          <FormField label="Legal Reference" placeholder="">
            <input type="text" value={form.legalRef} onChange={set('legalRef')} className="flex-1 bg-transparent text-sm outline-none" style={{ color: 'rgba(255,255,255,0.9)', fontFamily: 'Inter' }} />
          </FormField>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider block mb-1.5" style={{ color: 'rgba(255,255,255,0.4)' }}>Description</label>
            <textarea value={form.description} onChange={set('description')} rows={3} className="w-full px-3 py-3 rounded-xl text-sm outline-none resize-none" style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.9)', fontFamily: 'Inter', lineHeight: 1.6 }} />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider block mb-2" style={{ color: 'rgba(255,255,255,0.4)' }}>Severity</label>
            <div className="flex gap-2">
              {(['critical', 'major', 'minor'] as Severity[]).map(s => {
                const cfg = SEVERITY_CFG[s]
                return (
                  <button key={s} onClick={() => setForm(f => ({ ...f, severity: s }))} className="flex-1 py-2.5 rounded-xl text-xs font-bold"
                    style={{ background: form.severity === s ? cfg.bg : 'rgba(255,255,255,0.06)', color: form.severity === s ? cfg.color : 'rgba(255,255,255,0.35)', border: `1px solid ${form.severity === s ? cfg.color + '40' : 'rgba(255,255,255,0.08)'}`, transition: 'all 0.15s' }}
                  >{cfg.label}</button>
                )
              })}
            </div>
          </div>
          <div className="rounded-xl p-3" style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.2)' }}>
            <p className="text-xs" style={{ color: '#f87171' }}>⚠ Changes take effect on the next sync to all field devices (within 15 minutes).</p>
          </div>
        </div>

        <div className="px-5 pb-8 pt-3 flex gap-3" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
          <button onClick={onClose} className="flex-1 rounded-xl py-3 text-sm font-bold" style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.5)', fontFamily: 'Outfit' }}>Cancel</button>
          <button onClick={() => onSave({ ...rule, ...form })} className="flex-1 rounded-xl py-3 text-sm font-bold" style={{ background: 'linear-gradient(135deg,#7c3aed,#a78bfa)', color: '#fff', fontFamily: 'Outfit', boxShadow: '0 4px 16px rgba(124,58,237,0.35)' }}>Save Changes</button>
        </div>
      </div>
    </div>
  )
}

function FormField({ label, children, placeholder: _ }: { label: string; children: React.ReactNode; placeholder: string }) {
  return (
    <div>
      <label className="text-xs font-bold uppercase tracking-wider block mb-1.5" style={{ color: 'rgba(255,255,255,0.4)' }}>{label}</label>
      <div className="flex items-center px-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', height: 46 }}>
        {children}
      </div>
    </div>
  )
}

