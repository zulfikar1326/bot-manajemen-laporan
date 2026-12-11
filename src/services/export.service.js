import ExcelJS from "exceljs";
import { pad2 } from "../utils/date.js";

const FONT_NAME = "Calibri";

const COLORS = {
  navy: "FF1B365D",
  white: "FFFFFFFF",
  slate: "FFF1F5F9",
  zebraEven: "FFF8FAFC",
  zebraOdd: "FFFFFFFF",
  border: "FFCBD5E1",
  text: "FF1E293B",
  green: "FF15803D",
  red: "FFB91C1C",
  subtitleText: "FF475569",
};

const MONEY_FORMAT = '"Rp "#,##0;("Rp "#,##0);"-"';
const QTY_FORMAT = "#,##0.##";
const DATE_FORMAT = "dd/mm/yyyy";

function thinBorder(color = COLORS.border) {
  return {
    top: { style: "thin", color: { argb: color } },
    left: { style: "thin", color: { argb: color } },
    bottom: { style: "thin", color: { argb: color } },
    right: { style: "thin", color: { argb: color } },
  };
}

function setFont(cell, opts = {}) {
  cell.font = {
    name: FONT_NAME,
    color: { argb: COLORS.text },
    size: 11,
    ...opts,
  };
}

function setFill(cell, argb) {
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb } };
}

function applyBoxBorder(worksheet, startRow, endRow, startCol, endCol, border) {
  for (let r = startRow; r <= endRow; r += 1) {
    const row = worksheet.getRow(r);
    for (let c = startCol; c <= endCol; c += 1) {
      row.getCell(c).border = border;
    }
  }
}

