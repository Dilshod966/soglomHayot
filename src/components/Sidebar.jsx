import { LayoutDashboard, Users, Settings, LogOut, Dumbbell, X, Camera } from 'lucide-react';
import { useApp } from '../context/AppContext';

const navItems = [
  { icon: LayoutDashboard, label: 'Bosh sahifa', page: 'dashboard' },
  { icon: Users, label: 'Foydalanuvchilar', page: 'users' },
  { icon: Settings, label: 'Sozlamalar', page: 'settings' },
];

export default function Sidebar({ currentPage, setPage, open, onClose, isHelper }) {
  const { logout, currentUser } = useApp();
  // Yordamchi "Bosh sahifa", "Foydalanuvchilar" va "Kiosk rejimi"ni ko'radi
  // (Sozlamalar faqat adminda).
  const items = isHelper ? navItems.filter(i => i.page !== 'settings') : navItems;

  return (
    <>
      <div className={`sidebar-overlay ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 12px rgba(255,255,255,0.6)' }}>
                <img src="/logonew2.png" alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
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
          {items.map(item => (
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
          <div
            className="nav-item"
            onClick={() => { window.location.hash = 'kiosk'; }}
          >
            <Camera size={18} />
            Kiosk rejimi
          </div>
        </nav>

        <div style={{ padding: '12px 10px', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
          <div style={{ padding: '10px 12px', marginBottom: 4 }}>
            <div style={{ fontSize: 13, color: 'white', fontWeight: 600 }}>
              {currentUser?.name || (isHelper ? 'Yordamchi' : 'Admin')}
            </div>
            <div style={{ fontSize: 12, color: '#64748b' }}>{isHelper ? 'Yordamchi' : 'Administrator'}</div>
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
