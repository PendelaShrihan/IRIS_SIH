import { useCallback, useEffect, useState } from "react";
import { api, type RuleOut, type RuleVersionDetailOut, type RuleVersionOut } from "@/lib/api";
import type { AdminTab } from "@/types/navigation";
import AdminNav from "@/components/AdminNav";
import StatusBar from "@/components/StatusBar";

interface Props {
  token: string;
  onNav: (tab: AdminTab) => void;
  activeTab: AdminTab;
}

const SEV_CFG: Record<string, { bg: string; color: string }> = {
  CRITICAL: { bg: "rgba(248,113,113,0.15)", color: "#f87171" },
  MAJOR: { bg: "rgba(245,158,11,0.15)", color: "#f59e0b" },
  MINOR: { bg: "rgba(100,116,139,0.2)", color: "#94a3b8" },
};

const SAMPLE_YAML = `rule_set:
  code: LMPC_PACKAGED_COMMODITIES_2011
  name: Legal Metrology (Packaged Commodities) Rules, 2011
  categories:
    - FOOD_BEVERAGE_PACKAGED
    - COSMETICS
    - ELECTRONICS
    - GENERAL_PREPACKAGED
version: "2.1.0"
effective_from: "2026-01-01"
effective_to: null
rules:
  - rule_code: LMPC_MRP_PRESENCE
    field_name: mrp
    primitive: PRESENCE
    severity: CRITICAL
    description: Maximum Retail Price must be declared.
    constraint:
      required: true
`;

