import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTransactionRepository } from "../src/repositories/transaction.repository.js";
import { createTransactionService } from "../src/services/transaction.service.js";
import { formatDateID, todayISO } from "../src/utils/date.js";
import { formatRupiah } from "../src/utils/format.js";

const MARKER = "Data contoh";
const PROJECT_ROOT = path.resolve(
  fileURLToPath(new URL("..", import.meta.url)),
);
const DB_PATH = process.env.DB_PATH?.trim()
  ? path.resolve(PROJECT_ROOT, process.env.DB_PATH.trim())
  : path.join(PROJECT_ROOT, "data", "kas-gudang.db");

const [year, month] = todayISO().split("-");
const dateOn = (day) => `${year}-${month}-${String(day).padStart(2, "0")}`;

const dummyTransactions = [
  {
    type: "masuk",
    date: dateOn(1),
    amount: "5000000",
    description: "Dana awal kas gudang",
  },
  {
    type: "keluar",
    date: dateOn(2),
    description: "Cat Tembok",
    quantity: "2",
    unit: "pcs",
    unit_price: "75000",
  },
  {
    type: "keluar",
    date: dateOn(3),
    description: "Semen Portland",
    quantity: "10",
    unit: "sak",
    unit_price: "65000",
  },
  {
    type: "keluar",
    date: dateOn(4),
    description: "Pasir Pasang",
    quantity: "1,5",
    unit: "m3",
    unit_price: "300000",
  },
  {
    type: "keluar",
    date: dateOn(5),
    description: "Keramik 60x60",
    quantity: "20",
    unit: "dus",
    unit_price: "85000",
  },
  {
    type: "masuk",
    date: dateOn(6),
    amount: "2000000",
    description: "Tambahan kas",
  },
  {
    type: "keluar",
    date: dateOn(7),
    description: "Pipa PVC 3 inch",
    quantity: "15",
    unit: "batang",
    unit_price: "45000",
  },
  {
    type: "keluar",
    date: dateOn(8),
    description: "Engsel Pintu",
    quantity: "12",
    unit: "pcs",
    unit_price: "35000",
  },
  {
    type: "keluar",
    date: dateOn(9),
    description: "Upah Tukang",
    quantity: "3",
    unit: "hari",
    unit_price: "250000",
  },
  {
    type: "keluar",
    date: dateOn(9),
    description: "Transportasi Material",
    quantity: "1",
    unit: "trip",
    unit_price: "150000",
  },
];

const repository = createTransactionRepository(DB_PATH);
const service = createTransactionService({ repository });

const previousDummy = repository
  .listAll({})
  .filter((transaction) => transaction.note === MARKER);

for (const transaction of previousDummy) {
  repository.remove(transaction.id);
}

if (previousDummy.length > 0) {
  console.log(`Menghapus ${previousDummy.length} data dummy lama.`);
}

if (process.argv.includes("--clear")) {
  console.log(
    previousDummy.length > 0
      ? "Semua data contoh sudah dihapus."
      : "Tidak ada data contoh yang perlu dihapus.",
  );
  repository.close();
  process.exit(0);
}

for (const input of dummyTransactions) {
  service.add({ ...input, note: MARKER });
}

const period = { month: Number(month), year: Number(year) };
const summary = service.summary(period);

console.log(`Database: ${DB_PATH}`);
console.log(`Ditambahkan: ${dummyTransactions.length} data contoh (${year}-${month}).`);
console.log(`Dana masuk: ${formatRupiah(summary.totalBudget)}`);
console.log(`Pengeluaran: ${formatRupiah(summary.totalExpense)}`);
console.log(`Sisa: ${formatRupiah(summary.balance)}`);
console.log("");

for (const transaction of service.list(period, 20).reverse()) {
  const amount = formatRupiah(transaction.total);
  console.log(
    `#${String(transaction.id).padEnd(3)} ${formatDateID(transaction.date)}  ${transaction.type.padEnd(6)}  ${transaction.description} — ${amount}`,
  );
}

repository.close();
