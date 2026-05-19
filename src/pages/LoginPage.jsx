import { useState } from 'react';
import { Dumbbell, LogIn, Eye, EyeOff } from 'lucide-react';
import { loginCheck } from '../utils/storage';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const { login, toast } = useApp();
  const [form, setForm] = useState({ login: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    setTimeout(() => {
      const user = loginCheck(form.login, form.password);
      if (user) {
        login(user);
        toast(`Xush kelibsiz, ${user.name || user.firstName || 'Foydalanuvchi'}!`, 'success');
      } else {
        setErr('Login yoki parol noto\'g\'ri!');
      }
      setLoading(false);
    }, 400);
  };

  return (
    <div className="login-page">
      <div className="login-card">
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 64, height: 64, borderRadius: 18,
            background: 'linear-gradient(135deg, #16a34a, #4ade80)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px', boxShadow: '0 8px 24px rgba(22,163,74,0.3)'
          }}>
            <Dumbbell size={30} color="white" />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>Sog'lom Hayot</h1>
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>Sport markazi boshqaruv tizimi</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Login</label>
            <input
              type="text"
              placeholder="Loginni kiriting"
              value={form.login}
              onChange={e => setForm(p => ({ ...p, login: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Parol</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPass ? 'text' : 'password'}
                placeholder="Parolni kiriting"
                value={form.password}
                onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                style={{ paddingRight: 44 }}
                required
              />
              <button type="button" onClick={() => setShowPass(p => !p)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {err && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', color: '#ef4444', fontSize: 14, marginBottom: 16 }}>
              {err}
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: 16 }} disabled={loading}>
            <LogIn size={18} />
            {loading ? 'Kirish...' : 'Kirish'}
          </button>
        </form>

        <div style={{ marginTop: 24, padding: 14, background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0' }}>
          <p style={{ fontSize: 12, color: '#94a3b8', fontWeight: 600, marginBottom: 6, textTransform: 'uppercase' }}>Demo kirish</p>
          <p style={{ fontSize: 13, color: '#64748b' }}>Login: <strong>admin</strong> | Parol: <strong>admin123</strong></p>
        </div>
      </div>
    </div>
  );
}
