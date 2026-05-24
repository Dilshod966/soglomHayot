import { useState } from 'react';
import { Users, DollarSign, TrendingUp, AlertCircle, CheckCircle, Clock, UserPlus, UserCheck, X, Eye, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calcUserTotal, calcUserDebt, getPaidAmount, getUserStatus, formatMoney, getRemainingDays, calcEndDate, getEffectiveSub, isTrainingDay, getAttendanceDates, getExpiredAttendancesToday, getPayments, getSubscriptions, getExtraFeesByUser, getExtraFeesSum, getPaymentsByUser, formatDate } from '../utils/storage';
import { getTodayStr, getNow, tzDateStr } from '../utils/time';
import Avatar from '../components/Avatar';
import CalendarModal from '../components/CalendarModal';

export default function Dashboard() {
  const { users, settings, currentUser } = useApp();
  const isHelper = currentUser?.role === 'helper';
  const [listModal, setListModal] = useState(null); // { title, users }
  const [calendarUser, setCalendarUser] = useState(null);
  const [collectedOpen, setCollectedOpen] = useState(false);
  const [debtorUser, setDebtorUser] = useState(null);

  const activeUsers = users.filter(u => getUserStatus(u) === 'active');
  const expiredUsers = users.filter(u => getUserStatus(u) === 'expired');
  const pendingUsers = users.filter(u => getUserStatus(u) === 'pending');

  const totalExpected = users.reduce((s, u) => s + calcUserTotal(u), 0);
  const totalCollected = users.reduce((s, u) => s + getPaidAmount(u.id), 0);

  // Qarz — faqat faollashgan obunalar bo'yicha (hali faol bo'lmaganlar hisobga olinmaydi)
  const userDebts = users.map(u => ({ u, debt: calcUserDebt(u) }));

  // Helper uchun: faqat 5 kundan kam qolgan a'zolar bo'yicha qarz
  const debtorsAll = userDebts
    .filter(x => x.debt > 0 && getUserStatus(x.u) === 'active')
    .sort((a, b) => b.debt - a.debt);
  const debtorsLowDays = debtorsAll.filter(x => getRemainingDays(x.u) <= 5);

  const totalDebt = isHelper
    ? debtorsLowDays.reduce((s, x) => s + x.debt, 0)
    : userDebts.reduce((s, x) => s + Math.max(0, x.debt), 0);

  const debtors = isHelper ? debtorsLowDays : debtorsAll;

  // Yangi a'zolar — qo'shilgan sanasi bo'yicha (kunlik/haftalik/oylik)
  const now = getNow();
  const dow = now.getUTCDay(); // 0=Yak ... 6=Shanba
  const mondayOffset = dow === 0 ? 6 : dow - 1;
  const weekStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - mondayOffset));
  const weekStartStr = `${weekStart.getUTCFullYear()}-${String(weekStart.getUTCMonth() + 1).padStart(2, '0')}-${String(weekStart.getUTCDate()).padStart(2, '0')}`;
  const monthStartStr = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-01`;

  // A'zoning qo'shilgan sanasi: createdAt, bo'lmasa eng erta obuna boshlanish sanasi
  const joinDateStr = (u) => {
    if (u.createdAt) return tzDateStr(u.createdAt);
    const dates = (u.subscriptions || []).map(s => s.startDate).filter(Boolean).sort();
    return dates[0] || null;
  };

  const memberJoinDates = users
    .filter(u => u.role !== 'admin')
    .map(joinDateStr)
    .filter(Boolean);

  // Expiring soon (within 7 days) — date string diff in Tashkent time
  const todayStr = getTodayStr();

  const newToday = memberJoinDates.filter(d => d === todayStr).length;
  const newThisWeek = memberJoinDates.filter(d => d >= weekStartStr && d <= todayStr).length;
  const newThisMonth = memberJoinDates.filter(d => d >= monthStartStr && d <= todayStr).length;
  const expiringSoon = users.filter(u => {
    const sub = getEffectiveSub(u);
    if (!sub?.startDate || !sub?.months) return false;
    const endStr = calcEndDate(sub.startDate, sub.months, sub.weekDays, sub.extraSessions);
    if (!endStr) return false;
    const diff = (new Date(endStr + 'T00:00:00Z') - new Date(todayStr + 'T00:00:00Z')) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 7;
  });

  // Bugungi davomat: kelishi kerak bo'lganlar (faol + bugun mashg'ulot kuni)
  // va ulardan face ID dan o'tib kelganlar.
  const expectedToday = activeUsers.filter(u => {
    const sub = getEffectiveSub(u);
    return sub && isTrainingDay(sub, todayStr);
  });
  const cameToday = expectedToday.filter(u => getAttendanceDates(u.id).has(todayStr));
  const notCameToday = expectedToday.filter(u => !getAttendanceDates(u.id).has(todayStr));

  // Bugun obunasi tugagan holatda Face ID dan o'tganlar (Kiosk ogohlantirish bergan)
  const expiredFaceToday = getExpiredAttendancesToday();

  const fullName = (u) => u.name || [u.firstName, u.lastName].filter(Boolean).join(' ') || `@${u.login}`;

  // Joriy yildagi oylar bo'yicha statistika (yig'ilgan to'lovlar modali uchun)
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth(); // 0-11
  const monthNames = ['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentyabr','Oktyabr','Noyabr','Dekabr'];
  const allPayments = getPayments();
  const monthlyStats = monthNames.map((name, m) => {
    const mm = String(m + 1).padStart(2, '0');
    const firstDay = `${currentYear}-${mm}-01`;
    const lastDay = `${currentYear}-${mm}-${new Date(Date.UTC(currentYear, m + 1, 0)).getUTCDate()}`;
    const collected = allPayments
      .filter(p => p.date && p.date >= firstDay && p.date <= lastDay)
      .reduce((s, p) => s + (p.amount || 0), 0);
    const activeCount = users.filter(u => {
      const subs = u.subscriptions || [];
      return subs.some(sub => {
        if (!sub.startDate) return false;
        const endStr = calcEndDate(sub.startDate, sub.months, sub.weekDays, sub.extraSessions);
        if (!endStr) return false;
        return sub.startDate <= lastDay && endStr >= firstDay;
      });
    }).length;
    return { name, monthIndex: m, collected, activeCount, isPast: m < currentMonth, isCurrent: m === currentMonth };
  });
  const yearTotalCollected = monthlyStats.reduce((s, x) => s + x.collected, 0);

  // Qayta ishlatiladigan kartalar (helper va admin layoutlarda)
  const debtStatCard = (
    <div className="stat-card">
      <div className="stat-icon stat-icon-orange">
        <TrendingUp size={24} />
      </div>
      <div>
        <div className="stat-value" style={{ fontSize: 18 }}>{formatMoney(totalDebt)}</div>
        <div className="stat-label">{isHelper ? 'Tez tugaydigan qarzlar' : 'Umumiy qarz'}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
          {debtors.length} ta qarzdor{isHelper ? " · 5 va undan kam kun qoldi" : ''}
        </div>
      </div>
    </div>
  );

  const debtorsCard = (
    <div className="card" style={{ padding: 20 }}>
      <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Qarzdorlar</h3>
      {debtors.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)' }}>
          <CheckCircle size={32} color="var(--primary)" style={{ margin: '0 auto 8px', display: 'block' }} />
          {isHelper ? "Yaqin kunlarda tugaydigan qarzdor yo'q!" : "Barcha to'lovlar amalga oshirilgan!"}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {debtors.map(({ u, debt }) => (
            <button
              key={u.id}
              type="button"
              onClick={() => setDebtorUser(u)}
              style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 8px', background: 'transparent', border: 'none', borderRadius: 8, cursor: 'pointer', textAlign: 'left', width: '100%' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-secondary, #f8fafc)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <Avatar user={u} bg="var(--danger-light)" color="var(--danger)" />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{u.name}</div>
                <div style={{ fontSize: 12, color: 'var(--danger)', fontWeight: 600 }}>-{formatMoney(debt)}</div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{getRemainingDays(u)} kun qoldi</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const expiredFaceCard = (
    <div className="card" style={{ padding: 20, borderLeft: '4px solid var(--danger)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <AlertTriangle size={18} color="var(--danger)" />
        <h3 style={{ fontSize: 15, fontWeight: 700 }}>Obunasi tugagan holda kelganlar (bugun)</h3>
        <span style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--text-muted)' }}>
          {expiredFaceToday.length} ta
        </span>
      </div>
      {expiredFaceToday.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '18px 0', color: 'var(--text-muted)', fontSize: 14 }}>
          Bugun obunasi tugagan kishi Face ID dan o'tmagan
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--text-secondary)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <th style={{ padding: '8px 6px', width: 36 }}>#</th>
                <th style={{ padding: '8px 6px', width: 44 }}>Rasm</th>
                <th style={{ padding: '8px 6px' }}>Ism familiya</th>
                <th style={{ padding: '8px 6px', width: 90 }}>Vaqt</th>
                <th style={{ padding: '8px 6px', width: 70, textAlign: 'right' }}>Ko'rish</th>
              </tr>
            </thead>
            <tbody>
              {expiredFaceToday.map(({ user, attendance }, i) => {
                const t = attendance.checkedAt ? new Date(attendance.checkedAt) : null;
                const timeStr = t && !isNaN(t)
                  ? t.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' })
                  : '—';
                return (
                  <tr key={attendance.id} style={{ borderTop: '1px solid var(--border)' }}>
                    <td style={{ padding: '10px 6px', color: 'var(--text-muted)' }}>{i + 1}</td>
                    <td style={{ padding: '10px 6px' }}>
                      <Avatar user={user} size={36} fontSize={13} bg="var(--danger-light)" color="var(--danger)" />
                    </td>
                    <td style={{ padding: '10px 6px', fontWeight: 600 }}>{fullName(user)}</td>
                    <td style={{ padding: '10px 6px', color: 'var(--text-muted)' }}>{timeStr}</td>
                    <td style={{ padding: '10px 6px', textAlign: 'right' }}>
                      <button
                        className="btn btn-icon btn-ghost btn-sm"
                        title="Kalendarni ko'rish"
                        onClick={() => setCalendarUser(user)}
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const attendanceCard = (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <UserCheck size={18} color="var(--info)" />
        <h3 style={{ fontSize: 15, fontWeight: 700 }}>Bugungi davomat</h3>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <button
          type="button"
          onClick={() => setListModal({ title: 'Bugun kelishi kerak', users: expectedToday })}
          style={{ background: 'var(--info-light)', borderRadius: 12, padding: '16px 14px', textAlign: 'center', border: 'none', cursor: 'pointer' }}
        >
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--info)' }}>{expectedToday.length}</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>Kelishi kerak</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>ro'yxatni ko'rish</div>
        </button>
        <button
          type="button"
          onClick={() => setListModal({ title: 'Bugun kelganlar', users: cameToday })}
          style={{ background: 'var(--primary-light)', borderRadius: 12, padding: '16px 14px', textAlign: 'center', border: 'none', cursor: 'pointer' }}
        >
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--primary)' }}>{cameToday.length}</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>Kelgani (Face ID)</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>ro'yxatni ko'rish</div>
        </button>
        <button
          type="button"
          onClick={() => setListModal({ title: 'Bugun kelmaganlar', users: notCameToday })}
          style={{ background: 'var(--danger-light)', borderRadius: 12, padding: '16px 14px', textAlign: 'center', border: 'none', cursor: 'pointer' }}
        >
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--danger)' }}>{notCameToday.length}</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>Kelmaganlar</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>ro'yxatni ko'rish</div>
        </button>
      </div>
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Bosh sahifa</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 3 }}>
          Sport markazingizning umumiy holati
        </p>
      </div>

      {isHelper ? (
        <div className="helper-dashboard-grid">
          <div className="helper-col-1">{debtStatCard}</div>
          <div className="helper-col-2">{attendanceCard}</div>
          <div className="helper-col-3">{expiredFaceCard}</div>
          <div className="helper-col-debtors">{debtorsCard}</div>
        </div>
      ) : (
        <>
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

            <div
              className="stat-card"
              role="button"
              tabIndex={0}
              onClick={() => setCollectedOpen(true)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setCollectedOpen(true); } }}
              style={{ cursor: 'pointer' }}
            >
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

            {debtStatCard}

            <div className="stat-card">
              <div className="stat-icon stat-icon-red">
                <AlertCircle size={24} />
              </div>
              <div>
                <div className="stat-value">{debtorsAll.length}</div>
                <div className="stat-label">Jami qarzdorlar</div>
                <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 2 }}>to'lov kutilmoqda</div>
              </div>
            </div>
          </div>

          <div className="admin-dashboard-grid">
            {/* Status overview — row 1, full width */}
            <div className="a-status card" style={{ padding: 20 }}>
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

            {/* Yangi obunalar — row 2, col 1 */}
            <div className="a-newsubs card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <UserPlus size={18} color="var(--primary)" />
                <h3 style={{ fontSize: 15, fontWeight: 700 }}>Yangi obunalar</h3>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                {[
                  { label: 'Bugun', count: newToday, color: 'var(--primary)', bg: 'var(--primary-light)' },
                  { label: 'Shu hafta', count: newThisWeek, color: 'var(--info)', bg: 'var(--info-light)' },
                  { label: 'Shu oy', count: newThisMonth, color: 'var(--warning)', bg: 'var(--warning-light)' },
                ].map(s => (
                  <div key={s.label} style={{ background: s.bg, borderRadius: 12, padding: '16px 14px', textAlign: 'center' }}>
                    <div style={{ fontSize: 28, fontWeight: 800, color: s.color }}>{s.count}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{s.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>yangi a'zo</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bugungi davomat — row 3, col 1 */}
            <div className="a-attendance">{attendanceCard}</div>

            {/* Qarzdorlar — col 2, grid-row 2/4 */}
            <div className="a-debtors">{debtorsCard}</div>
          </div>
        </>
      )}

      {/* Expiring soon */}
      {!isHelper && expiringSoon.length > 0 && (
        <div className="card" style={{ padding: 20, marginTop: 20, borderLeft: '4px solid var(--warning)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <AlertCircle size={18} color="var(--warning)" />
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Tez muddati tugaydiganlar</h3>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {expiringSoon.map(u => {
              const sub = getEffectiveSub(u);
              const endStr = calcEndDate(sub?.startDate, sub?.months, sub?.weekDays, sub?.extraSessions);
              const days = endStr ? Math.ceil((new Date(endStr + 'T00:00:00Z') - new Date(todayStr + 'T00:00:00Z')) / (1000*60*60*24)) : 0;
              return (
                <div key={u.id} style={{ background: 'var(--warning-light)', border: '1px solid #fcd34d', borderRadius: 10, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar user={u} size={32} fontSize={12} bg="#fef3c7" color="#d97706" />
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

      {/* Obunasi tugagan holda Face ID dan o'tganlar — bugun (admin only; helper uchun yuqorida grid ichida) */}
      {!isHelper && (
      <div className="card" style={{ padding: 20, marginTop: 20, borderLeft: '4px solid var(--danger)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <AlertTriangle size={18} color="var(--danger)" />
          <h3 style={{ fontSize: 15, fontWeight: 700 }}>Obunasi tugagan holda kelganlar (bugun)</h3>
          <span style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--text-muted)' }}>
            {expiredFaceToday.length} ta
          </span>
        </div>
        {expiredFaceToday.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '18px 0', color: 'var(--text-muted)', fontSize: 14 }}>
            Bugun obunasi tugagan kishi Face ID dan o'tmagan
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--text-secondary)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '8px 6px', width: 36 }}>#</th>
                  <th style={{ padding: '8px 6px', width: 44 }}>Rasm</th>
                  <th style={{ padding: '8px 6px' }}>Ism familiya</th>
                  <th style={{ padding: '8px 6px', width: 90 }}>Vaqt</th>
                  <th style={{ padding: '8px 6px', width: 70, textAlign: 'right' }}>Ko'rish</th>
                </tr>
              </thead>
              <tbody>
                {expiredFaceToday.map(({ user, attendance }, i) => {
                  const t = attendance.checkedAt ? new Date(attendance.checkedAt) : null;
                  const timeStr = t && !isNaN(t)
                    ? t.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' })
                    : '—';
                  return (
                    <tr key={attendance.id} style={{ borderTop: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 6px', color: 'var(--text-muted)' }}>{i + 1}</td>
                      <td style={{ padding: '10px 6px' }}>
                        <Avatar user={user} size={36} fontSize={13} bg="var(--danger-light)" color="var(--danger)" />
                      </td>
                      <td style={{ padding: '10px 6px', fontWeight: 600 }}>{fullName(user)}</td>
                      <td style={{ padding: '10px 6px', color: 'var(--text-muted)' }}>{timeStr}</td>
                      <td style={{ padding: '10px 6px', textAlign: 'right' }}>
                        <button
                          className="btn btn-icon btn-ghost btn-sm"
                          title="Kalendarni ko'rish"
                          onClick={() => setCalendarUser(user)}
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}

      {/* Davomat ro'yxati modali */}
      {listModal && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setListModal(null)}>
          <div className="modal modal-sm">
            <div className="modal-header">
              <h2>{listModal.title} <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>({listModal.users.length})</span></h2>
              <button className="btn btn-icon btn-ghost" onClick={() => setListModal(null)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              {listModal.users.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)' }}>Ro'yxat bo'sh</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {listModal.users.map((u, i) => (
                    <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                      <span style={{ width: 22, fontSize: 13, color: 'var(--text-muted)' }}>{i + 1}.</span>
                      <Avatar user={u} size={32} fontSize={12} bg="var(--primary-light)" color="var(--primary)" />
                      <div style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{fullName(u)}</div>
                      <button className="btn btn-icon btn-ghost btn-sm" title="Ko'rish" onClick={() => setCalendarUser(u)}><Eye size={16} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setListModal(null)}>Yopish</button>
            </div>
          </div>
        </div>
      )}

      {calendarUser && <CalendarModal user={calendarUser} onClose={() => setCalendarUser(null)} />}

      {debtorUser && (() => {
        const u = debtorUser;
        const subs = getSubscriptions(u);
        const baseDailyPrice = settings?.dailyPrice || 15000;
        const todayStr2 = getTodayStr();
        const subRows = subs.map((s, idx) => {
          const days = parseInt(s.months || '1') * 12;
          const price = s.dailyPrice || baseDailyPrice;
          const expected = s.totalExpected != null ? s.totalExpected : days * price;
          const started = s.startDate && s.startDate <= todayStr2;
          return { idx, sub: s, days, price, expected, started };
        });
        const subTotalCounted = subRows.filter(r => r.started).reduce((s, r) => s + r.expected, 0);
        const subTotalAll = subRows.reduce((s, r) => s + r.expected, 0);
        const extras = getExtraFeesByUser(u.id);
        const extrasSum = getExtraFeesSum(u.id);
        const payments = getPaymentsByUser(u.id).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        const paid = getPaidAmount(u.id);
        const debt = subTotalCounted + extrasSum - paid;
        const weekDaysFull = { monday: 'Du', tuesday: 'Se', wednesday: 'Ch', thursday: 'Pa', friday: 'Ju', saturday: 'Sh', sunday: 'Ya' };

        return (
          <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setDebtorUser(null)}>
            <div className="modal" style={{ maxWidth: 640 }}>
              <div className="modal-header">
                <h2>Qarzdorlik tafsilotlari</h2>
                <button className="btn btn-icon btn-ghost" onClick={() => setDebtorUser(null)}><X size={20} /></button>
              </div>
              <div className="modal-body">
                {/* Foydalanuvchi sarlavhasi */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, borderRadius: 12, background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border)', marginBottom: 16 }}>
                  <Avatar user={u} size={56} fontSize={20} bg="var(--danger-light)" color="var(--danger)" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 17, fontWeight: 700 }}>{fullName(u)}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      {u.phone || u.login ? (u.phone || `@${u.login}`) : ''}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>To'langan</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--primary)' }}>{formatMoney(paid)}</div>
                  </div>
                </div>

                {/* Obunalar */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: 'var(--text-secondary)' }}>Obunalar</div>
                  {subRows.length === 0 ? (
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: 10 }}>Obuna yo'q</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {subRows.map(r => {
                        const wd = (r.sub.weekDays || []).map(d => weekDaysFull[d]).join(', ') || '—';
                        return (
                          <div key={r.sub.id || r.idx} style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 10, background: r.started ? '#fff' : 'var(--bg-secondary, #f8fafc)', opacity: r.started ? 1 : 0.75 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                              <div style={{ flex: 1, fontSize: 13 }}>
                                <div style={{ fontWeight: 600 }}>
                                  {r.sub.months} oy · {r.days} kun · {wd}
                                  {!r.started && (
                                    <span style={{ marginLeft: 8, fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>(hali faol emas)</span>
                                  )}
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                                  {formatDate(r.sub.startDate)} · {formatMoney(r.price)} × {r.days} kun
                                </div>
                              </div>
                              <div style={{ fontSize: 14, fontWeight: 700 }}>{formatMoney(r.expected)}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Qo'shimcha to'lovlar */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: 'var(--text-secondary)' }}>
                    Qo'shimcha to'lovlar {extras.length > 0 && <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({extras.length})</span>}
                  </div>
                  {extras.length === 0 ? (
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: 10 }}>Qo'shimcha to'lovlar yo'q</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {extras.map(f => (
                        <div key={f.id} style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 10, background: '#fff' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                            <div style={{ flex: 1, fontSize: 13 }}>
                              <div style={{ fontWeight: 600 }}>{f.note || 'Izoh yo\'q'}</div>
                              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{formatDate(f.date)}</div>
                            </div>
                            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--warning, #d97706)' }}>+{formatMoney(f.amount || 0)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* To'lovlar tarixi */}
                {payments.length > 0 && (
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: 'var(--text-secondary)' }}>
                      To'lovlar tarixi <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({payments.length})</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {payments.map(p => (
                        <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 8, background: 'var(--bg-secondary, #f8fafc)' }}>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{formatDate(p.date)}{p.note ? ` · ${p.note}` : ''}</div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>{formatMoney(p.amount || 0)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Yakuniy hisob */}
                <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-secondary, #f8fafc)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Obunalar (faollashgan)</span>
                    <span style={{ fontWeight: 600 }}>{formatMoney(subTotalCounted)}</span>
                  </div>
                  {subTotalAll !== subTotalCounted && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '2px 0', color: 'var(--text-muted)' }}>
                      <span>Kelajakdagi obunalar (qarzda emas)</span>
                      <span>{formatMoney(subTotalAll - subTotalCounted)}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Qo'shimcha to'lovlar</span>
                    <span style={{ fontWeight: 600 }}>{formatMoney(extrasSum)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0', borderTop: '1px dashed var(--border)', marginTop: 4 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Jami kutilgan</span>
                    <span style={{ fontWeight: 700 }}>{formatMoney(subTotalCounted + extrasSum)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0' }}>
                    <span style={{ color: 'var(--text-muted)' }}>To'langan</span>
                    <span style={{ fontWeight: 600, color: 'var(--primary)' }}>−{formatMoney(paid)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, padding: '8px 0 0', borderTop: '1px solid var(--border)', marginTop: 6 }}>
                    <span style={{ fontWeight: 700 }}>Qarz</span>
                    <span style={{ fontWeight: 800, color: 'var(--danger)' }}>{formatMoney(Math.max(0, debt))}</span>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setDebtorUser(null)}>Yopish</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Yig'ilgan to'lovlar — oylar bo'yicha modal */}
      {collectedOpen && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setCollectedOpen(false)}>
          <div className="modal" style={{ maxWidth: 920 }}>
            <div className="modal-header">
              <h2>
                Yig'ilgan to'lovlar — {currentYear}
                <span style={{ color: 'var(--text-muted)', fontWeight: 600, marginLeft: 8 }}>
                  ({formatMoney(yearTotalCollected)})
                </span>
              </h2>
              <button className="btn btn-icon btn-ghost" onClick={() => setCollectedOpen(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
                {monthlyStats.map(m => (
                  <div
                    key={m.monthIndex}
                    style={{
                      borderRadius: 14,
                      padding: '16px 16px 18px',
                      background: m.isPast ? '#d1fae5' : (m.isCurrent ? 'var(--primary-light)' : 'var(--bg-secondary, #f8fafc)'),
                      border: m.isCurrent ? '2px solid var(--primary)' : '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                      <div style={{ fontSize: 15, fontWeight: 700, color: m.isPast ? '#065f46' : 'var(--text-primary)' }}>
                        {m.name}
                      </div>
                      {m.isCurrent && (
                        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                          Joriy
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: m.isPast ? '#047857' : 'var(--text-primary)', lineHeight: 1.15 }}>
                      {formatMoney(m.collected)}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Users size={14} />
                      <span><strong style={{ color: 'var(--text-secondary)' }}>{m.activeCount}</strong> faol foydalanuvchi</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCollectedOpen(false)}>Yopish</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
