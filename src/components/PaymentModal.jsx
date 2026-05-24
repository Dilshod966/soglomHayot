import { useState } from 'react';
import { X, CreditCard, AlertCircle, Plus } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { addPayment, calcUserTotal, getPaidAmount, formatMoney, getSettings } from '../utils/storage';
import { useApp } from '../context/AppContext';

export default function PaymentModal({ user, onClose, onAddExtraFee }) {
  const { refresh, toast } = useApp();
  const settings = getSettings();
  const totalPrice = calcUserTotal(user);
  const paid = getPaidAmount(user.id);
  const remaining = totalPrice - paid;
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const handlePay = (e) => {
    e.preventDefault();
    const val = parseFloat(amount);
    if (!val || val <= 0) return toast("Summa kiriting!", 'error');
    if (val > remaining) return toast(`Maksimal to'lov: ${formatMoney(remaining)}`, 'error');

    addPayment({
      id: uuidv4(),
      userId: user.id,
      amount: val,
      note,
      date: new Date().toISOString(),
    });
    refresh();
    toast(`${formatMoney(val)} to'lov qilindi!`, 'success');
    onClose();
  };

  const paidPercent = totalPrice > 0 ? Math.round((paid / totalPrice) * 100) : 0;

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-sm">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CreditCard size={18} color="var(--primary)" />
            </div>
            <h2>To'lov qilish</h2>
          </div>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="modal-body">
          {/* User info */}
          <div style={{ background: 'var(--bg)', borderRadius: 10, padding: '12px 16px', marginBottom: 18 }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>{user.name}</div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Kunlik narx: {formatMoney(settings.dailyPrice || 15000)}
            </div>
          </div>

          {/* Progress */}
          <div style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>To'lov holati</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: paidPercent === 100 ? 'var(--primary)' : 'var(--text-primary)' }}>{paidPercent}%</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${paidPercent}%`, background: paidPercent === 100 ? 'var(--primary)' : 'var(--warning)' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, gap: 8 }}>
              <div style={{ flex: 1, background: 'var(--primary-light)', borderRadius: 8, padding: '10px 12px', textAlign: 'center' }}>
                <div style={{ fontSize: 12, color: 'var(--primary-dark)', marginBottom: 2 }}>To'langan</div>
                <div style={{ fontWeight: 800, color: 'var(--primary-dark)', fontSize: 14 }}>{formatMoney(paid)}</div>
              </div>
              <div style={{ flex: 1, background: remaining === 0 ? 'var(--primary-light)' : 'var(--warning-light)', borderRadius: 8, padding: '10px 12px', textAlign: 'center' }}>
                <div style={{ fontSize: 12, color: remaining === 0 ? 'var(--primary-dark)' : 'var(--warning)', marginBottom: 2 }}>Qoldiq</div>
                <div style={{ fontWeight: 800, color: remaining === 0 ? 'var(--primary-dark)' : 'var(--warning)', fontSize: 14 }}>{formatMoney(remaining)}</div>
              </div>
              <div style={{ flex: 1, background: 'var(--bg)', borderRadius: 8, padding: '10px 12px', textAlign: 'center', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 2 }}>Jami</div>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{formatMoney(totalPrice)}</div>
              </div>
            </div>
          </div>

          {remaining === 0 ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--primary-light)', borderRadius: 10, padding: '14px 16px', color: 'var(--primary-dark)', fontWeight: 600, marginBottom: 16 }}>
                ✅ To'lov to'liq amalga oshirilgan!
              </div>
              <div className="modal-footer" style={{ padding: '0', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => { onClose(); onAddExtraFee?.(user); }}
                  title="Qo'shimcha to'lov qo'shish"
                  style={{ marginRight: 'auto', background: 'var(--warning-light)', color: 'var(--warning)', border: '1.5px solid var(--warning)' }}
                >
                  <Plus size={16} /> Qo'shimcha to'lov
                </button>
                <button type="button" className="btn btn-secondary" onClick={onClose}>Yopish</button>
              </div>
            </>
          ) : (
            <form onSubmit={handlePay}>
              <div className="form-group">
                <label className="form-label">To'lov summasi (max: {formatMoney(remaining)})</label>
                <input
                  type="number"
                  placeholder="Summa kiriting"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  min={1}
                  max={remaining}
                  required
                />
                {/* Quick amounts */}
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  {[remaining, Math.round(remaining/2), Math.round(remaining/3)].filter((v,i,a) => v > 0 && a.indexOf(v) === i).slice(0,3).map(v => (
                    <button type="button" key={v} className="btn btn-sm btn-ghost" onClick={() => setAmount(v)}>
                      {formatMoney(v)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Izoh (ixtiyoriy)</label>
                <input placeholder="Naqd, karta, boshqa..." value={note} onChange={e => setNote(e.target.value)} />
              </div>

              {parseFloat(amount) > remaining && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>
                  <AlertCircle size={15} />
                  Summa qoldiqdan oshib ketmasligi kerak!
                </div>
              )}

              <div className="modal-footer" style={{ padding: '0', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => { onClose(); onAddExtraFee?.(user); }}
                  title="Qo'shimcha to'lov qo'shish"
                  style={{ marginRight: 'auto', background: 'var(--warning-light)', color: 'var(--warning)', border: '1.5px solid var(--warning)' }}
                >
                  <Plus size={16} /> Qo'shimcha to'lov
                </button>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-secondary" onClick={onClose}>Bekor</button>
                  <button type="submit" className="btn btn-primary" disabled={!amount || parseFloat(amount) > remaining}>
                    To'lash
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>

    </div>
  );
}
