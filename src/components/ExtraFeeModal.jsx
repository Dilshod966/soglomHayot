import { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { addExtraFee, formatMoney, getExtraFeesByUser } from '../utils/storage';
import { useApp } from '../context/AppContext';

function formatDateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  const date = d.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const time = d.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${date} ${time}`;
}

export default function ExtraFeeModal({ user, onClose }) {
  const { refresh, toast } = useApp();
  const existing = getExtraFeesByUser(user.id)
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    const val = parseFloat(amount);
    if (!val || val <= 0) return toast('Qarzdorlik miqdorini kiriting!', 'error');
    if (!note.trim()) return toast('Izoh majburiy!', 'error');

    setSaving(true);
    try {
      await addExtraFee({
        id: uuidv4(),
        userId: user.id,
        amount: val,
        note: note.trim(),
        date: new Date().toISOString(),
      });
      refresh();
      toast(`Qo'shimcha to'lov qo'shildi: ${formatMoney(val)}`, 'success');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-sm">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--warning-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Plus size={18} color="var(--warning)" />
            </div>
            <h2>Qo'shimcha to'lov</h2>
          </div>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={20} /></button>
        </div>

        <form onSubmit={handleSave}>
          <div className="modal-body">
            <div style={{ background: 'var(--bg)', borderRadius: 10, padding: '12px 16px', marginBottom: 18 }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{user.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                Qo'shimcha qarzdorlik foydalanuvchi umumiy summasiga qo'shiladi
              </div>
            </div>

            {existing.length > 0 && (
              <div style={{ marginBottom: 18 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                  Avvalgi qo'shimcha qarzlar ({existing.length})
                </div>
                <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 10 }}>
                  {existing.map((f, i) => (
                    <div
                      key={f.id}
                      style={{
                        padding: '10px 12px',
                        borderTop: i === 0 ? 'none' : '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                        <span style={{ fontWeight: 700, color: 'var(--warning)' }}>{formatMoney(f.amount)}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{formatDateTime(f.date)}</span>
                      </div>
                      {f.note && (
                        <div style={{ fontSize: 13, color: 'var(--text)', wordBreak: 'break-word' }}>{f.note}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Qarzdorlik miqdori *</label>
              <input
                type="number"
                placeholder="Summa kiriting"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                min={1}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Izoh *</label>
              <input
                placeholder="Nima uchun? (majburiy)"
                value={note}
                onChange={e => setNote(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Bekor</button>
            <button type="submit" className="btn btn-primary" disabled={saving || !amount || !note.trim()}>
              Saqlash
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
