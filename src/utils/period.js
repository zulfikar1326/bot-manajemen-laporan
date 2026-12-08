import { currentPeriod, monthName, pad2 } from "./date.js";

function buildPeriod(month, year) {
  const monthNumber = Number(month);
  const yearNumber = Number(year);

  if (!Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12) {
    throw new Error("Bulan harus angka 1 sampai 12.");
  }

  if (!Number.isInteger(yearNumber) || yearNumber < 2000 || yearNumber > 2100) {
    throw new Error("Tahun harus 4 digit, contoh 2026.");
  }

  return {
    month: monthNumber,
    year: yearNumber,
    label: `${monthName(monthNumber)} ${yearNumber}`,
    slug: `${yearNumber}-${pad2(monthNumber)}`,
  };
}

/**
 * Periode yang didukung:
 *   kosong           -> bulan berjalan
 *   12 2026          -> Desember 2026
 *   2026             -> sepanjang tahun 2026
 *   12/2026, 2026-12 -> Desember 2026
 *   12               -> Desember tahun berjalan
 *   semua / all      -> seluruh data
 */
export function parsePeriod(input) {
  const raw = Array.isArray(input) ? input.join(" ") : String(input ?? "");
  const tokens = raw.trim().toLowerCase().split(/\s+/).filter(Boolean);

  if (tokens.length === 0) {
    const now = currentPeriod();
    return buildPeriod(now.month, now.year);
  }

  if (tokens.length === 1 && ["semua", "all"].includes(tokens[0])) {
    return { month: null, year: null, label: "Semua periode", slug: "semua" };
  }

  if (tokens.length === 1) {
    const token = tokens[0];
    const yearOnly = token.match(/^(\d{4})$/);

    if (yearOnly) {
      const year = Number(yearOnly[1]);

      if (year < 2000 || year > 2100) {
        throw new Error("Tahun harus 4 digit, contoh 2026.");
      }

      return {
        month: null,
        year,
        label: `Tahun ${year}`,
        slug: String(year),
      };
    }

    const monthYear = token.match(/^(\d{1,2})[/-](\d{4})$/);

    if (monthYear) {
      return buildPeriod(monthYear[1], monthYear[2]);
    }

    const yearMonth = token.match(/^(\d{4})[/-](\d{1,2})$/);

    if (yearMonth) {
      return buildPeriod(yearMonth[2], yearMonth[1]);
    }

    if (/^\d{1,2}$/.test(token)) {
      const now = currentPeriod();
      return buildPeriod(token, now.year);
    }
  }

  if (tokens.length === 2) {
    return buildPeriod(tokens[0], tokens[1]);
  }

  throw new Error(
    "Periode tidak valid. Contoh: 12 2026, 2026, 12/2026, atau semua.",
  );
}
