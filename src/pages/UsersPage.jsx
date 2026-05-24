import { useState } from 'react';
import { Plus, Search, Edit2, Trash2, CreditCard, Eye, MoreVertical, Filter, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { deleteUser, calcUserTotal, getPaidAmount, getUserStatus, formatMoney, formatDate, calcWorkingDays, calcEndDate, getPaymentsByUser, getEffectiveSub, getSubscriptions } from '../utils/storage';
import Avatar from '../components/Avatar';
import UserModal from '../components/UserModal';
import PaymentModal from '../components/PaymentModal';
import ExtraFeeModal from '../components/ExtraFeeModal';
import CalendarModal from '../components/CalendarModal';
import { weekDaysFull } from '../data/regions';

const STATUS_LABELS = { active: 'Faol', pending: 'Kutilmoqda', expired: 'Tugagan', inactive: 'Nofaol' };
const STATUS_BADGE = { active: 'badge-green', pending: 'badge-blue', expired: 'badge-red', inactive: 'badge-orange' };

export default function UsersPage() {
  const { users, refresh, toast, currentUser } = useApp();
  const isHelper = currentUser?.role === 'helper';
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [genderFilter, setGenderFilter] = useState('all'); // 'all' | 'male' | 'female'
  const [ageSort, setAgeSort] = useState(0);    // 0=off, 1=asc, 2=desc
  const [paySort, setPaySort] = useState(0);    // 0=off, 1=asc(oz→ko'p), 2=desc(ko'p→oz)
  const [showAdd, setShowAdd] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [payUser, setPayUser] = useState(null);
  const [extraFeeUser, setExtraFeeUser] = useState(null);
  const [detailUser, setDetailUser] = useState(null);
  const [calendarUser, setCalendarUser] = useState(null);

  const cycleSort = (cur, set) => set(cur === 0 ? 1 : cur === 1 ? 2 : 0);

  const getAge = u => {
    if (!u.birthYear) return null;
    return new Date().getFullYear() - parseInt(u.birthYear);
  };

  const q = search.trim().toLowerCase();
  const qDigits = q.replace(/\D/g, '');
  const helperHidden = isHelper && q.length < 3;
  let filtered = helperHidden ? [] : users.filter(u => {
    const matchSearch = isHelper
      ? u.name?.toLowerCase().includes(q)
      : (!q ||
          u.name?.toLowerCase().includes(q) ||
          u.login?.toLowerCase().includes(q) ||
          u.region?.toLowerCase().includes(q) ||
          u.mahalla?.toLowerCase().includes(q) ||
          (qDigits && u.jshshr?.includes(qDigits)) ||
          (qDigits && u.phone?.replace(/\D/g, '').includes(qDigits)));
    const status = getUserStatus(u);
    const matchFilter = filter === 'all' || status === filter;
    const matchGender = genderFilter === 'all' || u.gender === genderFilter;
    return matchSearch && matchFilter && matchGender;
  });

  // Apply sorts (pay sort takes priority if both active, else age sort)
  if (paySort !== 0) {
    filtered = [...filtered].sort((a, b) => {
      const aDebt = calcUserTotal(a) - getPaidAmount(a.id);
      const bDebt = calcUserTotal(b) - getPaidAmount(b.id);
      return paySort === 1 ? aDebt - bDebt : bDebt - aDebt;
    });
  } else if (ageSort !== 0) {
    filtered = [...filtered].sort((a, b) => {
      const aAge = getAge(a) ?? 0;
      const bAge = getAge(b) ?? 0;
      return ageSort === 1 ? aAge - bAge : bAge - aAge;
    });
  }

  const handleDelete = (u) => {
    if (!confirm(`${u.name} o'chirilsinmi?`)) return;
    deleteUser(u.id);
    refresh();
    toast("Foydalanuvchi o'chirildi", 'info');
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Foydalanuvchilar</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 3 }}>{users.length} ta a'zo ro'yxatga olingan</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={18} /> Yangi a'zo
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: '14px 16px', marginBottom: 20 }}>
        {/* Row 1: search + status */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
          <div className="search-box" style={{ flex: 1, minWidth: 200 }}>
            <Search size={16} />
            <input placeholder="Ism, telefon, mahalla yoki JSHSHR bo'yicha qidirish..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[['all','Hammasi'],['active','Faol'],['pending','Kutilmoqda'],['expired','Tugagan']].map(([val, label]) => (
              <button key={val} onClick={() => setFilter(val)}
                className={`btn btn-sm ${filter === val ? 'btn-primary' : 'btn-ghost'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: extra filters */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', paddingTop: 10, borderTop: '1px solid var(--border)' }}>
          {/* Gender */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, whiteSpace: 'nowrap' }}>Jinsi:</span>
            {[['all','Hammasi'],['male','Erkak'],['female','Ayol']].map(([val, label]) => (
              <button key={val} onClick={() => setGenderFilter(val)}
                className={`btn btn-sm ${genderFilter === val ? 'btn-primary' : 'btn-ghost'}`}
                style={{ fontSize: 12, padding: '4px 10px' }}>
                {label}
              </button>
            ))}
          </div>

          <div style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 4px' }} />

          {/* Age sort */}
          <button
            onClick={() => cycleSort(ageSort, setAgeSort)}
            className={`btn btn-sm ${ageSort !== 0 ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: 12, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 4 }}
          >
            Yoshi
            {ageSort === 0 && <span style={{ opacity: 0.5, fontSize: 11 }}>↕</span>}
            {ageSort === 1 && <span>↑</span>}
            {ageSort === 2 && <span>↓</span>}
          </button>

          {/* Pay sort */}
          <button
            onClick={() => cycleSort(paySort, setPaySort)}
            className={`btn btn-sm ${paySort !== 0 ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: 12, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 4 }}
          >
            Qarz
            {paySort === 0 && <span style={{ opacity: 0.5, fontSize: 11 }}>↕</span>}
            {paySort === 1 && <span>↑ oz→ko'p</span>}
            {paySort === 2 && <span>↓ ko'p→oz</span>}
          </button>

          {/* Reset extra filters */}
          {(genderFilter !== 'all' || ageSort !== 0 || paySort !== 0) && (
            <button
              onClick={() => { setGenderFilter('all'); setAgeSort(0); setPaySort(0); }}
              className="btn btn-sm btn-ghost"
              style={{ fontSize: 12, padding: '4px 10px', color: 'var(--danger)' }}
            >
              ✕ Tozalash
            </button>
          )}

          <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>
            {filtered.length} ta natija
          </span>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="card hide-mobile">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ paddingLeft: 10, paddingRight: 10 }}>#</th>
                <th>A'zo</th>
                <th className="col-region">Manzil</th>
                <th className="col-dates">Boshlash</th>
                <th className="col-dates">Tugash</th>
                <th className="col-days">Kunlar</th>
                <th>To'lov holati</th>
                <th className="col-status">Holat</th>
                <th>Amallar</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>{helperHidden ? "Foydalanuvchini ko'rish uchun ism familiyadan kamida 3 ta belgi kiriting" : "A'zolar topilmadi"}</td></tr>
              ) : filtered.map((u, i) => {
                const total = calcUserTotal(u);
                const paid = getPaidAmount(u.id);
                const paidPct = total > 0 ? Math.round((paid/total)*100) : 0;
                const status = getUserStatus(u);
                const sub = getEffectiveSub(u);
                const subs = getSubscriptions(u);
                const lastSub = subs.length > 0 ? subs[subs.length - 1] : sub;
                const endDate = calcEndDate(lastSub?.startDate, lastSub?.months, lastSub?.weekDays, lastSub?.extraSessions);
                const totalDays = subs.reduce((sum, s) => sum + (parseInt(s.months || '0') * 12), 0);
                const totalMonths = subs.reduce((sum, s) => sum + parseInt(s.months || '0'), 0);
                const colors = ['stat-icon-green','stat-icon-blue','stat-icon-orange','stat-icon-red'];
                const bgs = ['#dcfce7','#eff6ff','#fff7ed','#fef2f2'];
                const fgs = ['#16a34a','#3b82f6','#f97316','#ef4444'];
                const ci = i % 4;

                return (
                  <tr key={u.id}>
                    <td style={{ color: 'var(--text-muted)', fontSize: 13, paddingLeft: 10, paddingRight: 10 }}>{i+1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Avatar user={u} bg={bgs[ci]} color={fgs[ci]} />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{u.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>@{u.login}</div>
                        </div>
                      </div>
                    </td>
                    <td className="col-region">
                      <div style={{ fontSize: 13 }}>{u.region || '-'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {u.district || '-'}{u.mahalla ? `, ${/mfy/i.test(u.mahalla) ? u.mahalla : `${u.mahalla} MFY`}` : ''}
                      </div>
                    </td>
                    <td className="col-dates" style={{ fontSize: 13 }}>{formatDate(sub?.startDate)}</td>
                    <td className="col-dates" style={{ fontSize: 13 }}>{formatDate(endDate)}</td>
                    <td className="col-days">
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{totalDays}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{totalMonths} oy</div>
                    </td>
                    <td style={{ minWidth: 140 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                        <span style={{ color: 'var(--text-muted)' }}>{formatMoney(paid)}</span>
                        <span style={{ fontWeight: 700, color: paidPct === 100 ? 'var(--primary)' : 'var(--warning)' }}>{paidPct}%</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${paidPct}%`, background: paidPct===100 ? 'var(--primary)' : 'var(--warning)' }} />
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>/{formatMoney(total)}</div>
                    </td>
                    <td className="col-status">
                      <span className={`badge ${STATUS_BADGE[status]}`}>{STATUS_LABELS[status]}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setCalendarUser(u)} title="Jadval"><Eye size={15} /></button>
                        <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setEditUser(u)} title="Tahrirlash"><Edit2 size={15} /></button>
                        <button className="btn btn-icon btn-sm" style={{ background: 'var(--primary-light)', color: 'var(--primary)', border: 'none' }} onClick={() => setPayUser(u)} title="To'lov">
                          <CreditCard size={15} />
                        </button>
                        <button className="btn btn-icon btn-sm" style={{ background: 'var(--danger-light)', color: 'var(--danger)', border: 'none' }} onClick={() => handleDelete(u)} title="O'chirish">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="show-mobile">
        {filtered.length === 0 && (
          <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>{helperHidden ? "Foydalanuvchini ko'rish uchun ism familiyadan kamida 3 ta belgi kiriting" : "A'zolar topilmadi"}</div>
        )}
        {filtered.map((u, i) => {
          const total = calcUserTotal(u);
          const paid = getPaidAmount(u.id);
          const paidPct = total > 0 ? Math.round((paid/total)*100) : 0;
          const status = getUserStatus(u);
          return (
            <div key={u.id} className="user-card-mobile">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <Avatar user={u} size={44} fontSize={16} bg="var(--primary-light)" color="var(--primary)" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700 }}>{u.name}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>@{u.login}</div>
                </div>
                <span className={`badge ${STATUS_BADGE[status]}`}>{STATUS_LABELS[status]}</span>
              </div>
              <div style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>To'lov: {formatMoney(paid)} / {formatMoney(total)}</span>
                  <span style={{ fontWeight: 700, color: paidPct===100?'var(--primary)':'var(--warning)' }}>{paidPct}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${paidPct}%`, background: paidPct===100?'var(--primary)':'var(--warning)' }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn btn-sm btn-secondary" style={{ flex: 1 }} onClick={() => setCalendarUser(u)}><Eye size={14} /> Ko'rish</button>
                <button className="btn btn-sm btn-ghost" style={{ flex: 1 }} onClick={() => setEditUser(u)}><Edit2 size={14} /> Tahrirlash</button>
                <button className="btn btn-sm btn-primary" style={{ flex: 1 }} onClick={() => setPayUser(u)}><CreditCard size={14} /> To'lov</button>
                <button className="btn btn-icon btn-sm" style={{ background: 'var(--danger-light)', color: 'var(--danger)', border: 'none' }} onClick={() => handleDelete(u)}><Trash2 size={14} /></button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detail Modal */}
      {detailUser && <UserDetailModal user={detailUser} onClose={() => setDetailUser(null)} onEdit={() => { setEditUser(detailUser); setDetailUser(null); }} onPay={() => { setPayUser(detailUser); setDetailUser(null); }} />}

      {showAdd && <UserModal onClose={() => setShowAdd(false)} />}
      {editUser && <UserModal user={editUser} onClose={() => setEditUser(null)} />}
      {payUser && <PaymentModal user={payUser} onClose={() => setPayUser(null)} onAddExtraFee={(u) => setExtraFeeUser(u)} />}
      {extraFeeUser && <ExtraFeeModal user={extraFeeUser} onClose={() => setExtraFeeUser(null)} />}
      {calendarUser && <CalendarModal user={calendarUser} onClose={() => setCalendarUser(null)} />}
    </div>
  );
}

function UserDetailModal({ user, onClose, onEdit, onPay }) {
  const total = calcUserTotal(user);
  const paid = getPaidAmount(user.id);
  const paidPct = total > 0 ? Math.round((paid/total)*100) : 0;
  const payments = getPaymentsByUser(user.id);
  const sub = getEffectiveSub(user);
  const endDate = calcEndDate(sub?.startDate, sub?.months, sub?.weekDays, sub?.extraSessions);
  const days = sub?.weekDays?.map(d => weekDaysFull[d]).join(', ') || '-';

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2>{user.name}</h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
            {[
              ['Login', `@${user.login}`],
              ['Viloyat', user.region || '-'],
              ['Tuman', user.district || '-'],
              ['Boshlanish', formatDate(sub?.startDate)],
              ['Tugash', formatDate(endDate)],
              ['Muddati', `${sub?.months} oy`],
              ['Mashg\'ulot vaqti', sub?.startTime || '-'],
              ['Kelish kunlari', days],
            ].map(([k, v]) => (
              <div key={k} style={{ background: 'var(--bg)', borderRadius: 8, padding: '10px 12px' }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>{k}</div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{v}</div>
              </div>
            ))}
          </div>

          <div style={{ background: 'var(--primary-light)', borderRadius: 10, padding: '12px 16px', marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 14, color: 'var(--primary-dark)', fontWeight: 600 }}>To'lov: {paidPct}%</span>
              <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--primary-dark)' }}>{formatMoney(paid)} / {formatMoney(total)}</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${paidPct}%`, background: 'var(--primary)' }} />
            </div>
          </div>

          {payments.length > 0 && (
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: 'var(--text-secondary)' }}>TO'LOV TARIXI</div>
              {payments.map(p => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
                  <div>
                    <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{formatMoney(p.amount)}</span>
                    {p.note && <span style={{ color: 'var(--text-muted)', fontSize: 12, marginLeft: 8 }}>({p.note})</span>}
                  </div>
                  <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{formatDate(p.date)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Yopish</button>
          <button className="btn btn-ghost" onClick={onEdit}><Edit2 size={15} /> Tahrirlash</button>
          <button className="btn btn-primary" onClick={onPay}><CreditCard size={15} /> To'lov</button>
        </div>
      </div>
    </div>
  );
}
