"use client";

import { useCallback, useEffect, useState } from "react";
import { api, setUnauthorizedHandler, type AuthSession, type UserOut } from "@/lib/api";
import { clearCache } from "@/lib/cache";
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
    clearCache();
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

  function routeByRole(role: AuthSession["role"]): Screen {
    if (role === "ADMIN") return "admin.dashboard";
    if (role === "CONSUMER") return "consumer";
    return "scanner";
  }

  function handleLoginSuccess(session: AuthSession) {
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, session.access_token);
    } catch {
      /* ignore */
    }
    clearCache();
    setToken(session.access_token);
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
    setScreen(routeByRole(session.role));

    api
      .getMe(session.access_token)
      .then((me) => setUser(me))
      .catch(() => {
        /* keep instant session user fallback */
      });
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

  useTheme();

  return (
    <div className="min-h-dvh flex items-center justify-center p-0 sm:p-6 iris-stage">
      <div
        className="relative overflow-hidden w-full h-dvh sm:w-[390px] sm:h-[844px] rounded-none sm:rounded-[var(--radius-shell)]"
        style={{
          background: "var(--iris-bg)",
          border: "1px solid var(--iris-border)",
          boxShadow: "var(--iris-shadow-shell)",
          transition:
            "background-color var(--dur-base) var(--ease-standard), border-color var(--dur-base) var(--ease-standard)",
        }}
      >
        {hydrating ? (
          <div className="flex flex-col items-center justify-center h-full gap-3.5 anim-pop">
            <div
              className="w-12 h-12 rounded-[var(--radius-md)] flex items-center justify-center font-bold t-body"
              style={{
                background: "var(--iris-accent)",
                color: "var(--iris-accent-fg)",
                border: "1px solid var(--iris-border)",
              }}
            >
              LM
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <p className="t-caption font-medium" style={{ color: "var(--iris-ink-strong)" }}>
                Calibrating IRIS Terminal…
              </p>
              <div className="w-28 h-1 rounded-[var(--radius-pill)] overflow-hidden" style={{ background: "var(--iris-track)" }}>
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
