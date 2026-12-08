import ExcelJS from "exceljs";
import { APP_TIMEZONE, formatDateID, monthName } from "../utils/date.js";

const MONEY_FORMAT = '#,##0';
const QUANTITY_FORMAT = '#,##0.##';

const HEADER_FILL = "FF111827";
const INCOME_FILL = "FFECFDF5";
const TOTAL_FILL = "FFF3F4F6";
const BORDER_COLOR = "FFD1D5DB";

function styleHeader(row) {
  row.height = 28;

  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: HEADER_FILL },
    };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: BORDER_COLOR } },
      left: { style: "thin", color: { argb: BORDER_COLOR } },
      bottom: { style: "thin", color: { argb: BORDER_COLOR } },
      right: { style: "thin", color: { argb: BORDER_COLOR } },
    };
  });
}

function styleBody(worksheet, fromRow, toRow, lastColumn) {
  for (let rowNumber = fromRow; rowNumber <= toRow; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber);

    for (let column = 1; column <= lastColumn; column += 1) {
      const cell = row.getCell(column);
      cell.border = {
        top: { style: "thin", color: { argb: BORDER_COLOR } },
        left: { style: "thin", color: { argb: BORDER_COLOR } },
        bottom: { style: "thin", color: { argb: BORDER_COLOR } },
        right: { style: "thin", color: { argb: BORDER_COLOR } },
      };
      cell.alignment = { vertical: "middle", wrapText: column === 5 };
    }
  }
}

function buildLedgerRows(transactions) {
  let runningBudget = 0;
  let runningExpense = 0;

  return transactions.map((transaction) => {
    const [year, month, day] = transaction.date.split("-").map(Number);
    const isIncome = transaction.type === "masuk";

    if (isIncome) {
      runningBudget += Number(transaction.total) || 0;
    } else {
      runningExpense += Number(transaction.total) || 0;
    }

    return {
      budget: isIncome ? Number(transaction.total) : null,
      day,
      month: monthName(month),
      year,
      description: transaction.description,
      unit: isIncome ? "-" : transaction.unit,
      quantity: isIncome ? null : Number(transaction.quantity),
      unitPrice: isIncome ? null : Number(transaction.unit_price),
      lineTotal: isIncome ? null : Number(transaction.total),
      runningExpense,
      balance: runningBudget - runningExpense,
      isIncome,
    };
  });
}

function addLedgerSheet(workbook, { transactions, summary }) {
  const worksheet = workbook.addWorksheet("Kas Gudang", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  worksheet.columns = [
    { header: "Budget", key: "budget", width: 16 },
    { header: "Tanggal", key: "day", width: 9 },
    { header: "Bulan", key: "month", width: 12 },
    { header: "Tahun", key: "year", width: 8 },
    { header: "Pengeluaran", key: "description", width: 34 },
    { header: "Satuan", key: "unit", width: 10 },
    { header: "Quantity", key: "quantity", width: 11 },
    { header: "Harga Satuan", key: "unitPrice", width: 16 },
    { header: "Total Harga", key: "lineTotal", width: 16 },
    { header: "Total Pengeluaran", key: "runningExpense", width: 19 },
    { header: "Sisa Pengeluaran", key: "balance", width: 19 },
  ];

  styleHeader(worksheet.getRow(1));

  const ledgerRows = buildLedgerRows(transactions);

  for (const item of ledgerRows) {
    const row = worksheet.addRow({
      budget: item.budget,
      day: item.day,
      month: item.month,
      year: item.year,
      description: item.description,
      unit: item.unit,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
      runningExpense: item.runningExpense,
      balance: item.balance,
    });

    ["budget", "unitPrice", "lineTotal", "runningExpense", "balance"].forEach(
      (key) => {
        row.getCell(key).numFmt = MONEY_FORMAT;
      },
    );
    row.getCell("quantity").numFmt = QUANTITY_FORMAT;

    if (item.isIncome) {
      row.eachCell((cell) => {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: INCOME_FILL },
        };
      });
    }
  }

  const lastDataRow = ledgerRows.length + 1;
  styleBody(worksheet, 2, lastDataRow, 11);

  const totalRow = worksheet.addRow({
    budget: summary.totalBudget,
    description: "TOTAL",
    lineTotal: summary.totalExpense,
    runningExpense: summary.totalExpense,
    balance: summary.balance,
  });

  ["budget", "lineTotal", "runningExpense", "balance"].forEach((key) => {
    totalRow.getCell(key).numFmt = MONEY_FORMAT;
  });

  totalRow.height = 22;
  totalRow.eachCell((cell) => {
    cell.font = { bold: true };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: TOTAL_FILL },
    };
    cell.border = {
      top: { style: "medium", color: { argb: HEADER_FILL } },
      left: { style: "thin", color: { argb: BORDER_COLOR } },
      bottom: { style: "thin", color: { argb: BORDER_COLOR } },
      right: { style: "thin", color: { argb: BORDER_COLOR } },
    };
  });

  worksheet.getColumn("day").numFmt = "00";
  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, lastDataRow), column: 11 },
  };

  return worksheet;
}

