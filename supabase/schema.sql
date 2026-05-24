-- ╭──────────────────────────────────────────────────────────────────────╮
-- │ Sog'lom Hayot — Supabase schema                                       │
-- │ Supabase Dashboard → SQL Editor → New query → paste va RUN bosing.   │
-- ╰──────────────────────────────────────────────────────────────────────╯

-- ─── USERS ────────────────────────────────────────────────────────────
create table if not exists public.users (
  id              text primary key,
  login           text unique not null,
  password        text not null,
  role            text not null default 'user',     -- 'admin' | 'user'
  name            text,
  first_name      text,
  last_name       text,
  birth_year      text,
  birth_month     text,
  birth_day       text,
  gender          text,
  region          text,
  district        text,
  mahalla         text,
  phone           text,
  passport        text,
  jshshr          text,
  subscriptions   jsonb not null default '[]'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists users_login_idx on public.users(login);
create index if not exists users_role_idx on public.users(role);

-- Mavjud bazaga yangi ustunlar (pasport, JSHSHR) — idempotent
alter table public.users add column if not exists passport text;
alter table public.users add column if not exists jshshr   text;

-- ─── PAYMENTS ─────────────────────────────────────────────────────────
create table if not exists public.payments (
  id              text primary key,
  user_id         text not null references public.users(id) on delete cascade,
  amount          bigint not null,
  date            date not null,
  note            text,
  created_at      timestamptz not null default now()
);

create index if not exists payments_user_idx on public.payments(user_id);

-- ─── EXTRA FEES (qo'shimcha to'lov majburiyatlari) ────────────────────
create table if not exists public.extra_fees (
  id              text primary key,
  user_id         text not null references public.users(id) on delete cascade,
  amount          bigint not null,
  note            text not null,
  date            timestamptz not null default now(),
  created_at      timestamptz not null default now()
);
create index if not exists extra_fees_user_idx on public.extra_fees(user_id);
alter table public.extra_fees disable row level security;

-- ─── SETTINGS (singleton row, id='main') ──────────────────────────────
create table if not exists public.settings (
  id              text primary key default 'main',
  daily_price     bigint not null default 15000,
  center_name     text not null default 'Sog''lom Hayot',
  address         text default '',
  phone           text default '',
  working_hours   text default '07:00 - 22:00',
  updated_at      timestamptz not null default now()
);

-- Default admin va settings
insert into public.users (id, login, password, role, name)
values ('admin', 'admin', 'admin123', 'admin', 'Administrator')
on conflict (id) do nothing;

insert into public.settings (id) values ('main')
on conflict (id) do nothing;

-- ─── Row Level Security ───────────────────────────────────────────────
-- Demo uchun RLS o'chirilgan (anon key bilan to'liq access).
-- Production'da real Supabase Auth + RLS sozlash kerak.
alter table public.users    disable row level security;
alter table public.payments disable row level security;
alter table public.settings disable row level security;
