import { getTodayStr, parseDate } from './time';

const KEYS = {
  USERS: 'sh_users',
  SETTINGS: 'sh_settings',
  PAYMENTS: 'sh_payments',
  AUTH: 'sh_auth',
};

const DEFAULT_SETTINGS = {
  dailyPrice: 15000,
  centerName: "Sog'lom Hayot",
  address: "Toshkent sh., Chilonzor tumani",
  phone: "+998 90 123 45 67",
  workingHours: "07:00 - 22:00",
};

const DEFAULT_ADMIN = {
  id: 'admin',
  login: 'admin',
  password: 'admin123',
  role: 'admin',
  name: 'Administrator',
};

export function initStorage() {
  if (!localStorage.getItem(KEYS.SETTINGS)) {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
  }
  if (!localStorage.getItem(KEYS.USERS)) {
    localStorage.setItem(KEYS.USERS, JSON.stringify([DEFAULT_ADMIN]));
  }
  if (!localStorage.getItem(KEYS.PAYMENTS)) {
    localStorage.setItem(KEYS.PAYMENTS, JSON.stringify([]));
  }
}

export function getSettings() {
  return JSON.parse(localStorage.getItem(KEYS.SETTINGS) || '{}');
}
export function saveSettings(settings) {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export function getUsers() {
  return JSON.parse(localStorage.getItem(KEYS.USERS) || '[]');
}
export function saveUsers(users) {
  localStorage.setItem(KEYS.USERS, JSON.stringify(users));
}
export function getUserById(id) {
  return getUsers().find(u => u.id === id);
}
export function addUser(user) {
  const users = getUsers();
  users.push(user);
  saveUsers(users);
}
export function updateUser(id, data) {
  const users = getUsers().map(u => u.id === id ? { ...u, ...data } : u);
  saveUsers(users);
}
export function deleteUser(id) {
  const users = getUsers().filter(u => u.id !== id);
  saveUsers(users);
  const payments = getPayments().filter(p => p.userId !== id);
  localStorage.setItem(KEYS.PAYMENTS, JSON.stringify(payments));
}

export function getPayments() {
  return JSON.parse(localStorage.getItem(KEYS.PAYMENTS) || '[]');
}
export function getPaymentsByUser(userId) {
  return getPayments().filter(p => p.userId === userId);
}
export function addPayment(payment) {
  const payments = getPayments();
  payments.push(payment);
  localStorage.setItem(KEYS.PAYMENTS, JSON.stringify(payments));
}

export function getAuth() {
  return JSON.parse(sessionStorage.getItem(KEYS.AUTH) || 'null');
}
export function setAuth(user) {
  sessionStorage.setItem(KEYS.AUTH, JSON.stringify(user));
}
export function clearAuth() {
  sessionStorage.removeItem(KEYS.AUTH);
}

export function loginCheck(login, password) {
  const users = getUsers();
  return users.find(u => u.login === login && u.password === password) || null;
}

// ─── Subscription helpers ────────────────────────────────────────────────────

// Returns subscriptions array. Handles legacy users (no subscriptions field).
export function getSubscriptions(user) {
  if (user.subscriptions && user.subscriptions.length > 0) return user.subscriptions;
  // Legacy: build one subscription from top-level fields
  if (user.startDate) {
    return [{
      id: (user.id || 'u') + '_sub0',
      startDate: user.startDate,
      months: user.months || '1',
      weekDays: user.weekDays || [],
      startTime: user.startTime || '08:00',
      dailyPrice: user.dailyPrice,
      // Carry over totalExpected if it was set by old renewal code
      totalExpected: user.totalExpected ?? null,
    }];
  }
  return [];
}

// Returns the currently relevant subscription:
// active → pending (nearest future) → expired (most recent past)
export function getEffectiveSub(user) {
  const subs = getSubscriptions(user);
  if (!subs.length) return null;
  const today = getTodayStr();

  for (const s of subs) {
    const end = calcEndDate(s.startDate, s.months, s.weekDays);
    if (s.startDate <= today && today <= end) return s;
  }
  const future = subs
    .filter(s => s.startDate > today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  if (future.length) return future[0];
  return [...subs].sort((a, b) => b.startDate.localeCompare(a.startDate))[0];
}

// ─── Date / session calculations ─────────────────────────────────────────────

const DAY_MAP = {
  monday: 1, tuesday: 2, wednesday: 3,
  thursday: 4, friday: 5, saturday: 6, sunday: 0,
};

// Pure: calculates end date by counting weekday sessions until months×12 reached
export function calcEndDate(startDate, months, weekDays) {
  if (!startDate || !months) return '';
  if (!weekDays || weekDays.length === 0) {
    const d = parseDate(startDate);
    d.setUTCMonth(d.getUTCMonth() + parseInt(months));
    return d.toISOString().split('T')[0];
  }
  const totalSessions = parseInt(months) * 12;
  let count = 0;
  const cur = parseDate(startDate);
  while (count < totalSessions) {
    if (weekDays.some(d => DAY_MAP[d] === cur.getUTCDay())) count++;
    if (count < totalSessions) cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return cur.toISOString().split('T')[0];
}

// Sessions in the effective subscription
export function calcWorkingDays(user) {
  const sub = getEffectiveSub(user);
  if (!sub || !sub.months || !sub.weekDays || sub.weekDays.length === 0) return 0;
  return parseInt(sub.months) * 12;
}

// Total expected payment = sum of all subscriptions
export function calcUserTotal(user) {
  const subs = getSubscriptions(user);
  if (!subs.length) return 0;
  const settings = getSettings();
  const baseDailyPrice = settings.dailyPrice || 15000;
  const status = getUserStatus(user);

  return subs.reduce((sum, s) => {
    if (s.totalExpected != null) return sum + s.totalExpected;
    const price = (status === 'active' || status === 'expired')
      ? (s.dailyPrice || baseDailyPrice)
      : baseDailyPrice;
    return sum + parseInt(s.months || '1') * 12 * price;
  }, 0);
}

// Sessions attended in the effective subscription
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
  const total = calcWorkingDays(user);
  const attended = getAttendedDays(user);
  return Math.max(0, total - attended);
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

// Status based on effective subscription — string comparison (timezone-safe)
export function getUserStatus(user) {
  const sub = getEffectiveSub(user);
  if (!sub) return 'inactive';
  const today = getTodayStr();
  const endStr = calcEndDate(sub.startDate, sub.months, sub.weekDays);
  if (today < sub.startDate) return 'pending';
  if (endStr && today > endStr) return 'expired';
  return 'active';
}
