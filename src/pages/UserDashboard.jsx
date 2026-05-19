import { useState, useEffect } from 'react';
import { LogOut, Dumbbell, Clock, Calendar, DollarSign, CheckCircle, AlertCircle, Bell } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calcUserTotal, getPaidAmount, calcWorkingDays, getAttendedDays, getRemainingDays, formatMoney, formatDate, getSettings, getUserStatus } from '../utils/storage';
import { weekDaysFull } from '../data/regions';

export default function UserDashboard() {
  const { currentUser, logout } = useApp();
  const [showNotif, setShowNotif] = useState(false);

  const user = currentUser;
  const settings = getSettings();
  const total = calcUserTotal(user);
  const paid = getPaidAmount(user.id);
  const remaining = total - paid;
  const paidPct = total > 0 ? Math.round((paid/total)*100) : 0;
  const totalDays = calcWorkingDays(user);
  const attended = getAttendedDays(user);
  const remainingDays = getRemainingDays(user);
  const status = getUserStatus(user);

  const endDate = user.startDate && user.months ? (() => {
    const d = new Date(user.startDate); d.setMonth(d.getMonth() + parseInt(user.months)); return d.toISOString().split('T')[0];
  })() : '';

  const daysToEnd = endDate ? Math.ceil((new Date(endDate) - new Date()) / (1000*60*60*24)) : 0;

  // Notification logic
  const notifications = [];
  if (remaining > 0) notifications.push({ type: 'warning', msg: `To'lov qoldig'i: ${formatMoney(remaining)}` });
  if (daysToEnd >= 0 && daysToEnd <= 7) notifications.push({ type: 'alert', msg: `Muddatingiz ${daysToEnd} kun ichida tugaydi!` });
  if (status === 'expired') notifications.push({ type: 'danger', msg: 'Muddatingiz tugagan. Admin bilan bog\'laning!' });

  // Today's schedule
  const today = new Date();
  const dayNames = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
  const todayKey = dayNames[today.getDay()];
  const hasTrainingToday = user.weekDays?.includes(todayKey);

  const initials = `${user.firstName?.[0]||''}${user.lastName?.[0]||''}`.toUpperCase();

  return (
    <div className="user-dashboard">
      {/* Header */}
      <div className="user-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 44, height: 44, borderRadius: '50%',
            background: 'linear-gradient(135deg, #16a34a, #4ade80)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 800, fontSize: 16, color: 'white'
          }}>{initials}</div>
          <div>
            <div style={{ color: 'white', fontWeight: 700, fontSize: 16 }}>{user.name}</div>
            <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>
              {settings.centerName || "Sog'lom Hayot"}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: status === 'active' ? '#4ade80' : '#f87171' }} />
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
              {status === 'active' ? 'Faol' : status === 'expired' ? 'Tugagan' : 'Kutilmoqda'}
            </span>
          </div>
          {notifications.length > 0 && (
            <button onClick={() => setShowNotif(p => !p)} style={{ position: 'relative', background: 'rgba(255,255,255,0.1)', border: 'none', cursor: 'pointer', padding: '8px', borderRadius: 8, color: 'white' }}>
              <Bell size={18} />
              <span style={{ position: 'absolute', top: 4, right: 4, width: 8, height: 8, background: '#ef4444', borderRadius: '50%' }} />
            </button>
          )}
          <button onClick={logout} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', cursor: 'pointer', padding: '8px', borderRadius: 8, color: 'white' }}>
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* Notifications dropdown */}
      {showNotif && notifications.length > 0 && (
        <div style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {notifications.map((n, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 10, background: n.type === 'danger' ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)', border: `1px solid ${n.type === 'danger' ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.3)'}` }}>
              <AlertCircle size={16} color={n.type === 'danger' ? '#f87171' : '#fbbf24'} />
              <span style={{ color: 'white', fontSize: 14 }}>{n.msg}</span>
            </div>
          ))}
        </div>
      )}

      {/* Today's Training Banner */}
      {hasTrainingToday && (
        <div style={{ background: 'linear-gradient(135deg, rgba(22,163,74,0.3), rgba(74,222,128,0.15))', border: '1px solid rgba(74,222,128,0.3)', borderRadius: 16, padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 50, height: 50, borderRadius: 14, background: 'rgba(74,222,128,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Dumbbell size={24} color="#4ade80" />
          </div>
          <div>
            <div style={{ color: '#4ade80', fontSize: 14, fontWeight: 700 }}>Bugun mashg'ulot bor! 💪</div>
            <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 20, fontWeight: 800 }}>
              {user.startTime || '08:00'}
            </div>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>{settings.address || 'Sport markazi'}</div>
          </div>
        </div>
      )}

      {!hasTrainingToday && (
        <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
          <Calendar size={22} color="rgba(255,255,255,0.3)" />
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>Bugun mashg'ulot yo'q. Dam oling! 😊</div>
        </div>
      )}

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div className="user-card">
          <h3><Clock size={13} style={{ display: 'inline', marginRight: 4 }} />Jami kunlar</h3>
          <div className="user-stat-value">{totalDays}</div>
          <div className="user-stat-sub">{user.months} oy davomida</div>
        </div>
        <div className="user-card">
          <h3><CheckCircle size={13} style={{ display: 'inline', marginRight: 4 }} />Qolgan kunlar</h3>
          <div className="user-stat-value" style={{ color: remainingDays <= 5 ? '#f87171' : '#4ade80' }}>{remainingDays}</div>
          <div className="user-stat-sub">{attended} kun bo'lindi</div>
        </div>
      </div>

      {/* Payment status */}
      <div className="user-card">
        <h3><DollarSign size={13} style={{ display: 'inline', marginRight: 4 }} />To'lov holati</h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 }}>
          <div>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>To'langan</div>
            <div style={{ color: '#4ade80', fontSize: 22, fontWeight: 800 }}>{formatMoney(paid)}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Jami</div>
            <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 18, fontWeight: 700 }}>{formatMoney(total)}</div>
          </div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: 99, height: 8, overflow: 'hidden' }}>
          <div style={{ height: '100%', background: 'linear-gradient(90deg, #16a34a, #4ade80)', borderRadius: 99, width: `${paidPct}%`, transition: 'width 0.5s' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 13 }}>
          <span style={{ color: 'rgba(255,255,255,0.4)' }}>{paidPct}% to'langan</span>
          {remaining > 0 && <span style={{ color: '#fbbf24' }}>Qoldi: {formatMoney(remaining)}</span>}
          {remaining === 0 && <span style={{ color: '#4ade80' }}>✅ To'liq to'landi</span>}
        </div>
      </div>

      {/* Schedule */}
      <div className="user-card">
        <h3><Calendar size={13} style={{ display: 'inline', marginRight: 4 }} />Mashg'ulot jadvali</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {['monday','tuesday','wednesday','thursday','friday','saturday','sunday'].map(d => {
            const active = user.weekDays?.includes(d);
            const isToday = d === todayKey;
            return (
              <div key={d} style={{
                padding: '8px 12px', borderRadius: 10, fontSize: 13, fontWeight: 600,
                background: isToday && active ? '#16a34a' : active ? 'rgba(22,163,74,0.2)' : 'rgba(255,255,255,0.05)',
                color: active ? (isToday ? 'white' : '#4ade80') : 'rgba(255,255,255,0.2)',
                border: `1px solid ${active ? 'rgba(74,222,128,0.3)' : 'rgba(255,255,255,0.05)'}`,
              }}>
                {weekDaysFull[d]?.slice(0,3)}
                {isToday && <span style={{ marginLeft: 4 }}>●</span>}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'rgba(255,255,255,0.05)', borderRadius: 10 }}>
          <Clock size={18} color="rgba(255,255,255,0.4)" />
          <div>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>Boshlanish vaqti</div>
            <div style={{ color: 'white', fontSize: 18, fontWeight: 700 }}>{user.startTime || '08:00'}</div>
          </div>
        </div>
      </div>

      {/* Dates */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div className="user-card">
          <h3>Boshlanish</h3>
          <div style={{ color: 'white', fontSize: 16, fontWeight: 700 }}>{formatDate(user.startDate)}</div>
        </div>
        <div className="user-card">
          <h3>Tugash</h3>
          <div style={{ color: daysToEnd <= 7 ? '#f87171' : 'white', fontSize: 16, fontWeight: 700 }}>{formatDate(endDate)}</div>
          {daysToEnd >= 0 && <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 2 }}>{daysToEnd} kun qoldi</div>}
        </div>
      </div>

      {/* Center info */}
      <div style={{ padding: '14px 16px', borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}>
        <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12 }}>Sport markazi</div>
        <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14, fontWeight: 600 }}>{settings.centerName || "Sog'lom Hayot"}</div>
        {settings.phone && <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 13 }}>{settings.phone}</div>}
      </div>
    </div>
  );
}
