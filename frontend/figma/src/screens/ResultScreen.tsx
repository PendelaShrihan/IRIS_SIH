import { useState } from 'react'
import ReportModal from '../components/ReportModal'

interface Props {
  onBack: () => void
}

const FIELDS = [
  {
    label: 'MRP (Incl. all taxes)',
    extracted: '₹ 149.00',
    required: 'Must be displayed prominently',
    status: 'pass',
  },
  {
    label: 'Net Weight / Quantity',
    extracted: '500 g',
    required: 'In metric units, min 3mm font',
    status: 'pass',
  },
  {
    label: 'Date of Manufacture',
    extracted: 'Oct 2024',
    required: 'MM/YYYY format mandatory',
    status: 'pass',
  },
  {
    label: 'Best Before / Expiry',
    extracted: 'Not found',
    required: 'Required for food products',
    status: 'fail',
  },
  {
    label: 'Manufacturer Address',
    extracted: '12-B, Industrial Area, Pune – 411018',
    required: 'Complete address with PIN',
    status: 'pass',
  },
  {
    label: 'Customer Care Number',
    extracted: '1800-XXX-XXXX',
    required: 'Toll-free or local number',
    status: 'warn',
  },
  {
    label: 'FSSAI License No.',
    extracted: '10019022003055',
    required: '14-digit license number',
    status: 'pass',
  },
  {
    label: 'Country of Origin',
    extracted: 'India',
    required: 'Mandatory for imports',
    status: 'pass',
  },
]

