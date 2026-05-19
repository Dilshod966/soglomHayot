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

const TIME_APIS = [
  async () => {
    const r = await fetch('https://worldtimeapi.org/api/timezone/Asia/Tashkent', {
      signal: AbortSignal.timeout(4000),
    });
    const d = await r.json();
    return d.unixtime * 1000; // UTC ms
  },
  async () => {
    const r = await fetch('https://timeapi.io/api/time/current/zone?timeZone=Asia%2FTashkent', {
      signal: AbortSignal.timeout(4000),
    });
    const d = await r.json();
    // dateTime field is local Tashkent time — subtract +5h to get UTC ms
    return new Date(d.dateTime).getTime() - TASHKENT_OFFSET_MS;
  },
];

export async function initTime() {
  for (const api of TIME_APIS) {
    const before = Date.now();
    try {
      const serverUtcMs = await api();
      const after = Date.now();
      _serverUtcOffsetMs = serverUtcMs - (before + after) / 2;
      return;
    } catch {
      // try next
    }
  }
  console.warn('[time] Server time unavailable — using device clock as fallback.');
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

/**
 * Parse a YYYY-MM-DD string as a UTC Date (midnight UTC).
 * Use getUTCDay() on the result — it gives the correct day of week
 * because YYYY-MM-DD strings represent calendar dates (timezone-agnostic).
 */
export function parseDate(str) {
  return new Date(str + 'T00:00:00Z');
}
