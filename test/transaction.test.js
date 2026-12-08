import test from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { createTransactionRepository } from "../src/repositories/transaction.repository.js";
import { createTransactionService } from "../src/services/transaction.service.js";
import { createExportService } from "../src/services/export.service.js";
import { parsePeriod } from "../src/utils/period.js";
import { parseExpenseInput } from "../src/utils/parse.js";

function createService() {
  const repository = createTransactionRepository(":memory:");
  const service = createTransactionService({ repository });

  return { repository, service };
}

test("alur dana masuk, pengeluaran, edit, dan hapus", () => {
  const { repository, service } = createService();

  const masuk = service.add({
    type: "masuk",
    amount: "5.000.000",
    description: "Dana awal",
    date: "2026-12-01",
  });
  const keluar = service.add({
    type: "keluar",
    description: "Cat Tembok",
    quantity: "2",
    unit: "pcs",
    unit_price: "75.000",
    date: "2026-12-02",
  });

  assert.equal(masuk.total, 5_000_000);

  let summary = service.summary(parsePeriod("12 2026"));
  assert.deepEqual(summary, {
    totalBudget: 5_000_000,
    totalExpense: 150_000,
    balance: 4_850_000,
    countMasuk: 1,
    countKeluar: 1,
  });

  const updated = service.update(keluar.id, "qty", "3");
  assert.equal(updated.quantity, 3);
  assert.equal(updated.total, 225_000);

  summary = service.summary(parsePeriod("12 2026"));
  assert.equal(summary.totalExpense, 225_000);
  assert.equal(summary.balance, 4_775_000);

  service.remove(keluar.id);
  assert.equal(service.list(parsePeriod("12 2026")).length, 1);

  repository.close();
});

test("validasi menolak input yang tidak masuk akal", () => {
  const { repository, service } = createService();

  assert.throws(
    () => service.add({ type: "keluar", description: "Semen", quantity: "0", unit: "sak", unit_price: "65000" }),
    /Quantity harus angka lebih dari 0/,
  );
  assert.throws(
    () => service.add({ type: "masuk", amount: "abc" }),
    /Nominal dana masuk harus angka/,
  );
  assert.throws(
    () => service.update(999, "nama", "X"),
    /tidak ditemukan/,
  );

  repository.close();
});

test("export menulis kolom dan saldo berjalan sesuai format", async () => {
  const { repository, service } = createService();
  const exporter = createExportService();
  const period = parsePeriod("12 2026");

  service.add({ type: "masuk", amount: "5000000", description: "Dana awal", date: "2026-12-01" });
  service.add({ type: "keluar", description: "Cat Tembok", quantity: "2", unit: "pcs", unit_price: "75000", date: "2026-12-02" });
  service.add({ type: "keluar", description: "Pasir", quantity: "1,5", unit: "m3", unit_price: "300000", date: "2026-12-03" });

  const summary = service.summary(period);
  const buffer = await exporter.createWorkbookBuffer({
    transactions: service.listAll(period),
    summary,
    period,
  });

  assert.equal(exporter.buildFileName(period), "laporan-kas-gudang-2026-12.xlsx");

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const sheet = workbook.getWorksheet("Kas Gudang");
  assert.ok(sheet);
  assert.deepEqual(
    sheet.getRow(1).values.slice(1),
    [
      "Budget",
      "Tanggal",
      "Bulan",
      "Tahun",
      "Pengeluaran",
      "Satuan",
      "Quantity",
      "Harga Satuan",
      "Total Harga",
      "Total Pengeluaran",
      "Sisa Pengeluaran",
    ],
  );

  assert.equal(sheet.getCell("A2").value, 5_000_000);
  assert.equal(sheet.getCell("J2").value, 0);
  assert.equal(sheet.getCell("K2").value, 5_000_000);
  assert.equal(sheet.getCell("I4").value, 450_000);
  assert.equal(sheet.getCell("J4").value, 600_000);
  assert.equal(sheet.getCell("K4").value, 4_400_000);

  repository.close();
});

test("parser pengeluaran menerima format spasi dan pipa", () => {
  assert.deepEqual(parseExpenseInput("Cat Tembok 2 pcs 75000"), {
    description: "Cat Tembok",
    quantity: "2",
    unit: "pcs",
    unit_price: "75000",
    date: undefined,
  });

  assert.deepEqual(parseExpenseInput("Cat Tembok 5 kg | 2 | pcs | 75.000 | 2026-12-04"), {
    description: "Cat Tembok 5 kg",
    quantity: "2",
    unit: "pcs",
    unit_price: "75.000",
    date: "2026-12-04",
  });

  assert.deepEqual(parseExpenseInput("Cat Tembok 2 pcs Rp 75.000"), {
    description: "Cat Tembok",
    quantity: "2",
    unit: "pcs",
    unit_price: "75.000",
    date: undefined,
  });
});

test("periode default memakai bulan berjalan", () => {
  const period = parsePeriod("");

  assert.ok(period.month >= 1 && period.month <= 12);
  assert.match(period.label, /\d{4}$/);
});
