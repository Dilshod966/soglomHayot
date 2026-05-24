-- ╭──────────────────────────────────────────────────────────────────────╮
-- │ Sog'lom Hayot — Face Recognition migratsiyasi                         │
-- │ Supabase Dashboard → SQL Editor → New query → paste va RUN bosing.    │
-- │ schema.sql allaqachon ishga tushgan bo'lishi kerak.                   │
-- ╰──────────────────────────────────────────────────────────────────────╯

-- ─── 1. users jadvaliga yuz descriptor ustuni ─────────────────────────
-- 128 float'lik vektor jsonb sifatida: [-0.123, 0.045, ...]. null = ro'yxatdan o'tmagan.
alter table public.users
  add column if not exists face_descriptor jsonb;

-- ─── 2. ATTENDANCE (davomat / kirish jurnali) ─────────────────────────
create table if not exists public.attendance (
  id          text primary key,
  user_id     text not null references public.users(id) on delete cascade,
  date        date not null,                 -- Toshkent sanasi (YYYY-MM-DD)
  checked_at  timestamptz not null default now(),
  status      text not null,                 -- kirish paytidagi obuna holati: active|expired|pending|inactive
  created_at  timestamptz not null default now()
);

create index if not exists attendance_user_idx on public.attendance(user_id);
create index if not exists attendance_date_idx on public.attendance(date);

-- Bir kunda bitta foydalanuvchi bir marta — takror kirishlarni oldini oladi.
create unique index if not exists attendance_user_date_uidx
  on public.attendance(user_id, date);

-- ─── 3. Realtime + RLS (demo: o'chirilgan, anon key bilan to'liq access) ─
alter table public.attendance disable row level security;

-- Realtime: davomat o'zgarishlari admin/foydalanuvchi panellariga jonli yetib borishi uchun
-- (jadvalni supabase_realtime publication'ga qo'shamiz — idempotent emas, takror RUN bosilsa
--  "already member" xatosi chiqishi mumkin, e'tibor bermang).
alter publication supabase_realtime add table public.attendance;
