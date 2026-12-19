import { useState } from 'react'

interface Props {
  onLogout: () => void
}

type ConsumerTab = 'scan' | 'result' | 'faq'

const RESULT_FIELDS = [
  { label: 'Product Name',           value: 'Amul Gold Full Cream Milk',     ok: true },
  { label: 'MRP (Incl. all taxes)',  value: '₹ 149.00',                       ok: true },
  { label: 'Net Weight',             value: '500 g',                           ok: true },
  { label: 'Date of Manufacture',    value: 'Oct 2024',                        ok: true },
  { label: 'Best Before Date',       value: 'Not found on label',              ok: false },
  { label: 'FSSAI Licence',          value: '10019022003055',                  ok: true },
  { label: 'Manufacturer',           value: 'GCMMF, Anand, Gujarat',          ok: true },
  { label: 'Country of Origin',      value: 'India',                          ok: true },
]

const FAQS = [
  { q: 'What is MRP?', a: 'Maximum Retail Price (MRP) is the highest price a product can legally be sold at in India, inclusive of all taxes. No retailer can charge above MRP.' },
  { q: 'Why does the expiry date matter?', a: 'Missing or incorrect expiry dates are a violation of the FSS Act 2006. Consuming expired food products poses health risks. Always check before purchase.' },
  { q: 'What is an FSSAI number?', a: 'The Food Safety and Standards Authority of India (FSSAI) licence number certifies that a food manufacturer complies with food safety regulations. Verify it at fssai.gov.in.' },
  { q: 'What should I do if MRP is wrong?', a: 'File a consumer complaint with the National Consumer Helpline at 1800-11-4000 or visit consumerhelpline.gov.in. You may also approach the State Legal Metrology office.' },
  { q: 'Can I report a violation?', a: 'Yes. Use the "Report" button after scanning, or call 1800-11-4000. Your report goes directly to the Legal Metrology officer in your district.' },
]

