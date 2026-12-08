import { parseDateInput } from "./date.js";

/**
 * Nominal rupiah: titik dan koma dianggap pemisah ribuan.
 * Ini disengaja karena kas gudang tidak memakai pecahan rupiah.
 */
export function parseMoney(raw) {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? Math.round(raw) : Number.NaN;
  }

  const text = String(raw ?? "")
    .trim()
    .replace(/^rp\.?\s*/i, "")
    .replace(/\s+/g, "")
    .replace(/[.,]/g, "");

  if (!/^\d+$/.test(text)) return Number.NaN;

  return Number(text);
}

export function parseQuantity(raw) {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw > 0 ? raw : Number.NaN;
  }

  let text = String(raw ?? "").trim().replace(/\s+/g, "").replace(",", ".");

  if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
    text = text.replace(/\./g, "");
  }

  const value = Number(text);

  return Number.isFinite(value) && value > 0 ? value : Number.NaN;
}

export function parseId(raw) {
  const value = Number(String(raw ?? "").trim());

  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("ID transaksi harus angka bulat lebih dari 0.");
  }

  return value;
}

/**
 * Memisahkan tanggal di akhir teks, contoh: "Cat 2 pcs 75000 @2026-12-01".
 */
export function extractTrailingDate(text) {
  const value = String(text ?? "").trim();
  const match = value.match(/\s+@(\S+)$/);

  if (!match) return { text: value, date: undefined };

  return {
    text: value.slice(0, match.index).trim(),
    date: parseDateInput(match[1]),
  };
}

/**
 * Format cepat: /keluar Cat Tembok 2 pcs 75000
 * Format aman : /keluar Cat Tembok | 2 | pcs | 75000
 */
export function parseExpenseInput(raw) {
  const extracted = extractTrailingDate(raw);
  let text = extracted.text.replace(/\brp\.?\s*/gi, "").trim();
  let date = extracted.date;

  if (!text) {
    throw new Error(
      "Format: /keluar <nama> <qty> <satuan> <harga> [@tanggal]",
    );
  }

  let description;
  let quantity;
  let unit;
  let price;

  if (text.includes("|")) {
    const parts = text.split("|").map((part) => part.trim());

    if (parts.length < 4) {
      throw new Error(
        "Format: /keluar <nama> | <qty> | <satuan> | <harga> [| tanggal]",
      );
    }

    [description, quantity, unit, price] = parts;

    if (parts[4]) date = parseDateInput(parts[4]);
  } else {
    const tokens = text.split(/\s+/);

    if (tokens.length < 4) {
      throw new Error(
        "Minimal: /keluar <nama> <qty> <satuan> <harga>, contoh /keluar Cat 2 pcs 75000",
      );
    }

    price = tokens.at(-1);
    unit = tokens.at(-2);
    quantity = tokens.at(-3);
    description = tokens.slice(0, -3).join(" ");
  }

  return {
    description: description.trim(),
    quantity,
    unit: unit.trim(),
    unit_price: price,
    date,
  };
}
