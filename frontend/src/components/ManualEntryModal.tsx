"use client";

import { useEffect, useState } from "react";
import { api, type CategoryOut, type InspectionResultsOut } from "@/lib/api";
import { Banner, BottomSheet, Button, Field, Input } from "@/components/ds";
import { triggerHaptic } from "@/utils/haptics";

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

const LABEL_KEYS = [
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

  const filled = LABEL_KEYS.filter((k) => Boolean(values[k]?.trim())).length;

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
      triggerHaptic("success");
      onCreated(res);
    } catch (err) {
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : "Failed to submit manual entry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <BottomSheet
      title="Manual Entry"
      subtitle="Evaluated directly via LMPC rule engine"
      onClose={onClose}
      footer={
        <Button fullWidth size="lg" loading={submitting} disabled={filled < 2} onClick={handleSubmit}>
          {submitting ? "Evaluating…" : "Verify This Entry"}
        </Button>
      }
    >
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="t-caption tabular-nums" style={{ color: "var(--iris-ink-muted)" }}>
            {filled} of {LABEL_KEYS.length} label fields filled
          </span>
          <span className="t-caption font-semibold font-mono tabular-nums" style={{ color: "var(--iris-brand)" }}>
            {Math.round((filled / LABEL_KEYS.length) * 100)}%
          </span>
        </div>
        <div className="h-1.5 rounded-[var(--radius-pill)] overflow-hidden" style={{ background: "var(--iris-track)" }}>
          <div
            className="h-full rounded-[var(--radius-pill)]"
            style={{
              width: `${(filled / LABEL_KEYS.length) * 100}%`,
              background: "var(--iris-brand)",
              transition: "width var(--dur-base) var(--ease-standard)",
            }}
          />
        </div>
      </div>

      {error && (
        <Banner tone="fail" onDismiss={() => setError(null)}>
          {error}
        </Banner>
      )}

      {FIELDS.map((field) => (
        <Field key={field.id} label={field.label}>
          <Input
            type={field.type}
            placeholder={field.placeholder}
            value={values[field.id] || ""}
            onChange={(e) => setValues((v) => ({ ...v, [field.id]: e.target.value }))}
            trailing={
              values[field.id]?.trim() ? (
                <span
                  className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-bold"
                  style={{ background: "var(--iris-pass-soft)", color: "var(--iris-pass-fg)" }}
                  aria-hidden="true"
                >
                  ✓
                </span>
              ) : undefined
            }
          />
        </Field>
      ))}

      <Field label="PDP Area (cm²)" hint="Optional">
        <Input
          type="number"
          step="0.1"
          placeholder="e.g. 120"
          value={pdpArea}
          onChange={(e) => setPdpArea(e.target.value)}
        />
      </Field>

      {categories.length > 0 && (
        <Field label="Product Category" hint="Auto-detected if blank">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = categoryId === cat.id;
              return (
                <button
                  type="button"
                  key={cat.id}
                  aria-pressed={active}
                  onClick={() => {
                    triggerHaptic("light");
                    setCategoryId((prev) => (prev === cat.id ? "" : cat.id));
                  }}
                  className="min-h-[34px] px-3 py-1 rounded-[var(--radius-pill)] t-caption font-medium cursor-pointer iris-press"
                  style={{
                    background: active ? "var(--iris-accent)" : "var(--iris-surface-input)",
                    color: active ? "var(--iris-accent-fg)" : "var(--iris-ink-body)",
                    border: `1px solid ${active ? "var(--iris-accent)" : "var(--iris-border)"}`,
                  }}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </Field>
      )}
    </BottomSheet>
  );
}
