import { useState } from 'react'
import type { NavTab } from '../App'
import BottomNav from '../components/BottomNav'

interface Props {
  onNav: (tab: NavTab) => void
  activeTab: NavTab
  onOpen: () => void
}

const SCANS = [
  { id: 'RPT-0047', product: 'Amul Gold Full Cream Milk', brand: 'Amul (GCMMF)', category: 'Dairy', location: 'Big Bazaar, CP', time: '09:43 AM', date: 'Today', status: 'violation', pass: 7, fail: 1, score: 87, barcode: '8901030890154' },
  { id: 'RPT-0046', product: 'Parle-G Original Glucose Biscuits', brand: 'Parle Products', category: 'FMCG', location: 'DMart, Karol Bagh', time: '08:55 AM', date: 'Today', status: 'compliant', pass: 8, fail: 0, score: 100, barcode: '8901015001234' },
  { id: 'RPT-0045', product: 'Tata Salt Iodised', brand: 'Tata Consumer', category: 'FMCG', location: 'Reliance Fresh, Lajpat', time: '08:12 AM', date: 'Today', status: 'compliant', pass: 8, fail: 0, score: 100, barcode: '8901115013017' },
  { id: 'RPT-0044', product: 'Nestle Munch Chocolate Bar', brand: 'Nestlé India', category: 'Confectionery', location: '7-Eleven, CP', time: '07:48 AM', date: 'Today', status: 'violation', pass: 5, fail: 3, score: 62, barcode: '8901058000614' },
  { id: 'RPT-0043', product: 'Dabur Honey 100% Pure', brand: 'Dabur India', category: 'Health', location: 'Apollo Pharmacy', time: '06:30 PM', date: 'Yesterday', status: 'compliant', pass: 8, fail: 0, score: 100, barcode: '8901207027498' },
  { id: 'RPT-0042', product: 'Patanjali Desi Ghee', brand: 'Patanjali Ayurved', category: 'Dairy', location: 'Patanjali Store, RK Puram', time: '05:15 PM', date: 'Yesterday', status: 'warning', pass: 6, fail: 0, score: 75, barcode: '8906016300117' },
  { id: 'RPT-0041', product: 'ITC Aashirvaad Atta', brand: 'ITC Limited', category: 'Staples', location: 'Spencer\'s, Saket', time: '04:02 PM', date: 'Yesterday', status: 'compliant', pass: 8, fail: 0, score: 100, barcode: '8901092020130' },
  { id: 'RPT-0040', product: 'Maggi 2-Minute Noodles', brand: 'Nestlé India', category: 'FMCG', location: 'Big Bazaar, Janakpuri', time: '02:30 PM', date: 'Yesterday', status: 'violation', pass: 4, fail: 4, score: 50, barcode: '8901058820040' },
]

const STATUS_CFG = {
  compliant: { bg: '#dcfce7', color: '#16a34a', label: 'Compliant', dot: '#16a34a' },
  violation: { bg: '#fee2e2', color: '#dc2626', label: 'Violation', dot: '#dc2626' },
  warning: { bg: '#fef3c7', color: '#d97706', label: 'Warning', dot: '#d97706' },
}

type Filter = 'all' | 'compliant' | 'violation' | 'warning'

