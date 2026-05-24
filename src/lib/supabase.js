import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anon) {
  console.error('[supabase] VITE_SUPABASE_URL yoki VITE_SUPABASE_ANON_KEY .env faylida topilmadi. .env.example dan nusxa oling.');
}

export const supabase = createClient(url || 'http://localhost', anon || 'anon', {
  auth: { persistSession: false },
});

// Camel ↔ snake mapping helpers
export function userFromRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    login: r.login,
    password: r.password,
    role: r.role,
    name: r.name,
    firstName: r.first_name,
    lastName: r.last_name,
    birthYear: r.birth_year,
    birthMonth: r.birth_month,
    birthDay: r.birth_day,
    gender: r.gender,
    region: r.region,
    district: r.district,
    mahalla: r.mahalla,
    phone: r.phone,
    passport: r.passport,
    jshshr: r.jshshr,
    subscriptions: r.subscriptions || [],
    faceDescriptor: r.face_descriptor || null,
    photo: r.photo || null,
    createdAt: r.created_at || null,
  };
}

export function userToRow(u) {
  return {
    id: u.id,
    login: u.login,
    password: u.password,
    role: u.role || 'user',
    name: u.name,
    first_name: u.firstName ?? null,
    last_name: u.lastName ?? null,
    birth_year: u.birthYear ?? null,
    birth_month: u.birthMonth ?? null,
    birth_day: u.birthDay ?? null,
    gender: u.gender ?? null,
    region: u.region ?? null,
    district: u.district ?? null,
    mahalla: u.mahalla ?? null,
    phone: u.phone ?? null,
    passport: u.passport ?? null,
    jshshr: u.jshshr ?? null,
    subscriptions: u.subscriptions || [],
    face_descriptor: u.faceDescriptor ?? null,
    photo: u.photo ?? null,
    updated_at: new Date().toISOString(),
  };
}

export function attendanceFromRow(r) {
  return {
    id: r.id,
    userId: r.user_id,
    date: r.date,
    checkedAt: r.checked_at,
    status: r.status,
  };
}
export function attendanceToRow(a) {
  return {
    id: a.id,
    user_id: a.userId,
    date: a.date,
    status: a.status,
  };
}

export function paymentFromRow(r) {
  return { id: r.id, userId: r.user_id, amount: r.amount, date: r.date, note: r.note };
}
export function paymentToRow(p) {
  return { id: p.id, user_id: p.userId, amount: p.amount, date: p.date, note: p.note ?? null };
}

export function extraFeeFromRow(r) {
  return { id: r.id, userId: r.user_id, amount: r.amount, note: r.note, date: r.date };
}
export function extraFeeToRow(f) {
  return { id: f.id, user_id: f.userId, amount: f.amount, note: f.note, date: f.date };
}

export function settingsFromRow(r) {
  if (!r) return {};
  return {
    dailyPrice: r.daily_price,
    centerName: r.center_name,
    address: r.address,
    phone: r.phone,
    workingHours: r.working_hours,
  };
}
export function settingsToRow(s) {
  return {
    id: 'main',
    daily_price: s.dailyPrice,
    center_name: s.centerName,
    address: s.address,
    phone: s.phone,
    working_hours: s.workingHours,
    updated_at: new Date().toISOString(),
  };
}