export default function ResultScreen({ onBack }: Props) {
  const [showReport, setShowReport] = useState(false)
  const [reported, setReported] = useState(false)
  const passCount = FIELDS.filter(f => f.status === 'pass').length
  const failCount = FIELDS.filter(f => f.status === 'fail').length
  const isViolation = failCount > 0

  function handleGenerate() {
    setShowReport(true)
  }

  return (
    <div className="flex flex-col h-full" style={{ background: '#f4f6f8' }}>
      {/* Status bar */}
      <div className="flex justify-between items-center px-6 pt-4 pb-1">
        <span className="text-xs font-medium" style={{ color: '#1a1a2e' }}>9:43</span>
        <div className="flex gap-1.5 items-center">
          <svg width="16" height="12" viewBox="0 0 16 12" fill="#1a1a2e">
            <rect x="0" y="8" width="2.5" height="4" rx="0.5" />
            <rect x="4" y="5" width="2.5" height="7" rx="0.5" />
            <rect x="8" y="2" width="2.5" height="10" rx="0.5" />
          </svg>
          <svg width="24" height="12" viewBox="0 0 24 12" fill="none">
            <rect x="0.5" y="0.5" width="20" height="11" rx="2.5" stroke="#1a1a2e" />
            <rect x="2" y="2" width="15" height="8" rx="1.5" fill="#1a1a2e" />
            <path d="M21.5 4v4a1.5 1.5 0 000-4z" fill="#1a1a2e" />
          </svg>
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-3" style={{ borderBottom: '1px solid #e2e8f0' }}>
        <button
          onClick={onBack}
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: '#fff', border: '1.5px solid #e2e8f0' }}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M11 5L7 9l4 4" stroke="#0a3d47" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="flex-1">
          <h2 className="text-base font-bold" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>
            Scan Report
          </h2>
          <p className="text-xs" style={{ color: '#64748b' }}>ID: LMO-RPT-20241019-0047</p>
        </div>
        <button
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: '#e0f2f7' }}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <circle cx="9" cy="6" r="1.5" fill="#0f5f6e" />
            <circle cx="9" cy="9" r="1.5" fill="#0f5f6e" />
            <circle cx="9" cy="12" r="1.5" fill="#0f5f6e" />
          </svg>
        </button>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
        {/* Status hero */}
        <div
          className="rounded-2xl p-5 flex flex-col items-center gap-3"
          style={{
            background: isViolation
              ? 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)'
              : 'linear-gradient(135deg, #15803d 0%, #16a34a 100%)',
            boxShadow: isViolation
              ? '0 8px 32px rgba(220,38,38,0.3)'
              : '0 8px 32px rgba(22,163,74,0.3)',
          }}
        >
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center"
            style={{ background: 'rgba(255,255,255,0.2)' }}
          >
            {isViolation ? (
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <path d="M16 4L4 26h24L16 4z" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
                <path d="M16 14v5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
                <circle cx="16" cy="22" r="1.2" fill="#fff" />
              </svg>
            ) : (
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <path d="M16 3L5 8v8c0 6.627 4.477 12.832 11 14 6.523-1.168 11-7.373 11-14V8L16 3z" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
                <path d="M11 16l3.5 3.5L21 12" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
          <div className="text-center">
            <h3 className="text-xl font-bold text-white" style={{ fontFamily: 'Outfit' }}>
              {isViolation ? 'Violation Detected' : 'Compliance Verified'}
            </h3>
            <p className="text-sm text-white opacity-80 mt-0.5">
              {isViolation
                ? `${failCount} parameter${failCount > 1 ? 's' : ''} failed Legal Metrology Rules`
                : 'All parameters meet LMR 2011 standards'}
            </p>
          </div>
          <div className="flex gap-4 w-full">
            <div className="flex-1 rounded-xl py-2 text-center" style={{ background: 'rgba(255,255,255,0.15)' }}>
              <div className="text-xl font-bold text-white" style={{ fontFamily: 'Outfit' }}>{passCount}</div>
              <div className="text-xs text-white opacity-75">Passed</div>
            </div>
            <div className="flex-1 rounded-xl py-2 text-center" style={{ background: 'rgba(255,255,255,0.15)' }}>
              <div className="text-xl font-bold text-white" style={{ fontFamily: 'Outfit' }}>{failCount}</div>
              <div className="text-xs text-white opacity-75">Failed</div>
            </div>
            <div className="flex-1 rounded-xl py-2 text-center" style={{ background: 'rgba(255,255,255,0.15)' }}>
              <div className="text-xl font-bold text-white" style={{ fontFamily: 'Outfit' }}>
                {Math.round((passCount / FIELDS.length) * 100)}%
              </div>
              <div className="text-xs text-white opacity-75">Score</div>
            </div>
          </div>
        </div>

        {/* Product overview card */}
        <div
          className="rounded-2xl p-4 flex items-center gap-4"
          style={{ background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
        >
          <div
            className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0"
            style={{ background: '#e8edf2' }}
          >
            <img
              src="https://images.unsplash.com/photo-1621939514649-280e2ee25f60?w=128&h=128&fit=crop&auto=format"
              alt="Scanned product"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider mb-0.5" style={{ color: '#94a3b8' }}>
              Product
            </p>
            <h4 className="font-bold text-sm truncate" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>
              Amul Gold Full Cream Milk
            </h4>
            <p className="text-xs" style={{ color: '#64748b' }}>Barcode: 8901030890154</p>
            <div className="flex items-center gap-2 mt-1.5">
              <div
                className="px-2 py-0.5 rounded-full text-xs font-semibold"
                style={{ background: '#e0f2f7', color: '#0f5f6e' }}
              >
                FMCG · Dairy
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 flex-shrink-0">
            <p className="text-xs" style={{ color: '#94a3b8' }}>19 Oct 2024</p>
            <p className="text-xs" style={{ color: '#94a3b8' }}>09:43 AM</p>
          </div>
        </div>

        {/* Location context */}
        <div
          className="rounded-2xl px-4 py-3 flex items-center gap-3"
          style={{ background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
        >
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: '#e0f2f7' }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 2C5.8 2 4 3.8 4 6c0 3 4 8 4 8s4-5 4-8c0-2.2-1.8-4-4-4z" stroke="#0f5f6e" strokeWidth="1.3" />
              <circle cx="8" cy="6" r="1.5" stroke="#0f5f6e" strokeWidth="1.3" />
            </svg>
          </div>
          <div className="flex-1">
            <p className="text-xs font-semibold" style={{ color: '#0a3d47' }}>Big Bazaar, Connaught Place</p>
            <p className="text-xs" style={{ color: '#94a3b8' }}>New Delhi · GPS verified</p>
          </div>
          <div
            className="w-6 h-6 rounded-full flex items-center justify-center"
            style={{ background: '#dcfce7' }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 6l2.5 2.5L10 3" stroke="#16a34a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        {/* Extracted data */}
        <div>
          <h3 className="text-sm font-bold mb-2 px-1" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>
            Parameter Verification
          </h3>
          <div
            className="rounded-2xl overflow-hidden"
            style={{ background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
          >
            {FIELDS.map((field, i) => (
              <FieldRow key={field.label} field={field} isLast={i === FIELDS.length - 1} />
            ))}
          </div>
        </div>

        {/* Inspector note */}
        <div
          className="rounded-2xl p-4"
          style={{ background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
        >
          <h4 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: '#64748b' }}>
            Inspector Notes
          </h4>
          <textarea
            placeholder="Add field observations or remarks…"
            rows={3}
            className="w-full text-sm outline-none resize-none"
            style={{
              color: '#1a1a2e',
              fontFamily: 'Inter',
              background: 'transparent',
              lineHeight: 1.6,
            }}
          />
          <div className="flex items-center gap-2 pt-2" style={{ borderTop: '1px solid #e2e8f0' }}>
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs"
              style={{ background: 'linear-gradient(135deg, #0f5f6e, #1a7f92)', color: '#fff', fontFamily: 'Outfit' }}
            >
              RS
            </div>
            <span className="text-xs" style={{ color: '#64748b' }}>Insp. Rajan Sharma · LMO-2024-0847</span>
            <span className="ml-auto text-xs" style={{ color: '#94a3b8' }}>Digitally signed</span>
          </div>
        </div>

        <div className="h-2" />
      </div>

      {/* Bottom CTAs */}
      <div
        className="px-5 py-4 flex gap-3"
        style={{ background: '#fff', borderTop: '1px solid #e2e8f0' }}
      >
        <button
          onClick={handleGenerate}
          className="flex-1 rounded-xl font-bold text-sm flex items-center justify-center gap-2"
          style={{
            height: 48,
            background: 'linear-gradient(135deg, #0f5f6e, #1a7f92)',
            color: '#fff',
            fontFamily: 'Outfit',
            boxShadow: '0 4px 16px rgba(15,95,110,0.25)',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M2 11h10M7 2v7M7 9l-2.5-2.5M7 9l2.5-2.5" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Generate Report
        </button>
        <button
          onClick={() => setReported(r => !r)}
          className="flex-1 rounded-xl font-bold text-sm flex items-center justify-center gap-2"
          style={{
            height: 48,
            background: reported ? '#fee2e2' : '#fff',
            color: reported ? '#dc2626' : '#dc2626',
            border: `1.5px solid ${reported ? '#dc2626' : '#fee2e2'}`,
            fontFamily: 'Outfit',
            transition: 'all 0.2s',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 2L2.5 11h9L7 2z" stroke="#dc2626" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M7 6v2.5" stroke="#dc2626" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="7" cy="10" r="0.7" fill="#dc2626" />
          </svg>
          {reported ? 'Flagged ✓' : 'Flag for Review'}
        </button>
      </div>

      {showReport && <ReportModal isViolation={isViolation} onClose={() => setShowReport(false)} />}
    </div>
  )
}

function FieldRow({ field, isLast }: { field: typeof FIELDS[0]; isLast: boolean }) {
  const [expanded, setExpanded] = useState(false)

  const statusConfig = {
    pass: { bg: '#dcfce7', color: '#16a34a', icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <circle cx="7" cy="7" r="6" fill="#16a34a" />
        <path d="M4 7l2 2 4-4" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )},
    fail: { bg: '#fee2e2', color: '#dc2626', icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <circle cx="7" cy="7" r="6" fill="#dc2626" />
        <path d="M5 5l4 4M9 5l-4 4" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    )},
    warn: { bg: '#fef3c7', color: '#d97706', icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <circle cx="7" cy="7" r="6" fill="#d97706" />
        <path d="M7 4.5v3" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="7" cy="9.5" r="0.6" fill="#fff" />
      </svg>
    )},
  }

  const cfg = statusConfig[field.status as keyof typeof statusConfig]

  return (
    <button
      onClick={() => setExpanded(e => !e)}
      className="w-full text-left"
      style={{ borderBottom: isLast ? 'none' : '1px solid #f1f5f9' }}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="flex-shrink-0">{cfg.icon}</div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold" style={{ color: '#64748b' }}>{field.label}</p>
          <p
            className="text-sm font-medium truncate"
            style={{
              color: field.status === 'fail' ? '#dc2626' : '#0a3d47',
              fontFamily: field.status === 'fail' ? 'Inter' : 'Inter',
            }}
          >
            {field.extracted}
          </p>
        </div>
        <div
          className="px-2 py-0.5 rounded-full text-xs font-bold flex-shrink-0"
          style={{ background: cfg.bg, color: cfg.color }}
        >
          {field.status === 'pass' ? 'PASS' : field.status === 'fail' ? 'FAIL' : 'WARN'}
        </div>
      </div>
      {expanded && (
        <div
          className="px-4 pb-3 flex items-start gap-2"
          style={{ background: '#f8fafc' }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="flex-shrink-0 mt-0.5">
            <circle cx="7" cy="7" r="5.5" stroke="#94a3b8" strokeWidth="1" />
            <path d="M7 6v4" stroke="#94a3b8" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="7" cy="4.5" r="0.6" fill="#94a3b8" />
          </svg>
          <p className="text-xs leading-relaxed" style={{ color: '#64748b' }}>
            <span className="font-semibold">Requirement: </span>{field.required}
          </p>
        </div>
      )}
    </button>
  )
}