function toExcelDate(isoDate) {
  const [year, month, day] = String(isoDate).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatDateDMY(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return "-";
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

function periodRange(period, transactions) {
  if (period.month && period.year) {
    const start = `${period.year}-${pad2(period.month)}-01`;
    const lastDay = new Date(Date.UTC(period.year, period.month, 0)).getUTCDate();
    const end = `${period.year}-${pad2(period.month)}-${pad2(lastDay)}`;
    return { start: formatDateDMY(start), end: formatDateDMY(end) };
  }

  if (period.year && !period.month) {
    return { start: `01/01/${period.year}`, end: `31/12/${period.year}` };
  }

  if (transactions.length > 0) {
    return {
      start: formatDateDMY(transactions[0].date),
      end: formatDateDMY(transactions[transactions.length - 1].date),
    };
  }

  return { start: "-", end: "-" };
}

function moneyDisplayLength(value) {
  const amount = Math.round(Number(value) || 0);
  const digits = String(Math.abs(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `Rp ${digits}`.length + 5;
}

function estimateLineCount(text, charsPerLine) {
  const raw = String(text ?? "");
  if (!raw) return 1;
  const paragraphs = raw.split(/\r?\n/);
  let lines = 0;
  for (const p of paragraphs) {
    if (p.length === 0) {
      lines += 1;
      continue;
    }
    lines += Math.max(1, Math.ceil(p.length / Math.max(1, charsPerLine)));
  }
  return Math.max(1, lines);
}

function computeColumnWidths(rows, headerLabels) {
  const defs = [
    { min: 6, max: 8, rupiah: false, textLong: false, key: "no" },
    { min: 12, max: 14, rupiah: false, textLong: false, key: "date" },
    { min: 12, max: 38, rupiah: false, textLong: true, key: "desc" },
    { min: 10, max: 14, rupiah: false, textLong: false, key: "unit" },
    { min: 8, max: 12, rupiah: false, textLong: false, key: "qty" },
    { min: 12, max: 20, rupiah: true, textLong: false, key: "price" },
    { min: 12, max: 20, rupiah: true, textLong: false, key: "in" },
    { min: 12, max: 20, rupiah: true, textLong: false, key: "out" },
    { min: 12, max: 22, rupiah: true, textLong: false, key: "balance" },
    { min: 12, max: 38, rupiah: false, textLong: true, key: "note" },
  ];

  return defs.map((def, i) => {
    let maxLen = String(headerLabels[i] ?? "").length;
    for (const row of rows) {
      const value = row[def.key];
      let len = 0;
      if (value === null || value === undefined || value === "") {
        len = 1;
      } else if (def.rupiah) {
        len = moneyDisplayLength(value);
      } else if (def.key === "date") {
        len = 10;
      } else {
        len = String(value).length;
      }
      if (len > maxLen) maxLen = len;
    }
    const padded = maxLen + 2;
    const hardMin = i === 0 ? 6 : 12;
    const min = Math.max(hardMin, def.min);
    const max = def.textLong ? 38 : def.max;
    return Math.max(min, Math.min(max, padded));
  });
}


function buildSheet(workbook, { transactions, period }) {
  const worksheet = workbook.addWorksheet("Buku_Kas_Gudang", {
    views: [{ state: "frozen", ySplit: 8 }],
    pageSetup: {
      paperSize: 9,
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
    },
  });

  const range = periodRange(period, transactions);
  const lastDataRow = 8 + transactions.length;
  const totalRowNum = lastDataRow + 1;
  const hasData = transactions.length > 0;
  const dataStart = 9;
  const dataEnd = hasData ? lastDataRow : 9;

  // --- Row 1: Title ---
  worksheet.mergeCells("A1:J1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "LAPORAN BUKU KAS OPERASIONAL GUDANG";
  setFont(titleCell, { bold: true, size: 14, color: { argb: COLORS.white } });
  setFill(titleCell, COLORS.navy);
  titleCell.alignment = { vertical: "middle", horizontal: "center" };
  worksheet.getRow(1).height = 30;

  // --- Row 2: Subtitle ---
  worksheet.mergeCells("A2:J2");
  const subCell = worksheet.getCell("A2");
  subCell.value = `Periode: ${range.start} – ${range.end} | Mata Uang: IDR (Rp)`;
  setFont(subCell, { size: 10, color: { argb: COLORS.subtitleText } });
  setFill(subCell, COLORS.slate);
  subCell.alignment = { vertical: "middle", horizontal: "center" };
  worksheet.getRow(2).height = 22;

  // --- Row 3: spacer ---
  worksheet.getRow(3).height = 10;

  // --- Rows 4-5: KPI cards ---
  // Layout: row 4 = labels, row 5 = values (formulas). Each KPI is merged horizontally per row.
  // This satisfies the spec's A4:B5/C4:E5/F4:H5/I4:J5 blocks.
  worksheet.mergeCells("A4:B4");
  worksheet.mergeCells("A5:B5");
  worksheet.mergeCells("C4:E4");
  worksheet.mergeCells("C5:E5");
  worksheet.mergeCells("F4:H4");
  worksheet.mergeCells("F5:H5");
  worksheet.mergeCells("I4:J4");
  worksheet.mergeCells("I5:J5");
  worksheet.getRow(4).height = 18;
  worksheet.getRow(5).height = 22;

  const kpis = [
    {
      labelCell: "A4",
      valueCell: "A5",
      cols: [1, 2],
      label: "TOTAL KAS MASUK",
      formula: `SUM(G${dataStart}:G${dataEnd})`,
      color: COLORS.green,
      numFmt: MONEY_FORMAT,
    },
    {
      labelCell: "C4",
      valueCell: "C5",
      cols: [3, 4, 5],
      label: "TOTAL KAS KELUAR",
      formula: `SUM(H${dataStart}:H${dataEnd})`,
      color: COLORS.red,
      numFmt: MONEY_FORMAT,
    },
    {
      labelCell: "F4",
      valueCell: "F5",
      cols: [6, 7, 8],
      label: "SISA SALDO KAS",
      formula: `G${totalRowNum}-H${totalRowNum}`,
      color: COLORS.navy,
      numFmt: MONEY_FORMAT,
    },
    {
      labelCell: "I4",
      valueCell: "I5",
      cols: [9, 10],
      label: "TOTAL TRANSAKSI",
      formula: `COUNTA(A${dataStart}:A${dataEnd})`,
      color: COLORS.text,
      numFmt: "0",
    },
  ];

  for (const kpi of kpis) {
    const labelCell = worksheet.getCell(kpi.labelCell);
    labelCell.value = kpi.label;
    setFont(labelCell, { bold: true, size: 9, color: { argb: COLORS.subtitleText } });
    setFill(labelCell, COLORS.slate);
    labelCell.alignment = { vertical: "middle", horizontal: "center" };

    const valueCell = worksheet.getCell(kpi.valueCell);
    valueCell.value = { formula: kpi.formula };
    valueCell.numFmt = kpi.numFmt;
    setFont(valueCell, { bold: true, size: 12, color: { argb: kpi.color } });
    setFill(valueCell, COLORS.slate);
    valueCell.alignment = { vertical: "middle", horizontal: "center" };

    // Border around the whole KPI block (row 4-5 across its columns)
    const startCol = kpi.cols[0];
    const endCol = kpi.cols[kpi.cols.length - 1];
    for (let r = 4; r <= 5; r += 1) {
      for (let c = startCol; c <= endCol; c += 1) {
        const cell = worksheet.getRow(r).getCell(c);
        cell.border = {
          top: { style: "thin", color: { argb: COLORS.border } },
          left: c === startCol ? { style: "thin", color: { argb: COLORS.border } } : { style: "thin", color: { argb: COLORS.slate } },
          bottom: { style: "thin", color: { argb: COLORS.border } },
          right: c === endCol ? { style: "thin", color: { argb: COLORS.border } } : { style: "thin", color: { argb: COLORS.slate } },
        };
      }
    }
  }

  // --- Rows 6-7: spacers ---
  worksheet.getRow(6).height = 10;
  worksheet.getRow(7).height = 10;

  // --- Row 8: Table header ---
  const headers = [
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
  ];
  const headerRow = worksheet.getRow(8);
  headerRow.height = 28;
  headers.forEach((label, index) => {
    const cell = headerRow.getCell(index + 1);
    cell.value = label;
    setFont(cell, { bold: true, size: 11, color: { argb: COLORS.white } });
    setFill(cell, COLORS.navy);
    cell.border = thinBorder(COLORS.border);
    const alignments = ["center", "center", "left", "center", "right", "right", "right", "right", "right", "left"];
    cell.alignment = { vertical: "middle", horizontal: alignments[index], wrapText: true };
  });

  // --- Data rows (from row 9) ---
  const dataRowsForWidth = [];

  transactions.forEach((transaction, index) => {
    const rowNum = 9 + index;
    const row = worksheet.getRow(rowNum);
    const isIncome = transaction.type === "masuk";
    const qty = isIncome ? null : Number(transaction.quantity);
    const unitPrice = isIncome ? null : Number(transaction.unit_price);
    const cashIn = isIncome ? Number(transaction.total) : 0;
    const note = transaction.note || "";

    row.getCell(1).value = index + 1;
    row.getCell(2).value = toExcelDate(transaction.date);
    row.getCell(2).numFmt = DATE_FORMAT;
    row.getCell(3).value = transaction.description;
    row.getCell(4).value = transaction.unit || "-";
    row.getCell(5).value = qty;
    row.getCell(5).numFmt = QTY_FORMAT;
    row.getCell(6).value = unitPrice;
    row.getCell(6).numFmt = MONEY_FORMAT;

    row.getCell(7).value = isIncome ? cashIn : 0;
    row.getCell(7).numFmt = MONEY_FORMAT;

    // Kas Keluar as formula for expenses, 0 for income
    if (isIncome) {
      row.getCell(8).value = 0;
    } else {
      row.getCell(8).value = { formula: `E${rowNum}*F${rowNum}` };
    }
    row.getCell(8).numFmt = MONEY_FORMAT;

    // Saldo Kas running formula
    if (rowNum === 9) {
      row.getCell(9).value = { formula: `G9-H9` };
    } else {
      row.getCell(9).value = { formula: `I${rowNum - 1}+G${rowNum}-H${rowNum}` };
    }
    row.getCell(9).numFmt = MONEY_FORMAT;

    row.getCell(10).value = note;

    // Styling
    const zebra = index % 2 === 0 ? COLORS.zebraOdd : COLORS.zebraEven;
    for (let c = 1; c <= 10; c += 1) {
      const cell = row.getCell(c);
      setFont(cell, { size: 11, color: { argb: COLORS.text } });
      setFill(cell, zebra);
      cell.border = thinBorder(COLORS.border);
    }

    // Alignments
    row.getCell(1).alignment = { vertical: "middle", horizontal: "center" };
    row.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
    row.getCell(3).alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    row.getCell(4).alignment = { vertical: "middle", horizontal: "center" };
    row.getCell(5).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(6).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(7).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(8).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(9).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(10).alignment = { vertical: "middle", horizontal: "left", wrapText: true };

    // Semantic colors
    row.getCell(7).font = { name: FONT_NAME, size: 11, color: { argb: COLORS.green } };
    row.getCell(8).font = { name: FONT_NAME, size: 11, color: { argb: COLORS.red } };
    row.getCell(9).font = { name: FONT_NAME, size: 11, bold: true, color: { argb: COLORS.navy } };

    dataRowsForWidth.push({
      no: index + 1,
      date: transaction.date,
      desc: transaction.description,
      unit: transaction.unit || "-",
      qty: qty ?? "",
      price: unitPrice ?? "",
      in: isIncome ? cashIn : "",
      out: isIncome ? "" : (Number(transaction.quantity) || 0) * (Number(transaction.unit_price) || 0),
      balance: "", // formula, but estimate with cashIn/out
      note,
    });
  });

  // --- TOTAL row ---
  const totalRow = worksheet.getRow(totalRowNum);
  worksheet.mergeCells(`A${totalRowNum}:F${totalRowNum}`);
  const totalLabelCell = totalRow.getCell(1);
  totalLabelCell.value = "TOTAL";
  setFont(totalLabelCell, { bold: true, size: 11, color: { argb: COLORS.text } });
  setFill(totalLabelCell, COLORS.slate);
  totalLabelCell.alignment = { vertical: "middle", horizontal: "right" };

  // Ensure merged cells in A:F have fill/border
  for (let c = 1; c <= 6; c += 1) {
    const cell = totalRow.getCell(c);
    setFill(cell, COLORS.slate);
    cell.border = {
      top: { style: "thin", color: { argb: COLORS.border } },
      left: { style: "thin", color: { argb: COLORS.border } },
      bottom: { style: "double", color: { argb: COLORS.border } },
      right: { style: "thin", color: { argb: COLORS.border } },
    };
  }

  const totalG = totalRow.getCell(7);
  totalG.value = hasData ? { formula: `SUM(G${dataStart}:G${dataEnd})` } : 0;
  totalG.numFmt = MONEY_FORMAT;

  const totalH = totalRow.getCell(8);
  totalH.value = hasData ? { formula: `SUM(H${dataStart}:H${dataEnd})` } : 0;
  totalH.numFmt = MONEY_FORMAT;

  const totalI = totalRow.getCell(9);
  totalI.value = { formula: `G${totalRowNum}-H${totalRowNum}` };
  totalI.numFmt = MONEY_FORMAT;

  const totalJ = totalRow.getCell(10);
  totalJ.value = "";

  for (const c of [7, 8, 9, 10]) {
    const cell = totalRow.getCell(c);
    setFill(cell, COLORS.slate);
    setFont(cell, { bold: true, size: 11, color: { argb: c === 7 ? COLORS.green : c === 8 ? COLORS.red : c === 9 ? COLORS.navy : COLORS.text } });
    cell.alignment = { vertical: "middle", horizontal: c === 10 ? "left" : "right" };
    cell.border = {
      top: { style: "thin", color: { argb: COLORS.border } },
      left: { style: "thin", color: { argb: COLORS.border } },
      bottom: { style: "double", color: { argb: COLORS.border } },
      right: { style: "thin", color: { argb: COLORS.border } },
    };
  }

  totalRow.height = 22;

  // --- Signature block ---
  const sigStart = totalRowNum + 3;
  // Row sigStart: "Dibuat Oleh," / "Disetujui Oleh,"
  worksheet.mergeCells(`B${sigStart}:C${sigStart}`);
  worksheet.mergeCells(`H${sigStart}:I${sigStart}`);
  const madeBy = worksheet.getCell(`B${sigStart}`);
  madeBy.value = "Dibuat Oleh,";
  setFont(madeBy, { size: 11, color: { argb: COLORS.text } });
  madeBy.alignment = { horizontal: "center", vertical: "middle" };

  const approvedBy = worksheet.getCell(`H${sigStart}`);
  approvedBy.value = "Disetujui Oleh,";
  setFont(approvedBy, { size: 11, color: { argb: COLORS.text } });
  approvedBy.alignment = { horizontal: "center", vertical: "middle" };

  // 3 empty rows for signature space
  for (let i = 1; i <= 3; i += 1) {
    worksheet.getRow(sigStart + i).height = 22;
  }

  const sigNameRow = sigStart + 4;
  worksheet.mergeCells(`B${sigNameRow}:C${sigNameRow}`);
  worksheet.mergeCells(`H${sigNameRow}:I${sigNameRow}`);
  const gudang = worksheet.getCell(`B${sigNameRow}`);
  gudang.value = "Kepala Gudang";
  setFont(gudang, { bold: true, size: 11, color: { argb: COLORS.text } });
  gudang.alignment = { horizontal: "center", vertical: "middle" };

  const pimpinan = worksheet.getCell(`H${sigNameRow}`);
  pimpinan.value = "Pimpinan";
  setFont(pimpinan, { bold: true, size: 11, color: { argb: COLORS.text } });
  pimpinan.alignment = { horizontal: "center", vertical: "middle" };

  // --- Auto-fit column widths ---
  // Include total row values for width estimation
  const totalRowForWidth = {
    no: "",
    date: "",
    desc: "TOTAL",
    unit: "",
    qty: "",
    price: "",
    in: transactions.reduce((s, t) => s + (t.type === "masuk" ? Number(t.total) || 0 : 0), 0),
    out: transactions.reduce((s, t) => s + (t.type === "keluar" ? (Number(t.quantity) || 0) * (Number(t.unit_price) || 0) : 0), 0),
    balance: 0, // rough; real is formula
    note: "",
  };
  // estimate balance max
  let running = 0;
  for (const t of transactions) {
    const masuk = t.type === "masuk" ? Number(t.total) || 0 : 0;
    const keluar = t.type === "keluar" ? (Number(t.quantity) || 0) * (Number(t.unit_price) || 0) : 0;
    running += masuk - keluar;
  }
  totalRowForWidth.balance = running;

  const widthRows = [...dataRowsForWidth, totalRowForWidth];
  // ensure at least header-based width when no data
  if (widthRows.length === 0) {
    widthRows.push({ no: "0", date: "00/00/0000", desc: "", unit: "-", qty: "0", price: 0, in: 0, out: 0, balance: 0, note: "" });
  }
  const widths = computeColumnWidths(widthRows, headers);
  widths.forEach((w, i) => {
    worksheet.getColumn(i + 1).width = w;
  });

  // --- Auto-fit row heights for wrapped text columns (C=3, J=10) ---
  // Use widths to estimate chars per line
  const descCharsPerLine = Math.max(8, Math.floor(widths[2] * 1.1));
  const noteCharsPerLine = Math.max(8, Math.floor(widths[9] * 1.1));
  for (let i = 0; i < transactions.length; i += 1) {
    const rowNum = 9 + i;
    const t = transactions[i];
    const descLines = estimateLineCount(t.description, descCharsPerLine);
    const noteLines = estimateLineCount(t.note || "", noteCharsPerLine);
    const lines = Math.max(descLines, noteLines);
    worksheet.getRow(rowNum).height = Math.max(22, lines * 16 + 8);
  }

  // --- Auto filter ---
  worksheet.autoFilter = {
    from: { row: 8, column: 1 },
    to: { row: 8, column: 10 },
  };

  return worksheet;
}

export function createExportService() {
  async function createWorkbookBuffer({ transactions, summary, period }) {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Bot Kas Gudang";
    workbook.created = new Date();

    buildSheet(workbook, { transactions, summary, period });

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
