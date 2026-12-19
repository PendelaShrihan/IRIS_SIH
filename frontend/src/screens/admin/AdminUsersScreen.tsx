import { useCallback, useEffect, useState } from "react";
import { api, type BackendRole, type UserOut } from "@/lib/api";
import { formatShortDate, getInitials, type AdminTab } from "@/types/navigation";
import AdminNav from "@/components/AdminNav";
import StatusBar from "@/components/StatusBar";

interface Props {
  token: string;
  onNav: (tab: AdminTab) => void;
  activeTab: AdminTab;
}

const ROLE_CFG: Record<BackendRole, { label: string; bg: string; color: string }> = {
  ADMIN: { label: "Admin", bg: "#fef3c7", color: "#b45309" },
  OFFICER: { label: "Officer", bg: "rgba(77,217,240,0.15)", color: "#4dd9f0" },
  AUDITOR: { label: "Auditor", bg: "rgba(167,139,250,0.15)", color: "#a78bfa" },
  CONSUMER: { label: "Consumer", bg: "rgba(52,211,153,0.15)", color: "#34d399" },
};

type FilterStatus = "all" | "active" | "inactive";

export default function AdminUsersScreen({ token, onNav, activeTab }: Props) {
  const [users, setUsers] = useState<UserOut[]>([]);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState<UserOut | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await api.listUsers(token);
      setUsers(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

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
    setError(null);
    try {
      const updated = await api.updateUser(token, u.id, { is_active: !u.is_active });
      setUsers((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      if (selected?.id === updated.id) setSelected(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status.");
    }
  }

  async function changeRole(u: UserOut, role_name: BackendRole) {
    setError(null);
    try {
      const updated = await api.updateUser(token, u.id, { role_name });
      setUsers((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      setSelected(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role.");
    }
  }

  return (
    <div className="flex flex-col h-full relative" style={{ background: "#0d1b26" }}>
      <StatusBar dark />

      {/* Header */}
      <div className="px-5 pt-2 pb-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold text-white" style={{ fontFamily: "Outfit" }}>
              User Management
            </h2>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>
              {users.length} accounts · {users.filter((u) => u.is_active).length} active
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl font-bold text-xs cursor-pointer iris-press font-display"
            style={{ background: "linear-gradient(135deg,#0f5f6e,#1a7f92)", color: "#fff", boxShadow: "0 6px 14px -6px rgba(26,127,146,0.6)" }}
          >
            + Create
          </button>
        </div>

        {/* Search */}
        <div
          className="flex items-center gap-2 px-3 rounded-xl mb-3"
          style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)", height: 38 }}
        >
          <input
            type="text"
            placeholder="Search name, email, or zone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 text-xs bg-transparent outline-none placeholder:text-slate-500"
            style={{ color: "rgba(255,255,255,0.9)" }}
          />
        </div>

        {/* Filter chips */}
        <div className="flex gap-2">
          {(["all", "active", "inactive"] as FilterStatus[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="px-3 py-1 rounded-full text-xs font-semibold cursor-pointer iris-press tabular-nums"
              style={{
                background: filter === f ? "#4dd9f0" : "rgba(255,255,255,0.07)",
                color: filter === f ? "#0d1b26" : "rgba(255,255,255,0.55)",
              }}
            >
              {f === "all"
                ? `All (${users.length})`
                : f === "active"
                ? `Active (${users.filter((u) => u.is_active).length})`
                : `Inactive (${users.filter((u) => !u.is_active).length})`}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-5 py-3 flex flex-col gap-2.5">
        {error && (
          <div className="rounded-xl px-3.5 py-2 text-xs" style={{ background: "rgba(248,113,113,0.15)", color: "#f87171" }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col gap-2.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-2xl p-4 iris-card-dark h-28 iris-skeleton-dark" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="py-12 text-center text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
            No matching users.
          </div>
        ) : (
          visible.map((u, idx) => {
            const roleCfg = ROLE_CFG[u.role] || ROLE_CFG.OFFICER;
            return (
              <div
                key={u.id}
                onClick={() => setSelected(u)}
                className="w-full text-left rounded-2xl p-4 cursor-pointer iris-card-dark iris-press anim-fade-up"
                style={{ animationDelay: `${Math.min(idx, 8) * 35}ms` }}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 font-display"
                    style={{ background: roleCfg.bg, color: roleCfg.color }}
                  >
                    {getInitials(u.full_name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white truncate font-display">
                      {u.full_name}
                    </p>
                    <p className="text-xs truncate" style={{ color: "rgba(255,255,255,0.48)" }}>
                      {u.email}
                    </p>
                    <p className="text-[11px] mt-0.5 truncate" style={{ color: "rgba(255,255,255,0.36)" }}>
                      {u.zone || "No zone assigned"}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <div className="px-2 py-0.5 rounded-full text-[11px] font-bold" style={{ background: roleCfg.bg, color: roleCfg.color }}>
                      {roleCfg.label}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full" style={{ background: u.is_active ? "#34d399" : "#f87171" }} />
                      <span className="text-[11px]" style={{ color: "rgba(255,255,255,0.5)" }}>
                        {u.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-2.5 pt-2.5 tabular-nums" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                  <span className="text-[11px] font-mono" style={{ color: "rgba(255,255,255,0.38)" }}>
                    {u.scan_count} scans · Joined {formatShortDate(u.created_at)}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleStatus(u);
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer iris-press"
                    style={{
                      background: u.is_active ? "rgba(248,113,113,0.16)" : "rgba(52,211,153,0.16)",
                      color: u.is_active ? "#f87171" : "#34d399",
                    }}
                  >
                    {u.is_active ? "Deactivate" : "Reactivate"}
                  </button>
                </div>
              </div>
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
            setUsers((prev) => [created, ...prev]);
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
      onCreated(created);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Failed to create account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="absolute inset-0 flex flex-col z-50" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div className="flex-1" onClick={onClose} />
      <form
        onSubmit={submit}
        className="rounded-t-3xl flex flex-col"
        style={{ background: "#0d1b26", border: "1px solid rgba(255,255,255,0.1)", maxHeight: "88%" }}
      >
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          <h3 className="font-bold text-white" style={{ fontFamily: "Outfit" }}>
            Create Account
          </h3>
          <button type="button" onClick={onClose} className="text-xs text-white opacity-60 cursor-pointer">
            Close
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 flex flex-col gap-3">
          {err && (
            <div className="rounded-xl px-3 py-2 text-xs" style={{ background: "rgba(248,113,113,0.15)", color: "#f87171" }}>
              {err}
            </div>
          )}

          <div>
            <label className="text-xs font-bold uppercase tracking-wider block mb-1.5" style={{ color: "rgba(255,255,255,0.45)" }}>
              Role
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(["OFFICER", "AUDITOR", "ADMIN", "CONSUMER"] as BackendRole[]).map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => setRole(r)}
                  className="py-2 rounded-xl text-xs font-bold cursor-pointer"
                  style={{
                    background: role === r ? ROLE_CFG[r].bg : "rgba(255,255,255,0.06)",
                    color: role === r ? ROLE_CFG[r].color : "rgba(255,255,255,0.4)",
                  }}
                >
                  {ROLE_CFG[r].label}
                </button>
              ))}
            </div>
          </div>

          <input
            required
            type="text"
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="px-3.5 py-3 rounded-xl text-sm outline-none text-white"
            style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}
          />
          <input
            required
            type="email"
            placeholder="Official Email (e.g. name@iris.gov.in)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="px-3.5 py-3 rounded-xl text-sm outline-none text-white"
            style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}
          />
          <input
            required
            type="password"
            placeholder="Initial Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="px-3.5 py-3 rounded-xl text-sm outline-none text-white"
            style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}
          />
          <input
            type="text"
            placeholder="Zone / Location (e.g. Zone 1, Mumbai)"
            value={zone}
            onChange={(e) => setZone(e.target.value)}
            className="px-3.5 py-3 rounded-xl text-sm outline-none text-white"
            style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}
          />
        </div>

        <div className="px-5 pb-6 pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl py-3.5 font-bold text-sm text-white cursor-pointer"
            style={{ background: "linear-gradient(135deg,#0f5f6e,#1a7f92)", fontFamily: "Outfit" }}
          >
            {busy ? "Creating…" : "Create Active Account"}
          </button>
        </div>
      </form>
    </div>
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
  const roleCfg = ROLE_CFG[user.role] || ROLE_CFG.OFFICER;
  return (
    <div className="absolute inset-0 flex flex-col z-50" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div className="flex-1" onClick={onClose} />
      <div className="rounded-t-3xl p-5 flex flex-col gap-4" style={{ background: "#0d1b26", border: "1px solid rgba(255,255,255,0.1)" }}>
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-base"
            style={{ background: roleCfg.bg, color: roleCfg.color, fontFamily: "Outfit" }}
          >
            {getInitials(user.full_name)}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-white text-base truncate" style={{ fontFamily: "Outfit" }}>
              {user.full_name}
            </h3>
            <p className="text-xs truncate" style={{ color: "rgba(255,255,255,0.45)" }}>
              {user.email}
            </p>
          </div>
          <button onClick={onClose} className="text-xs text-white opacity-60 cursor-pointer">
            Close
          </button>
        </div>

        <div className="rounded-2xl overflow-hidden text-xs" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
          {[
            { label: "Zone", value: user.zone || "—" },
            { label: "Total Scans", value: String(user.scan_count) },
            { label: "Joined", value: formatShortDate(user.created_at) },
            { label: "Status", value: user.is_active ? "Active" : "Inactive" },
          ].map((row, i, arr) => (
            <div
              key={row.label}
              className="flex justify-between px-4 py-2.5"
              style={{ borderBottom: i < arr.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none" }}
            >
              <span style={{ color: "rgba(255,255,255,0.4)" }}>{row.label}</span>
              <span className="font-semibold text-white">{row.value}</span>
            </div>
          ))}
        </div>

        <div>
          <p className="text-xs font-bold mb-2" style={{ color: "rgba(255,255,255,0.4)" }}>
            Change Role
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {(["OFFICER", "AUDITOR", "ADMIN", "CONSUMER"] as BackendRole[]).map((r) => (
              <button
                key={r}
                onClick={() => onChangeRole(r)}
                className="py-2 rounded-xl text-xs font-bold cursor-pointer"
                style={{
                  background: user.role === r ? ROLE_CFG[r].bg : "rgba(255,255,255,0.06)",
                  color: user.role === r ? ROLE_CFG[r].color : "rgba(255,255,255,0.45)",
                }}
              >
                {ROLE_CFG[r].label}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={onToggle}
          className="w-full rounded-xl py-3 text-xs font-bold cursor-pointer"
          style={{
            background: user.is_active ? "rgba(248,113,113,0.15)" : "rgba(52,211,153,0.15)",
            color: user.is_active ? "#f87171" : "#34d399",
            border: `1px solid ${user.is_active ? "rgba(248,113,113,0.3)" : "rgba(52,211,153,0.3)"}`,
          }}
        >
          {user.is_active ? "Deactivate Account" : "Reactivate Account"}
        </button>
      </div>
    </div>
  );
}
