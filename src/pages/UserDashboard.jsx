import { useState, useEffect, useMemo, useRef } from 'react';
import { LogOut, Dumbbell, Clock, Calendar, DollarSign, CheckCircle, AlertCircle, Bell, ChevronLeft, ChevronRight, Bell as BellIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  calcUserTotal, getPaidAmount, formatMoney, formatDate,
  getSettings, getUserStatus, getSubscriptions, getEffectiveSub, calcEndDate, getPaymentsByUser,
  getAttendanceDates, getExtraFeesByUser, updateUser,
} from '../utils/storage';
import { getTodayStr, parseDate, getNow } from '../utils/time';
import Avatar from '../components/Avatar';
import { weekDaysFull } from '../data/regions';
import { cancelAllNotifications, scheduleWorkoutNotification } from '../utils/native';

const DAY_MAP = { monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6, sunday: 0 };
const UZ_MONTHS = ['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentabr','Oktabr','Noyabr','Dekabr'];
const UZ_DOW = ['Du','Se','Cho','Pa','Ju','Sha','Ya'];
const WEEK_KEYS = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];

const SUB_COLORS = [
  { name: "Ko'k",       bg: 'rgba(59,130,246,0.18)',  dot: '#3b82f6', attended: 'rgba(59,130,246,0.45)',  border: '#3b82f6' },
  { name: 'Yashil',     bg: 'rgba(34,197,94,0.18)',   dot: '#22c55e', attended: 'rgba(34,197,94,0.45)',   border: '#22c55e' },
  { name: 'Binafsha',   bg: 'rgba(168,85,247,0.18)',  dot: '#a855f7', attended: 'rgba(168,85,247,0.45)',  border: '#a855f7' },
  { name: "To'q sariq", bg: 'rgba(249,115,22,0.18)',  dot: '#f97316', attended: 'rgba(249,115,22,0.45)',  border: '#f97316' },
  { name: 'Pushti',     bg: 'rgba(236,72,153,0.18)',  dot: '#ec4899', attended: 'rgba(236,72,153,0.45)',  border: '#ec4899' },
];

function buildSessionMap(user) {
  const map = {};
  const subs = getSubscriptions(user);
  const today = getTodayStr();
  subs.forEach((sub, idx) => {
    if (!sub.startDate || !sub.months || !sub.weekDays?.length) return;
    const total = Math.max(1, parseInt(sub.months) * 12 - (sub.extraSessions || 0));
    let count = 0;
    const cur = parseDate(sub.startDate);
    while (count < total) {
      if (sub.weekDays.some(d => DAY_MAP[d] === cur.getUTCDay())) {
        const ds = cur.toISOString().split('T')[0];
        map[ds] = { subIndex: idx, status: ds <= today ? 'attended' : 'upcoming' };
        count++;
      }
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
  });
  return map;
}

// Simple beep using Web Audio API
function playAlarm() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const playBeep = (freq, start, dur) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, ctx.currentTime + start);
      g.gain.linearRampToValueAtTime(0.4, ctx.currentTime + start + 0.02);
      g.gain.linearRampToValueAtTime(0, ctx.currentTime + start + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + start);
      o.stop(ctx.currentTime + start + dur);
    };
    for (let i = 0; i < 3; i++) {
      playBeep(880, i * 0.5, 0.3);
      playBeep(1320, i * 0.5 + 0.15, 0.25);
    }
    setTimeout(() => ctx.close(), 2500);
  } catch (e) { /* ignore */ }
}