function addSummarySheet(workbook, { period, summary }) {
  const worksheet = workbook.addWorksheet("Ringkasan");

  worksheet.columns = [
    { width: 24 },
    { width: 32 },
  ];

  worksheet.mergeCells("A1:B1");
  const title = worksheet.getCell("A1");
  title.value = "LAPORAN KAS GUDANG";
  title.font = { bold: true, size: 16, color: { argb: "FF111827" } };
  title.alignment = { vertical: "middle" };
  worksheet.getRow(1).height = 32;

  const rows = [
    ["Periode", period.label],
    ["Dana masuk (budget)", summary.totalBudget],
    ["Total pengeluaran", summary.totalExpense],
    ["Sisa pengeluaran", summary.balance],
    ["Transaksi masuk", summary.countMasuk],
    ["Transaksi keluar", summary.countKeluar],
    [
      "Dibuat",
      new Date().toLocaleString("id-ID", { timeZone: APP_TIMEZONE }),
    ],
  ];

  for (const [label, value] of rows) {
    const row = worksheet.addRow([label, value]);
    row.getCell(1).font = { bold: true };

    if (
      typeof value === "number" &&
      (label.includes("pengeluaran") || label.includes("budget"))
    ) {
      row.getCell(2).numFmt = MONEY_FORMAT;
    }
  }

  worksheet.getCell("B5").font = {
    bold: true,
    color: {
      argb: summary.balance < 0 ? "FFB91C1C" : "FF047857",
    },
  };
}

function addDetailSheet(workbook, transactions) {
  const worksheet = workbook.addWorksheet("Rincian", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  worksheet.columns = [
    { header: "ID", key: "id", width: 8 },
    { header: "Jenis", key: "type", width: 10 },
    { header: "Tanggal", key: "date", width: 14 },
    { header: "Deskripsi", key: "description", width: 34 },
    { header: "Satuan", key: "unit", width: 10 },
    { header: "Quantity", key: "quantity", width: 11 },
    { header: "Harga Satuan", key: "unitPrice", width: 16 },
    { header: "Total", key: "total", width: 16 },
    { header: "Catatan", key: "note", width: 30 },
  ];

  styleHeader(worksheet.getRow(1));

  for (const transaction of transactions) {
    const row = worksheet.addRow({
      id: transaction.id,
      type: transaction.type === "masuk" ? "Masuk" : "Keluar",
      date: formatDateID(transaction.date),
      description: transaction.description,
      unit: transaction.unit,
      quantity: Number(transaction.quantity),
      unitPrice: Number(transaction.unit_price),
      total: Number(transaction.total),
      note: transaction.note,
    });

    row.getCell("quantity").numFmt = QUANTITY_FORMAT;
    row.getCell("unitPrice").numFmt = MONEY_FORMAT;
    row.getCell("total").numFmt = MONEY_FORMAT;
  }

  styleBody(worksheet, 2, transactions.length + 1, 9);

  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, transactions.length + 1), column: 9 },
  };
}

export function createExportService() {
  async function createWorkbookBuffer({ transactions, summary, period }) {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Bot Kas Gudang";
    workbook.created = new Date();

    addLedgerSheet(workbook, { transactions, summary });
    addSummarySheet(workbook, { period, summary });
    addDetailSheet(workbook, transactions);

    return workbook.xlsx.writeBuffer();
  }

  function buildFileName(period) {
    return `laporan-kas-gudang-${period.slug}.xlsx`;
  }

  return {
    createWorkbookBuffer,
    buildFileName,
  };
}
