import { Users, DollarSign, TrendingUp, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calcUserTotal, getPaidAmount, getUserStatus, formatMoney, getRemainingDays, calcEndDate, getEffectiveSub } from '../utils/storage';
import { getTodayStr } from '../utils/time';

export default function Dashboard() {
  const { users, settings } = useApp();

  const activeUsers = users.filter(u => getUserStatus(u) === 'active');
  const expiredUsers = users.filter(u => getUserStatus(u) === 'expired');
  const pendingUsers = users.filter(u => getUserStatus(u) === 'pending');

  const totalExpected = users.reduce((s, u) => s + calcUserTotal(u), 0);
  const totalCollected = users.reduce((s, u) => s + getPaidAmount(u.id), 0);
  const totalDebt = totalExpected - totalCollected;

  // Users with debt
  const debtors = users.filter(u => {
    const debt = calcUserTotal(u) - getPaidAmount(u.id);
    return debt > 0 && getUserStatus(u) === 'active';
  }).slice(0, 5);

  // Expiring soon (within 7 days) — date string diff in Tashkent time
  const todayStr = getTodayStr();
  const expiringSoon = users.filter(u => {
    const sub = getEffectiveSub(u);
    if (!sub?.startDate || !sub?.months) return false;
    const endStr = calcEndDate(sub.startDate, sub.months, sub.weekDays);
    if (!endStr) return false;
    const diff = (new Date(endStr + 'T00:00:00Z') - new Date(todayStr + 'T00:00:00Z')) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 7;
  });

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Bosh sahifa</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 3 }}>
          Sport markazingizning umumiy holati
        </p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon stat-icon-green">
            <Users size={24} />
          </div>
          <div>
            <div className="stat-value">{users.length}</div>
            <div className="stat-label">Jami a'zolar</div>
            <div style={{ fontSize: 12, color: 'var(--primary)', marginTop: 2 }}>{activeUsers.length} faol</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-icon-blue">
            <DollarSign size={24} />
          </div>
          <div>
            <div className="stat-value" style={{ fontSize: 18 }}>{formatMoney(totalCollected)}</div>
            <div className="stat-label">Yig'ilgan to'lovlar</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              Kutilayotgan: {formatMoney(totalExpected)}
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-icon-orange">
            <TrendingUp size={24} />
          </div>
          <div>
            <div className="stat-value" style={{ fontSize: 18 }}>{formatMoney(totalDebt)}</div>
            <div className="stat-label">Umumiy qarz</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{debtors.length} ta qarzdor</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-icon-red">
            <Clock size={24} />
          </div>
          <div>
            <div className="stat-value">{expiringSoon.length}</div>
            <div className="stat-label">Tez muddati tugaydi</div>
            <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 2 }}>7 kun ichida</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Status overview */}
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>A'zolar holati</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { label: 'Faol', count: activeUsers.length, color: 'var(--primary)', bg: 'var(--primary-light)', icon: CheckCircle },
              { label: 'Kutilmoqda', count: pendingUsers.length, color: 'var(--info)', bg: 'var(--info-light)', icon: Clock },
              { label: 'Muddati tugagan', count: expiredUsers.length, color: 'var(--danger)', bg: 'var(--danger-light)', icon: AlertCircle },
            ].map(s => (
              <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <s.icon size={18} color={s.color} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: 500 }}>{s.label}</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: s.color }}>{s.count}</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: users.length ? `${(s.count/users.length)*100}%` : '0%', background: s.color }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Debtors */}
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Qarzdorlar</h3>
          {debtors.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)' }}>
              <CheckCircle size={32} color="var(--primary)" style={{ margin: '0 auto 8px', display: 'block' }} />
              Barcha to'lovlar amalga oshirilgan!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {debtors.map(u => {
                const debt = calcUserTotal(u) - getPaidAmount(u.id);
                const initials = `${u.firstName?.[0] || ''}${u.lastName?.[0] || ''}`.toUpperCase();
                return (
                  <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="avatar" style={{ background: 'var(--danger-light)', color: 'var(--danger)' }}>{initials}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{u.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--danger)', fontWeight: 600 }}>-{formatMoney(debt)}</div>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{getRemainingDays(u)} kun qoldi</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Expiring soon */}
      {expiringSoon.length > 0 && (
        <div className="card" style={{ padding: 20, marginTop: 20, borderLeft: '4px solid var(--warning)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <AlertCircle size={18} color="var(--warning)" />
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Tez muddati tugaydiganlar</h3>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {expiringSoon.map(u => {
              const sub = getEffectiveSub(u);
              const endStr = calcEndDate(sub?.startDate, sub?.months, sub?.weekDays);
              const days = endStr ? Math.ceil((new Date(endStr + 'T00:00:00Z') - new Date(todayStr + 'T00:00:00Z')) / (1000*60*60*24)) : 0;
              return (
                <div key={u.id} style={{ background: 'var(--warning-light)', border: '1px solid #fcd34d', borderRadius: 10, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="avatar" style={{ background: '#fef3c7', color: '#d97706', width: 32, height: 32, fontSize: 12 }}>
                    {`${u.firstName?.[0] || ''}${u.lastName?.[0] || ''}`.toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{u.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--warning)' }}>{days} kun qoldi</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
