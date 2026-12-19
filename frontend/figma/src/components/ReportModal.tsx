import { useState } from 'react'

interface Props {
  onClose: () => void
  isViolation: boolean
}

const PASS_FIELDS = [
  { label: 'MRP (Incl. all taxes)',   value: '₹ 149.00',                       status: 'pass' },
  { label: 'Net Weight / Quantity',   value: '500 g',                           status: 'pass' },
  { label: 'Date of Manufacture',     value: 'Oct 2024',                        status: 'pass' },
  { label: 'Best Before / Expiry',    value: 'Not found on label',              status: 'fail' },
  { label: 'Manufacturer Address',    value: '12-B, Industrial Area, Pune – 411018', status: 'pass' },
  { label: 'Customer Care Number',    value: '1800-XXX-XXXX (toll-free)',       status: 'warn' },
  { label: 'FSSAI License No.',       value: '10019022003055',                  status: 'pass' },
  { label: 'Country of Origin',       value: 'India',                          status: 'pass' },
]

type ShareState = 'idle' | 'sharing' | 'done'

export default function ReportModal({ onClose, isViolation }: Props) {
  const [shareState, setShareState] = useState<ShareState>('idle')
  const [copied, setCopied] = useState(false)

  function handleShare() {
    setShareState('sharing')
    setTimeout(() => setShareState('done'), 1800)
  }

  function handleCopy() {
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const passCount = PASS_FIELDS.filter(f => f.status === 'pass').length
  const failCount = PASS_FIELDS.filter(f => f.status === 'fail').length
  const score = Math.round((passCount / PASS_FIELDS.length) * 100)

  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: 'rgba(10,29,47,0.6)', zIndex: 50 }}>
      <div className="flex-1" onClick={onClose} />

      <div
        className="rounded-t-3xl flex flex-col overflow-hidden"
        style={{ background: '#f4f6f8', maxHeight: '94%', boxShadow: '0 -8px 40px rgba(0,0,0,0.2)' }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 rounded-full" style={{ background: '#e2e8f0' }} />
        </div>

        {/* Modal header */}
        <div className="flex items-center justify-between px-5 py-3 flex-shrink-0" style={{ borderBottom: '1px solid #e2e8f0' }}>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: '#e0f2f7' }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="2" y="1" width="10" height="12" rx="1.5" stroke="#0f5f6e" strokeWidth="1.3" />
                <path d="M4.5 4.5h5M4.5 7h5M4.5 9.5h3" stroke="#0f5f6e" strokeWidth="1" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-bold" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>Official Compliance Report</h3>
              <p className="text-xs" style={{ color: '#94a3b8' }}>LMO-RPT-20241019-0047</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: '#e2e8f0' }}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 2l8 8M10 2l-8 8" stroke="#64748b" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Scrollable report body */}
        <div className="overflow-y-auto flex-1 px-5 py-4 flex flex-col gap-4">

          {/* Government letterhead */}
          <div className="rounded-2xl p-4 text-center" style={{ background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: '2px solid #0f5f6e' }}>
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#0f5f6e,#1a7f92)' }}>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M10 3v14M10 3l-5 4M10 3l5 4" stroke="rgba(255,255,255,0.9)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M5 7l-2 4h4l-2-4zM15 7l-2 4h4l-2-4z" stroke="rgba(255,255,255,0.9)" strokeWidth="1" strokeLinejoin="round" />
                  <path d="M3 17h14" stroke="rgba(255,255,255,0.9)" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </div>
              <div className="text-left">
                <p className="text-xs font-bold uppercase tracking-widest" style={{ color: '#0f5f6e' }}>Government of India</p>
                <p className="text-xs" style={{ color: '#64748b' }}>Ministry of Consumer Affairs</p>
              </div>
            </div>
            <div className="h-px w-full mb-2" style={{ background: '#e2e8f0' }} />
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: '#0a3d47' }}>
              Legal Metrology Compliance Report
            </p>
            <p className="text-xs mt-0.5" style={{ color: '#94a3b8' }}>
              Under Legal Metrology (Packaged Commodities) Rules, 2011
            </p>
          </div>

          {/* Verdict banner */}
          <div
            className="rounded-2xl p-4 flex items-center gap-3"
            style={{
              background: isViolation ? 'linear-gradient(135deg,#dc2626,#ef4444)' : 'linear-gradient(135deg,#15803d,#16a34a)',
              boxShadow: isViolation ? '0 4px 20px rgba(220,38,38,0.3)' : '0 4px 20px rgba(22,163,74,0.3)',
            }}
          >
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(255,255,255,0.2)' }}>
              {isViolation ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M12 3L3 19.5h18L12 3z" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
                  <path d="M12 10v5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
                  <circle cx="12" cy="17" r="1" fill="#fff" />
                </svg>
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M12 3L4 7v7c0 5 3.3 9.7 8 11 4.7-1.3 8-6 8-11V7L12 3z" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
                  <path d="M8 12l3 3 5-6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
            <div>
              <p className="text-base font-bold text-white" style={{ fontFamily: 'Outfit' }}>
                {isViolation ? 'NON-COMPLIANT' : 'COMPLIANT'}
              </p>
              <p className="text-xs text-white opacity-80">
                {isViolation ? '1 critical parameter failed LMR 2011 standards' : 'All parameters satisfy LMR 2011 requirements'}
              </p>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: 'rgba(255,255,255,0.25)', color: '#fff' }}>
                  Score: {score}%
                </div>
                <div className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: 'rgba(255,255,255,0.25)', color: '#fff' }}>
                  {passCount}/{PASS_FIELDS.length} passed
                </div>
              </div>
            </div>
          </div>

          {/* Inspection details */}
          <div className="rounded-2xl overflow-hidden" style={{ background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <div className="px-4 py-3" style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: '#64748b' }}>Inspection Details</p>
            </div>
            {[
              { label: 'Report ID',          value: 'LMO-RPT-20241019-0047' },
              { label: 'Date & Time',        value: '19 Oct 2024, 09:43 AM IST' },
              { label: 'Inspecting Officer', value: 'Insp. Rajan Sharma' },
              { label: 'Officer ID',         value: 'LMO-2024-0847' },
              { label: 'Zone',               value: 'Zone 3, New Delhi' },
              { label: 'Inspection Site',    value: 'Big Bazaar, Connaught Place, New Delhi' },
              { label: 'GPS Coordinates',    value: '28.6315° N, 77.2167° E' },
            ].map((row, i, arr) => (
              <div key={row.label} className="flex justify-between px-4 py-2.5" style={{ borderBottom: i < arr.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                <span className="text-xs" style={{ color: '#64748b' }}>{row.label}</span>
                <span className="text-xs font-semibold text-right" style={{ color: '#0a3d47', maxWidth: '55%' }}>{row.value}</span>
              </div>
            ))}
          </div>

          {/* Product details */}
          <div className="rounded-2xl overflow-hidden" style={{ background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <div className="px-4 py-3" style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: '#64748b' }}>Product Identification</p>
            </div>
            {[
              { label: 'Product Name',  value: 'Amul Gold Full Cream Milk' },
              { label: 'Brand',         value: 'Amul (GCMMF)' },
              { label: 'Category',      value: 'FMCG – Dairy' },
              { label: 'Barcode (EAN)', value: '8901030890154' },
            ].map((row, i, arr) => (
              <div key={row.label} className="flex justify-between px-4 py-2.5" style={{ borderBottom: i < arr.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                <span className="text-xs" style={{ color: '#64748b' }}>{row.label}</span>
                <span className="text-xs font-semibold" style={{ color: '#0a3d47' }}>{row.value}</span>
              </div>
            ))}
          </div>

          {/* Parameter table */}
          <div className="rounded-2xl overflow-hidden" style={{ background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <div className="px-4 py-3 flex items-center justify-between" style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: '#64748b' }}>Parameter Verification</p>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold" style={{ color: '#16a34a' }}>{passCount} PASS</span>
                <span className="text-xs font-bold" style={{ color: '#dc2626' }}>{failCount} FAIL</span>
              </div>
            </div>
            {PASS_FIELDS.map((field, i) => (
              <div key={field.label} className="flex items-center gap-3 px-4 py-3" style={{ borderBottom: i < PASS_FIELDS.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                <div className="flex-shrink-0">
                  {field.status === 'pass' ? (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" fill="#16a34a" /><path d="M5 8l2 2 4-4" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  ) : field.status === 'fail' ? (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" fill="#dc2626" /><path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" /></svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" fill="#d97706" /><path d="M8 5.5v3" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" /><circle cx="8" cy="10.5" r="0.7" fill="#fff" /></svg>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold" style={{ color: '#0a3d47' }}>{field.label}</p>
                  <p className="text-xs truncate" style={{ color: field.status === 'fail' ? '#dc2626' : '#64748b' }}>{field.value}</p>
                </div>
                <div
                  className="px-2 py-0.5 rounded-full text-xs font-bold flex-shrink-0"
                  style={{
                    background: field.status === 'pass' ? '#dcfce7' : field.status === 'fail' ? '#fee2e2' : '#fef3c7',
                    color: field.status === 'pass' ? '#16a34a' : field.status === 'fail' ? '#dc2626' : '#d97706',
                  }}
                >
                  {field.status.toUpperCase()}
                </div>
              </div>
            ))}
          </div>

          {/* Violations detail (if any) */}
          {isViolation && (
            <div className="rounded-2xl p-4" style={{ background: '#fee2e2', border: '1px solid #fca5a5' }}>
              <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#dc2626' }}>Violation Details</p>
              <p className="text-xs leading-relaxed" style={{ color: '#7f1d1d' }}>
                <strong>Parameter:</strong> Best Before / Expiry Date<br />
                <strong>Rule:</strong> FSS Act 2006 + LMR 2011 – Rule 6(2)(e)<br />
                <strong>Finding:</strong> Expiry date was not found anywhere on the packaging. This is a mandatory declaration for dairy products and constitutes a critical violation.<br />
                <strong>Action:</strong> Product batch flagged. Manufacturer notice recommended.
              </p>
            </div>
          )}

          {/* Digital signature block */}
          <div className="rounded-2xl p-4" style={{ background: '#fff', border: '1.5px solid #0f5f6e', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <div className="flex items-start justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: '#64748b' }}>Digital Signature</p>
              <div className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: '#dcfce7', color: '#16a34a' }}>✓ Verified</div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold" style={{ background: 'linear-gradient(135deg,#0f5f6e,#1a7f92)', color: '#fff', fontFamily: 'Outfit' }}>RS</div>
              <div>
                <p className="text-sm font-bold" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>Insp. Rajan Sharma</p>
                <p className="text-xs" style={{ color: '#64748b' }}>LMO-2024-0847 · Zone 3, New Delhi</p>
                <p className="text-xs" style={{ color: '#94a3b8' }}>Signed: 19 Oct 2024, 09:47 AM</p>
              </div>
            </div>
            <div className="mt-3 pt-3 flex items-center gap-2" style={{ borderTop: '1px solid #e2e8f0' }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="2" y="4" width="10" height="7" rx="1.5" stroke="#0f5f6e" strokeWidth="1.2" />
                <path d="M5 4V3a2 2 0 014 0v1" stroke="#0f5f6e" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              <p className="text-xs" style={{ color: '#64748b' }}>Secured by NIC e-Sign Infrastructure · Certificate valid</p>
            </div>
          </div>

          <div className="h-2" />
        </div>

        {/* Action strip */}
        <div className="px-5 py-4 flex flex-col gap-2.5 flex-shrink-0" style={{ borderTop: '1px solid #e2e8f0', background: '#fff' }}>
          {/* Share row */}
          <div className="flex gap-2">
            <button
              onClick={handleShare}
              className="flex-1 rounded-xl flex items-center justify-center gap-2 font-bold text-sm"
              style={{
                height: 48,
                background: shareState === 'done' ? '#dcfce7' : 'linear-gradient(135deg,#0f5f6e,#1a7f92)',
                color: shareState === 'done' ? '#16a34a' : '#fff',
                fontFamily: 'Outfit',
                boxShadow: shareState !== 'done' ? '0 4px 16px rgba(15,95,110,0.25)' : 'none',
                transition: 'all 0.3s',
              }}
            >
              {shareState === 'idle' && (
                <><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="10" cy="4" r="2" stroke="#fff" strokeWidth="1.2"/><circle cx="4" cy="7" r="2" stroke="#fff" strokeWidth="1.2"/><circle cx="10" cy="10" r="2" stroke="#fff" strokeWidth="1.2"/><path d="M6 6l2.5-1.5M6 8.5l2.5 1.5" stroke="#fff" strokeWidth="1.2" strokeLinecap="round"/></svg>Share via NIC Portal</>
              )}
              {shareState === 'sharing' && (
                <><svg className="animate-spin" width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5" stroke="rgba(255,255,255,0.3)" strokeWidth="2"/><path d="M7 2a5 5 0 015 5" stroke="#fff" strokeWidth="2" strokeLinecap="round"/></svg>Uploading…</>
              )}
              {shareState === 'done' && (
                <><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="6" fill="#16a34a"/><path d="M4 7l2 2 4-4" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>Uploaded to Portal</>
              )}
            </button>

            <button
              onClick={handleCopy}
              className="w-12 rounded-xl flex items-center justify-center"
              style={{ background: '#f4f6f8', border: '1.5px solid #e2e8f0', transition: 'all 0.2s' }}
            >
              {copied ? (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8l3 3 7-7" stroke="#16a34a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="5" y="5" width="8" height="8" rx="1.5" stroke="#0f5f6e" strokeWidth="1.3"/><path d="M3 11V3h8" stroke="#0f5f6e" strokeWidth="1.3" strokeLinecap="round"/></svg>
              )}
            </button>
          </div>

          {/* Download PDF */}
          <button
            className="w-full rounded-xl flex items-center justify-center gap-2 font-bold text-sm"
            style={{ height: 44, background: '#fff', border: '1.5px solid #e2e8f0', color: '#0a3d47', fontFamily: 'Outfit' }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 12h10M7 2v8M7 10l-2.5-2.5M7 10l2.5-2.5" stroke="#64748b" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Download PDF Copy
          </button>
        </div>
      </div>
    </div>
  )
}
