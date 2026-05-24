import { getTodayStr, parseDate } from './time';
import {
  supabase, userFromRow, userToRow,
  paymentFromRow, paymentToRow,
  extraFeeFromRow, extraFeeToRow,
  settingsFromRow, settingsToRow,
  attendanceFromRow, attendanceToRow,
} from '../lib/supabase';

// ─── In-memory cache ─────────────────────────────────────────────────
// Supabase async, lekin sinxron getterlar mavjud kodga mos kelishi uchun
// ma'lumotlar mount paytida bir martda yuklanadi va cache'da turadi.

const cache = {
  users: [],
  payments: [],
  extraFees: [],
  attendance: [],
  settings: {
    dailyPrice: 15000,
    centerName: "Sog'lom Hayot",
    address: "Toshkent sh., Chilonzor tumani",
    phone: "+998 90 123 45 67",
    workingHours: "07:00 - 22:00",
  },
  loaded: false,
};

let _notify = () => {};
export function onCacheChange(cb) { _notify = cb; }

const AUTH_KEY = 'sh_auth';

export async function initStorage() {
  const [{ data: usersData, error: uErr },
         { data: paymentsData, error: pErr },
         { data: extraFeesData, error: eErr },
         { data: attendanceData, error: aErr },
         { data: settingsRow, error: sErr }] = await Promise.all([
    supabase.from('users').select('*'),
    supabase.from('payments').select('*'),
    supabase.from('extra_fees').select('*'),
    supabase.from('attendance').select('*'),
    supabase.from('settings').select('*').eq('id', 'main').maybeSingle(),
  ]);
  if (uErr) console.error('[supabase users]', uErr);
  if (pErr) console.error('[supabase payments]', pErr);
  if (eErr) console.error('[supabase extra_fees]', eErr);
  if (aErr) console.error('[supabase attendance]', aErr);
  if (sErr) console.error('[supabase settings]', sErr);

  cache.users = (usersData || []).map(userFromRow);
  cache.payments = (paymentsData || []).map(paymentFromRow);
  cache.extraFees = (extraFeesData || []).map(extraFeeFromRow);
  cache.attendance = (attendanceData || []).map(attendanceFromRow);
  if (settingsRow) cache.settings = { ...cache.settings, ...settingsFromRow(settingsRow) };
  cache.loaded = true;
  _notify();
}

// ─── Settings ────────────────────────────────────────────────────────
export function getSettings() { return cache.settings; }
export async function saveSettings(settings) {
  cache.settings = settings;
  const { error } = await supabase.from('settings').upsert(settingsToRow(settings));
  if (error) console.error('[supabase saveSettings]', error);
  _notify();
}

// ─── Users ───────────────────────────────────────────────────────────
export function getUsers() { return cache.users; }
export function getUserById(id) { return cache.users.find(u => u.id === id); }

export async function addUser(user) {
  cache.users = [...cache.users, user];
  _notify();
  const { error } = await supabase.from('users').insert(userToRow(user));
  if (error) console.error('[supabase addUser]', error);
}

export async function updateUser(id, data) {
  const merged = cache.users.find(u => u.id === id);
  if (!merged) return;
  const updated = { ...merged, ...data };
  cache.users = cache.users.map(u => u.id === id ? updated : u);
  _notify();
  const { error } = await supabase.from('users').update(userToRow(updated)).eq('id', id);
  if (error) console.error('[supabase updateUser]', error);
}

export async function deleteUser(id) {
  cache.users = cache.users.filter(u => u.id !== id);
  cache.payments = cache.payments.filter(p => p.userId !== id);
  cache.extraFees = cache.extraFees.filter(f => f.userId !== id);
  cache.attendance = cache.attendance.filter(a => a.userId !== id);
  _notify();
  // Bog'liq qatorlarni avval o'chiramiz — DB'da ON DELETE CASCADE
  // sozlanmagan bo'lsa ham xatolik bermasligi uchun.
  await supabase.from('payments').delete().eq('user_id', id);
  await supabase.from('extra_fees').delete().eq('user_id', id);
  await supabase.from('attendance').delete().eq('user_id', id);
  const { error } = await supabase.from('users').delete().eq('id', id);
  if (error) console.error('[supabase deleteUser]', error);
}

