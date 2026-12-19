import { useState } from 'react'
import type { UserRole } from '../App'

interface Props {
  onLogin: (role: UserRole) => void
}

// Role detection: ADMIN- prefix → admin, AUD- → auditor, else officer
function detectRole(id: string): UserRole {
  const upper = id.toUpperCase()
  if (upper.startsWith('ADMIN-') || upper === 'ADMIN') return 'admin'
  if (upper.startsWith('AUD-')) return 'auditor'
  if (upper.startsWith('CON-') || upper === 'CONSUMER') return 'consumer'
  return 'officer'
}

export default function LoginScreen({ onLogin }: Props) {
  const [officerId, setOfficerId] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)

  const detectedRole = officerId ? detectRole(officerId) : null

  function handleLogin() {
    if (!officerId || !password) return
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      onLogin(detectRole(officerId))
    }, 1200)
  }

  return (
    <div className="flex flex-col h-full" style={{ background: '#f4f6f8' }}>
      {/* Status bar */}
      <div className="flex justify-between items-center px-6 pt-4 pb-1">
        <span className="text-xs font-medium" style={{ color: '#1a1a2e', fontFamily: 'Inter' }}>9:41</span>
        <div className="flex gap-1.5 items-center">
          <SignalIcon />
          <WifiIcon />
          <BatteryIcon />
        </div>
      </div>

      {/* Top section */}
      <div className="flex flex-col items-center pt-10 pb-8 px-8">
        {/* Logo + badge */}
        <div className="relative mb-5">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center shadow-lg"
            style={{ background: 'linear-gradient(135deg, #0f5f6e 0%, #1a7f92 100%)' }}
          >
            <ScaleIcon />
          </div>
          <div
            className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full flex items-center justify-center"
            style={{ background: '#16a34a', border: '2px solid #f4f6f8' }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 6l2.5 2.5L10 3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        <h1 className="text-2xl font-bold tracking-tight mb-1" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>
          LegalMetro
        </h1>
        <p className="text-xs font-medium uppercase tracking-widest mb-0.5" style={{ color: '#64748b' }}>
          Smart India Hackathon
        </p>
        <div
          className="mt-2 px-3 py-1 rounded-full text-xs font-semibold"
          style={{ background: '#e0f2f7', color: '#0f5f6e' }}
        >
          Ministry of Consumer Affairs · GoI
        </div>
      </div>

      {/* Card */}
      <div
        className="mx-5 rounded-3xl p-6 flex-1 flex flex-col gap-5"
        style={{ background: '#ffffff', boxShadow: '0 4px 24px rgba(15,95,110,0.08)' }}
      >
        <div>
          <h2 className="text-lg font-bold mb-0.5" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>
            Officer Sign In
          </h2>
          <p className="text-xs" style={{ color: '#64748b' }}>
            Authorised personnel only
          </p>
        </div>

        {/* Officer ID */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#64748b' }}>
            Officer ID / Email
          </label>
          <div
            className="flex items-center gap-3 px-4 rounded-xl"
            style={{
              background: '#f4f6f8',
              border: `1.5px solid ${officerId ? '#0f5f6e' : '#e2e8f0'}`,
              height: 52,
              transition: 'border-color 0.2s',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M9 9a3.5 3.5 0 100-7 3.5 3.5 0 000 7z" stroke="#64748b" strokeWidth="1.4" />
              <path d="M2 16c0-3.314 3.134-6 7-6s7 2.686 7 6" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              placeholder="LMO-2024-XXXX or email"
              value={officerId}
              onChange={e => setOfficerId(e.target.value)}
              className="flex-1 bg-transparent text-sm outline-none"
              style={{ color: '#1a1a2e', fontFamily: 'Inter' }}
            />
          </div>
        </div>

        {/* Password */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#64748b' }}>
            Password
          </label>
          <div
            className="flex items-center gap-3 px-4 rounded-xl"
            style={{
              background: '#f4f6f8',
              border: `1.5px solid ${password ? '#0f5f6e' : '#e2e8f0'}`,
              height: 52,
              transition: 'border-color 0.2s',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <rect x="3" y="8" width="12" height="8" rx="2" stroke="#64748b" strokeWidth="1.4" />
              <path d="M6 8V6a3 3 0 016 0v2" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
              <circle cx="9" cy="12" r="1" fill="#64748b" />
            </svg>
            <input
              type={showPass ? 'text' : 'password'}
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="flex-1 bg-transparent text-sm outline-none"
              style={{ color: '#1a1a2e', fontFamily: 'Inter' }}
            />
            <button onClick={() => setShowPass(p => !p)} className="opacity-50">
              {showPass ? (
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M1 9s3-6 8-6 8 6 8 6-3 6-8 6-8-6-8-6z" stroke="#64748b" strokeWidth="1.4" />
                  <circle cx="9" cy="9" r="2.5" stroke="#64748b" strokeWidth="1.4" />
                  <line x1="2" y1="16" x2="16" y2="2" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M1 9s3-6 8-6 8 6 8 6-3 6-8 6-8-6-8-6z" stroke="#64748b" strokeWidth="1.4" />
                  <circle cx="9" cy="9" r="2.5" stroke="#64748b" strokeWidth="1.4" />
                </svg>
              )}
            </button>
          </div>
          <div className="flex items-center justify-between">
            {detectedRole ? (
              <span
                className="px-2 py-0.5 rounded-full text-xs font-bold"
                style={{
                  background: detectedRole === 'admin' ? '#fef3c7' : detectedRole === 'auditor' ? '#e0f2f7' : detectedRole === 'consumer' ? '#dcfce7' : '#dbeafe',
                  color: detectedRole === 'admin' ? '#b45309' : detectedRole === 'auditor' ? '#0f5f6e' : detectedRole === 'consumer' ? '#15803d' : '#1d4ed8',
                }}
              >
                {detectedRole === 'admin' ? '🔐 Admin Portal' : detectedRole === 'auditor' ? '📋 Auditor' : detectedRole === 'consumer' ? '🛒 Consumer' : '🪪 Field Officer'}
              </span>
            ) : <span />}
            <button className="text-xs font-medium" style={{ color: '#0f5f6e' }}>
              Forgot password?
            </button>
          </div>
        </div>

        {/* Login button */}
        <button
          onClick={handleLogin}
          disabled={!officerId || !password}
          className="w-full rounded-xl font-bold text-sm flex items-center justify-center gap-2"
          style={{
            height: 52,
            background: officerId && password
              ? 'linear-gradient(135deg, #0f5f6e 0%, #1a7f92 100%)'
              : '#e2e8f0',
            color: officerId && password ? '#fff' : '#94a3b8',
            fontFamily: 'Outfit',
            fontSize: 15,
            letterSpacing: '0.02em',
            transition: 'all 0.2s',
            boxShadow: officerId && password ? '0 4px 16px rgba(15,95,110,0.3)' : 'none',
          }}
        >
          {loading ? (
            <svg className="animate-spin" width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="8" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
              <path d="M10 2a8 8 0 018 8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            </svg>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M6 3l5 5-5 5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Sign In Securely
            </>
          )}
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px" style={{ background: '#e2e8f0' }} />
          <span className="text-xs" style={{ color: '#94a3b8' }}>or</span>
          <div className="flex-1 h-px" style={{ background: '#e2e8f0' }} />
        </div>

        {/* Biometric */}
        <button
          className="w-full rounded-xl flex items-center justify-center gap-2 font-semibold text-sm"
          style={{
            height: 48,
            border: '1.5px solid #e2e8f0',
            background: '#fff',
            color: '#0a3d47',
            fontFamily: 'Outfit',
          }}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M10 2C7.2 2 5 4.2 5 7v1" stroke="#0f5f6e" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M7 10c0-1.657 1.343-3 3-3s3 1.343 3 3v1" stroke="#0f5f6e" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M10 13v3" stroke="#0f5f6e" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M15 7c0-2.761-2.239-5-5-5" stroke="#0f5f6e" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="10" cy="13" r="1" fill="#0f5f6e" />
          </svg>
          Use Biometric Login
        </button>

        <p className="text-center text-xs" style={{ color: '#94a3b8' }}>
          Secured by NIC · v2.4.1
        </p>
      </div>

      <div className="h-8" />
    </div>
  )
}

function ScaleIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
      <path d="M20 6v28M20 6l-10 8M20 6l10 8" stroke="rgba(255,255,255,0.9)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 14l-4 8h8l-4-8zM30 14l-4 8h8l-4-8z" stroke="rgba(255,255,255,0.9)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8 34h24" stroke="rgba(255,255,255,0.9)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function SignalIcon() {
  return (
    <svg width="16" height="12" viewBox="0 0 16 12" fill="#1a1a2e">
      <rect x="0" y="8" width="2.5" height="4" rx="0.5" />
      <rect x="4" y="5" width="2.5" height="7" rx="0.5" />
      <rect x="8" y="2" width="2.5" height="10" rx="0.5" />
      <rect x="12" y="0" width="2.5" height="12" rx="0.5" opacity="0.3" />
    </svg>
  )
}
function WifiIcon() {
  return (
    <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
      <path d="M1 4.5C3.5 2 6.5 0.5 8 0.5s4.5 1.5 7 4" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M3.5 7C5 5.5 6.5 4.5 8 4.5s3 1 4.5 2.5" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M6 9.5C6.8 8.7 7.3 8 8 8s1.2.7 2 1.5" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="8" cy="11.5" r="0.8" fill="#1a1a2e" />
    </svg>
  )
}
function BatteryIcon() {
  return (
    <svg width="24" height="12" viewBox="0 0 24 12" fill="none">
      <rect x="0.5" y="0.5" width="20" height="11" rx="2.5" stroke="#1a1a2e" strokeWidth="1" />
      <rect x="2" y="2" width="15" height="8" rx="1.5" fill="#1a1a2e" />
      <path d="M21.5 4v4a1.5 1.5 0 000-4z" fill="#1a1a2e" />
    </svg>
  )
}