// Galereyadan rasm tanlab, markazidan kvadrat olib 256×256 JPEG data URL qaytaradi
const PHOTO_SIZE = 256;
function resizePhotoToSquare(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const min = Math.min(img.width, img.height);
      const sx = (img.width - min) / 2;
      const sy = (img.height - min) / 2;
      const canvas = document.createElement('canvas');
      canvas.width = PHOTO_SIZE;
      canvas.height = PHOTO_SIZE;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, sx, sy, min, min, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

export default function UserDashboard() {
  const { currentUser, logout, toast, refresh, login } = useApp();
  const user = currentUser;
  const settings = getSettings();

  const photoInputRef = useRef(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    try {
      const dataUrl = await new Promise((res, rej) => {
        const reader = new FileReader();
        reader.onload = () => res(reader.result);
        reader.onerror = rej;
        reader.readAsDataURL(file);
      });
      const resized = await resizePhotoToSquare(dataUrl);
      await updateUser(user.id, { photo: resized });
      login({ ...user, photo: resized });
      refresh();
      toast?.('Profil rasmi yangilandi', 'success');
    } catch (err) {
      console.error('[UserDashboard photo]', err);
      toast?.("Rasmni yangilab bo'lmadi", 'error');
    } finally {
      setPhotoBusy(false);
    }
  };

  // ─── derived data ──────────────────────────────────────────────
  const subs = getSubscriptions(user);
  const activeSub = getEffectiveSub(user);
  const status = getUserStatus(user);
  const payments = getPaymentsByUser(user.id);
  const extraFees = getExtraFeesByUser(user.id);

  const total = calcUserTotal(user);
  const paid = getPaidAmount(user.id);
  const remaining = total - paid;
  const paidPct = total > 0 ? Math.round((paid/total)*100) : 0;

  const totalDaysAll = subs.reduce((s, sub) => s + parseInt(sub.months || '0') * 12, 0);
  const sessionMap = useMemo(() => buildSessionMap(user), [user]);
  // Har render'da qayta o'qiladi — realtime davomat yangilanishi darrov ko'rinadi
  const attendedDates = getAttendanceDates(user.id); // real kelgan kunlar
  const attendedAll = Object.values(sessionMap).filter(s => s.status === 'attended').length;
  const remainingAll = totalDaysAll - attendedAll;

  const todayStr = getTodayStr();
  const todayParsed = parseDate(todayStr);
  const todayDow = WEEK_KEYS[(todayParsed.getUTCDay() + 6) % 7]; // Monday-first index → day key
  const todayKeyForCheck = WEEK_KEYS[todayParsed.getUTCDay() === 0 ? 6 : todayParsed.getUTCDay() - 1]; // not used; we use real weekday name
  const realTodayKey = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'][todayParsed.getUTCDay()];
  const hasTrainingToday = activeSub?.weekDays?.includes(realTodayKey);

  // ─── calendar nav ──────────────────────────────────────────────
  const [year, setYear] = useState(todayParsed.getUTCFullYear());
  const [month, setMonth] = useState(todayParsed.getUTCMonth());
  const prevMonth = () => { if (month === 0) { setYear(y => y-1); setMonth(11); } else setMonth(m => m-1); };
  const nextMonth = () => { if (month === 11) { setYear(y => y+1); setMonth(0); } else setMonth(m => m+1); };

  const firstDow = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month+1, 0)).getUTCDate();
  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`);
  }

  // ─── notifications ─────────────────────────────────────────────
  const [showNotif, setShowNotif] = useState(false);
  const notifications = [];
  if (remaining > 0) notifications.push({ type: 'warning', msg: `To'lov qoldig'i: ${formatMoney(remaining)}` });
  if (status === 'expired') notifications.push({ type: 'danger', msg: 'Muddatingiz tugagan. Admin bilan bog\'laning!' });
  if (activeSub) {
    const end = calcEndDate(activeSub.startDate, activeSub.months, activeSub.weekDays, activeSub.extraSessions);
    const daysLeft = Math.ceil((parseDate(end).getTime() - parseDate(todayStr).getTime()) / 86400000);
    if (daysLeft >= 0 && daysLeft <= 7) notifications.push({ type: 'alert', msg: `Obuna ${daysLeft} kun ichida tugaydi!` });
  }

  // ─── workout-time alarm ────────────────────────────────────────
  const alarmFiredRef = useRef(new Set());
  const [alarmActive, setAlarmActive] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);

  useEffect(() => {
    if (!hasTrainingToday || !activeSub?.startTime) return;
    const id = setInterval(() => {
      const now = getNow();
      const hh = String(now.getUTCHours()).padStart(2, '0');
      const mm = String(now.getUTCMinutes()).padStart(2, '0');
      const curHM = `${hh}:${mm}`;
      const key = `${todayStr}-${activeSub.startTime}`;
      if (curHM === activeSub.startTime && !alarmFiredRef.current.has(key)) {
        alarmFiredRef.current.add(key);
        if (audioEnabled) playAlarm();
        setAlarmActive(true);
        try {
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification("Mashg'ulot vaqti!", { body: `${activeSub.startTime} — sport markaziga keling.` });
          }
        } catch {}
      }
    }, 15000);
    return () => clearInterval(id);
  }, [hasTrainingToday, activeSub?.startTime, todayStr, audioEnabled]);

  // Native: schedule local notifications for the next ~14 days of sessions
  useEffect(() => {
    if (!activeSub?.startTime) return;
    (async () => {
      await cancelAllNotifications();
      const upcoming = Object.entries(sessionMap)
        .filter(([d, s]) => s.status === 'upcoming' && d >= todayStr)
        .slice(0, 14);
      for (const [d] of upcoming) {
        const [Y, M, D] = d.split('-').map(Number);
        const [hh, mm] = (activeSub.startTime || '08:00').split(':').map(Number);
        const at = new Date(Y, M - 1, D, hh, mm, 0);
        if (at.getTime() > Date.now()) {
          await scheduleWorkoutNotification(at, `${activeSub.startTime} — sport markaziga keling`);
        }
      }
    })();
  }, [activeSub?.startTime, sessionMap, todayStr]);

  const enableAudio = () => {
    setAudioEnabled(true);
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    // Resume audio context with a quick test sound (silent)
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(); const g = ctx.createGain();
      g.gain.value = 0.001;
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.01);
      setTimeout(() => ctx.close(), 100);
    } catch {}
  };

  return (
    <div className="user-dashboard">
     <div className="user-dashboard-inner">
      {/* ───── Header ───── */}
      <div className="user-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            onClick={() => !photoBusy && photoInputRef.current?.click()}
            title="Profil rasmini o'zgartirish"
            style={{ position: 'relative', cursor: photoBusy ? 'wait' : 'pointer', borderRadius: '50%', overflow: 'hidden', lineHeight: 0 }}
          >
            <Avatar user={user} size={44} fontSize={16} bg="linear-gradient(135deg, #16a34a, #4ade80)" color="white" />
            {photoBusy && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: 'white' }}>...</div>
            )}
          </div>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            style={{ display: 'none' }}
          />
          <div>
            <div style={{ color: 'white', fontWeight: 700, fontSize: 16 }}>{user.name}</div>
            <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>
              {settings.centerName || "Sog'lom Hayot"}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: status === 'active' ? '#4ade80' : '#f87171' }} />
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
              {status === 'active' ? 'Faol' : status === 'expired' ? 'Tugagan' : 'Kutilmoqda'}
            </span>
          </div>
          {notifications.length > 0 && (
            <button onClick={() => setShowNotif(p => !p)} style={{ position: 'relative', background: 'rgba(255,255,255,0.1)', border: 'none', cursor: 'pointer', padding: 8, borderRadius: 8, color: 'white' }}>
              <Bell size={18} />
              <span style={{ position: 'absolute', top: 4, right: 4, width: 8, height: 8, background: '#ef4444', borderRadius: '50%' }} />
            </button>
          )}
          <button onClick={logout} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', cursor: 'pointer', padding: 8, borderRadius: 8, color: 'white' }}>
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* Notifications */}
      {showNotif && notifications.length > 0 && (
        <div style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {notifications.map((n, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 10, background: n.type === 'danger' ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)', border: `1px solid ${n.type === 'danger' ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.3)'}` }}>
              <AlertCircle size={16} color={n.type === 'danger' ? '#f87171' : '#fbbf24'} />
              <span style={{ color: 'white', fontSize: 14 }}>{n.msg}</span>
            </div>
          ))}
        </div>
      )}

      {/* Alarm banner */}
      {alarmActive && (
        <div style={{ background: 'linear-gradient(135deg, #16a34a, #4ade80)', borderRadius: 16, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12, animation: 'fadeIn 0.3s ease' }}>
          <BellIcon size={22} color="white" />
          <div style={{ flex: 1, color: 'white' }}>
            <div style={{ fontWeight: 800 }}>Mashg'ulot vaqti keldi!</div>
            <div style={{ fontSize: 13, opacity: 0.85 }}>{activeSub?.startTime} — sport markaziga keling.</div>
          </div>
          <button onClick={() => setAlarmActive(false)} style={{ background: 'rgba(255,255,255,0.25)', border: 'none', color: 'white', padding: '6px 12px', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>OK</button>
        </div>
      )}

      {/* Audio prompt */}
      {!audioEnabled && hasTrainingToday && (
        <button onClick={enableAudio} style={{ background: 'rgba(255,255,255,0.08)', border: '1px dashed rgba(255,255,255,0.2)', color: 'rgba(255,255,255,0.85)', padding: '10px 14px', borderRadius: 12, cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
          <Bell size={15} /> Ovozli ogohlantirishni yoqish
        </button>
      )}

      {/* ───── Today's training banner ───── */}
      {hasTrainingToday ? (
        <div style={{ background: 'linear-gradient(135deg, rgba(22,163,74,0.3), rgba(74,222,128,0.15))', border: '1px solid rgba(74,222,128,0.3)', borderRadius: 16, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: '0 0 16px rgba(255,255,255,0.7)' }}>
            <img src="/logonew2.png" alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ color: '#4ade80', fontSize: 13, fontWeight: 700 }}>Bugun mashg'ulot bor! 💪</div>
            <div style={{ color: 'white', fontSize: 22, fontWeight: 800 }}>{activeSub?.startTime || '08:00'}</div>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>{settings.address || 'Sport markazi'}</div>
          </div>
        </div>
      ) : (
        <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <Calendar size={20} color="rgba(255,255,255,0.3)" />
          <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: 14 }}>Bugun mashg'ulot yo'q. Dam oling! 😊</div>
        </div>
      )}

      {/* ───── Days summary (jami / qolgan / o'tgan) ───── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
        <div className="user-card" style={{ padding: 14 }}>
          <h3 style={{ marginBottom: 6 }}><Clock size={12} style={{ display: 'inline', marginRight: 4 }} />Jami</h3>
          <div className="user-stat-value" style={{ fontSize: 24 }}>{totalDaysAll}</div>
          <div className="user-stat-sub">kun</div>
        </div>
        <div className="user-card" style={{ padding: 14 }}>
          <h3 style={{ marginBottom: 6 }}><CheckCircle size={12} style={{ display: 'inline', marginRight: 4 }} />O'tgan</h3>
          <div className="user-stat-value" style={{ fontSize: 24, color: '#4ade80' }}>{attendedAll}</div>
          <div className="user-stat-sub">kun</div>
        </div>
        <div className="user-card" style={{ padding: 14 }}>
          <h3 style={{ marginBottom: 6 }}>Qolgan</h3>
          <div className="user-stat-value" style={{ fontSize: 24, color: remainingAll <= 5 ? '#f87171' : '#fbbf24' }}>{remainingAll}</div>
          <div className="user-stat-sub">kun</div>
        </div>
      </div>

      {/* ───── Calendar ───── */}
      <div className="user-card">
        <h3 style={{ marginBottom: 10 }}><Calendar size={13} style={{ display: 'inline', marginRight: 4 }} />Mashg'ulot kalendari</h3>

        {/* Month nav */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <button onClick={prevMonth} style={{ background: 'rgba(255,255,255,0.08)', border: 'none', color: 'white', borderRadius: 8, padding: 6, cursor: 'pointer', display: 'flex' }}><ChevronLeft size={16} /></button>
          <span style={{ fontWeight: 700, fontSize: 14, color: 'white' }}>{UZ_MONTHS[month]} {year}</span>
          <button onClick={nextMonth} style={{ background: 'rgba(255,255,255,0.08)', border: 'none', color: 'white', borderRadius: 8, padding: 6, cursor: 'pointer', display: 'flex' }}><ChevronRight size={16} /></button>
        </div>

        {/* DOW headers */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 3, marginBottom: 3 }}>
          {UZ_DOW.map(d => (
            <div key={d} style={{ textAlign: 'center', fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.4)', padding: '3px 0' }}>{d}</div>
          ))}
        </div>

        {/* Cells */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 3 }}>
          {cells.map((dateStr, i) => {
            if (!dateStr) return <div key={i} />;
            const day = parseInt(dateStr.split('-')[2]);
            const session = sessionMap[dateStr];
            const isToday = dateStr === todayStr;
            const came = attendedDates.has(dateStr); // real kelgan kun
            const c = session ? SUB_COLORS[session.subIndex % SUB_COLORS.length] : null;
            let bg = 'transparent', color = 'rgba(255,255,255,0.55)';
            let border = isToday ? '2px solid #4ade80' : '2px solid transparent';
            if (came) { bg = 'greenyellow'; color = '#14532d'; border = isToday ? '2px solid #4ade80' : '2px solid #16a34a'; }
            else if (session?.status === 'attended') { bg = c.attended; color = 'white'; }
            else if (session?.status === 'upcoming') { bg = c.bg; color = 'white'; }
            return (
              <div key={dateStr} style={{
                textAlign: 'center', padding: '6px 2px', borderRadius: 7,
                background: bg, color,
                border,
                fontSize: 12, fontWeight: (session || came) ? 700 : 400,
              }}>
                {day}
                {(session || came) && (
                  <div style={{ width: 4, height: 4, borderRadius: '50%', background: came ? '#16a34a' : c.dot, margin: '2px auto 0' }} />
                )}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12, fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>
          {subs.map((sub, i) => {
            const c = SUB_COLORS[i % SUB_COLORS.length];
            return (
              <div key={sub.id || i} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <div style={{ width: 12, height: 12, borderRadius: 4, background: c.bg, border: `1px solid ${c.border}` }} />
                Obuna {i+1}
              </div>
            );
          })}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ width: 12, height: 12, borderRadius: 4, background: 'greenyellow', border: '2px solid #16a34a' }} />Keldi
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ width: 12, height: 12, borderRadius: 4, border: '2px solid #4ade80' }} />Bugun
          </div>
        </div>
      </div>

      {/* ───── Payment ───── */}
      <div className="user-card">
        <h3><DollarSign size={13} style={{ display: 'inline', marginRight: 4 }} />To'lov holati</h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 10 }}>
          <div>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>To'langan</div>
            <div style={{ color: '#4ade80', fontSize: 20, fontWeight: 800 }}>{formatMoney(paid)}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>Jami</div>
            <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 16, fontWeight: 700 }}>{formatMoney(total)}</div>
          </div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: 99, height: 7, overflow: 'hidden' }}>
          <div style={{ height: '100%', background: 'linear-gradient(90deg, #16a34a, #4ade80)', borderRadius: 99, width: `${paidPct}%`, transition: 'width 0.5s' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12 }}>
          <span style={{ color: 'rgba(255,255,255,0.4)' }}>{paidPct}% to'langan</span>
          {remaining > 0 && <span style={{ color: '#fbbf24' }}>Qoldi: {formatMoney(remaining)}</span>}
          {remaining <= 0 && <span style={{ color: '#4ade80' }}>✅ To'liq</span>}
        </div>

        {payments.length > 0 && (
          <details style={{ marginTop: 12 }}>
            <summary style={{ cursor: 'pointer', fontSize: 12, color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>
              To'lov tarixi ({payments.length})
            </summary>
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {payments.map(p => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'rgba(255,255,255,0.05)', borderRadius: 8, fontSize: 13 }}>
                  <div>
                    <span style={{ color: '#4ade80', fontWeight: 700 }}>{formatMoney(p.amount)}</span>
                    {p.note && <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, marginLeft: 6 }}>({p.note})</span>}
                  </div>
                  <span style={{ color: 'rgba(255,255,255,0.4)' }}>{formatDate(p.date)}</span>
                </div>
              ))}
            </div>
          </details>
        )}
      </div>

      {/* ───── Qo'shimcha to'lovlar ───── */}
      {extraFees.length > 0 && (
        <div className="user-card">
          <h3><DollarSign size={13} style={{ display: 'inline', marginRight: 4, color: '#fbbf24' }} />Qo'shimcha to'lovlar ({extraFees.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
            {extraFees.map(f => (
              <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, padding: '10px 12px', background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.2)', borderRadius: 10 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: '#fbbf24', fontWeight: 800, fontSize: 15 }}>+{formatMoney(f.amount)}</div>
                  <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 2, wordBreak: 'break-word' }}>{f.note}</div>
                </div>
                <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, whiteSpace: 'nowrap' }}>{formatDate(f.date)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ───── Active subscription schedule ───── */}
      {activeSub && (
        <div className="user-card">
          <h3 style={{ marginBottom: 10 }}><Clock size={13} style={{ display: 'inline', marginRight: 4 }} />Faol obuna jadvali</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {WEEK_KEYS.map(d => {
              const active = activeSub.weekDays?.includes(d);
              const isToday = d === realTodayKey;
              return (
                <div key={d} style={{
                  padding: '8px 12px', borderRadius: 10, fontSize: 12, fontWeight: 700,
                  background: isToday && active ? '#16a34a' : active ? 'rgba(22,163,74,0.2)' : 'rgba(255,255,255,0.04)',
                  color: active ? (isToday ? 'white' : '#4ade80') : 'rgba(255,255,255,0.25)',
                  border: `1px solid ${active ? 'rgba(74,222,128,0.3)' : 'rgba(255,255,255,0.05)'}`,
                  flex: '1 1 60px', textAlign: 'center',
                }}>
                  {weekDaysFull[d]?.slice(0, 3)}
                  {isToday && <span style={{ marginLeft: 4 }}>●</span>}
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'rgba(255,255,255,0.05)', borderRadius: 10 }}>
            <Clock size={18} color="rgba(255,255,255,0.4)" />
            <div style={{ flex: 1 }}>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11 }}>Boshlanish vaqti</div>
              <div style={{ color: 'white', fontSize: 18, fontWeight: 800 }}>{activeSub.startTime || '08:00'}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11 }}>Tugash sanasi</div>
              <div style={{ color: 'white', fontSize: 13, fontWeight: 700 }}>{formatDate(calcEndDate(activeSub.startDate, activeSub.months, activeSub.weekDays, activeSub.extraSessions))}</div>
            </div>
          </div>
        </div>
      )}

      {/* Center info */}
      <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}>
        <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 11 }}>Sport markazi</div>
        <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14, fontWeight: 600 }}>{settings.centerName || "Sog'lom Hayot"}</div>
        {settings.phone && <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12 }}>{settings.phone}</div>}
      </div>
     </div>
    </div>
  );
}
