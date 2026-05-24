-- ╭──────────────────────────────────────────────────────────────────────╮
-- │ Sog'lom Hayot — Profil rasmi migratsiyasi                            │
-- │ Supabase Dashboard → SQL Editor → New query → paste va RUN bosing.    │
-- ╰──────────────────────────────────────────────────────────────────────╯

-- Profil rasmi: 256x256 ga kichiklashtirilgan JPEG base64 data URL.
-- Face recognition'ga aloqasi yo'q — faqat ro'yxat/kartochkalarda ko'rsatish uchun.
-- null = rasm yo'q (bosh harflar ko'rsatiladi).
alter table public.users
  add column if not exists photo text;
