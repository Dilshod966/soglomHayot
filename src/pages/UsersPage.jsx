import { useState } from 'react';
import { Plus, Search, Edit2, Trash2, CreditCard, Eye, MoreVertical, Filter } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { deleteUser, calcUserTotal, getPaidAmount, getUserStatus, formatMoney, formatDate, calcWorkingDays, calcEndDate, getPaymentsByUser, getEffectiveSub } from '../utils/storage';
import UserModal from '../components/UserModal';
import PaymentModal from '../components/PaymentModal';

const STATUS_LABELS = { active: 'Faol', pending: 'Kutilmoqda', expired: 'Tugagan', inactive: 'Nofaol' };
const STATUS_BADGE = { active: 'badge-green', pending: 'badge-blue', expired: 'badge-red', inactive: 'badge-orange' };

export default function UsersPage() {
  const { users, refresh, toast } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [payUser, setPayUser] = useState(null);
  const [detailUser, setDetailUser] = useState(null);

  const filtered = users.filter(u => {
    const matchSearch = u.name?.toLowerCase().includes(search.toLowerCase()) ||
      u.login?.toLowerCase().includes(search.toLowerCase()) ||
      u.region?.toLowerCase().includes(search.toLowerCase());
    const status = getUserStatus(u);
    const matchFilter = filter === 'all' || status === filter;
    return matchSearch && matchFilter;
  });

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
      <div className="card" style={{ padding: '14px 16px', marginBottom: 20, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="search-box" style={{ flex: 1, minWidth: 200 }}>
          <Search size={16} />
          <input placeholder="Ism, login yoki viloyat bo'yicha qidirish..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {[['all','Hammasi'],['active','Faol'],['pending','Kutilmoqda'],['expired','Tugagan']].map(([val, label]) => (
            <button key={val} onClick={() => setFilter(val)}
              className={`btn btn-sm ${filter === val ? 'btn-primary' : 'btn-ghost'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="card hide-mobile">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>A'zo</th>
                <th>Viloyat / Tuman</th>
                <th>Boshlanish</th>
                <th>Tugash</th>
                <th>Kunlar</th>
                <th>To'lov holati</th>
                <th>Holat</th>
                <th>Amallar</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>A'zolar topilmadi</td></tr>
              ) : filtered.map((u, i) => {
                const total = calcUserTotal(u);
                const paid = getPaidAmount(u.id);
                const paidPct = total > 0 ? Math.round((paid/total)*100) : 0;
                const status = getUserStatus(u);
                const sub = getEffectiveSub(u);
                const endDate = calcEndDate(sub?.startDate, sub?.months, sub?.weekDays);
                const totalDays = calcWorkingDays(u);
                const initials = `${u.firstName?.[0]||''}${u.lastName?.[0]||''}`.toUpperCase();
                const colors = ['stat-icon-green','stat-icon-blue','stat-icon-orange','stat-icon-red'];
                const bgs = ['#dcfce7','#eff6ff','#fff7ed','#fef2f2'];
                const fgs = ['#16a34a','#3b82f6','#f97316','#ef4444'];
                const ci = i % 4;

                return (
                  <tr key={u.id}>
                    <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{i+1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar" style={{ background: bgs[ci], color: fgs[ci] }}>{initials}</div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{u.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>@{u.login}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: 13 }}>{u.region || '-'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.district || '-'}</div>
                    </td>
                    <td style={{ fontSize: 13 }}>{formatDate(sub?.startDate)}</td>
                    <td style={{ fontSize: 13 }}>{formatDate(endDate)}</td>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{totalDays}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{sub?.months} oy</div>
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
                    <td>
                      <span className={`badge ${STATUS_BADGE[status]}`}>{STATUS_LABELS[status]}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setDetailUser(u)} title="Ko'rish"><Eye size={15} /></button>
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
      <div style={{ display: 'none' }} className="show-mobile">
        {filtered.map((u, i) => {
          const total = calcUserTotal(u);
          const paid = getPaidAmount(u.id);
          const paidPct = total > 0 ? Math.round((paid/total)*100) : 0;
          const status = getUserStatus(u);
          const initials = `${u.firstName?.[0]||''}${u.lastName?.[0]||''}`.toUpperCase();
          return (
            <div key={u.id} className="user-card-mobile">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <div className="avatar" style={{ background: 'var(--primary-light)', color: 'var(--primary)', width: 44, height: 44, fontSize: 16 }}>{initials}</div>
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
              <div style={{ display: 'flex', gap: 8 }}>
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
      {payUser && <PaymentModal user={payUser} onClose={() => setPayUser(null)} />}
    </div>
  );
}

function UserDetailModal({ user, onClose, onEdit, onPay }) {
  const total = calcUserTotal(user);
  const paid = getPaidAmount(user.id);
  const paidPct = total > 0 ? Math.round((paid/total)*100) : 0;
  const payments = getPaymentsByUser(user.id);
  const sub = getEffectiveSub(user);
  const endDate = calcEndDate(sub?.startDate, sub?.months, sub?.weekDays);
  const { weekDaysFull } = require('../data/regions');
  const days = sub?.weekDays?.map(d => weekDaysFull[d]).join(', ') || '-';

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2>{user.name}</h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><Eye size={20} /></button>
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
