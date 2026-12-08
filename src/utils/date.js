const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const MONTHS_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export const APP_TIMEZONE = process.env.TZ_APP?.trim() || "Asia/Jakarta";

export function pad2(value) {
  return String(value).padStart(2, "0");
}

/**
 * Tanggal hari ini dalam zona waktu aplikasi, bukan zona waktu server.
 */
export function todayISO(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const get = (type) => parts.find((part) => part.type === type)?.value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function isValidISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Menerima YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, atau "-" untuk hari ini.
 */
export function parseDateInput(raw) {
  const value = String(raw ?? "").trim().toLowerCase();

  if (!value || value === "-" || value === "hari ini" || value === "today") {
    return todayISO();
  }

  let iso = value;
  const localDate = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);

  if (localDate) {
    iso = `${localDate[3]}-${pad2(localDate[2])}-${pad2(localDate[1])}`;
  }

  if (!isValidISODate(iso)) {
    throw new Error("Tanggal harus format YYYY-MM-DD, contoh 2026-12-09.");
  }

  return iso;
}

export function formatDateID(iso) {
  if (!isValidISODate(iso)) return iso;

  const [year, month, day] = iso.split("-").map(Number);
  return `${pad2(day)} ${MONTHS_SHORT_ID[month - 1]} ${year}`;
}

export function monthName(month) {
  return MONTHS_ID[month - 1] ?? "";
}

export function currentPeriod(now = new Date()) {
  const iso = todayISO(now);

  return {
    month: Number(iso.slice(5, 7)),
    year: Number(iso.slice(0, 4)),
  };
}