export default function HistoryScreen({ onNav, activeTab, onOpen }: Props) {
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')

  const filtered = SCANS.filter(s => {
    const matchFilter = filter === 'all' || s.status === filter
    const matchSearch = !search || s.product.toLowerCase().includes(search.toLowerCase()) || s.barcode.includes(search)
    return matchFilter && matchSearch
  })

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
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>Scan History</h2>
            <p className="text-xs" style={{ color: '#94a3b8' }}>{SCANS.length} records · Last 7 days</p>
          </div>
          <button className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#e0f2f7' }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 4h12M4 8h8M6 12h4" stroke="#0f5f6e" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 px-3 rounded-xl mb-3" style={{ background: '#fff', border: '1.5px solid #e2e8f0', height: 40 }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="7" cy="7" r="5" stroke="#94a3b8" strokeWidth="1.4"/>
            <path d="M11 11l3 3" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round"/>
          </svg>
          <input
            type="text"
            placeholder="Search product or barcode…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 text-sm bg-transparent outline-none"
            style={{ color: '#1a1a2e', fontFamily: 'Inter' }}
          />
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {(['all', 'compliant', 'violation', 'warning'] as Filter[]).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap"
              style={{
                background: filter === f ? '#0f5f6e' : '#fff',
                color: filter === f ? '#fff' : '#64748b',
                border: `1.5px solid ${filter === f ? '#0f5f6e' : '#e2e8f0'}`,
                transition: 'all 0.15s',
              }}
            >
              {f === 'all' ? `All (${SCANS.length})` : `${f.charAt(0).toUpperCase() + f.slice(1)} (${SCANS.filter(s => s.status === f).length})`}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-5 py-3 flex flex-col gap-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 gap-3">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
              <circle cx="20" cy="20" r="16" stroke="#e2e8f0" strokeWidth="2"/>
              <path d="M13 20h14M20 13v14" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <p className="text-sm" style={{ color: '#94a3b8' }}>No records match your filter</p>
          </div>
        ) : (
          <>
            {filtered.map((scan, i) => {
              const cfg = STATUS_CFG[scan.status as keyof typeof STATUS_CFG]
              const isNewDate = i === 0 || filtered[i - 1].date !== scan.date
              return (
                <div key={scan.id}>
                  {isNewDate && (
                    <p className="text-xs font-bold uppercase tracking-widest mb-2 mt-1" style={{ color: '#94a3b8' }}>
                      {scan.date}
                    </p>
                  )}
                  <button
                    onClick={onOpen}
                    className="w-full text-left rounded-2xl p-4 flex flex-col gap-3"
                    style={{ background: '#fff', boxShadow: '0 1px 8px rgba(0,0,0,0.05)' }}
                  >
                    <div className="flex items-start gap-3">
                      {/* Icon */}
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#f4f6f8' }}>
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                          <rect x="3" y="2" width="14" height="16" rx="2" stroke="#64748b" strokeWidth="1.3"/>
                          <path d="M7 6h6M7 9h6M7 12h4" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round"/>
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="text-sm font-bold truncate" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>
                            {scan.product}
                          </p>
                        </div>
                        <p className="text-xs truncate" style={{ color: '#64748b' }}>{scan.brand}</p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                            <path d="M5 1C3.3 1 2 2.3 2 3.8c0 2 3 5 3 5s3-3 3-5C8 2.3 6.7 1 5 1z" stroke="#94a3b8" strokeWidth="0.8"/>
                          </svg>
                          <span className="text-xs" style={{ color: '#94a3b8' }}>{scan.location} · {scan.time}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                        <div className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: cfg.bg, color: cfg.color }}>
                          {cfg.label}
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full" style={{ background: scan.score >= 80 ? '#16a34a' : scan.score >= 60 ? '#d97706' : '#dc2626' }} />
                          <span className="text-xs font-bold" style={{ color: '#64748b' }}>{scan.score}%</span>
                        </div>
                      </div>
                    </div>

                    {/* Score bar */}
                    <div>
                      <div className="flex justify-between text-xs mb-1" style={{ color: '#94a3b8' }}>
                        <span>{scan.pass} passed · {scan.fail} failed</span>
                        <span className="font-mono text-xs" style={{ color: '#64748b' }}>{scan.id}</span>
                      </div>
                      <div className="h-1 rounded-full" style={{ background: '#f1f5f9' }}>
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${scan.score}%`,
                            background: scan.score >= 80 ? '#16a34a' : scan.score >= 60 ? '#d97706' : '#dc2626',
                          }}
                        />
                      </div>
                    </div>
                  </button>
                </div>
              )
            })}
          </>
        )}
        <div className="h-2" />
      </div>

      <BottomNav active={activeTab} onNav={onNav} />
    </div>
  )
}
