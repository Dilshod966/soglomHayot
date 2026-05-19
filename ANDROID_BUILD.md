# Android APK qurish — Capacitor + Android Studio

## 1. Talablar (bir martalik)

- **Node.js 18+** — https://nodejs.org
- **Android Studio** (Hedgehog yoki yangiroq) — https://developer.android.com/studio
- **JDK 17** — Android Studio bilan birga keladi
- Android Studio orqali **Android SDK** va kamida bitta **emulator** (yoki USB orqali real telefon)

## 2. Loyihani sozlash

PowerShell'da loyiha papkasida quyidagilarni bajaring:

```powershell
# 1. Yangi paketlarni o'rnatish (capacitor va native pluginlar package.json'ga qo'shilgan)
npm install

# 2. Capacitor'ni initsializatsiya qilish (faqat birinchi marta!)
# capacitor.config.json allaqachon mavjud, shuning uchun init kerak emas

# 3. Web app'ni build qilish
npm run build

# 4. Android platformasini qo'shish (faqat birinchi marta)
npx cap add android

# 5. Web kodni Android loyihasiga sinxronlash
npx cap sync android
```

## 3. Android Studio'da ochish

```powershell
npx cap open android
```

Bu Android Studio'ni `android/` papkasi bilan ochadi. Birinchi safar Gradle bog'liqliklarini yuklab oladi (5–10 daqiqa).

## 4. APK yaratish

Android Studio'da:

- **Debug APK** (test uchun):
  Menu: **Build → Build Bundle(s) / APK(s) → Build APK(s)**
  Tayyor fayl: `android/app/build/outputs/apk/debug/app-debug.apk`

- **Release APK** (Play Store yoki tarqatish uchun):
  Menu: **Build → Generate Signed Bundle / APK**
  → APK → keystore yaratish (parolni unutmang!) → release variant → finish
  Tayyor fayl: `android/app/build/outputs/apk/release/app-release.apk`

## 5. Real qurilmada test qilish

Telefon USB orqali ulangach Android Studio yuqori paneldagi **Run ▶** tugmasi orqali to'g'ridan-to'g'ri o'rnatadi. Yoki:

```powershell
npx cap run android
```

## 6. Tezkor qayta build (kod o'zgartirgandan keyin)

```powershell
npm run cap:sync     # build + sync
npm run cap:open     # Android Studio'ni ochish
```

yoki bitta buyruq bilan:

```powershell
npm run android
```

## 7. App identifikatori va nomi

`capacitor.config.json` ichida:

- `appId`: `uz.soglomhayot.app` — Play Store uchun unique bo'lishi kerak
- `appName`: `Sog'lom Hayot` — telefon ekranida ko'rinadigan nom

O'zgartirsangiz `npx cap sync android` qayta ishlatish kerak.

## 8. Ikonka va splash screen

Loyiha bilan birga `assets/icon.svg` va `assets/splash.svg` keladi (yashil dumbbell ikonka, sizning rasmingizga mos). Ulardan barcha Android o'lchamlarini avtomatik yaratish:

```powershell
# Birinchi marta capacitor-assets'ni o'rnatish (package.json'ga qo'shilgan)
npm install

# SVG'lardan barcha o'lcham PNG'larini generatsiya qilish
# (assets/icon.png va assets/splash.png yaratiladi, keyin Android resurslariga joylanadi)
npm run icons

# Android loyihasiga sinxronlash
npx cap sync android
```

**Eslatma:** `@capacitor/assets` SVG'ni to'g'ridan-to'g'ri qabul qilmasligi mumkin. Agar xato bersa:

1. `assets/icon.svg`'ni biror onlayn konvertor (https://cloudconvert.com/svg-to-png) yoki Inkscape orqali **1024×1024 PNG**'ga aylantiring → `assets/icon.png` qilib saqlang.
2. `assets/splash.svg`'ni **2732×2732 PNG**'ga aylantiring → `assets/splash.png` qilib saqlang.
3. `npm run icons` qayta ishlating.

PNG'lar tayyor bo'lgach yana SVG'larni o'chirish mumkin.

## 9. Pluginlar (allaqachon o'rnatilgan)

- `@capacitor/local-notifications` — mashg'ulot vaqti haqida tizim notifikatsiyasi
- `@capacitor/status-bar` — qora status bar
- `@capacitor/splash-screen` — yuklash ekrani
- `@capacitor/preferences` — kelajak uchun (localStorage o'rnida)
- `@capacitor/haptics` — vibratsiya
- `@capacitor/app` — back tugma boshqaruvi

## 10. Eslatma

- `localStorage` Android WebView'da to'liq ishlaydi — alohida migratsiya kerak emas.
- Internet ulanishi vaqt sinxronlash uchun (`time.js`) ishlatiladi; offline holda qurilma soati ishlaydi.
- Local notifications app yopiq bo'lganda ham keladi.