export default function ConsumerScreen({ onLogout }: Props) {
  const [tab, setTab] = useState<ConsumerTab>('scan')
  const [scanning, setScanning] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(null)

  function handleScan() {
    setScanning(true)
    setTimeout(() => { setScanning(false); setTab('result') }, 1800)
  }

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
      <div className="px-5 pt-2 pb-4" style={{ borderBottom: '1px solid #e2e8f0' }}>
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <div className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: '#dcfce7', color: '#15803d' }}>Consumer</div>
            </div>
            <h2 className="text-lg font-bold" style={{ color: '#0a3d47', fontFamily: 'Outfit' }}>Check Your Product</h2>
            <p className="text-xs" style={{ color: '#64748b' }}>Verify any packaged item before buying</p>
          </div>
          <button onClick={onLogout} className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#f4f6f8', border: '1.5px solid #e2e8f0' }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M6 14H3a1 1 0 01-1-1V3a1 1 0 011-1h3" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round"/>
              <path d="M10 11l4-3.5L10 4M14 7.5H6" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>

        {/* Tab bar */}
        <div className="flex gap-1 mt-3 p-1 rounded-xl" style={{ background: '#e2e8f0' }}>
          {(['scan', 'result', 'faq'] as ConsumerTab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="flex-1 py-2 rounded-lg text-xs font-bold"
              style={{
                background: tab === t ? '#fff' : 'transparent',
                color: tab === t ? '#0a3d47' : '#94a3b8',
                boxShadow: tab === t ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 0.15s',
              }}
            >
              {t === 'scan' ? '📷 Scanner' : t === 'result' ? '📋 Last Result' : '❓ Know Your Rights'}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">

        {/* ── Scanner tab ── */}
        {tab === 'scan' && (
          <div className="flex flex-col h-full px-5 py-4 gap-4">
            {/* Info strip */}
            <div className="rounded-2xl p-3.5 flex items-start gap-3" style={{ background: '#e0f2f7', border: '1px solid #a5d8e6' }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="flex-shrink-0 mt-0.5">
                <circle cx="9" cy="9" r="7" stroke="#0f5f6e" strokeWidth="1.3"/>
                <path d="M9 8v5" stroke="#0f5f6e" strokeWidth="1.3" strokeLinecap="round"/>
                <circle cx="9" cy="6" r="0.7" fill="#0f5f6e"/>
              </svg>
              <p className="text-xs leading-relaxed" style={{ color: '#0a3d47' }}>
                Point your camera at any <strong>barcode, QR code, or label</strong> on a packaged product to verify its legal compliance instantly.
              </p>
            </div>

            {/* Viewfinder */}
            <div
              className="relative rounded-3xl overflow-hidden flex items-center justify-center"
              style={{ background: '#0a1520', height: 280, boxShadow: '0 8px 32px rgba(15,95,110,0.2)' }}
            >
              {/* Grid */}
              <div className="absolute inset-0 opacity-10">
                {[1,2,3,4].map(i => <div key={i} className="absolute w-full h-px" style={{ background:'#fff', top:`${i*20}%` }}/>)}
                {[1,2,3].map(i => <div key={i} className="absolute h-full w-px" style={{ background:'#fff', left:`${i*25}%` }}/>)}
              </div>

              {/* Corners */}
              {[{ top:'18%',left:'12%' },{ top:'18%',right:'12%',flip:'Y' },{ bottom:'18%',left:'12%',flip:'X' },{ bottom:'18%',right:'12%',flip:'XY' }].map((pos,i) => (
                <div key={i} className="absolute w-7 h-7" style={{
                  ...pos,
                  borderTop:'2px solid #4dd9f0', borderLeft:'2px solid #4dd9f0',
                  transform: pos.flip === 'XY' ? 'rotate(180deg)' : pos.flip === 'Y' ? 'rotateY(180deg)' : pos.flip === 'X' ? 'rotateX(180deg)' : undefined,
                }}/>
              ))}

              {/* Scan line */}
              {scanning && (
                <div className="absolute left-0 right-0 h-0.5" style={{ background:'linear-gradient(90deg,transparent,#4dd9f0,#00d4ff,#4dd9f0,transparent)', animation:'scanLine 1.5s ease-in-out infinite', top:'30%', boxShadow:'0 0 10px #4dd9f0' }}/>
              )}

              <div className="flex flex-col items-center gap-3">
                <div className="w-20 h-20 rounded-2xl border-2 flex items-center justify-center" style={{ borderColor: scanning ? '#00d4ff' : 'rgba(77,217,240,0.5)', background:'rgba(77,217,240,0.06)' }}>
                  <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                    <rect x="3" y="3" width="10" height="10" rx="1.5" stroke="rgba(255,255,255,0.8)" strokeWidth="1.3"/>
                    <rect x="23" y="3" width="10" height="10" rx="1.5" stroke="rgba(255,255,255,0.8)" strokeWidth="1.3"/>
                    <rect x="3" y="23" width="10" height="10" rx="1.5" stroke="rgba(255,255,255,0.8)" strokeWidth="1.3"/>
                    <rect x="6" y="6" width="4" height="4" rx="0.5" fill="rgba(255,255,255,0.8)"/>
                    <rect x="26" y="6" width="4" height="4" rx="0.5" fill="rgba(255,255,255,0.8)"/>
                    <rect x="6" y="26" width="4" height="4" rx="0.5" fill="rgba(255,255,255,0.8)"/>
                    <path d="M23 26h4m4 0h-4m0 0v-3m0 3v4" stroke="rgba(255,255,255,0.8)" strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                </div>
                <p className="text-xs" style={{ color:'rgba(255,255,255,0.45)' }}>
                  {scanning ? 'Reading label data…' : 'Tap button to scan'}
                </p>
              </div>

              <button
                onClick={handleScan}
                disabled={scanning}
                className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full font-bold text-sm px-6"
                style={{ height:42, background:'linear-gradient(135deg,#0f5f6e,#1a7f92)', color:'#fff', fontFamily:'Outfit', boxShadow:'0 4px 16px rgba(15,95,110,0.5)' }}
              >
                {scanning ? 'Scanning…' : 'Scan Product'}
              </button>
            </div>

            {/* Tips */}
            <div className="rounded-2xl p-4" style={{ background:'#fff', boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}>
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color:'#94a3b8' }}>Tips for best results</p>
              {[
                { tip:'Hold the product 15–20 cm from the camera', icon:'📏' },
                { tip:'Ensure good lighting — avoid direct glare', icon:'💡' },
                { tip:'Scan the barcode on the back or bottom', icon:'📦' },
              ].map(t => (
                <div key={t.tip} className="flex items-center gap-2.5 py-2">
                  <span className="text-base">{t.icon}</span>
                  <p className="text-xs" style={{ color:'#64748b' }}>{t.tip}</p>
                </div>
              ))}
            </div>

            <style>{`@keyframes scanLine { 0%{top:20%;opacity:0} 20%{opacity:1} 80%{opacity:1} 100%{top:75%;opacity:0} }`}</style>
          </div>
        )}

        {/* ── Result tab ── */}
        {tab === 'result' && (
          <div className="px-5 py-4 flex flex-col gap-4">
            {/* Status */}
            <div className="rounded-2xl p-4 flex items-center gap-3" style={{ background:'linear-gradient(135deg,#dc2626,#ef4444)', boxShadow:'0 6px 24px rgba(220,38,38,0.25)' }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background:'rgba(255,255,255,0.2)' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M12 3L3 19.5h18L12 3z" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round"/>
                  <path d="M12 10v5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round"/>
                  <circle cx="12" cy="17" r="1" fill="#fff"/>
                </svg>
              </div>
              <div>
                <p className="font-bold text-white text-base" style={{ fontFamily:'Outfit' }}>Issue Found</p>
                <p className="text-xs text-white opacity-80">1 labelling violation detected</p>
              </div>
            </div>

            {/* Product info */}
            <div className="rounded-2xl p-4 flex items-center gap-3" style={{ background:'#fff', boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}>
              <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0" style={{ background:'#e8edf2' }}>
                <img src="https://images.unsplash.com/photo-1621939514649-280e2ee25f60?w=128&h=128&fit=crop&auto=format" alt="Product" className="w-full h-full object-cover"/>
              </div>
              <div>
                <p className="font-bold text-sm" style={{ color:'#0a3d47', fontFamily:'Outfit' }}>Amul Gold Full Cream Milk</p>
                <p className="text-xs" style={{ color:'#64748b' }}>Barcode: 8901030890154</p>
                <p className="text-xs" style={{ color:'#94a3b8' }}>Scanned: 19 Oct 2024, 9:43 AM</p>
              </div>
            </div>

            {/* Fields */}
            <div className="rounded-2xl overflow-hidden" style={{ background:'#fff', boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}>
              <div className="px-4 py-3" style={{ background:'#f8fafc', borderBottom:'1px solid #e2e8f0' }}>
                <p className="text-xs font-bold uppercase tracking-widest" style={{ color:'#64748b' }}>What We Found</p>
              </div>
              {RESULT_FIELDS.map((f, i) => (
                <div key={f.label} className="flex items-center gap-3 px-4 py-3" style={{ borderBottom: i < RESULT_FIELDS.length-1 ? '1px solid #f1f5f9' : 'none' }}>
                  <div className="flex-shrink-0">
                    {f.ok
                      ? <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="8" fill="#dcfce7"/><path d="M5.5 9l2.5 2.5 4.5-5" stroke="#16a34a" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      : <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="8" fill="#fee2e2"/><path d="M6 6l6 6M12 6l-6 6" stroke="#dc2626" strokeWidth="1.4" strokeLinecap="round"/></svg>
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold" style={{ color:'#64748b' }}>{f.label}</p>
                    <p className="text-sm" style={{ color: f.ok ? '#0a3d47' : '#dc2626' }}>{f.value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* What to do */}
            <div className="rounded-2xl p-4" style={{ background:'#fff8f0', border:'1.5px solid #fed7aa' }}>
              <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color:'#c2410c' }}>What You Can Do</p>
              <p className="text-xs leading-relaxed" style={{ color:'#7c2d12' }}>
                The <strong>expiry date</strong> is missing from this product. You have the right to refuse purchase. You may also report this to the National Consumer Helpline at <strong>1800-11-4000</strong> (free call, Mon–Sat 9AM–6PM).
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button onClick={() => setTab('scan')} className="flex-1 rounded-2xl py-3.5 font-bold text-sm" style={{ background:'linear-gradient(135deg,#0f5f6e,#1a7f92)', color:'#fff', fontFamily:'Outfit', boxShadow:'0 4px 16px rgba(15,95,110,0.25)' }}>
                Scan Another
              </button>
              <button className="flex-1 rounded-2xl py-3.5 font-bold text-sm" style={{ background:'#fff', color:'#dc2626', border:'1.5px solid #fca5a5', fontFamily:'Outfit' }}>
                Report Issue
              </button>
            </div>

            <div className="h-4" />
          </div>
        )}

        {/* ── FAQ tab ── */}
        {tab === 'faq' && (
          <div className="px-5 py-4 flex flex-col gap-3">
            <div className="rounded-2xl p-4" style={{ background:'linear-gradient(135deg,#0f5f6e,#1a7f92)', boxShadow:'0 4px 20px rgba(15,95,110,0.2)' }}>
              <p className="font-bold text-white text-sm mb-1" style={{ fontFamily:'Outfit' }}>Know Your Rights as a Consumer</p>
              <p className="text-xs text-white opacity-75 leading-relaxed">Under the Legal Metrology Act 2009, every packaged commodity must carry specific mandatory declarations. If any are missing, you have the right to refuse purchase and report the violation.</p>
            </div>

            {FAQS.map((faq, i) => (
              <button
                key={i}
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full text-left rounded-2xl overflow-hidden"
                style={{ background:'#fff', boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}
              >
                <div className="flex items-center justify-between px-4 py-3.5">
                  <p className="text-sm font-semibold flex-1 text-left pr-2" style={{ color:'#0a3d47', fontFamily:'Outfit' }}>{faq.q}</p>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ transform: openFaq === i ? 'rotate(180deg)' : 'none', transition:'transform 0.2s', flexShrink:0 }}>
                    <path d="M4 6l4 4 4-4" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                {openFaq === i && (
                  <div className="px-4 pb-4" style={{ borderTop:'1px solid #f1f5f9' }}>
                    <p className="text-xs leading-relaxed mt-2" style={{ color:'#64748b' }}>{faq.a}</p>
                  </div>
                )}
              </button>
            ))}

            {/* Helpline */}
            <div className="rounded-2xl p-4 flex items-center gap-3 mt-1" style={{ background:'#fff', border:'1.5px solid #0f5f6e', boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background:'#e0f2f7' }}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M3 3h3l1.5 4-2 1.5c1 2 2.5 3.5 4.5 4.5L11.5 11l4 1.5V16c-7 0-12-5-12-12z" stroke="#0f5f6e" strokeWidth="1.3" strokeLinejoin="round"/>
                </svg>
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color:'#0a3d47', fontFamily:'Outfit' }}>Consumer Helpline</p>
                <p className="text-xs font-bold" style={{ color:'#0f5f6e' }}>1800-11-4000</p>
                <p className="text-xs" style={{ color:'#94a3b8' }}>Free · Mon–Sat 9AM–6PM</p>
              </div>
            </div>

            <div className="h-4" />
          </div>
        )}
      </div>
    </div>
  )
}
