import { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Settings, DollarSign, Building, Phone, Clock, Save, Lock, Eye, EyeOff, UserCog } from 'lucide-react';
import { getSettings, saveSettings, formatMoney, updateUser, addUser, getUsers } from '../utils/storage';
import { useApp } from '../context/AppContext';

export default function SettingsPage() {
  const { refresh, toast, currentUser, login } = useApp();
  const [settings, setSettings] = useState(getSettings());
  const [saved, setSaved] = useState(false);

  const [account, setAccount] = useState({ login: currentUser?.login || '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [accSaved, setAccSaved] = useState(false);

  const helper = getUsers().find(u => u.role === 'helper');
  const [helperAcc, setHelperAcc] = useState({ login: helper?.login || '', password: '' });
  const [showHelperPass, setShowHelperPass] = useState(false);
  const [helperSaved, setHelperSaved] = useState(false);

  const set = (k, v) => setSettings(p => ({ ...p, [k]: v }));

  const handleSave = (e) => {
    e.preventDefault();
    saveSettings(settings);
    refresh();
    setSaved(true);
    toast('Sozlamalar saqlandi!', 'success');
    setTimeout(() => setSaved(false), 2000);
  };

  const handleAccountSave = async (e) => {
    e.preventDefault();
    const newLogin = account.login.trim();
    if (!newLogin) { toast('Login bo\'sh bo\'lishi mumkin emas', 'error'); return; }

    const data = { login: newLogin };
    if (account.password.trim()) data.password = account.password.trim();

    await updateUser(currentUser.id, data);
    const updated = { ...currentUser, ...data };
    login(updated); // saqlangan sessiyani yangilaymiz
    setAccount({ login: newLogin, password: '' });
    setAccSaved(true);
    toast('Hisob ma\'lumotlari yangilandi!', 'success');
    setTimeout(() => setAccSaved(false), 2000);
  };

  const handleHelperSave = async (e) => {
    e.preventDefault();
    const newLogin = helperAcc.login.trim();
    const newPass = helperAcc.password.trim();
    if (!newLogin) { toast('Login bo\'sh bo\'lishi mumkin emas', 'error'); return; }

    if (helper) {
      const data = { login: newLogin };
      if (newPass) data.password = newPass;
      await updateUser(helper.id, data);
    } else {
      // Yordamchi hali yaratilmagan — yangi hisob ochamiz
      if (!newPass) { toast('Yangi yordamchi uchun parol kiriting', 'error'); return; }
      await addUser({ id: uuidv4(), login: newLogin, password: newPass, role: 'helper', name: 'Yordamchi' });
    }
    setHelperAcc({ login: newLogin, password: '' });
    setHelperSaved(true);
    toast('Yordamchi hisobi saqlandi!', 'success');
    setTimeout(() => setHelperSaved(false), 2000);
  };

  return (
    <div style={{ maxWidth: 980 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Sozlamalar</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 3 }}>Sport markazi asosiy sozlamalari</p>
      </div>

      <form onSubmit={handleSave}>
       <div className="settings-grid" style={{ marginBottom: 20 }}>
        {/* Pricing */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DollarSign size={18} color="var(--primary)" />
            </div>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Narx sozlamalari</h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Barcha to'lovlar shu narx asosida hisoblanadi</p>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Kunlik to'lov (so'm) *</label>
            <input
              type="number"
              value={settings.dailyPrice || ''}
              onChange={e => set('dailyPrice', parseFloat(e.target.value))}
              min={0}
              placeholder="Masalan: 15000"
              required
            />
          </div>

          {settings.dailyPrice > 0 && (
            <div style={{ background: 'var(--primary-light)', borderRadius: 10, padding: '12px 16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))', gap: 12, textAlign: 'center' }}>
              {[['Haftalik (3 kun)', settings.dailyPrice * 3], ['Oylik (12 kun)', settings.dailyPrice * 12], ['3 oylik (36 kun)', settings.dailyPrice * 36]].map(([label, val]) => (
                <div key={label}>
                  <div style={{ fontSize: 12, color: 'var(--primary-dark)', marginBottom: 3 }}>{label}</div>
                  <div style={{ fontWeight: 800, color: 'var(--primary-dark)', fontSize: 13 }}>{formatMoney(val)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Center Info */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--info-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Building size={18} color="var(--info)" />
            </div>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Markaz ma'lumotlari</h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Foydalanuvchi interfeysida ko'rinadi</p>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Markaz nomi</label>
            <input value={settings.centerName || ''} onChange={e => set('centerName', e.target.value)} placeholder="Sport markazi nomi" />
          </div>
          <div className="form-group">
            <label className="form-label">Manzil</label>
            <input value={settings.address || ''} onChange={e => set('address', e.target.value)} placeholder="To'liq manzil" />
          </div>
          <div className="form-row form-row-2">
            <div className="form-group">
              <label className="form-label">Telefon raqam</label>
              <input value={settings.phone || ''} onChange={e => set('phone', e.target.value)} placeholder="+998 90 000 00 00" />
            </div>
            <div className="form-group">
              <label className="form-label">Ish vaqti</label>
              <input value={settings.workingHours || ''} onChange={e => set('workingHours', e.target.value)} placeholder="07:00 - 22:00" />
            </div>
          </div>
        </div>
       </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '13px' }}>
          <Save size={18} />
          {saved ? 'Saqlandi ✓' : 'Saqlash'}
        </button>
      </form>

      <div className="settings-grid" style={{ marginTop: 20 }}>
      {/* Admin hisobi */}
      <form onSubmit={handleAccountSave}>
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--info-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Lock size={18} color="var(--info)" />
            </div>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Admin hisobi</h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Kirish uchun login va parolni o'zgartirish</p>
            </div>
          </div>

          <div>
            <div className="form-group">
              <label className="form-label">Login *</label>
              <input
                value={account.login}
                onChange={e => setAccount(p => ({ ...p, login: e.target.value }))}
                placeholder="Yangi login"
                autoComplete="username"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Yangi parol</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={account.password}
                  onChange={e => setAccount(p => ({ ...p, password: e.target.value }))}
                  placeholder="Bo'sh qoldirsangiz o'zgarmaydi"
                  autoComplete="new-password"
                  style={{ paddingRight: 44 }}
                />
                <button type="button" onClick={() => setShowPass(p => !p)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '13px', marginTop: 4 }}>
            <Save size={18} />
            {accSaved ? 'Saqlandi ✓' : 'Hisobni yangilash'}
          </button>
        </div>
      </form>

      {/* Yordamchi hisobi */}
      <form onSubmit={handleHelperSave}>
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <UserCog size={18} color="var(--primary)" />
            </div>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Yordamchi hisobi</h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                Yordamchi faqat Foydalanuvchilar va Kiosk rejimiga kira oladi
              </p>
            </div>
          </div>

          <div>
            <div className="form-group">
              <label className="form-label">Login *</label>
              <input
                value={helperAcc.login}
                onChange={e => setHelperAcc(p => ({ ...p, login: e.target.value }))}
                placeholder="Yordamchi logini"
                autoComplete="off"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">{helper ? 'Yangi parol' : 'Parol *'}</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showHelperPass ? 'text' : 'password'}
                  value={helperAcc.password}
                  onChange={e => setHelperAcc(p => ({ ...p, password: e.target.value }))}
                  placeholder={helper ? "Bo'sh qoldirsangiz o'zgarmaydi" : 'Parol kiriting'}
                  autoComplete="new-password"
                  style={{ paddingRight: 44 }}
                />
                <button type="button" onClick={() => setShowHelperPass(p => !p)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  {showHelperPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '13px', marginTop: 4 }}>
            <Save size={18} />
            {helperSaved ? 'Saqlandi ✓' : (helper ? 'Yordamchini yangilash' : 'Yordamchi yaratish')}
          </button>
        </div>
      </form>
      </div>

      {/* Danger zone */}
      <div className="card" style={{ padding: 24, marginTop: 28, borderColor: '#fecaca' }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--danger)', marginBottom: 6 }}>⚠️ Xavfli zona</h3>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 14 }}>Bu amallar qaytarib bo'lmaydi. Ehtiyot bo'ling!</p>
        <button className="btn btn-danger btn-sm" onClick={() => {
          if (confirm('Barcha ma\'lumotlarni o\'chirishni tasdiqlaysizmi?')) {
            localStorage.clear();
            window.location.reload();
          }
        }}>
          Barcha ma'lumotlarni tozalash
        </button>
      </div>
    </div>
  );
}
