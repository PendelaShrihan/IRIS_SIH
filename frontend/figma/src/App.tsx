import { useState } from 'react'
import LoginScreen from './screens/LoginScreen'
import ScannerScreen from './screens/ScannerScreen'
import ResultScreen from './screens/ResultScreen'
import HistoryScreen from './screens/HistoryScreen'
import AnalyticsScreen from './screens/AnalyticsScreen'
import SettingsScreen from './screens/SettingsScreen'
import ConsumerScreen from './screens/ConsumerScreen'
import AdminDashboard from './screens/admin/AdminDashboard'
import AdminUsersScreen from './screens/admin/AdminUsersScreen'
import AdminRulesScreen from './screens/admin/AdminRulesScreen'
import AdminAuditScreen from './screens/admin/AdminAuditScreen'

export type NavTab = 'scanner' | 'history' | 'analytics' | 'settings'
export type AdminTab = 'dashboard' | 'users' | 'rules' | 'audit'
export type UserRole = 'admin' | 'officer' | 'auditor' | 'consumer'

export type Screen =
  | 'login'
  | 'scanner' | 'result' | 'history' | 'analytics' | 'settings'
  | 'consumer'
  | 'admin.dashboard' | 'admin.users' | 'admin.rules' | 'admin.audit'

export default function App() {
  const [screen, setScreen] = useState<Screen>('login')
  const [role, setRole] = useState<UserRole>('officer')

  function navigate(to: Screen) { setScreen(to) }

  function handleLogin(r: UserRole) {
    setRole(r)
    if (r === 'admin') navigate('admin.dashboard')
    else if (r === 'consumer') navigate('consumer')
    else navigate('scanner')
  }

  function logout() { navigate('login') }

  const adminNav = (tab: AdminTab) => navigate(`admin.${tab}` as Screen)
  const fieldNav  = (tab: NavTab)  => navigate(tab as Screen)

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#e8edf2' }}>
      <div
        className="relative overflow-hidden shadow-2xl"
        style={{ width: 390, height: 844, borderRadius: 44, background: '#f4f6f8', border: '1px solid #c8d0d8' }}
      >
        {screen === 'login' && <LoginScreen onLogin={handleLogin} />}

        {/* Consumer */}
        {screen === 'consumer' && <ConsumerScreen onLogout={logout} />}

        {/* Field officer / auditor */}
        {screen === 'scanner'   && <ScannerScreen   onScan={() => navigate('result')} onNav={fieldNav} activeTab="scanner" />}
        {screen === 'result'    && <ResultScreen    onBack={() => navigate('scanner')} />}
        {screen === 'history'   && <HistoryScreen   onNav={fieldNav} activeTab="history"   onOpen={() => navigate('result')} />}
        {screen === 'analytics' && <AnalyticsScreen onNav={fieldNav} activeTab="analytics" />}
        {screen === 'settings'  && <SettingsScreen  onNav={fieldNav} activeTab="settings"  onLogout={logout} />}

        {/* Admin */}
        {screen === 'admin.dashboard' && <AdminDashboard   onNav={adminNav} activeTab="dashboard" onLogout={logout} />}
        {screen === 'admin.users'     && <AdminUsersScreen onNav={adminNav} activeTab="users" />}
        {screen === 'admin.rules'     && <AdminRulesScreen onNav={adminNav} activeTab="rules" />}
        {screen === 'admin.audit'     && <AdminAuditScreen onNav={adminNav} activeTab="audit" />}
      </div>
    </div>
  )
}
