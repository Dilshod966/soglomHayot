import { useState } from 'react';
import { Settings, DollarSign, Building, Phone, Clock, Save } from 'lucide-react';
import { getSettings, saveSettings, formatMoney } from '../utils/storage';
import { useApp } from '../context/AppContext';

export default function SettingsPage() {
  const { refresh, toast } = useApp();
  const [settings, setSettings] = useState(getSettings());
  const [saved, setSaved] = useState(false);

  const set = (k, v) => setSettings(p => ({ ...p, [k]: v }));

  const handleSave = (e) => {
    e.preventDefault();
    saveSettings(settings);
    refresh();
    setSaved(true);
    toast('Sozlamalar saqlandi!', 'success');
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div style={{ maxWidth: 640 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Sozlamalar</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 3 }}>Sport markazi asosiy sozlamalari</p>
      </div>

      <form onSubmit={handleSave}>
        {/* Pricing */}
        <div className="card" style={{ padding: 24, marginBottom: 20 }}>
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
            <div style={{ background: 'var(--primary-light)', borderRadius: 10, padding: '12px 16px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, textAlign: 'center' }}>
              {[['Haftalik (5 kun)', settings.dailyPrice * 5], ['Oylik (22 kun)', settings.dailyPrice * 22], ['3 oylik (66 kun)', settings.dailyPrice * 66]].map(([label, val]) => (
                <div key={label}>
                  <div style={{ fontSize: 12, color: 'var(--primary-dark)', marginBottom: 3 }}>{label}</div>
                  <div style={{ fontWeight: 800, color: 'var(--primary-dark)', fontSize: 13 }}>{formatMoney(val)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Center Info */}
        <div className="card" style={{ padding: 24, marginBottom: 20 }}>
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

        <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '13px' }}>
          <Save size={18} />
          {saved ? 'Saqlandi ✓' : 'Saqlash'}
        </button>
      </form>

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
