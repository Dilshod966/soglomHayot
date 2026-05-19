import { useState } from 'react';
import { Menu, Bell, ChevronDown } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import Dashboard from './Dashboard';
import UsersPage from './UsersPage';
import SettingsPage from './SettingsPage';
import { useApp } from '../context/AppContext';

export default function AdminLayout() {
  const [page, setPage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth > 768
  );
  const { currentUser, logout } = useApp();

  const pageTitles = { dashboard: 'Bosh sahifa', users: 'Foydalanuvchilar', settings: 'Sozlamalar' };

  return (
    <div className={`app-layout ${sidebarOpen ? 'sb-open' : ''}`}>
      <Sidebar currentPage={page} setPage={setPage} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="main-content">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button
              onClick={() => setSidebarOpen(p => !p)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4, display: 'flex' }}
              className="mobile-menu-btn"
            >
              <Menu size={22} />
            </button>
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700 }}>{pageTitles[page]}</h2>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, color: 'var(--primary)' }}>
                AD
              </div>
              <span style={{ fontSize: 14, fontWeight: 600 }} className="hide-mobile">Admin</span>
            </div>
          </div>
        </header>

        <main className="page-content">
          {page === 'dashboard' && <Dashboard />}
          {page === 'users' && <UsersPage />}
          {page === 'settings' && <SettingsPage />}
        </main>
      </div>
    </div>
  );
}
