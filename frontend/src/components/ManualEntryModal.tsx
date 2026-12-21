import { useEffect, useState } from "react";
import { api, type CategoryOut, type InspectionResultsOut } from "@/lib/api";

interface Props {
  token: string;
  onClose: () => void;
  onCreated: (res: InspectionResultsOut) => void;
}

const FIELDS = [
  { id: "barcode", label: "Barcode / EAN", placeholder: "8901030895528", type: "text" },
  { id: "product_name", label: "Product Name", placeholder: "e.g. Herbal Care Shampoo 500ml", type: "text" },
  { id: "mrp", label: "Declared MRP (₹)", placeholder: "299.00", type: "text" },
  { id: "net_quantity", label: "Net Weight / Qty", placeholder: "500 ml or 500 g", type: "text" },
  { id: "manufacture_date", label: "Date of Manufacture", placeholder: "MM/YYYY (e.g. 06/2025)", type: "text" },
  { id: "expiry_date", label: "Expiry / Best Before", placeholder: "MM/YYYY (optional)", type: "text" },
  { id: "manufacturer", label: "Manufacturer / Packer", placeholder: "Name & address with PIN", type: "text" },
  { id: "consumer_care", label: "Customer Care", placeholder: "1800-XXX-XXXX", type: "text" },
  { id: "country_of_origin", label: "Country of Origin", placeholder: "India", type: "text" },
  { id: "location", label: "Inspection Site / Location", placeholder: "Connaught Place, New Delhi", type: "text" },
] as const;

