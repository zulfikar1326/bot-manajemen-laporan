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

test("export menulis satu sheet Buku_Kas_Gudang sesuai standar agent.md", async () => {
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

  assert.deepEqual(workbook.worksheets.map((ws) => ws.name), ["Buku_Kas_Gudang"]);

  const sheet = workbook.getWorksheet("Buku_Kas_Gudang");
  assert.ok(sheet);

  // Judul & subjudul
  assert.equal(sheet.getCell("A1").value, "LAPORAN BUKU KAS OPERASIONAL GUDANG");
  assert.equal(
    sheet.getCell("A2").value,
    "Periode: 01/12/2026 – 31/12/2026 | Mata Uang: IDR (Rp)",
  );

  // KPI cards (rumus dinamis)
  assert.deepEqual(sheet.getCell("A5").value, { formula: "SUM(G9:G11)" });
  assert.deepEqual(sheet.getCell("C5").value, { formula: "SUM(H9:H11)" });
  assert.deepEqual(sheet.getCell("F5").value, { formula: "G12-H12" });
  assert.deepEqual(sheet.getCell("I5").value, { formula: "COUNTA(A9:A11)" });

  // Header tabel baris 8
  assert.deepEqual(sheet.getRow(8).values.slice(1, 11), [
    "No",
    "Tanggal",
    "Uraian Transaksi",
    "Satuan",
    "Qty",
    "Harga Satuan",
    "Kas Masuk",
    "Kas Keluar",
    "Saldo Kas",
    "Catatan",
  ]);

  // Data row 9 (dana masuk)
  assert.equal(sheet.getCell("A9").value, 1);
  assert.equal(sheet.getCell("B9").value.toISOString().slice(0, 10), "2026-12-01");
  assert.equal(sheet.getCell("B9").numFmt, "dd/mm/yyyy");
  assert.equal(sheet.getCell("C9").value, "Dana awal");
  assert.equal(sheet.getCell("G9").value, 5_000_000);
  assert.equal(sheet.getCell("H9").value, 0);
  assert.deepEqual(sheet.getCell("I9").value, { formula: "G9-H9" });

  // Data row 10 (pengeluaran) - kas keluar rumus dinamis
  assert.equal(sheet.getCell("A10").value, 2);
  assert.equal(sheet.getCell("E10").value, 2);
  assert.equal(sheet.getCell("F10").value, 75000);
  assert.equal(sheet.getCell("G10").value, 0);
  assert.deepEqual(sheet.getCell("H10").value, { formula: "E10*F10" });
  assert.deepEqual(sheet.getCell("I10").value, { formula: "I9+G10-H10" });

  // Data row 11
  assert.deepEqual(sheet.getCell("H11").value, { formula: "E11*F11" });
  assert.deepEqual(sheet.getCell("I11").value, { formula: "I10+G11-H11" });

  // Baris TOTAL
  assert.equal(sheet.getCell("A12").value, "TOTAL");
  assert.deepEqual(sheet.getCell("G12").value, { formula: "SUM(G9:G11)" });
  assert.deepEqual(sheet.getCell("H12").value, { formula: "SUM(H9:H11)" });
  assert.deepEqual(sheet.getCell("I12").value, { formula: "G12-H12" });

  // Blok tanda tangan
  assert.equal(sheet.getCell("B15").value, "Dibuat Oleh,");
  assert.equal(sheet.getCell("B19").value, "Kepala Gudang");
  assert.equal(sheet.getCell("H15").value, "Disetujui Oleh,");
  assert.equal(sheet.getCell("H19").value, "Pimpinan");

  // Freeze, filter, page setup
  assert.equal(sheet.views[0].state, "frozen");
  assert.equal(sheet.views[0].ySplit, 8);
  const autoFilter = sheet.autoFilter;
  if (typeof autoFilter === "string") {
    assert.equal(autoFilter, "A8:J8");
  } else {
    assert.equal(autoFilter.from.row, 8);
    assert.equal(autoFilter.from.column, 1);
    assert.equal(autoFilter.to.row, 8);
    assert.equal(autoFilter.to.column, 10);
  }
  assert.equal(sheet.pageSetup.paperSize, 9);
  assert.equal(sheet.pageSetup.orientation, "landscape");
  assert.equal(sheet.pageSetup.fitToPage, true);
  assert.equal(sheet.pageSetup.fitToWidth, 1);
  assert.equal(sheet.pageSetup.fitToHeight, 0);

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