export default function AdminRulesScreen({ token, onNav, activeTab }: Props) {
  const [versions, setVersions] = useState<RuleVersionOut[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [detail, setDetail] = useState<RuleVersionDetailOut | null>(null);
  const [search, setSearch] = useState("");
  const [sevFilter, setSevFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPublish, setShowPublish] = useState(false);

  const loadVersions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.listRules(token);
      setVersions(list);
      if (list.length > 0) {
        setSelectedVersionId((prev) => prev || list[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load rule versions.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadVersions();
  }, [loadVersions]);

  useEffect(() => {
    if (!selectedVersionId) return;
    api
      .getRuleDetail(token, selectedVersionId)
      .then(setDetail)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load rule details."));
  }, [token, selectedVersionId]);

  async function handleToggleVersion(rvId: string) {
    setError(null);
    try {
      const updated = await api.toggleRuleVersion(token, rvId);
      setVersions((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
      if (detail?.id === updated.id) {
        setDetail({ ...detail, is_active: updated.is_active });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to toggle rule version.");
    }
  }

  const rules: RuleOut[] = (detail?.rules || []).filter((r) => {
    const matchSev = sevFilter === "all" || r.severity === sevFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      r.rule_code.toLowerCase().includes(q) ||
      r.field_name.toLowerCase().includes(q) ||
      (r.description || "").toLowerCase().includes(q);
    return matchSev && matchQ;
  });

  return (
    <div className="flex flex-col h-full relative" style={{ background: "#0d1b26" }}>
      <StatusBar dark />

      {/* Header */}
      <div className="px-5 pt-2 pb-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold text-white" style={{ fontFamily: "Outfit" }}>
              LMPC Rules
            </h2>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
              {versions.length} version(s) · {detail?.rules.length ?? 0} compiled rules
            </p>
          </div>
          <button
            onClick={() => setShowPublish(true)}
            className="px-3 py-2 rounded-xl font-bold text-xs cursor-pointer iris-press font-display"
            style={{ background: "linear-gradient(135deg,#7c3aed,#a78bfa)", color: "#fff", boxShadow: "0 6px 14px -6px rgba(124,58,237,0.55)" }}
          >
            + Publish YAML
          </button>
        </div>

        {/* Version selector */}
        {versions.length > 0 && (
          <div className="flex items-center gap-2 mb-3">
            <select
              value={selectedVersionId || ""}
              onChange={(e) => setSelectedVersionId(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl text-xs outline-none text-white"
              style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id} style={{ background: "#0d1b26", color: "#fff" }}>
                  {v.rule_set_code} v{v.version} ({v.is_active ? "Active" : "Disabled"}) · {v.rule_count} rules
                </option>
              ))}
            </select>
            {detail && (
              <button
                onClick={() => handleToggleVersion(detail.id)}
                className="px-3 py-2 rounded-xl text-xs font-bold cursor-pointer iris-press"
                style={{
                  background: detail.is_active ? "rgba(52,211,153,0.15)" : "rgba(248,113,113,0.15)",
                  color: detail.is_active ? "#34d399" : "#f87171",
                }}
              >
                {detail.is_active ? "Active" : "Disabled"}
              </button>
            )}
          </div>
        )}

        {/* Search */}
        <div
          className="flex items-center gap-2 px-3 rounded-xl mb-2.5"
          style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)", height: 38 }}
        >
          <input
            type="text"
            placeholder="Search rule code, field, or description…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 text-xs bg-transparent outline-none text-white placeholder:text-slate-500"
          />
        </div>

        {/* Severity chips */}
        <div className="flex gap-2">
          {["all", "CRITICAL", "MAJOR", "MINOR"].map((s) => (
            <button
              key={s}
              onClick={() => setSevFilter(s)}
              className="px-3 py-1 rounded-full text-xs font-semibold cursor-pointer iris-press"
              style={{
                background: sevFilter === s ? "#a78bfa" : "rgba(255,255,255,0.07)",
                color: sevFilter === s ? "#0d1b26" : "rgba(255,255,255,0.55)",
              }}
            >
              {s === "all" ? "All" : s}
            </button>
          ))}
        </div>
      </div>

      {/* Rules list */}
      <div className="flex-1 overflow-y-auto px-5 py-3 flex flex-col gap-3">
        {error && (
          <div className="rounded-xl px-3.5 py-2 text-xs anim-pop" style={{ background: "rgba(248,113,113,0.15)", color: "#f87171" }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-2xl p-4 iris-card-dark h-28 iris-skeleton-dark" />
            ))}
          </div>
        ) : rules.length === 0 ? (
          <div className="py-12 text-center text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
            No rules match filter.
          </div>
        ) : (
          rules.map((rule, idx) => {
            const sevCfg = SEV_CFG[rule.severity] || SEV_CFG.MINOR;
            return (
              <div
                key={rule.id}
                className="rounded-2xl p-4 iris-card-dark anim-fade-up"
                style={{ animationDelay: `${Math.min(idx, 8) * 35}ms` }}
              >
                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                  <span className="text-xs font-bold font-mono" style={{ color: "#4dd9f0" }}>
                    {rule.rule_code}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: sevCfg.bg, color: sevCfg.color }}>
                    {rule.severity}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-full text-xs font-semibold"
                    style={{ background: "rgba(167,139,250,0.18)", color: "#a78bfa" }}
                  >
                    {rule.primitive}
                  </span>
                </div>
                <p className="text-xs font-semibold text-white mb-1">Field: {rule.field_name}</p>
                {rule.description && (
                  <p className="text-xs leading-relaxed mb-2" style={{ color: "rgba(255,255,255,0.5)" }}>
                    {rule.description}
                  </p>
                )}
                <div className="flex items-center justify-between pt-2 text-xs" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                  <span className="font-mono truncate" style={{ color: "rgba(255,255,255,0.35)" }}>
                    {JSON.stringify(rule.constraint_json)}
                  </span>
                  {rule.violations_30d > 0 && (
                    <span className="flex-shrink-0 ml-2 font-semibold" style={{ color: "#f87171" }}>
                      {rule.violations_30d} fail/30d
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <AdminNav active={activeTab} onNav={onNav} />

      {showPublish && (
        <PublishYamlModal
          token={token}
          initialYaml={detail?.yaml_source || SAMPLE_YAML}
          onClose={() => setShowPublish(false)}
          onPublished={(rv) => {
            setVersions((prev) => [rv, ...prev]);
            setSelectedVersionId(rv.id);
            setShowPublish(false);
          }}
        />
      )}
    </div>
  );
}

function PublishYamlModal({
  token,
  initialYaml,
  onClose,
  onPublished,
}: {
  token: string;
  initialYaml: string;
  onClose: () => void;
  onPublished: (rv: RuleVersionOut) => void;
}) {
  const [yamlText, setYamlText] = useState(initialYaml);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!yamlText.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      const created = await api.compileYamlRule(token, yamlText);
      onPublished(created);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "YAML compilation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="absolute inset-0 flex flex-col z-50" style={{ background: "rgba(0,0,0,0.75)" }}>
      <div className="flex-1" onClick={onClose} />
      <form
        onSubmit={submit}
        className="rounded-t-3xl flex flex-col"
        style={{ background: "#0d1b26", border: "1px solid rgba(255,255,255,0.1)", maxHeight: "90%" }}
      >
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          <div>
            <h3 className="font-bold text-white" style={{ fontFamily: "Outfit" }}>
              Compile & Publish Rule Version
            </h3>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
              Bump version number before publishing
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-xs text-white opacity-60 cursor-pointer">
            Close
          </button>
        </div>

        <div className="p-5 flex flex-col gap-3 overflow-y-auto">
          {err && (
            <div className="rounded-xl px-3 py-2 text-xs" style={{ background: "rgba(248,113,113,0.15)", color: "#f87171" }}>
              {err}
            </div>
          )}
          <textarea
            rows={14}
            value={yamlText}
            onChange={(e) => setYamlText(e.target.value)}
            className="w-full p-3 rounded-xl text-xs font-mono outline-none text-white"
            style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)" }}
          />
        </div>

        <div className="px-5 pb-6 pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          <button
            type="submit"
            disabled={busy || !yamlText.trim()}
            className="w-full rounded-xl py-3.5 font-bold text-sm text-white cursor-pointer"
            style={{ background: "linear-gradient(135deg,#7c3aed,#a78bfa)", fontFamily: "Outfit" }}
          >
            {busy ? "Compiling…" : "Compile & Publish YAML"}
          </button>
        </div>
      </form>
    </div>
  );
}