// ─── Payments ────────────────────────────────────────────────────────
export function getPayments() { return cache.payments; }
export function getPaymentsByUser(userId) {
  return cache.payments.filter(p => p.userId === userId);
}
export async function addPayment(payment) {
  cache.payments = [...cache.payments, payment];
  _notify();
  const { error } = await supabase.from('payments').insert(paymentToRow(payment));
  if (error) console.error('[supabase addPayment]', error);
}

// ─── Extra fees (qo'shimcha to'lov majburiyatlari) ───────────────────
export function getExtraFees() { return cache.extraFees; }
export function getExtraFeesByUser(userId) {
  return cache.extraFees.filter(f => f.userId === userId);
}
export function getExtraFeesSum(userId) {
  return getExtraFeesByUser(userId).reduce((s, f) => s + (f.amount || 0), 0);
}
export async function addExtraFee(fee) {
  cache.extraFees = [...cache.extraFees, fee];
  _notify();
  const { error } = await supabase.from('extra_fees').insert(extraFeeToRow(fee));
  if (error) console.error('[supabase addExtraFee]', error);
}

// ─── Attendance (davomat) ───────────────────────────────────────────
// Kioskda yuz tanilganda chaqiriladi. id = `${userId}_${date}` —
// shuning uchun bir kunda takror kirish primary key konflikti beradi
// va biz uni "bugun allaqachon kirgan" deb talqin qilamiz.
// Qaytaradi: { ok: true } | { ok: false, duplicate: true } | { ok: false, error }
export async function recordAttendance(userId, status) {
  const date = getTodayStr();
  const id = `${userId}_${date}`;
  const row = attendanceToRow({ id, userId, date, status });
  const { error } = await supabase.from('attendance').insert(row);
  if (error) {
    // 23505 = unique_violation (bugun allaqachon yozilgan)
    if (error.code === '23505') return { ok: false, duplicate: true };
    console.error('[supabase recordAttendance]', error);
    return { ok: false, error };
  }
  // Local cache'ga qo'shamiz — kalendarda darrov ko'rinishi uchun
  if (!cache.attendance.some(a => a.id === id)) {
    cache.attendance = [...cache.attendance, { id, userId, date, status }];
    _notify();
  }
  return { ok: true };
}

// Foydalanuvchining real kelgan kunlari (YYYY-MM-DD) to'plami — faqat faol obunada kelgan kunlar.
export function getAttendanceDates(userId) {
  return new Set(
    cache.attendance
      .filter(a => a.userId === userId && a.status === 'active')
      .map(a => a.date)
  );
}

// Obunasi tugagan holatda yuz tanilgan kunlar to'plami.
export function getExpiredAttendanceDates(userId) {
  return new Set(
    cache.attendance
      .filter(a => a.userId === userId && a.status === 'expired')
      .map(a => a.date)
  );
}

// Bugun obunasi tugagan holatda yuz tanilganlar ro'yxati (so'nggi vaqt bo'yicha).
export function getExpiredAttendancesToday() {
  const today = getTodayStr();
  return cache.attendance
    .filter(a => a.status === 'expired' && a.date === today)
    .map(a => ({ attendance: a, user: getUserById(a.userId) }))
    .filter(x => x.user)
    .sort((a, b) => (b.attendance.checkedAt || '').localeCompare(a.attendance.checkedAt || ''));
}

// Berilgan sana sub'ning mashg'ulot kunimi? weekDays bo'sh bo'lsa — har kuni hisoblanadi.
export function isTrainingDay(sub, dateStr) {
  if (!sub?.weekDays?.length) return true;
  const dow = parseDate(dateStr).getUTCDay();
  return sub.weekDays.some(d => DAY_MAP[d] === dow);
}

