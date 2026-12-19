import { useState } from 'react'
import type { NavTab } from '../App'
import BottomNav from '../components/BottomNav'

interface Props {
  onNav: (tab: NavTab) => void
  activeTab: NavTab
}

type Period = '7d' | '30d' | '90d'

const WEEKLY_DATA = [
  { day: 'Mon', total: 32, pass: 28, fail: 4 },
  { day: 'Tue', total: 45, pass: 38, fail: 7 },
  { day: 'Wed', total: 29, pass: 26, fail: 3 },
  { day: 'Thu', total: 51, pass: 41, fail: 10 },
  { day: 'Fri', total: 38, pass: 35, fail: 3 },
  { day: 'Sat', total: 22, pass: 19, fail: 3 },
  { day: 'Sun', total: 47, pass: 38, fail: 9 },
]

const CATEGORIES = [
  { name: 'FMCG', count: 124, compliance: 89, color: '#0f5f6e' },
  { name: 'Dairy', count: 67, compliance: 94, color: '#1a7f92' },
  { name: 'Pharma', count: 43, compliance: 97, color: '#16a34a' },
  { name: 'Agri', count: 38, compliance: 76, color: '#d97706' },
  { name: 'Textile', count: 22, compliance: 68, color: '#dc2626' },
]

const VIOLATIONS = [
  { type: 'Missing Expiry Date', count: 34, trend: '+12%' },
  { type: 'Incorrect MRP Format', count: 28, trend: '-5%' },
  { type: 'Font Size < 3mm', count: 19, trend: '+8%' },
  { type: 'No Customer Care No.', count: 15, trend: '+2%' },
  { type: 'Missing FSSAI Number', count: 11, trend: '-18%' },
]

