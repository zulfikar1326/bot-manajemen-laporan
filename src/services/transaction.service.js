import { buildTransaction } from "../models/transaction.js";
import { parseDateInput } from "../utils/date.js";
import { parseMoney, parseQuantity, parseId } from "../utils/parse.js";

const FIELD_ALIASES = {
  nama: "description",
  pengeluaran: "description",
  deskripsi: "description",
  keterangan: "description",
  qty: "quantity",
  jumlah: "quantity",
  quantity: "quantity",
  satuan: "unit",
  unit: "unit",
  harga: "unit_price",
  harga_satuan: "unit_price",
  price: "unit_price",
  nominal: "total",
  total: "total",
  budget: "total",
  tanggal: "date",
  date: "date",
  catatan: "note",
  note: "note",
};

const EDITABLE_FIELDS = [
  "nama",
  "qty",
  "satuan",
  "harga",
  "nominal",
  "tanggal",
  "catatan",
];

export function createTransactionService({ repository }) {
  function add(input) {
    return repository.insert(buildTransaction(input));
  }

  function get(id) {
    const transaction = repository.findById(parseId(id));

    if (!transaction) {
      throw new Error(`Transaksi #${id} tidak ditemukan.`);
    }

    return transaction;
  }

  function update(id, field, value) {
    const transaction = get(id);
    const normalizedField = FIELD_ALIASES[String(field ?? "").toLowerCase()];

    if (!normalizedField) {
      throw new Error(
        `Field tidak dikenal. Pilihan: ${EDITABLE_FIELDS.join(", ")}.`,
      );
    }

    if (!String(value ?? "").trim()) {
      throw new Error("Nilai baru tidak boleh kosong.");
    }

    const candidate = { ...transaction };

    switch (normalizedField) {
      case "description":
        candidate.description = value;
        break;
      case "quantity":
        if (transaction.type !== "keluar") {
          throw new Error("Dana masuk tidak punya qty. Gunakan nominal.");
        }
        candidate.quantity = parseQuantity(value);
        break;
      case "unit":
        if (transaction.type !== "keluar") {
          throw new Error("Dana masuk tidak punya satuan. Gunakan nominal.");
        }
        candidate.unit = value;
        break;
      case "unit_price":
        if (transaction.type !== "keluar") {
          throw new Error("Dana masuk tidak punya harga satuan. Gunakan nominal.");
        }
        candidate.unit_price = parseMoney(value);
        break;
      case "total":
        if (transaction.type !== "masuk") {
          throw new Error(
            "Untuk pengeluaran, ubah qty atau harga. Nominal dihitung otomatis.",
          );
        }
        candidate.total = parseMoney(value);
        break;
      case "date":
        candidate.date = parseDateInput(value);
        break;
      case "note":
        candidate.note = value;
        break;
      default:
        throw new Error("Field tidak dikenal.");
    }

    const normalized = buildTransaction({
      type: transaction.type,
      date: candidate.date,
      description: candidate.description,
      unit: candidate.unit,
      quantity: candidate.quantity,
      unit_price: candidate.unit_price,
      amount: transaction.type === "masuk" ? candidate.total : undefined,
      note: candidate.note,
    });

    return repository.update(id, normalized);
  }

  function remove(id) {
    const transaction = get(id);
    repository.remove(transaction.id);
    return transaction;
  }

  function list(period, limit = 12) {
    return repository.list(period, limit);
  }

  function listAll(period) {
    return repository.listAll(period);
  }

  function summary(period) {
    return repository.summary(period);
  }

  function topExpenses(period, limit = 3) {
    return repository.topExpenses(period, limit);
  }

  return {
    add,
    get,
    update,
    remove,
    list,
    listAll,
    summary,
    topExpenses,
  };
}
