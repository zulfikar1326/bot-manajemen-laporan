import { parseDateInput, todayISO } from "../utils/date.js";
import { parseMoney, parseQuantity } from "../utils/parse.js";

const MAX_DESCRIPTION = 200;
const MAX_NOTE = 500;
const MAX_UNIT = 20;

function cleanText(value, { label, required, max, fallback = "" }) {
  const text = String(value ?? "").trim();

  if (!text) {
    if (required) throw new Error(`${label} tidak boleh kosong.`);
    return fallback;
  }

  if (text.length > max) {
    throw new Error(`${label} maksimal ${max} karakter.`);
  }

  return text;
}

/**
 * Model transaksi. Tidak tahu Telegram, database, maupun Excel.
 */
export function buildTransaction(input) {
  const type = String(input.type ?? "").toLowerCase();

  if (!["masuk", "keluar"].includes(type)) {
    throw new Error("Jenis transaksi harus 'masuk' atau 'keluar'.");
  }

  const date = input.date ? parseDateInput(input.date) : todayISO();
  const note = cleanText(input.note, {
    label: "Catatan",
    required: false,
    max: MAX_NOTE,
  });

  if (type === "masuk") {
    const total = parseMoney(input.amount ?? input.total);

    if (!Number.isFinite(total) || total <= 0) {
      throw new Error("Nominal dana masuk harus angka lebih dari 0.");
    }

    const description = cleanText(input.description, {
      label: "Keterangan",
      required: false,
      max: MAX_DESCRIPTION,
      fallback: "Dana masuk",
    });

    return {
      type,
      date,
      description,
      unit: "-",
      quantity: 1,
      unit_price: total,
      total,
      note,
    };
  }

  const description = cleanText(input.description, {
    label: "Nama pengeluaran",
    required: true,
    max: MAX_DESCRIPTION,
  });

  const quantity = parseQuantity(input.quantity);

  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Quantity harus angka lebih dari 0.");
  }

  const unit = cleanText(input.unit, {
    label: "Satuan",
    required: true,
    max: MAX_UNIT,
  });

  const unitPrice = parseMoney(input.unit_price ?? input.price);

  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    throw new Error("Harga satuan harus angka lebih dari 0.");
  }

  const total = Math.round(quantity * unitPrice * 100) / 100;

  return {
    type,
    date,
    description,
    unit,
    quantity,
    unit_price: unitPrice,
    total,
    note,
  };
}
