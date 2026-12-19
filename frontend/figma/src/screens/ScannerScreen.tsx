import { useState } from 'react'
import type { NavTab } from '../App'
import BottomNav from '../components/BottomNav'
import ManualEntryModal from '../components/ManualEntryModal'
import NotificationsPanel from '../components/NotificationsPanel'

interface Props {
  onScan: () => void
  onNav: (tab: NavTab) => void
  activeTab: NavTab
}

export default function ScannerScreen({ onScan, onNav, activeTab }: Props) {
  const [flash, setFlash] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [showManual, setShowManual] = useState(false)
  const [showNotifs, setShowNotifs] = useState(false)

  function handleScan() {
    setScanning(true)
    setTimeout(() => {
      setScanning(false)
      onScan()
    }, 1800)
  }

  return (
    <div className="flex flex-col h-full" style={{ background: '#f4f6f8' }}>
      {/* Status bar */}
      <div className="flex justify-between items-center px-6 pt-4 pb-1">
        <span className="text-xs font-medium" style={{ color: '#1a1a2e' }}>9:41</span>
        <div className="flex gap-1.5 items-center">
          <SignalIcon /><WifiIcon /><BatteryIcon />
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid #e2e8f0' }}>
        <div>
          <p className="text-xs font-medium" style={{ color: '#64748b' }}>Good morning,</p>
          <h2 className="text-base font-bold" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>
            Insp. Rajan Sharma
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {/* Notifications bell */}
          <button onClick={() => setShowNotifs(true)} className="relative w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#e0f2f7' }}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M9 2a5 5 0 015 5v3l2 2H2l2-2V7a5 5 0 015-5z" stroke="#0f5f6e" strokeWidth="1.4"/>
              <path d="M7.5 14a1.5 1.5 0 003 0" stroke="#0f5f6e" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            <div className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center text-white font-bold" style={{ background: '#dc2626', fontSize: 8 }}>3</div>
          </button>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#e0f2f7' }}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M9 2C6 2 4 4 4 6.5c0 2 .5 3 1.5 4L9 16l3.5-5.5C13.5 9.5 14 8.5 14 6.5 14 4 12 2 9 2z" stroke="#0f5f6e" strokeWidth="1.4"/>
              <circle cx="9" cy="7" r="1.5" stroke="#0f5f6e" strokeWidth="1.4"/>
            </svg>
          </div>
          <div className="relative">
            <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm" style={{ background: 'linear-gradient(135deg,#0f5f6e,#1a7f92)', color: '#fff', fontFamily: 'Outfit' }}>RS</div>
            <div className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2" style={{ background: '#16a34a', borderColor: '#f4f6f8' }} />
          </div>
        </div>
      </div>

      {/* Quick stats */}
      <div className="flex gap-3 px-5 pt-4 pb-3">
        {[
          { label: 'Scanned Today', value: '47', color: '#0f5f6e' },
          { label: 'Compliant', value: '38', color: '#16a34a' },
          { label: 'Violations', value: '9', color: '#dc2626' },
        ].map(stat => (
          <div key={stat.label} className="flex-1 rounded-xl p-3 flex flex-col gap-0.5" style={{ background: '#fff', boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
            <span className="text-lg font-bold" style={{ color: stat.color, fontFamily: 'Outfit', lineHeight: 1 }}>{stat.value}</span>
            <span className="text-xs" style={{ color: '#94a3b8', lineHeight: 1.2 }}>{stat.label}</span>
          </div>
        ))}
      </div>

      {/* Viewfinder */}
      <div className="px-5 flex-1 flex flex-col">
        <div
          className="relative rounded-2xl overflow-hidden flex-1 flex items-center justify-center"
          style={{ background: '#0a1520', minHeight: 0, boxShadow: '0 8px 32px rgba(15,95,110,0.2)' }}
        >
          {/* Grid overlay */}
          <div className="absolute inset-0 opacity-10">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="absolute w-full h-px" style={{ background: '#fff', top: `${(i+1)*16.67}%` }} />
            ))}
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="absolute h-full w-px" style={{ background: '#fff', left: `${(i+1)*20}%` }} />
            ))}
          </div>

          {/* Corner brackets */}
          {[
            { top: '15%', left: '10%' },
            { top: '15%', right: '10%', rotateY: true },
            { bottom: '15%', left: '10%', rotateX: true },
            { bottom: '15%', right: '10%', both: true },
          ].map((pos, i) => (
            <div key={i} className="absolute w-8 h-8" style={{
              ...pos,
              borderTop: `2.5px solid #1a7f92`,
              borderLeft: `2.5px solid #1a7f92`,
              transform: pos.both ? 'rotate(180deg)' : pos.rotateY ? 'rotateY(180deg)' : pos.rotateX ? 'rotateX(180deg)' : undefined,
            }} />
          ))}

          {/* Scan line */}
          {scanning && (
            <div className="absolute left-0 right-0 h-0.5" style={{
              background: 'linear-gradient(90deg, transparent, #1a7f92, #00d4ff, #1a7f92, transparent)',
              animation: 'scanLine 1.5s ease-in-out infinite',
              top: '30%',
              boxShadow: '0 0 12px #1a7f92',
            }} />
          )}

          {/* Center */}
          <div className="flex flex-col items-center gap-4">
            <div
              className="w-24 h-24 rounded-2xl border-2 flex items-center justify-center"
              style={{
                borderColor: scanning ? '#00d4ff' : 'rgba(26,127,146,0.6)',
                background: 'rgba(26,127,146,0.06)',
                transition: 'all 0.3s',
              }}
            >
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
                <rect x="4" y="4" width="12" height="12" rx="2" stroke="rgba(255,255,255,0.8)" strokeWidth="1.5"/>
                <rect x="24" y="4" width="12" height="12" rx="2" stroke="rgba(255,255,255,0.8)" strokeWidth="1.5"/>
                <rect x="4" y="24" width="12" height="12" rx="2" stroke="rgba(255,255,255,0.8)" strokeWidth="1.5"/>
                <rect x="8" y="8" width="4" height="4" rx="0.5" fill="rgba(255,255,255,0.8)"/>
                <rect x="28" y="8" width="4" height="4" rx="0.5" fill="rgba(255,255,255,0.8)"/>
                <rect x="8" y="28" width="4" height="4" rx="0.5" fill="rgba(255,255,255,0.8)"/>
                <path d="M24 28h4m4 0h-4m0 0v-4m0 4v4" stroke="rgba(255,255,255,0.8)" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.5)', fontFamily: 'Inter' }}>
              {scanning ? 'Scanning & extracting data…' : 'Position barcode or label in frame'}
            </p>
          </div>

          {/* Flash indicator */}
          {flash && (
            <div className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center" style={{ background: '#f59e0b' }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M9 2L4 9h5l-2 5 7-8H9l1-4z" fill="#fff"/>
              </svg>
            </div>
          )}

          {/* Tap to scan */}
          <button
            onClick={handleScan}
            disabled={scanning}
            className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full font-bold text-sm flex items-center gap-2 px-6"
            style={{
              height: 44,
              background: scanning ? 'rgba(26,127,146,0.4)' : 'linear-gradient(135deg,#0f5f6e,#1a7f92)',
              color: '#fff',
              fontFamily: 'Outfit',
              boxShadow: '0 4px 20px rgba(15,95,110,0.5)',
              transition: 'all 0.2s',
            }}
          >
            {scanning ? (
              <>
                <svg className="animate-spin" width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="6" stroke="rgba(255,255,255,0.3)" strokeWidth="2"/>
                  <path d="M8 2a6 6 0 016 6" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                Analysing…
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="3" stroke="#fff" strokeWidth="1.5"/>
                  <circle cx="8" cy="8" r="6.5" stroke="rgba(255,255,255,0.4)" strokeWidth="1"/>
                </svg>
                Tap to Scan
              </>
            )}
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 py-4">
          <ActionBtn
            icon={<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="2" y="3" width="14" height="12" rx="2" stroke="#0f5f6e" strokeWidth="1.4"/><path d="M5 3V2a1 1 0 011-1h6a1 1 0 011 1v1" stroke="#0f5f6e" strokeWidth="1.4"/><path d="M6 9l2 2 4-4" stroke="#0f5f6e" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>}
            label="Gallery"
          />
          <ActionBtn
            icon={
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M9 2L6 9h5l-3 7 9-10h-6l2-4H9z" stroke={flash ? '#f59e0b' : '#0f5f6e'} strokeWidth="1.4" strokeLinejoin="round" fill={flash ? '#fef3c7' : 'none'}/>
              </svg>
            }
            label={flash ? 'Flash On' : 'Flash'}
            active={flash}
            onClick={() => setFlash(f => !f)}
          />
          <ActionBtn
            icon={<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M3 5h12M3 9h8M3 13h6" stroke="#0f5f6e" strokeWidth="1.4" strokeLinecap="round"/></svg>}
            label="Manual"
            onClick={() => setShowManual(true)}
          />
        </div>
      </div>

      <BottomNav active={activeTab} onNav={onNav} />

      {showManual && <ManualEntryModal onClose={() => setShowManual(false)} onSubmit={() => { setShowManual(false); onScan() }} />}
      {showNotifs && <NotificationsPanel onClose={() => setShowNotifs(false)} />}

      <style>{`
        @keyframes scanLine {
          0% { top: 20%; opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { top: 75%; opacity: 0; }
        }
      `}</style>
    </div>
  )
}

