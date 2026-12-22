"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type RuleOut, type RuleVersionDetailOut, type RuleVersionOut } from "@/lib/api";
import { getCached, setCached } from "@/lib/cache";
import { triggerHaptic } from "@/utils/haptics";
import type { AdminTab } from "@/types/navigation";
import {
  AppHeader,
  Badge,
  Banner,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  FilterChips,
  SearchBar,
  Select,
  SkeletonListCard,
  TextArea,
  type SemanticTone,
} from "@/components/ds";
import AdminNav from "@/components/AdminNav";
import StatusBar from "@/components/StatusBar";

interface Props {
  token: string;
  onNav: (tab: AdminTab) => void;
  activeTab: AdminTab;
}

const SEV_TONE: Record<string, SemanticTone> = {
  CRITICAL: "fail",
  MAJOR: "warn",
  MINOR: "neutral",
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
  const cachedVersions = getCached<RuleVersionOut[]>("admin:rules") || [];
  const initialVersionId = cachedVersions[0]?.id || null;

  const [versions, setVersions] = useState<RuleVersionOut[]>(cachedVersions);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(initialVersionId);
  const [detail, setDetail] = useState<RuleVersionDetailOut | null>(
    () => (initialVersionId ? getCached<RuleVersionDetailOut>(`admin:ruleDetail:${initialVersionId}`) || null : null)
  );
  const [search, setSearch] = useState("");
  const [sevFilter, setSevFilter] = useState<string>("all");
  const [loading, setLoading] = useState(() => cachedVersions.length === 0);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPublish, setShowPublish] = useState(false);

  const loadVersions = useCallback(async () => {
    if (versions.length === 0) setLoading(true);
    else setSyncing(true);
    setError(null);
    try {
      const list = await api.listRules(token);
      setVersions(list);
      setCached("admin:rules", list);
      if (list.length > 0) {
        setSelectedVersionId((prev) => prev || list[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load rule versions.");
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, [token, versions.length]);

  useEffect(() => {
    loadVersions();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!selectedVersionId) return;
    const cachedDetail = getCached<RuleVersionDetailOut>(`admin:ruleDetail:${selectedVersionId}`);
    if (cachedDetail) setDetail(cachedDetail);
    setSyncing(true);
    api
      .getRuleDetail(token, selectedVersionId)
      .then((d) => {
        setDetail(d);
        setCached(`admin:ruleDetail:${selectedVersionId}`, d);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load rule details."))
      .finally(() => setSyncing(false));
  }, [token, selectedVersionId]);

  async function handleToggleVersion(rvId: string) {
    const prevVersions = versions;
    const prevDetail = detail;
    const target = versions.find((v) => v.id === rvId);
    if (!target) return;
    const nextActive = !target.is_active;

    setError(null);
    setSyncing(true);
    triggerHaptic("light");

    const nextVersions = versions.map((v) => (v.id === rvId ? { ...v, is_active: nextActive } : v));
    setVersions(nextVersions);
    setCached("admin:rules", nextVersions);
    if (detail?.id === rvId) {
      const nextDetail = { ...detail, is_active: nextActive };
      setDetail(nextDetail);
      setCached(`admin:ruleDetail:${rvId}`, nextDetail);
    }

    try {
      const updated = await api.toggleRuleVersion(token, rvId);
      const synced = versions.map((v) => (v.id === updated.id ? updated : v));
      setVersions(synced);
      setCached("admin:rules", synced);
      if (detail?.id === updated.id) {
        const syncedDetail = { ...detail, is_active: updated.is_active };
        setDetail(syncedDetail);
        setCached(`admin:ruleDetail:${rvId}`, syncedDetail);
      }
    } catch (err) {
      setVersions(prevVersions);
      setCached("admin:rules", prevVersions);
      setDetail(prevDetail);
      if (prevDetail) setCached(`admin:ruleDetail:${rvId}`, prevDetail);
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : "Failed to toggle rule version. Reverted.");
    } finally {
      setSyncing(false);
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
    <div className="flex flex-col h-full w-full relative" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      <AppHeader
        title="LMPC Rules"
        subtitle={`${versions.length} version(s) · ${detail?.rules.length ?? 0} compiled rules`}
        syncing={syncing && !loading}
        rightSlot={
          <Button size="sm" onClick={() => setShowPublish(true)}>
            + Publish YAML
          </Button>
        }
        bottomSlot={
          <div className="flex flex-col gap-2.5">
            {versions.length > 0 && (
              <div className="flex items-center gap-2">
                <Select
                  value={selectedVersionId || ""}
                  onChange={(e) => setSelectedVersionId(e.target.value)}
                  aria-label="Select rule version"
                  className="flex-1"
                >
                  {versions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.rule_set_code} v{v.version} ({v.is_active ? "Active" : "Disabled"}) · {v.rule_count} rules
                    </option>
                  ))}
                </Select>
                {detail && (
                  <Button
                    variant={detail.is_active ? "success" : "danger"}
                    size="md"
                    onClick={() => handleToggleVersion(detail.id)}
                  >
                    {detail.is_active ? "Active" : "Disabled"}
                  </Button>
                )}
              </div>
            )}

            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search rule code, field, or description…"
              ariaLabel="Search LMPC rules"
            />

            <FilterChips
              value={sevFilter}
              onChange={setSevFilter}
              options={[
                { id: "all", label: "All" },
                { id: "CRITICAL", label: "CRITICAL" },
                { id: "MAJOR", label: "MAJOR" },
                { id: "MINOR", label: "MINOR" },
              ]}
            />
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 pt-3 pb-24 flex flex-col gap-3">
        {error && (
          <Banner tone="fail" onDismiss={() => setError(null)}>
            {error}
          </Banner>
        )}

        {loading ? (
          <SkeletonListCard count={3} />
        ) : rules.length === 0 ? (
          <EmptyState
            title="No rules match filter"
            description="Adjust the severity filter or search query, or publish a YAML ruleset."
          />
        ) : (
          rules.map((rule, idx) => (
            <Card
              key={rule.id}
              className="anim-fade-up"
              style={{ animationDelay: `${Math.min(idx, 8) * 30}ms` }}
            >
              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                <span className="t-caption font-bold font-mono" style={{ color: "var(--iris-brand)" }}>
                  {rule.rule_code}
                </span>
                <Badge tone={SEV_TONE[rule.severity] || "neutral"}>{rule.severity}</Badge>
                <Badge tone="info">{rule.primitive}</Badge>
              </div>
              <p className="t-caption font-semibold mb-1" style={{ color: "var(--iris-ink-strong)" }}>
                Field: {rule.field_name}
              </p>
              {rule.description && (
                <p className="t-caption leading-relaxed mb-2" style={{ color: "var(--iris-ink-muted)" }}>
                  {rule.description}
                </p>
              )}
              <div
                className="flex items-center justify-between pt-2 text-[11px]"
                style={{ borderTop: "1px solid var(--iris-divider)" }}
              >
                <span className="font-mono truncate" style={{ color: "var(--iris-ink-subtle)" }}>
                  {JSON.stringify(rule.constraint_json)}
                </span>
                {rule.violations_30d > 0 && (
                  <span className="flex-shrink-0 ml-2 font-semibold tabular-nums" style={{ color: "var(--iris-fail-fg)" }}>
                    {rule.violations_30d} fail/30d
                  </span>
                )}
              </div>
            </Card>
          ))
        )}
      </div>

      <AdminNav active={activeTab} onNav={onNav} />

      {showPublish && (
        <PublishYamlModal
          token={token}
          initialYaml={detail?.yaml_source || SAMPLE_YAML}
          onClose={() => setShowPublish(false)}
          onPublished={(rv) => {
            const next = [rv, ...versions];
            setVersions(next);
            setCached("admin:rules", next);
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
      triggerHaptic("success");
      onPublished(created);
    } catch (e2) {
      triggerHaptic("error");
      setErr(e2 instanceof Error ? e2.message : "YAML compilation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet
      title="Compile & Publish Rule Version"
      subtitle="Bump version number before publishing"
      maxHeight="90%"
      onClose={onClose}
      footer={
        <Button type="submit" form="publish-yaml-form" fullWidth size="lg" loading={busy} disabled={!yamlText.trim()}>
          Compile &amp; Publish YAML
        </Button>
      }
    >
      <form id="publish-yaml-form" onSubmit={submit} className="flex flex-col gap-3">
        {err && (
          <Banner tone="fail" onDismiss={() => setErr(null)}>
            {err}
          </Banner>
        )}
        <TextArea
          rows={14}
          value={yamlText}
          onChange={(e) => setYamlText(e.target.value)}
          className="font-mono text-xs"
          aria-label="Rule set YAML definition"
        />
      </form>
    </BottomSheet>
  );
}