// Foydalanuvchi mashg'ulot kuni bo'lmagan kunda kelsa — faol obunadan 1 sessiya ayiramiz
// (extraSessions++), bu tugash sanasini bir mashg'ulot kuniga oldinga suradi.
// Bugun mashg'ulot kuni bo'lsa hech narsa qilinmaydi.
// Istisno: agar shu kundan oldin, obuna boshlanganidan beri, kelishi kerak bo'lgan
// (mashg'ulot) kunlar ichida face id dan o'tmagan ("qoldirgan") kuni bo'lsa —
// bugungi off-day kelishi shu qoldirilgan kunning o'rnini qoplaydi va
// tugash sanasi o'zgarmaydi.
export async function applyOffDayReduction(user) {
  const today = getTodayStr();
  const sub = getEffectiveSub(user);
  if (!sub || !sub.weekDays?.length) return;
  if (isTrainingDay(sub, today)) return; // mashg'ulot kuni — ayirmaymiz

  // Obuna boshidan bugungacha (bugun kirmaydi) o'tkazib yuborilgan
  // mashg'ulot kuni bormi?
  const attended = getAttendanceDates(user.id);
  const cur = parseDate(sub.startDate);
  let hasMissed = false;
  while (true) {
    const ds = cur.toISOString().split('T')[0];
    if (ds >= today) break;
    if (isTrainingDay(sub, ds) && !attended.has(ds)) {
      hasMissed = true;
      break;
    }
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  if (hasMissed) return; // qoldirilgan kunni qoplaydi — ayirmaymiz

  const subs = getSubscriptions(user).map(s =>
    s.id === sub.id ? { ...s, extraSessions: (s.extraSessions || 0) + 1 } : s
  );
  await updateUser(user.id, { subscriptions: subs });
}

// ─── Auth ─────────────────────────────────────────────────────────────
// localStorage'da saqlanadi — sahifa/ilova yopilib qayta ochilganda ham
// kirish saqlanib qoladi. Lekin 1 soatdan keyin sessiya tugaydi va qayta
// kirish talab etiladi.
const AUTH_TTL = 60 * 60 * 1000; // 1 soat (ms)

export function getAuth() {
  try {
    const raw = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
    if (!raw) return null;
    // Eski format (muddatsiz) bo'lsa — yangilab qo'yamiz
    if (!raw.exp || !raw.user) { clearAuth(); return null; }
    if (Date.now() > raw.exp) { clearAuth(); return null; } // muddati tugagan
    return raw.user;
  } catch { return null; }
}
export function setAuth(user) {
  localStorage.setItem(AUTH_KEY, JSON.stringify({ user, exp: Date.now() + AUTH_TTL }));
}
export function clearAuth() { localStorage.removeItem(AUTH_KEY); }

export function loginCheck(login, password) {
  return cache.users.find(u => u.login === login && u.password === password) || null;
}

// Login band-emasligini tekshiradi. exceptId — tahrirlanayotgan foydalanuvchi
// o'z loginini saqlab qolishi uchun (uni hisobga olmaymiz).
export function isLoginTaken(login, exceptId = null) {
  const l = (login || '').trim().toLowerCase();
  if (!l) return false;
  return cache.users.some(u => u.id !== exceptId && (u.login || '').toLowerCase() === l);
}

// ─── Subscription helpers ────────────────────────────────────────────
export function getSubscriptions(user) {
  if (user.subscriptions && user.subscriptions.length > 0) return user.subscriptions;
  if (user.startDate) {
    return [{
      id: (user.id || 'u') + '_sub0',
      startDate: user.startDate,
      months: user.months || '1',
      weekDays: user.weekDays || [],
      startTime: user.startTime || '08:00',
      dailyPrice: user.dailyPrice,
      totalExpected: user.totalExpected ?? null,
    }];
  }
  return [];
}

export function getEffectiveSub(user) {
  const subs = getSubscriptions(user);
  if (!subs.length) return null;
  const today = getTodayStr();
  for (const s of subs) {
    const end = calcEndDate(s.startDate, s.months, s.weekDays, s.extraSessions);
    if (s.startDate <= today && today <= end) return s;
  }
  const future = subs.filter(s => s.startDate > today).sort((a, b) => a.startDate.localeCompare(b.startDate));
  if (future.length) return future[0];
  return [...subs].sort((a, b) => b.startDate.localeCompare(a.startDate))[0];
}

// ─── Date / session calculations ─────────────────────────────────────
const DAY_MAP = {
  monday: 1, tuesday: 2, wednesday: 3,
  thursday: 4, friday: 5, saturday: 6, sunday: 0,
};

// extraSessions — mashg'ulot kuni bo'lmagan kunda kelgani uchun ayirilgan sessiyalar soni.
// Har bir off-day kelish jami sessiyani 1 taga kamaytiradi → tugash sanasi oldinga suriladi.
export function calcEndDate(startDate, months, weekDays, extraSessions = 0) {
  if (!startDate || !months) return '';
  if (!weekDays || weekDays.length === 0) {
    const d = parseDate(startDate);
    d.setUTCMonth(d.getUTCMonth() + parseInt(months));
    return d.toISOString().split('T')[0];
  }
  const totalSessions = Math.max(1, parseInt(months) * 12 - (extraSessions || 0));
  let count = 0;
  const cur = parseDate(startDate);
  while (count < totalSessions) {
    if (weekDays.some(d => DAY_MAP[d] === cur.getUTCDay())) count++;
    if (count < totalSessions) cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return cur.toISOString().split('T')[0];
}

export function calcWorkingDays(user) {
  const sub = getEffectiveSub(user);
  if (!sub || !sub.months || !sub.weekDays || sub.weekDays.length === 0) return 0;
  return parseInt(sub.months) * 12;
}

export function calcUserTotal(user) {
  const subs = getSubscriptions(user);
  const baseDailyPrice = cache.settings.dailyPrice || 15000;
  const status = getUserStatus(user);
  const subTotal = subs.reduce((sum, s) => {
    if (s.totalExpected != null) return sum + s.totalExpected;
    const price = (status === 'active' || status === 'expired')
      ? (s.dailyPrice || baseDailyPrice)
      : baseDailyPrice;
    return sum + parseInt(s.months || '1') * 12 * price;
  }, 0);
  return subTotal + getExtraFeesSum(user.id);
}

// Qarzdorlik — faqat boshlangan (faollashgan) obunalar hisobga olinadi.
// startDate > bugun bo'lgan (hali faol bo'lmagan) obunalar qarz hisoblanmaydi;
// obuna faollashganda (startDate <= bugun) qarzga qo'shiladi.
export function calcUserDebt(user) {
  const subs = getSubscriptions(user);
  const baseDailyPrice = cache.settings.dailyPrice || 15000;
  const today = getTodayStr();
  const expected = subs.reduce((sum, s) => {
    if (!s.startDate || s.startDate > today) return sum; // hali faol emas — qarz emas
    if (s.totalExpected != null) return sum + s.totalExpected;
    const price = s.dailyPrice || baseDailyPrice;
    return sum + parseInt(s.months || '1') * 12 * price;
  }, 0);
  // Qo'shimcha to'lovlar har doim qarzga qo'shiladi
  return expected + getExtraFeesSum(user.id) - getPaidAmount(user.id);
}

export function getAttendedDays(user) {
  const sub = getEffectiveSub(user);
  if (!sub || !sub.startDate || !sub.weekDays || sub.weekDays.length === 0) return 0;
  const total = parseInt(sub.months) * 12;
  const todayStr = getTodayStr();
  let count = 0;
  const cur = parseDate(sub.startDate);
  while (cur.toISOString().split('T')[0] <= todayStr && count < total) {
    if (sub.weekDays.some(d => DAY_MAP[d] === cur.getUTCDay())) count++;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return count;
}

export function getRemainingDays(user) {
  return Math.max(0, calcWorkingDays(user) - getAttendedDays(user));
}

export function getPaidAmount(userId) {
  return getPaymentsByUser(userId).reduce((sum, p) => sum + (p.amount || 0), 0);
}

export function formatMoney(amount) {
  return new Intl.NumberFormat('uz-UZ').format(amount) + ' so\'m';
}

export function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function getUserStatus(user) {
  const sub = getEffectiveSub(user);
  if (!sub) return 'inactive';
  const today = getTodayStr();
  const endStr = calcEndDate(sub.startDate, sub.months, sub.weekDays, sub.extraSessions);
  if (today < sub.startDate) return 'pending';
  if (endStr && today > endStr) return 'expired';
  return 'active';
}
