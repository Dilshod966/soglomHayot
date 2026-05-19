import { useApp } from './context/AppContext';
import LoginPage from './pages/LoginPage';
import AdminLayout from './pages/AdminLayout';
import UserDashboard from './pages/UserDashboard';
import Toast from './components/Toast';

export default function App() {
  const { currentUser, loading } = useApp();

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

  if (currentUser.role === 'admin') return (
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
