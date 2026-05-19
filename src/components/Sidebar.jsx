import { LayoutDashboard, Users, Settings, LogOut, Dumbbell, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const navItems = [
  { icon: LayoutDashboard, label: 'Bosh sahifa', page: 'dashboard' },
  { icon: Users, label: 'Foydalanuvchilar', page: 'users' },
  { icon: Settings, label: 'Sozlamalar', page: 'settings' },
];

export default function Sidebar({ currentPage, setPage, open, onClose }) {
  const { logout, currentUser } = useApp();

  return (
    <>
      <div className={`sidebar-overlay ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, #16a34a, #4ade80)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Dumbbell size={18} color="white" />
              </div>
              <div>
                <h1>Sog'lom Hayot</h1>
                <span>Sport Markazi</span>
              </div>
            </div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'none' }} className="hide-desktop-btn">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="sidebar-section-label">Menyu</div>

        <nav style={{ flex: 1 }}>
          {navItems.map(item => (
            <div
              key={item.page}
              className={`nav-item ${currentPage === item.page ? 'active' : ''}`}
              onClick={() => {
                setPage(item.page);
                if (typeof window !== 'undefined' && window.innerWidth <= 1000) onClose();
              }}
            >
              <item.icon size={18} />
              {item.label}
            </div>
          ))}
        </nav>

        <div style={{ padding: '12px 10px', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
          <div style={{ padding: '10px 12px', marginBottom: 4 }}>
            <div style={{ fontSize: 13, color: 'white', fontWeight: 600 }}>
              {currentUser?.name || 'Admin'}
            </div>
            <div style={{ fontSize: 12, color: '#64748b' }}>Administrator</div>
          </div>
          <div className="nav-item" onClick={logout} style={{ color: '#f87171' }}>
            <LogOut size={18} />
            Chiqish
          </div>
        </div>
      </aside>
    </>
  );
}
