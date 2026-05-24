import { useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { getSubscriptions, calcEndDate, getAttendanceDates, getExpiredAttendanceDates } from '../utils/storage';
import { getTodayStr, parseDate } from '../utils/time';
import { weekDaysFull } from '../data/regions';

const DAY_MAP = { monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6, sunday: 0 };
const UZ_MONTHS = ['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentabr','Oktabr','Noyabr','Dekabr'];
const UZ_DOW = ['Du','Se','Cho','Pa','Ju','Sha','Ya'];

function getAllSessionDays(user) {
  const result = {};
  const subs = getSubscriptions(user);
  const today = getTodayStr();

  subs.forEach((sub, idx) => {
    if (!sub.startDate || !sub.months || !sub.weekDays?.length) return;
    const total = Math.max(1, parseInt(sub.months) * 12 - (sub.extraSessions || 0));
    let count = 0;
    const cur = parseDate(sub.startDate);

    while (count < total) {
      if (sub.weekDays.some(d => DAY_MAP[d] === cur.getUTCDay())) {
        const dateStr = cur.toISOString().split('T')[0];
        result[dateStr] = { subIndex: idx, status: dateStr <= today ? 'attended' : 'upcoming' };
        count++;
      }
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
  });

  return result;
}

const SUB_COLORS = [
  { bg: '#eff6ff', dot: '#3b82f6', attended: '#dbeafe' },
  { bg: '#f0fdf4', dot: '#22c55e', attended: '#dcfce7' },
  { bg: '#fdf4ff', dot: '#a855f7', attended: '#f3e8ff' },
  { bg: '#fff7ed', dot: '#f97316', attended: '#ffedd5' },
];

export default function CalendarModal({ user, onClose }) {
  const today = getTodayStr();
  const todayParsed = parseDate(today);
  const [year, setYear] = useState(todayParsed.getUTCFullYear());
  const [month, setMonth] = useState(todayParsed.getUTCMonth());

  const sessionDays = getAllSessionDays(user);
  const subs = getSubscriptions(user);
  const attendedDates = getAttendanceDates(user.id); // real kelgan kunlar (faol obuna)
  const expiredDates = getExpiredAttendanceDates(user.id); // obunasi tugagan holda yuz ko'rsatgan kunlar

  const attendedTotal = Object.values(sessionDays).filter(s => s.status === 'attended').length;
  const upcomingTotal = Object.values(sessionDays).filter(s => s.status === 'upcoming').length;

  const prevMonth = () => { if (month === 0) { setYear(y => y - 1); setMonth(11); } else setMonth(m => m - 1); };
  const nextMonth = () => { if (month === 11) { setYear(y => y + 1); setMonth(0); } else setMonth(m => m + 1); };

  // Build calendar cells (Monday-first)
  const firstDow = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    cells.push(`${year}-${mm}-${dd}`);
  }

  return (
    <div className="modal-backdrop">
      <div className="modal modal-lg">
        <div className="modal-header">
          <div>
            <h2 style={{ marginBottom: 2 }}>{user.name}</h2>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Mashg'ulot kalendari</div>
          </div>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="modal-body">
          {/* Stats row */}
          <div style={{ display: 'flex', gap: 10, marginBottom: 18, flexWrap: 'wrap' }}>
            <div style={{ background: 'greenyellow', borderRadius: 10, padding: '8px 16px', fontSize: 13, flex: 1, minWidth: 120, textAlign: 'center', border: '1px solid #16a34a' }}>
              <div style={{ fontWeight: 800, fontSize: 20, color: '#14532d' }}>{attendedDates.size}</div>
              <div style={{ color: '#14532d' }}>Kelgan kun</div>
            </div>
            <div style={{ background: '#dcfce7', borderRadius: 10, padding: '8px 16px', fontSize: 13, flex: 1, minWidth: 120, textAlign: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 20, color: '#15803d' }}>{attendedTotal}</div>
              <div style={{ color: '#166534' }}>O'tgan sessiya</div>
            </div>
            <div style={{ background: '#eff6ff', borderRadius: 10, padding: '8px 16px', fontSize: 13, flex: 1, minWidth: 120, textAlign: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 20, color: '#2563eb' }}>{upcomingTotal}</div>
              <div style={{ color: '#1d4ed8' }}>Qolgan sessiya</div>
            </div>
            <div style={{ background: '#f8fafc', borderRadius: 10, padding: '8px 16px', fontSize: 13, flex: 1, minWidth: 120, textAlign: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 20, color: 'var(--text-primary)' }}>{subs.length}</div>
              <div style={{ color: 'var(--text-muted)' }}>Obuna</div>
            </div>
          </div>

          {/* Month navigation */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <button className="btn btn-icon btn-ghost btn-sm" onClick={prevMonth}><ChevronLeft size={18} /></button>
            <span style={{ fontWeight: 700, fontSize: 16 }}>{UZ_MONTHS[month]} {year}</span>
            <button className="btn btn-icon btn-ghost btn-sm" onClick={nextMonth}><ChevronRight size={18} /></button>
          </div>

          {/* Day-of-week headers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 3, marginBottom: 3 }}>
            {UZ_DOW.map(d => (
              <div key={d} style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', padding: '4px 0' }}>{d}</div>
            ))}
          </div>

          {/* Calendar grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 3, marginBottom: 16 }}>
            {cells.map((dateStr, i) => {
              if (!dateStr) return <div key={i} />;
              const day = parseInt(dateStr.split('-')[2]);
              const session = sessionDays[dateStr];
              const isToday = dateStr === today;
              const came = attendedDates.has(dateStr); // real kelgan kun
              const expiredAttempt = expiredDates.has(dateStr); // obunasi tugagan holda kelgan
              const si = session ? SUB_COLORS[session.subIndex % SUB_COLORS.length] : null;

              let bg = 'transparent';
              let color = 'var(--text-primary)';
              let border = isToday ? '2px solid var(--primary)' : '2px solid transparent';
              if (came) { bg = 'greenyellow'; color = '#14532d'; border = isToday ? '2px solid var(--primary)' : '2px solid #16a34a'; }
              else if (expiredAttempt) { bg = '#fee2e2'; color = '#7f1d1d'; border = isToday ? '2px solid var(--primary)' : '2px solid #ef4444'; }
              else if (session?.status === 'attended') { bg = si.attended; color = '#166534'; }
              else if (session?.status === 'upcoming') { bg = si.bg; color = '#1d4ed8'; }

              return (
                <div key={dateStr} style={{
                  textAlign: 'center',
                  padding: '6px 2px',
                  borderRadius: 8,
                  background: bg,
                  color,
                  border,
                  fontSize: 13,
                  fontWeight: (session || came) ? 700 : 400,
                  position: 'relative',
                }}>
                  {day}
                  {(session || came || expiredAttempt) && (
                    <div style={{
                      width: 5, height: 5, borderRadius: '50%',
                      background: came ? '#16a34a' : expiredAttempt ? '#ef4444' : session.status === 'attended' ? '#16a34a' : si.dot,
                      margin: '2px auto 0',
                    }} />
                  )}
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 20, fontSize: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 14, height: 14, borderRadius: 4, background: 'greenyellow', border: '2px solid #16a34a' }} />
              Keldi (Face ID)
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 14, height: 14, borderRadius: 4, background: '#fee2e2', border: '2px solid #ef4444' }} />
              Obuna tugagan (urinish)
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 14, height: 14, borderRadius: 4, background: '#dcfce7', border: '1px solid #86efac' }} />
              O'tgan sessiya
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 14, height: 14, borderRadius: 4, background: '#eff6ff', border: '1px solid #93c5fd' }} />
              Kelishi kerak
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 14, height: 14, borderRadius: 4, border: '2px solid var(--primary)' }} />
              Bugun
            </div>
          </div>

          {/* Subscriptions list */}
          {subs.length > 0 && (
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
                Barcha obunalar
              </div>
              {subs.map((sub, i) => {
                const endDate = calcEndDate(sub.startDate, sub.months, sub.weekDays, sub.extraSessions);
                const days = sub.weekDays?.map(d => weekDaysFull[d]).join(', ') || '—';
                const c = SUB_COLORS[i % SUB_COLORS.length];
                return (
                  <div key={sub.id || i} style={{ background: 'var(--bg)', border: `1px solid var(--border)`, borderLeft: `4px solid ${c.dot}`, borderRadius: 10, padding: '10px 14px', marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>Obuna {i + 1}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{sub.startDate} → {endDate}</div>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                      {sub.months} oy · {parseInt(sub.months) * 12} sessiya · {sub.startTime} · {days}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Yopish</button>
        </div>
      </div>
    </div>
  );
}
