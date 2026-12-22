"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type BackendRole, type UserOut } from "@/lib/api";
import { getCached, setCached } from "@/lib/cache";
import { triggerHaptic } from "@/utils/haptics";
import { formatShortDate, getInitials, type AdminTab } from "@/types/navigation";
import {
  AppHeader,
  Badge,
  Banner,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  Field,
  FilterChips,
  Input,
  SearchBar,
  SectionLabel,
  SkeletonListCard,
  type SemanticTone,
} from "@/components/ds";
import AdminNav from "@/components/AdminNav";
import StatusBar from "@/components/StatusBar";

interface Props {
  token: string;
  onNav: (tab: AdminTab) => void;
  activeTab: AdminTab;
}

const ROLE_CFG: Record<BackendRole, { label: string; tone: SemanticTone }> = {
  ADMIN: { label: "Admin", tone: "warn" },
  OFFICER: { label: "Officer", tone: "brand" },
  AUDITOR: { label: "Auditor", tone: "info" },
  CONSUMER: { label: "Consumer", tone: "pass" },
};

type FilterStatus = "all" | "active" | "inactive";

export default function AdminUsersScreen({ token, onNav, activeTab }: Props) {
  const [users, setUsers] = useState<UserOut[]>(() => getCached<UserOut[]>("admin:users") || []);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(() => !getCached<UserOut[]>("admin:users"));
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState<UserOut | null>(null);

  const loadUsers = useCallback(async () => {
    if (users.length === 0) setLoading(true);
    else setSyncing(true);
    setError(null);
    try {
      const rows = await api.listUsers(token);
      setUsers(rows);
      setCached("admin:users", rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, [token, users.length]);

  useEffect(() => {
    loadUsers();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const visible = users.filter((u) => {
    const matchFilter =
      filter === "all" || (filter === "active" && u.is_active) || (filter === "inactive" && !u.is_active);
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      u.full_name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.zone || "").toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });

  async function toggleStatus(u: UserOut) {
    const prevUsers = users;
    const prevSelected = selected;
    const nextActive = !u.is_active;

    setError(null);
    setSyncing(true);
    triggerHaptic("light");

    // Optimistic update
    const optimistic = { ...u, is_active: nextActive };
    const nextList = users.map((row) => (row.id === u.id ? optimistic : row));
    setUsers(nextList);
    setCached("admin:users", nextList);
    if (selected?.id === u.id) setSelected(optimistic);

    try {
      const updated = await api.updateUser(token, u.id, { is_active: nextActive });
      const synced = users.map((row) => (row.id === updated.id ? updated : row));
      setUsers(synced);
      setCached("admin:users", synced);
      if (selected?.id === updated.id) setSelected(updated);
    } catch (err) {
      setUsers(prevUsers);
      setCached("admin:users", prevUsers);
      setSelected(prevSelected);
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : "Failed to update status. Reverted.");
    } finally {
      setSyncing(false);
    }
  }

  async function changeRole(u: UserOut, role_name: BackendRole) {
    if (u.role === role_name) return;
    const prevUsers = users;
    const prevSelected = selected;

    setError(null);
    setSyncing(true);
    triggerHaptic("light");

    const optimistic = { ...u, role: role_name };
    const nextList = users.map((row) => (row.id === u.id ? optimistic : row));
    setUsers(nextList);
    setCached("admin:users", nextList);
    if (selected?.id === u.id) setSelected(optimistic);

    try {
      const updated = await api.updateUser(token, u.id, { role_name });
      const synced = users.map((row) => (row.id === updated.id ? updated : row));
      setUsers(synced);
      setCached("admin:users", synced);
      if (selected?.id === updated.id) setSelected(updated);
    } catch (err) {
      setUsers(prevUsers);
      setCached("admin:users", prevUsers);
      setSelected(prevSelected);
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : "Failed to update role. Reverted.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="flex flex-col h-full w-full relative" style={{ background: "var(--iris-bg)" }}>
      <StatusBar />

      <AppHeader
        title="User Management"
        subtitle={`${users.length} accounts · ${users.filter((u) => u.is_active).length} active`}
        syncing={syncing && !loading}
        rightSlot={
          <Button size="sm" onClick={() => setShowCreate(true)}>
            + Create
          </Button>
        }
        bottomSlot={
          <div className="flex flex-col gap-2.5">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search name, email, or zone…"
              ariaLabel="Search users"
            />
            <FilterChips
              value={filter}
              onChange={setFilter}
              options={[
                { id: "all", label: `All (${users.length})` },
                { id: "active", label: `Active (${users.filter((u) => u.is_active).length})` },
                { id: "inactive", label: `Inactive (${users.filter((u) => !u.is_active).length})` },
              ]}
            />
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 pt-3 pb-24 flex flex-col gap-2.5">
        {error && (
          <Banner tone="fail" onDismiss={() => setError(null)}>
            {error}
          </Banner>
        )}

        {loading ? (
          <SkeletonListCard count={3} />
        ) : visible.length === 0 ? (
          <EmptyState
            title="No matching users"
            description="Adjust filters or create a new user account."
            actionLabel="Create User"
            onAction={() => setShowCreate(true)}
          />
        ) : (
          visible.map((u, idx) => {
            const roleCfg = ROLE_CFG[u.role] || ROLE_CFG.OFFICER;
            return (
              <Card
                key={u.id}
                interactive
                className="anim-fade-up"
                style={{ animationDelay: `${Math.min(idx, 8) * 30}ms` }}
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelected(u)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelected(u);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-10 h-10 rounded-[var(--radius-pill)] flex items-center justify-center font-semibold t-caption flex-shrink-0"
                      style={{
                        background: "var(--iris-surface-input)",
                        color: "var(--iris-ink-strong)",
                        border: "1px solid var(--iris-border)",
                      }}
                    >
                      {getInitials(u.full_name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="t-headline truncate" style={{ color: "var(--iris-ink-strong)" }}>
                        {u.full_name}
                      </p>
                      <p className="t-caption truncate" style={{ color: "var(--iris-ink-muted)" }}>
                        {u.email}
                      </p>
                      <p className="text-[11px] mt-0.5 truncate" style={{ color: "var(--iris-ink-subtle)" }}>
                        {u.zone || "No zone assigned"}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                      <Badge tone={roleCfg.tone}>{roleCfg.label}</Badge>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ background: u.is_active ? "var(--iris-pass)" : "var(--iris-fail)" }}
                          aria-hidden="true"
                        />
                        <span className="text-[11px]" style={{ color: "var(--iris-ink-muted)" }}>
                          {u.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center justify-between mt-3 pt-2.5 tabular-nums"
                  style={{ borderTop: "1px solid var(--iris-divider)" }}
                >
                  <span className="text-[11px] font-mono" style={{ color: "var(--iris-ink-subtle)" }}>
                    {u.scan_count} scans · Joined {formatShortDate(u.created_at)}
                  </span>
                  <Button
                    variant={u.is_active ? "danger" : "success"}
                    size="sm"
                    onClick={() => toggleStatus(u)}
                  >
                    {u.is_active ? "Deactivate" : "Reactivate"}
                  </Button>
                </div>
              </Card>
            );
          })
        )}
      </div>

      <AdminNav active={activeTab} onNav={onNav} />

      {showCreate && (
        <CreateUserModal
          token={token}
          onClose={() => setShowCreate(false)}
          onCreated={(created) => {
            const next = [created, ...users];
            setUsers(next);
            setCached("admin:users", next);
            setShowCreate(false);
          }}
        />
      )}

      {selected && (
        <UserDetailModal
          user={selected}
          onClose={() => setSelected(null)}
          onToggle={() => toggleStatus(selected)}
          onChangeRole={(r) => changeRole(selected, r)}
        />
      )}
    </div>
  );
}

function CreateUserModal({
  token,
  onClose,
  onCreated,
}: {
  token: string;
  onClose: () => void;
  onCreated: (u: UserOut) => void;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [zone, setZone] = useState("");
  const [role, setRole] = useState<BackendRole>("OFFICER");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !password) return;
    setBusy(true);
    setErr(null);
    try {
      const created = await api.createUser(token, {
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role_name: role,
        zone: zone.trim() || undefined,
      });
      triggerHaptic("success");
      onCreated(created);
    } catch (e2) {
      triggerHaptic("error");
      setErr(e2 instanceof Error ? e2.message : "Failed to create account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet
      title="Create Account"
      subtitle="Provision new IRIS officer, auditor, or admin"
      onClose={onClose}
      footer={
        <Button type="submit" form="create-user-form" fullWidth size="lg" loading={busy}>
          Create Active Account
        </Button>
      }
    >
      <form id="create-user-form" onSubmit={submit} className="flex flex-col gap-3">
        {err && (
          <Banner tone="fail" onDismiss={() => setErr(null)}>
            {err}
          </Banner>
        )}

        <Field label="Role">
          <div className="grid grid-cols-4 gap-1.5">
            {(["OFFICER", "AUDITOR", "ADMIN", "CONSUMER"] as BackendRole[]).map((r) => {
              const active = role === r;
              return (
                <button
                  type="button"
                  key={r}
                  aria-pressed={active}
                  onClick={() => setRole(r)}
                  className="min-h-[38px] rounded-[var(--radius-xs)] t-caption font-semibold cursor-pointer iris-press"
                  style={{
                    background: active ? "var(--iris-accent)" : "var(--iris-surface-input)",
                    color: active ? "var(--iris-accent-fg)" : "var(--iris-ink-body)",
                    border: `1px solid ${active ? "var(--iris-accent)" : "var(--iris-border)"}`,
                  }}
                >
                  {ROLE_CFG[r].label}
                </button>
              );
            })}
          </div>
        </Field>

        <Field label="Full Name">
          <Input required type="text" placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </Field>
        <Field label="Official Email">
          <Input
            required
            type="email"
            placeholder="name@iris.gov.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Initial Password">
          <Input
            required
            type="password"
            placeholder="Initial Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field label="Zone / Location" hint="Optional">
          <Input
            type="text"
            placeholder="Zone 1, Mumbai"
            value={zone}
            onChange={(e) => setZone(e.target.value)}
          />
        </Field>
      </form>
    </BottomSheet>
  );
}

function UserDetailModal({
  user,
  onClose,
  onToggle,
  onChangeRole,
}: {
  user: UserOut;
  onClose: () => void;
  onToggle: () => void;
  onChangeRole: (r: BackendRole) => void;
}) {
  return (
    <BottomSheet
      title={user.full_name}
      subtitle={user.email}
      onClose={onClose}
      footer={
        <Button variant={user.is_active ? "danger" : "success"} fullWidth size="lg" onClick={onToggle}>
          {user.is_active ? "Deactivate Account" : "Reactivate Account"}
        </Button>
      }
    >
      <Card padded={false} overflowHidden>
        {[
          { label: "Zone", value: user.zone || "—" },
          { label: "Total Scans", value: String(user.scan_count) },
          { label: "Joined", value: formatShortDate(user.created_at) },
          { label: "Status", value: user.is_active ? "Active" : "Inactive" },
        ].map((row, i, arr) => (
          <div
            key={row.label}
            className="flex justify-between px-4 py-2.5 t-caption"
            style={{ borderBottom: i < arr.length - 1 ? "1px solid var(--iris-divider)" : "none" }}
          >
            <span style={{ color: "var(--iris-ink-muted)" }}>{row.label}</span>
            <span className="font-semibold" style={{ color: "var(--iris-ink-strong)" }}>
              {row.value}
            </span>
          </div>
        ))}
      </Card>

      <div>
        <SectionLabel>Change Role</SectionLabel>
        <div className="grid grid-cols-4 gap-1.5">
          {(["OFFICER", "AUDITOR", "ADMIN", "CONSUMER"] as BackendRole[]).map((r) => {
            const active = user.role === r;
            return (
              <button
                key={r}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeRole(r)}
                className="min-h-[38px] rounded-[var(--radius-xs)] t-caption font-semibold cursor-pointer iris-press"
                style={{
                  background: active ? "var(--iris-accent)" : "var(--iris-surface-input)",
                  color: active ? "var(--iris-accent-fg)" : "var(--iris-ink-body)",
                  border: `1px solid ${active ? "var(--iris-accent)" : "var(--iris-border)"}`,
                }}
              >
                {ROLE_CFG[r].label}
              </button>
            );
          })}
        </div>
      </div>
    </BottomSheet>
  );
}