export default function ManualEntryModal({ token, onClose, onCreated }: Props) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [categoryId, setCategoryId] = useState<string>("");
  const [pdpArea, setPdpArea] = useState<string>("");
  const [categories, setCategories] = useState<CategoryOut[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listCategories(token)
      .then(setCategories)
      .catch(() => {
        /* ignore optional preload */
      });
  }, [token]);

  const labelKeys = [
    "barcode",
    "product_name",
    "mrp",
    "net_quantity",
    "manufacture_date",
    "expiry_date",
    "manufacturer",
    "consumer_care",
    "country_of_origin",
  ];
  const filled = labelKeys.filter((k) => Boolean(values[k]?.trim())).length;

  async function handleSubmit() {
    if (filled < 2 || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const parsedPdp = pdpArea.trim() ? Number(pdpArea) : undefined;
      const res = await api.createManualInspection(token, {
        barcode: values.barcode?.trim() || undefined,
        product_name: values.product_name?.trim() || undefined,
        mrp: values.mrp?.trim() || undefined,
        net_quantity: values.net_quantity?.trim() || undefined,
        manufacture_date: values.manufacture_date?.trim() || undefined,
        expiry_date: values.expiry_date?.trim() || undefined,
        manufacturer: values.manufacturer?.trim() || undefined,
        consumer_care: values.consumer_care?.trim() || undefined,
        country_of_origin: values.country_of_origin?.trim() || undefined,
        location: values.location?.trim() || undefined,
        category_id: categoryId || undefined,
        pdp_area_cm2: parsedPdp && !Number.isNaN(parsedPdp) ? parsedPdp : undefined,
      });
      onCreated(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit manual entry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="absolute inset-0 flex flex-col iris-backdrop" style={{ zIndex: 50 }}>
      <div className="flex-1" onClick={onClose} />

      <div className="rounded-t-[28px] flex flex-col overflow-hidden anim-sheet-up" style={{ background: "var(--iris-bg)", maxHeight: "88%", boxShadow: "0 -16px 40px rgba(8,22,34,0.28)" }}>
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: "var(--iris-border-strong)" }} />
        </div>

        <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: "1px solid var(--iris-border)" }}>
          <div>
            <h3 className="font-bold text-base" style={{ color: "var(--iris-ink-strong)", fontFamily: "Outfit" }}>
              Manual Entry
            </h3>
            <p className="text-xs" style={{ color: "var(--iris-ink-subtle)" }}>
              Evaluated directly via LMPC rule engine
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
            style={{ background: "var(--iris-surface-chip)" }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M3 3l8 8M11 3l-8 8" stroke="var(--iris-ink-muted)" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="px-5 pt-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium" style={{ color: "var(--iris-ink-muted)" }}>
              {filled} of {labelKeys.length} label fields filled
            </span>
            <span className="text-xs font-bold" style={{ color: "var(--iris-accent)" }}>
              {Math.round((filled / labelKeys.length) * 100)}%
            </span>
          </div>
          <div className="h-1.5 rounded-full" style={{ background: "var(--iris-surface-chip)" }}>
            <div
              className="h-full rounded-full"
              style={{
                width: `${(filled / labelKeys.length) * 100}%`,
                background: "linear-gradient(90deg,#0f5f6e,#1a7f92)",
                transition: "width 0.3s",
              }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3">
          {error && (
            <div
              className="rounded-xl px-3.5 py-2.5 text-xs font-medium"
              style={{ background: "#fee2e2", color: "#dc2626", border: "1px solid #fca5a5" }}
            >
              {error}
            </div>
          )}

          {FIELDS.map((field) => (
            <div key={field.id} className="flex flex-col gap-1">
              <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--iris-ink-muted)" }}>
                {field.label}
              </label>
              <div
                className="flex items-center px-3.5 rounded-xl iris-input-shell"
                style={{
                  background: "var(--iris-surface)",
                  border: `1.5px solid ${values[field.id] ? "#0f5f6e" : "var(--iris-border)"}`,
                  height: 44,
                }}
              >
                <input
                  type={field.type}
                  placeholder={field.placeholder}
                  value={values[field.id] || ""}
                  onChange={(e) => setValues((v) => ({ ...v, [field.id]: e.target.value }))}
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
                  style={{ color: "var(--iris-ink)" }}
                />
                {values[field.id]?.trim() && (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="7" fill="#dcfce7" />
                    <path d="M5 8l2 2 4-4" stroke="#16a34a" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
            </div>
          ))}

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--iris-ink-muted)" }}>
              PDP Area (cm²) (Optional)
            </label>
            <div
              className="flex items-center px-4 rounded-xl iris-input-shell"
              style={{ background: "var(--iris-surface)", border: "1.5px solid var(--iris-border)", height: 44 }}
            >
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 120"
                value={pdpArea}
                onChange={(e) => setPdpArea(e.target.value)}
                className="flex-1 bg-transparent text-sm outline-none"
                style={{ color: "var(--iris-ink)", fontFamily: "Inter" }}
              />
            </div>
          </div>

          {/* Category picker from backend */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--iris-ink-muted)" }}>
              Product Category (Optional — auto-detected if blank)
            </label>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setCategoryId((prev) => (prev === cat.id ? "" : cat.id))}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer iris-press"
                  style={{
                    background: categoryId === cat.id ? "#0f5f6e" : "var(--iris-surface)",
                    color: categoryId === cat.id ? "#fff" : "var(--iris-ink-body)",
                    border: `1.5px solid ${categoryId === cat.id ? "#0f5f6e" : "var(--iris-border-strong)"}`,
                  }}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="h-2" />
        </div>

        <div className="px-5 pb-6 pt-3 iris-header" style={{ borderTop: "1px solid var(--iris-border)", borderBottom: "none" }}>
          <button
            onClick={handleSubmit}
            disabled={filled < 2 || submitting}
            className="w-full rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer iris-press font-display"
            style={{
              height: 46,
              background: filled >= 2 ? "linear-gradient(135deg,#0f5f6e,#1a7f92)" : "var(--iris-surface-chip)",
              color: filled >= 2 ? "#fff" : "var(--iris-ink-subtle)",
              boxShadow: filled >= 2 ? "0 8px 18px -6px rgba(15,95,110,0.45)" : "none",
            }}
          >
            {submitting ? "Evaluating…" : "Verify This Entry"}
          </button>
        </div>
      </div>
    </div>
  );
}