function ActionBtn({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active?: boolean; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex-1 flex flex-col items-center gap-1.5 py-3 rounded-2xl"
      style={{
        background: active ? '#e0f2f7' : '#fff',
        border: `1.5px solid ${active ? '#0f5f6e' : '#e2e8f0'}`,
        boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
        transition: 'all 0.2s',
      }}
    >
      {icon}
      <span className="text-xs font-medium" style={{ color: active ? '#0f5f6e' : '#64748b', fontFamily: 'Inter' }}>{label}</span>
    </button>
  )
}

function SignalIcon() {
  return (
    <svg width="16" height="12" viewBox="0 0 16 12" fill="#1a1a2e">
      <rect x="0" y="8" width="2.5" height="4" rx="0.5"/>
      <rect x="4" y="5" width="2.5" height="7" rx="0.5"/>
      <rect x="8" y="2" width="2.5" height="10" rx="0.5"/>
      <rect x="12" y="0" width="2.5" height="12" rx="0.5" opacity="0.3"/>
    </svg>
  )
}
function WifiIcon() {
  return (
    <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
      <path d="M1 4.5C3.5 2 6.5 0.5 8 0.5s4.5 1.5 7 4" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
      <path d="M3.5 7C5 5.5 6.5 4.5 8 4.5s3 1 4.5 2.5" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
      <circle cx="8" cy="11.5" r="0.8" fill="#1a1a2e"/>
    </svg>
  )
}
function BatteryIcon() {
  return (
    <svg width="24" height="12" viewBox="0 0 24 12" fill="none">
      <rect x="0.5" y="0.5" width="20" height="11" rx="2.5" stroke="#1a1a2e" strokeWidth="1"/>
      <rect x="2" y="2" width="15" height="8" rx="1.5" fill="#1a1a2e"/>
      <path d="M21.5 4v4a1.5 1.5 0 000-4z" fill="#1a1a2e"/>
    </svg>
  )
}
