import { useState } from 'react'

interface Props {
  onClose: () => void
  onSubmit: () => void
}

const FIELDS = [
  { id: 'barcode', label: 'Barcode / EAN', placeholder: '8901030890154', type: 'text' },
  { id: 'product', label: 'Product Name', placeholder: 'e.g. Amul Gold Full Cream Milk', type: 'text' },
  { id: 'mrp', label: 'Declared MRP (₹)', placeholder: '149.00', type: 'number' },
  { id: 'weight', label: 'Net Weight / Qty', placeholder: '500 g', type: 'text' },
  { id: 'mfg', label: 'Date of Manufacture', placeholder: 'MM/YYYY', type: 'text' },
  { id: 'expiry', label: 'Expiry / Best Before', placeholder: 'MM/YYYY', type: 'text' },
]

export default function ManualEntryModal({ onClose, onSubmit }: Props) {
  const [values, setValues] = useState<Record<string, string>>({})
  const filled = Object.values(values).filter(Boolean).length

  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: 'rgba(10,29,47,0.6)', zIndex: 50 }}>
      {/* Drag handle area */}
      <div className="flex-1" onClick={onClose} />

      {/* Sheet */}
      <div
        className="rounded-t-3xl flex flex-col overflow-hidden"
        style={{ background: '#f4f6f8', maxHeight: '82%' }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: '#e2e8f0' }} />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid #e2e8f0' }}>
          <div>
            <h3 className="font-bold text-base" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>Manual Entry</h3>
            <p className="text-xs" style={{ color: '#94a3b8' }}>Enter label data for verification</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ background: '#e2e8f0' }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M3 3l8 8M11 3l-8 8" stroke="#64748b" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        {/* Progress */}
        <div className="px-5 pt-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium" style={{ color: '#64748b' }}>{filled} of {FIELDS.length} fields filled</span>
            <span className="text-xs font-bold" style={{ color: '#0f5f6e' }}>{Math.round((filled / FIELDS.length) * 100)}%</span>
          </div>
          <div className="h-1.5 rounded-full" style={{ background: '#e2e8f0' }}>
            <div
              className="h-full rounded-full"
              style={{
                width: `${(filled / FIELDS.length) * 100}%`,
                background: 'linear-gradient(90deg,#0f5f6e,#1a7f92)',
                transition: 'width 0.3s',
              }}
            />
          </div>
        </div>

        {/* Fields */}
        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3">
          {FIELDS.map(field => (
            <div key={field.id} className="flex flex-col gap-1">
              <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#64748b' }}>
                {field.label}
              </label>
              <div
                className="flex items-center px-4 rounded-xl"
                style={{
                  background: '#fff',
                  border: `1.5px solid ${values[field.id] ? '#0f5f6e' : '#e2e8f0'}`,
                  height: 48,
                  transition: 'border-color 0.2s',
                }}
              >
                <input
                  type={field.type}
                  placeholder={field.placeholder}
                  value={values[field.id] || ''}
                  onChange={e => setValues(v => ({ ...v, [field.id]: e.target.value }))}
                  className="flex-1 bg-transparent text-sm outline-none"
                  style={{ color: '#1a1a2e', fontFamily: 'Inter' }}
                />
                {values[field.id] && (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="7" fill="#dcfce7"/>
                    <path d="M5 8l2 2 4-4" stroke="#16a34a" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </div>
            </div>
          ))}

          {/* Category picker */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#64748b' }}>
              Product Category
            </label>
            <div className="flex flex-wrap gap-2">
              {['FMCG', 'Pharma', 'Agri', 'Electronics', 'Textile'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setValues(v => ({ ...v, category: cat }))}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold"
                  style={{
                    background: values.category === cat ? '#0f5f6e' : '#fff',
                    color: values.category === cat ? '#fff' : '#64748b',
                    border: `1.5px solid ${values.category === cat ? '#0f5f6e' : '#e2e8f0'}`,
                    transition: 'all 0.15s',
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="h-2" />
        </div>

        {/* Submit */}
        <div className="px-5 pb-8 pt-3" style={{ borderTop: '1px solid #e2e8f0', background: '#fff' }}>
          <button
            onClick={onSubmit}
            disabled={filled < 2}
            className="w-full rounded-xl font-bold text-sm flex items-center justify-center gap-2"
            style={{
              height: 52,
              background: filled >= 2 ? 'linear-gradient(135deg,#0f5f6e,#1a7f92)' : '#e2e8f0',
              color: filled >= 2 ? '#fff' : '#94a3b8',
              fontFamily: 'Outfit',
              fontSize: 15,
              boxShadow: filled >= 2 ? '0 4px 16px rgba(15,95,110,0.3)' : 'none',
              transition: 'all 0.2s',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 8h10M9 4l4 4-4 4" stroke={filled >= 2 ? '#fff' : '#94a3b8'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Verify This Entry
          </button>
        </div>
      </div>
    </div>
  )
}
