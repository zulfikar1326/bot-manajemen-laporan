import fs from "node:fs";
import path from "node:path";
import { createTransactionRepository } from "../src/repositories/transaction.repository.js";
import { createTransactionService } from "../src/services/transaction.service.js";
import { createExportService } from "../src/services/export.service.js";
import { parsePeriod } from "../src/utils/period.js";
import { formatDateID } from "../src/utils/date.js";
import { formatRupiah } from "../src/utils/format.js";

const MARKER = "Data contoh simulasi";
const OUT_DIR = path.resolve("data/simulations");

const dummyTransactions = [
  { type: "masuk",  amount: "3000000", description: "Saldo awal Nov", date: "2026-11-28" },
  { type: "keluar", description: "Paku", quantity: "2", unit: "kg", unit_price: "25000", date: "2026-11-30" },
  { type: "masuk",  amount: "5000000", description: "Dana awal Des", date: "2026-12-01" },
  { type: "keluar", description: "Cat Tembok", quantity: "2", unit: "pcs", unit_price: "75000", date: "2026-12-03" },
  { type: "keluar", description: "Pasir", quantity: "1.5", unit: "m3", unit_price: "300000", date: "2026-12-05" },
  { type: "keluar", description: "Semen", quantity: "5", unit: "sak", unit_price: "65000", date: "2026-12-10" },
  { type: "masuk",  amount: "1000000", description: "Tambahan kas", date: "2026-12-15" },
  { type: "masuk",  amount: "4000000", description: "Dana awal Jan", date: "2027-01-02" },
  { type: "keluar", description: "Kabel", quantity: "10", unit: "m", unit_price: "15000", date: "2027-01-05" },
  { type: "keluar", description: "Lampu", quantity: "4", unit: "pcs", unit_price: "35000", date: "2027-01-10" },
];

function usage() {
  console.log(`Simulasi export Excel (tanpa menyentuh DB asli).

Pakai:
  node scripts/simulate-export.js                 # buat file simulasi (default)
  node scripts/simulate-export.js --clear         # hapus file simulasi
  node scripts/simulate-export.js --period "12 2026"  # periode utama (default: semua)

Output: ${OUT_DIR}
Catatan: data dummy disimpan di memori (:memory:), bukan di data/kas-gudang.db.`);
}

function readPeriodArg() {
  const idx = process.argv.indexOf("--period");
  if (idx === -1) return "semua";
  const value = process.argv[idx + 1];
  if (!value) throw new Error("Argumen --period butuh nilai, contoh: --period \"12 2026\"");
  return value;
}

function cleanOutputs() {
  if (!fs.existsSync(OUT_DIR)) {
    console.log("Tidak ada file simulasi yang perlu dihapus.");
    return;
  }
  const files = fs.readdirSync(OUT_DIR).filter((f) => f.startsWith("simulasi-"));
  for (const file of files) fs.rmSync(path.join(OUT_DIR, file));
  if (fs.readdirSync(OUT_DIR).length === 0) fs.rmdirSync(OUT_DIR);
  console.log(files.length > 0 ? `Menghapus ${files.length} file simulasi.` : "Tidak ada file simulasi yang perlu dihapus.");
}

async function exportPeriod({ exporter, service, periodInput }) {
  const period = parsePeriod(periodInput);
  const transactions = service.listAll(period);
  const summary = service.summary(period);

  if (transactions.length === 0) {
    console.log(`- ${period.label}: tidak ada transaksi, dilewati.`);
    return null;
  }

  const buffer = await exporter.createWorkbookBuffer({ transactions, summary, period });
  const fileName = `simulasi-${period.slug}.xlsx`;
  const filePath = path.join(OUT_DIR, fileName);
  fs.writeFileSync(filePath, Buffer.from(buffer));

  console.log(`- ${period.label}`);
  console.log(`  file      : ${filePath}`);
  console.log(`  transaksi : ${transactions.length}`);
  console.log(`  masuk     : ${formatRupiah(summary.totalBudget)}`);
  console.log(`  keluar    : ${formatRupiah(summary.totalExpense)}`);
  console.log(`  sisa      : ${formatRupiah(summary.balance)}`);
  return filePath;
}

async function main() {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    usage();
    return;
  }

  if (process.argv.includes("--clear")) {
    cleanOutputs();
    return;
  }

  const requestedPeriod = readPeriodArg();

  // DB in-memory: tidak menyentuh data/kas-gudang.db
  const repository = createTransactionRepository(":memory:");
  const service = createTransactionService({ repository });
  const exporter = createExportService();

  for (const input of dummyTransactions) {
    service.add({ ...input, note: MARKER });
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  console.log(`Simulasi ${dummyTransactions.length} data dummy lintas bulan (DB: :memory:)`);
  console.log("Data dummy:");
  for (const t of service.listAll(parsePeriod("semua"))) {
    console.log(
      `  #${String(t.id).padEnd(2)} ${formatDateID(t.date)}  ${t.type.padEnd(6)}  ${t.description} — ${formatRupiah(t.total)}`,
    );
  }
  console.log("");
  console.log("File export dihasilkan:");

  const periods = [requestedPeriod];
  // selalu sertakan per-bulan yang relevan + semua, supaya gampang dibandingkan
  for (const p of ["11 2026", "12 2026", "1 2027", "semua"]) {
    if (!periods.includes(p)) periods.push(p);
  }

  const generated = [];
  for (const p of periods) {
    const out = await exportPeriod({ exporter, service, periodInput: p });
    if (out) generated.push(out);
  }

  console.log("");
  console.log(`Selesai. ${generated.length} file dibuat di ${OUT_DIR}`);
  console.log("Hapus dengan: node scripts/simulate-export.js --clear");

  repository.close();
}

main().catch((error) => {
  console.error(`Gagal simulasi: ${error.message}`);
  process.exitCode = 1;
});
