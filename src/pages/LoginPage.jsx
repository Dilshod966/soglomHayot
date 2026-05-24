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
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px', boxShadow: '0 0 24px rgba(255,255,255,0.85)',
            overflow: 'hidden',
          }}>
            <img src="/logonew2.png" alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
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
      </div>
    </div>
  );
}
