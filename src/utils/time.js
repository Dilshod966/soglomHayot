// Server time — UTC+5 (Toshkent/Ashgabat)
//
// Strategy:
//   1. Fetch UTC unix timestamp from API, compute offset vs device clock.
//   2. getNow() returns Date where getUTC* methods give Tashkent local time
//      (we add +5h so UTC getters read as Tashkent).
//   3. All date comparisons use getTodayStr() (YYYY-MM-DD in Tashkent).
//   4. Day-of-week uses getUTCDay() — never getDay() — so device timezone is irrelevant.

const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000; // UTC+5

let _serverUtcOffsetMs = 0; // correction: serverUtc - deviceUtc

// Server vaqtini Supabase javobining `Date` HTTP sarlavhasidan olamiz.
// Uchinchi tomon vaqt API'lariga (worldtimeapi.org va h.k.) murojaat qilmaymiz —
// ular bloklangan/ishlamasa konsolda tarmoq xatosi chiqardi. Supabase'ga baribir
// ulanamiz, shuning uchun qo'shimcha so'rovsiz va xatosiz ishlaydi.
async function fetchSupabaseTime() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('no supabase env');
  // 200 qaytishi uchun apikey + Authorization sarlavhalari kerak (aks holda 401).
  const r = await fetch(`${url}/rest/v1/settings?select=id&limit=1`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(4000),
  });
  const dateHeader = r.headers.get('date'); // CORS-safelisted — har doim o'qiladi
  if (!dateHeader) throw new Error('no date header');
  return new Date(dateHeader).getTime(); // server UTC ms
}

export async function initTime() {
  const before = Date.now();
  try {
    const serverUtcMs = await fetchSupabaseTime();
    const after = Date.now();
    _serverUtcOffsetMs = serverUtcMs - (before + after) / 2;
  } catch {
    // Server vaqti olinmadi — qurilma soatidan foydalanamiz (xato chiqarmaymiz).
    _serverUtcOffsetMs = 0;
  }
}

/**
 * Returns a Date object representing the current Tashkent time.
 * IMPORTANT: use getUTC* methods on this object (getUTCFullYear, getUTCDay, etc.)
 * because we shift the timestamp by +5h so UTC getters equal Tashkent local time.
 */
export function getNow() {
  const utcMs = Date.now() + _serverUtcOffsetMs;
  return new Date(utcMs + TASHKENT_OFFSET_MS);
}

/** Current date as YYYY-MM-DD in Tashkent timezone. */
export function getTodayStr() {
  const d = getNow();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Convert a UTC timestamp (ms or ISO string) to YYYY-MM-DD in Tashkent timezone. */
export function tzDateStr(input) {
  const t = typeof input === 'number' ? input : new Date(input).getTime();
  if (Number.isNaN(t)) return null;
  const d = new Date(t + TASHKENT_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Parse a YYYY-MM-DD string as a UTC Date (midnight UTC).
 * Use getUTCDay() on the result — it gives the correct day of week
 * because YYYY-MM-DD strings represent calendar dates (timezone-agnostic).
 */
export function parseDate(str) {
  return new Date(str + 'T00:00:00Z');
}