export default function AnalyticsScreen({ onNav, activeTab }: Props) {
  const [period, setPeriod] = useState<Period>('7d')

  const maxTotal = Math.max(...WEEKLY_DATA.map(d => d.total))
  const totalScans = WEEKLY_DATA.reduce((a, d) => a + d.total, 0)
  const totalPass = WEEKLY_DATA.reduce((a, d) => a + d.pass, 0)
  const totalFail = WEEKLY_DATA.reduce((a, d) => a + d.fail, 0)
  const complianceRate = Math.round((totalPass / totalScans) * 100)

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
      <div className="flex items-center justify-between px-5 pt-3 pb-4" style={{ borderBottom: '1px solid #e2e8f0' }}>
        <div>
          <h2 className="text-lg font-bold" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>Analytics</h2>
          <p className="text-xs" style={{ color: '#94a3b8' }}>New Delhi District · LMO Zone 3</p>
        </div>
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: '#e2e8f0' }}>
          {(['7d', '30d', '90d'] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className="px-2.5 py-1 rounded-lg text-xs font-bold"
              style={{
                background: period === p ? '#0f5f6e' : 'transparent',
                color: period === p ? '#fff' : '#64748b',
                transition: 'all 0.15s',
              }}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">

        {/* KPI row */}
        <div className="grid grid-cols-2 gap-3">
          <KpiCard
            label="Total Scans"
            value={totalScans.toString()}
            sub="+23% vs last week"
            color="#0f5f6e"
            icon={
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <rect x="3" y="3" width="5" height="5" rx="1" stroke="#0f5f6e" strokeWidth="1.3"/>
                <rect x="10" y="3" width="5" height="5" rx="1" stroke="#0f5f6e" strokeWidth="1.3"/>
                <rect x="3" y="10" width="5" height="5" rx="1" stroke="#0f5f6e" strokeWidth="1.3"/>
                <path d="M11 13h4M13 11v4" stroke="#0f5f6e" strokeWidth="1.3" strokeLinecap="round"/>
              </svg>
            }
          />
          <KpiCard
            label="Compliance Rate"
            value={`${complianceRate}%`}
            sub="+4pp vs last week"
            color="#16a34a"
            icon={
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M9 2L3 5v5c0 4 2.7 7.5 6 8.5C12.3 17.5 15 14 15 10V5L9 2z" stroke="#16a34a" strokeWidth="1.3"/>
                <path d="M6 9l2 2 4-4" stroke="#16a34a" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            }
          />
          <KpiCard
            label="Violations"
            value={totalFail.toString()}
            sub="↑9 from yesterday"
            color="#dc2626"
            icon={
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M9 2L2 15h14L9 2z" stroke="#dc2626" strokeWidth="1.3" strokeLinejoin="round"/>
                <path d="M9 8v3.5" stroke="#dc2626" strokeWidth="1.3" strokeLinecap="round"/>
                <circle cx="9" cy="13" r="0.7" fill="#dc2626"/>
              </svg>
            }
          />
          <KpiCard
            label="Avg Score"
            value="83%"
            sub="Target: 90%"
            color="#d97706"
            icon={
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M2 13l4-4 3.5 3L14 6" stroke="#d97706" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                <rect x="1" y="15" width="16" height="1" rx="0.5" fill="#d97706"/>
              </svg>
            }
          />
        </div>

        {/* Bar chart */}
        <div className="rounded-2xl p-4" style={{ background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>Daily Scan Activity</h3>
            <div className="flex items-center gap-3 text-xs" style={{ color: '#94a3b8' }}>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block" style={{ background: '#0f5f6e' }} /> Pass</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block" style={{ background: '#fee2e2' }} /> Fail</span>
            </div>
          </div>
          <div className="flex items-end gap-2" style={{ height: 100 }}>
            {WEEKLY_DATA.map((d, i) => {
              const isToday = i === WEEKLY_DATA.length - 1
              const passH = (d.pass / maxTotal) * 88
              const failH = (d.fail / maxTotal) * 88
              return (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
                  <div className="flex flex-col justify-end w-full" style={{ height: 88 }}>
                    <div className="flex flex-col w-full rounded-t-lg overflow-hidden" style={{ height: passH + failH }}>
                      <div style={{ height: failH, background: '#fca5a5', width: '100%' }} />
                      <div style={{ height: passH, background: isToday ? '#0f5f6e' : '#bae6fd', width: '100%' }} />
                    </div>
                  </div>
                  <span className="text-xs" style={{ color: isToday ? '#0f5f6e' : '#94a3b8', fontWeight: isToday ? 700 : 400, fontSize: 10 }}>
                    {d.day}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Category compliance */}
        <div className="rounded-2xl p-4" style={{ background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <h3 className="text-sm font-bold mb-4" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>Compliance by Category</h3>
          <div className="flex flex-col gap-3">
            {CATEGORIES.map(cat => (
              <div key={cat.name}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: cat.color }} />
                    <span className="text-xs font-semibold" style={{ color: '#0a3d47' }}>{cat.name}</span>
                    <span className="text-xs" style={{ color: '#94a3b8' }}>({cat.count})</span>
                  </div>
                  <span className="text-xs font-bold" style={{ color: cat.compliance >= 90 ? '#16a34a' : cat.compliance >= 75 ? '#d97706' : '#dc2626' }}>
                    {cat.compliance}%
                  </span>
                </div>
                <div className="h-2 rounded-full" style={{ background: '#f1f5f9' }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${cat.compliance}%`, background: cat.color, transition: 'width 0.5s' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Donut summary */}
        <div className="rounded-2xl p-4 flex items-center gap-5" style={{ background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          {/* SVG donut */}
          <div className="flex-shrink-0 relative" style={{ width: 88, height: 88 }}>
            <svg width="88" height="88" viewBox="0 0 88 88">
              <circle cx="44" cy="44" r="34" fill="none" stroke="#f1f5f9" strokeWidth="14"/>
              <circle
                cx="44" cy="44" r="34" fill="none"
                stroke="#16a34a" strokeWidth="14"
                strokeDasharray={`${2 * Math.PI * 34 * (complianceRate / 100)} ${2 * Math.PI * 34}`}
                strokeDashoffset={2 * Math.PI * 34 * 0.25}
                strokeLinecap="round"
              />
              <circle
                cx="44" cy="44" r="34" fill="none"
                stroke="#dc2626" strokeWidth="14"
                strokeDasharray={`${2 * Math.PI * 34 * (totalFail / totalScans)} ${2 * Math.PI * 34}`}
                strokeDashoffset={2 * Math.PI * 34 * (0.25 - complianceRate / 100)}
                strokeLinecap="round"
                opacity="0.6"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-bold" style={{ color: '#0a3d47', fontFamily: 'Outfit', lineHeight: 1 }}>{complianceRate}%</span>
              <span style={{ fontSize: 9, color: '#94a3b8' }}>overall</span>
            </div>
          </div>
          <div className="flex flex-col gap-2 flex-1">
            <h3 className="text-sm font-bold" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>This Week Summary</h3>
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500 inline-block" />Compliant</span>
                <span className="font-semibold" style={{ color: '#16a34a' }}>{totalPass}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500 inline-block" />Violations</span>
                <span className="font-semibold" style={{ color: '#dc2626' }}>{totalFail}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span style={{ color: '#94a3b8' }}>Total</span>
                <span className="font-semibold" style={{ color: '#0a3d47' }}>{totalScans}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Top violations */}
        <div className="rounded-2xl p-4" style={{ background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <h3 className="text-sm font-bold mb-3" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>Top Violation Types</h3>
          <div className="flex flex-col gap-0">
            {VIOLATIONS.map((v, i) => (
              <div
                key={v.type}
                className="flex items-center gap-3 py-2.5"
                style={{ borderBottom: i < VIOLATIONS.length - 1 ? '1px solid #f1f5f9' : 'none' }}
              >
                <div className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0"
                  style={{ background: i === 0 ? '#fee2e2' : '#f4f6f8', color: i === 0 ? '#dc2626' : '#64748b' }}>
                  {i + 1}
                </div>
                <span className="flex-1 text-xs" style={{ color: '#0a3d47' }}>{v.type}</span>
                <span className="text-xs font-bold" style={{ color: '#0a3d47' }}>{v.count}</span>
                <span
                  className="text-xs font-semibold"
                  style={{ color: v.trend.startsWith('+') ? '#dc2626' : '#16a34a' }}
                >
                  {v.trend}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Export button */}
        <button
          className="w-full rounded-2xl py-3.5 flex items-center justify-center gap-2 font-bold text-sm"
          style={{ background: '#fff', border: '1.5px solid #0f5f6e', color: '#0f5f6e', fontFamily: 'Outfit' }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M2 12h12M8 2v8M8 10l-2.5-2.5M8 10l2.5-2.5" stroke="#0f5f6e" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Export District Report (PDF)
        </button>

        <div className="h-2" />
      </div>

      <BottomNav active={activeTab} onNav={onNav} />
    </div>
  )
}

function KpiCard({ label, value, sub, color, icon }: { label: string; value: string; sub: string; color: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-2xl p-3.5 flex flex-col gap-2" style={{ background: '#fff', boxShadow: '0 1px 8px rgba(0,0,0,0.05)' }}>
      <div className="flex items-center justify-between">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: color + '18' }}>
          {icon}
        </div>
      </div>
      <div>
        <p className="text-xl font-bold" style={{ color, fontFamily: 'Outfit', lineHeight: 1 }}>{value}</p>
        <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>{label}</p>
        <p className="text-xs mt-0.5" style={{ color: '#94a3b8' }}>{sub}</p>
      </div>
    </div>
  )
}
