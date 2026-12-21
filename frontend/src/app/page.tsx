"use client";

import { useCallback, useEffect, useState } from "react";
import { api, setUnauthorizedHandler, type AuthSession, type UserOut } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import type { AdminTab, NavTab, Screen } from "@/types/navigation";
import LoginScreen from "@/screens/LoginScreen";
import ScannerScreen from "@/screens/ScannerScreen";
import ResultScreen from "@/screens/ResultScreen";
import HistoryScreen from "@/screens/HistoryScreen";
import AnalyticsScreen from "@/screens/AnalyticsScreen";
import SettingsScreen from "@/screens/SettingsScreen";
import ConsumerScreen from "@/screens/ConsumerScreen";
import AdminDashboard from "@/screens/admin/AdminDashboard";
import AdminUsersScreen from "@/screens/admin/AdminUsersScreen";
import AdminRulesScreen from "@/screens/admin/AdminRulesScreen";
import AdminAuditScreen from "@/screens/admin/AdminAuditScreen";

const TOKEN_STORAGE_KEY = "iris_auth_token";

export default function HomePage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserOut | null>(null);
  const [hydrating, setHydrating] = useState(true);
  const [screen, setScreen] = useState<Screen>("login");
  const [activeInspectionId, setActiveInspectionId] = useState<string | null>(null);

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setToken(null);
    setUser(null);
    setActiveInspectionId(null);
    setScreen("login");
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      saved = null;
    }
    if (!saved) {
      setHydrating(false);
      return;
    }
    api
      .getMe(saved)
      .then((me) => {
        setToken(saved);
        setUser(me);
        if (me.role === "ADMIN") setScreen("admin.dashboard");
        else if (me.role === "CONSUMER") setScreen("consumer");
        else setScreen("scanner");
      })
      .catch(() => {
        try {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
        } catch {
          /* ignore */
        }
      })
      .finally(() => setHydrating(false));
  }, []);

  async function handleLoginSuccess(session: AuthSession) {
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, session.access_token);
    } catch {
      /* ignore */
    }
    setToken(session.access_token);
    try {
      const me = await api.getMe(session.access_token);
      setUser(me);
      if (me.role === "ADMIN") setScreen("admin.dashboard");
      else if (me.role === "CONSUMER") setScreen("consumer");
      else setScreen("scanner");
    } catch {
      setUser({
        id: session.user_id,
        email: "",
        full_name: session.full_name,
        role: session.role,
        zone: null,
        is_active: true,
        scan_count: 0,
        created_at: new Date().toISOString(),
      });
      if (session.role === "ADMIN") setScreen("admin.dashboard");
      else if (session.role === "CONSUMER") setScreen("consumer");
      else setScreen("scanner");
    }
  }

  function openInspectionResult(id: string) {
    setActiveInspectionId(id);
    setScreen("result");
  }

  const adminNav = (tab: AdminTab) => {
    if (user?.role === "ADMIN") setScreen(`admin.${tab}` as Screen);
  };
  const fieldNav = (tab: NavTab) => {
    if (user && user.role !== "CONSUMER") setScreen(tab as Screen);
  };

  const { resolved } = useTheme();
  const isAdminScreen = screen.startsWith("admin.");
  const isDarkShell = isAdminScreen || resolved === "dark";

  return (
    <div className="min-h-dvh flex items-center justify-center p-0 sm:p-6 iris-stage">
      <div
        className="relative overflow-hidden transition-colors duration-300 w-full h-dvh sm:w-[390px] sm:h-[844px] rounded-none sm:rounded-[44px]"
        style={{
          background: isAdminScreen ? "#0b1721" : "var(--iris-bg)",
          border: isDarkShell ? "1px solid rgba(77,217,240,0.22)" : "1px solid rgba(148,163,184,0.45)",
          boxShadow: isDarkShell
            ? "0 30px 70px -18px rgba(5,16,26,0.65), 0 0 0 6px rgba(15,23,42,0.22), inset 0 1px 0 rgba(255,255,255,0.08)"
            : "0 28px 65px -16px rgba(10,61,71,0.22), 0 0 0 6px rgba(255,255,255,0.55), inset 0 1px 0 rgba(255,255,255,0.9)",
        }}
      >
        {hydrating ? (
          <div className="flex flex-col items-center justify-center h-full gap-3.5 anim-pop">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold shadow-lg"
              style={{
                background: "linear-gradient(135deg,#0f5f6e,#1a7f92)",
                fontFamily: "var(--font-display)",
                boxShadow: "0 12px 28px -8px rgba(15,95,110,0.55)",
              }}
            >
              LM
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <p className="text-xs font-semibold tracking-tight" style={{ color: "var(--iris-ink-strong)" }}>
                Calibrating IRIS Terminal…
              </p>
              <div className="w-28 h-1 rounded-full overflow-hidden bg-slate-200">
                <div className="h-full w-full iris-skeleton" />
              </div>
            </div>
          </div>
        ) : (
          <div key={screen} className="h-full w-full anim-screen-in">
            {screen === "login" && (
              <LoginScreen
                onLoginSuccess={handleLoginSuccess}
                onOpenConsumer={() => setScreen("consumer")}
              />
            )}

            {screen === "consumer" && <ConsumerScreen token={token} onLogout={logout} />}

            {token && user && user.role !== "CONSUMER" && (
              <>
                {screen === "scanner" && (
                  <ScannerScreen
                    token={token}
                    user={user}
                    onScanComplete={openInspectionResult}
                    onNav={fieldNav}
                    activeTab="scanner"
                  />
                )}
                {screen === "result" && activeInspectionId && (
                  <ResultScreen
                    token={token}
                    user={user}
                    inspectionId={activeInspectionId}
                    onBack={() => setScreen("scanner")}
                  />
                )}
                {screen === "history" && (
                  <HistoryScreen
                    token={token}
                    onNav={fieldNav}
                    activeTab="history"
                    onOpen={openInspectionResult}
                  />
                )}
                {screen === "analytics" && (
                  <AnalyticsScreen
                    token={token}
                    user={user}
                    onNav={fieldNav}
                    activeTab="analytics"
                  />
                )}
                {screen === "settings" && (
                  <SettingsScreen
                    token={token}
                    user={user}
                    onUserUpdated={setUser}
                    onNav={fieldNav}
                    activeTab="settings"
                    onLogout={logout}
                  />
                )}
              </>
            )}

            {token && user && user.role === "ADMIN" && (
              <>
                {screen === "admin.dashboard" && (
                  <AdminDashboard
                    token={token}
                    user={user}
                    onNav={adminNav}
                    activeTab="dashboard"
                    onLogout={logout}
                  />
                )}
                {screen === "admin.users" && (
                  <AdminUsersScreen token={token} onNav={adminNav} activeTab="users" />
                )}
                {screen === "admin.rules" && (
                  <AdminRulesScreen token={token} onNav={adminNav} activeTab="rules" />
                )}
                {screen === "admin.audit" && (
                  <AdminAuditScreen token={token} onNav={adminNav} activeTab="audit" />
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
