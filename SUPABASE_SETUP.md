# Supabase'ni ulash — qadamma-qadam

## 1. Akkaunt yaratish va loyiha ochish

1. https://supabase.com saytiga kiring va **Start your project** bosing
2. GitHub yoki email orqali ro'yxatdan o'ting (bepul)
3. **New project** bosing:
   - **Name**: `soglom-hayot`
   - **Database password**: kuchli parol o'ylab toping va **saqlab qo'ying** (keyin kerak bo'ladi)
   - **Region**: `Frankfurt (eu-central-1)` yoki sizga yaqin region
   - **Pricing plan**: **Free**
4. Loyiha 1–2 daqiqada tayyor bo'ladi

## 2. Jadvallarni yaratish

1. Supabase Dashboard'da chap menyudan **SQL Editor** ni tanlang
2. **New query** bosing
3. Loyihadagi [supabase/schema.sql](supabase/schema.sql) faylining **butun ichidagini** nusxalang
4. SQL editor'ga yopishtiring va **Run** bosing
5. "Success. No rows returned" xabari chiqsa — jadvallar yaratildi ✅

## 3. URL va anon kalitni olish

1. Dashboard'da chap pastdagi **⚙ Project Settings** → **API** ni tanlang
2. Quyidagi ikkita qiymatni nusxalang:
   - **Project URL**: `https://xxxxxxx.supabase.co`
   - **anon public** key: `eyJhbGc...` (uzun string)

## 4. Loyihaga ulash

Loyiha papkasida `.env` fayl yarating (`.env.example` dan nusxa ko'chiring):

```bash
VITE_SUPABASE_URL=https://xxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
```

⚠️ **Muhim:** `.env` faylini hech qachon GitHub'ga yuklamang (gitignore'da bor).

## 5. Paketlarni o'rnatish va ishga tushirish

```powershell
npm install
npm run dev
```

Brauzerda http://localhost:5173 ochiladi. Admin sifatida kiring:
- **Login:** `admin`
- **Parol:** `admin123`

## 6. Tekshirish

1. Sayt ochilgach **Foydalanuvchilar** → **Yangi a'zo** orqali test foydalanuvchi qo'shing
2. Supabase Dashboard'da **Table Editor → users** jadvaliga kiring
3. Yangi qo'shilgan foydalanuvchi ko'rinishi kerak ✅

## 7. Realtime (yangi yangiliklar avtomatik)

Loyiha kodi allaqachon Supabase Realtime'ga obuna bo'lgan. Bir browser tabda admin to'lov qo'shsa, ikkinchi tabdagi foydalanuvchi paneli avtomatik yangilanadi.

Realtime'ni Supabase Dashboard'da yoqish:
1. **Database → Replication** ga kiring
2. `users`, `payments`, `settings` jadvallari uchun **Source: Realtime** ni yoqing

## 8. Mobil APK ichida ishlatish

Capacitor `npm run build` paytida `.env` qiymatlarini bundle ichiga embed qiladi.
APK Supabase'ga to'g'ridan-to'g'ri HTTPS orqali ulanadi — qo'shimcha sozlash kerak emas.

⚠️ Production'da Row Level Security (RLS) sozlash zarur (hozirgi schema'da o'chirilgan).

## 9. Bepul tarif limiti

- 500 MB database
- 1 GB fayl
- 50,000 oylik faol foydalanuvchi
- 2 GB bandwidth/oy
- Cheksiz API so'rovlar

Sport markazingiz uchun yetarlidan ko'p.

## 10. Muammolar bo'lsa

- Konsolda `[supabase ...]` xatolarini ko'ring (F12 → Console)
- `.env` qiymatlari to'g'riligini tekshiring
- Supabase Dashboard'da **Logs** bo'limidan so'rovlarni kuzating
