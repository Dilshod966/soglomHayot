import { useState, useEffect } from 'react';
import { useApp } from './context/AppContext';
import LoginPage from './pages/LoginPage';
import AdminLayout from './pages/AdminLayout';
import UserDashboard from './pages/UserDashboard';
import KioskPage from './pages/KioskPage';
import Toast from './components/Toast';

// Alohida kiosk APK: build paytida VITE_KIOSK=1 berilsa, ilova to'g'ridan-to'g'ri
// kiosk rejimida ochiladi (login yoki # hash talab qilinmaydi).
const KIOSK_BUILD = import.meta.env.VITE_KIOSK === '1';

const isKioskHash = () => window.location.hash.replace('#', '') === 'kiosk';

export default function App() {
  const { currentUser, loading } = useApp();
  const [kiosk, setKiosk] = useState(isKioskHash);

  useEffect(() => {
    const onHash = () => setKiosk(isKioskHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Kiosk — login talab qilmaydi: yo build-time (VITE_KIOSK=1), yo #kiosk hash orqali.
  if ((KIOSK_BUILD || kiosk) && !loading) return (
    <>
      <KioskPage />
      <Toast />
    </>
  );

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }}>
        <div style={{ textAlign: 'center', color: 'white' }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>💪</div>
          <div style={{ fontSize: 16, opacity: 0.6 }}>Yuklanmoqda...</div>
        </div>
      </div>
    );
  }

  if (!currentUser) return (
    <>
      <LoginPage />
      <Toast />
    </>
  );

  if (currentUser.role === 'admin' || currentUser.role === 'helper') return (
    <>
      <AdminLayout />
      <Toast />
    </>
  );

  return (
    <>
      <UserDashboard />
      <Toast />
    </>
  );
}
