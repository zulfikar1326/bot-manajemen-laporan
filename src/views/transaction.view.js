import { formatDateID } from "../utils/date.js";
import {
  escapeHtml,
  formatQuantity,
  formatRupiah,
} from "../utils/format.js";

function typeLabel(transaction) {
  return transaction.type === "masuk" ? "MASUK" : "KELUAR";
}

function transactionLines(transaction) {
  const lines = [
    `<b>#${transaction.id} · ${formatDateID(transaction.date)} · ${typeLabel(transaction)}</b>`,
    escapeHtml(transaction.description),
  ];

  if (transaction.type === "keluar") {
    lines.push(
      `${formatQuantity(transaction.quantity)} ${escapeHtml(transaction.unit)} × ${formatRupiah(transaction.unit_price)} = <b>${formatRupiah(transaction.total)}</b>`,
    );
  } else {
    lines.push(`<b>${formatRupiah(transaction.total)}</b>`);
  }

  if (transaction.note) {
    lines.push(`<i>Catatan: ${escapeHtml(transaction.note)}</i>`);
  }

  return lines;
}

export function startView() {
  return {
    text:
      "<b>Bot Kas Gudang</b>\n" +
      "Pencatatan dana masuk dan pengeluaran kas gudang.\n\n" +
      "<b>Command cepat</b>\n" +
      "<code>/tambah</code> — input lewat panduan\n" +
      "<code>/masuk 500000 Dana awal</code>\n" +
      "<code>/keluar Cat Tembok 2 pcs 75000</code>\n" +
      "<code>/daftar</code> — daftar transaksi\n" +
      "<code>/laporan</code> — ringkasan bulan ini\n" +
      "<code>/export</code> — unduh file Excel\n\n" +
      "Ketik /help untuk format lengkap.",
  };
}

export function helpView() {
  return {
    text:
      "<b>Panduan Kas Gudang</b>\n\n" +
      "<b>1. Dana masuk</b>\n" +
      "<code>/masuk &lt;nominal&gt; [keterangan] [@tanggal]</code>\n" +
      "Contoh:\n" +
      "<code>/masuk 5000000 Dana awal Desember</code>\n" +
      "<code>/masuk 250000 Tambahan kas @2026-12-01</code>\n\n" +
      "<b>2. Pengeluaran</b>\n" +
      "<code>/keluar &lt;nama&gt; &lt;qty&gt; &lt;satuan&gt; &lt;harga&gt; [@tanggal]</code>\n" +
      "Contoh:\n" +
      "<code>/keluar Cat Tembok 2 pcs 75000</code>\n" +
      "<code>/keluar Pasir 1,5 m3 300000 @2026-12-02</code>\n\n" +
      "Kalau nama barang mengandung angka, pakai pemisah pipa:\n" +
      "<code>/keluar Cat Tembok 5 kg | 2 | pcs | 75000</code>\n\n" +
      "<b>3. Panduan interaktif</b>\n" +
      "<code>/tambah</code> — bot menanyakan satu per satu, cocok dari HP.\n\n" +
      "<b>4. Melihat data</b>\n" +
      "<code>/daftar [periode]</code>\n" +
      "<code>/laporan [periode]</code>\n" +
      "<code>/export [periode]</code>\n" +
      "Contoh periode: <code>12 2026</code>, <code>2026</code>, <code>semua</code>.\n\n" +
      "<b>5. Mengubah data</b>\n" +
      "<code>/edit &lt;id&gt; &lt;field&gt; &lt;nilai&gt;</code>\n" +
      "Field: <code>nama</code>, <code>qty</code>, <code>satuan</code>, <code>harga</code>, <code>nominal</code>, <code>tanggal</code>, <code>catatan</code>.\n" +
      "Contoh: <code>/edit 13 qty 3</code>\n\n" +
      "<b>6. Menghapus data</b>\n" +
      "<code>/hapus &lt;id&gt;</code> — bot meminta konfirmasi dulu.",
  };
}

export function addedView(transaction) {
  return {
    text:
      `<b>✅ ${transaction.type === "masuk" ? "Dana masuk" : "Pengeluaran"} tersimpan</b>\n\n` +
      transactionLines(transaction).join("\n"),
  };
}

export function updatedView(transaction) {
  return {
    text:
      `<b>✅ Transaksi #${transaction.id} diperbarui</b>\n\n` +
      transactionLines(transaction).join("\n"),
  };
}

export function listView(transactions, { periodLabel, limit = 12 }) {
  if (transactions.length === 0) {
    return {
      text:
        `<b>Daftar transaksi</b>\nPeriode: ${escapeHtml(periodLabel)}\n\n` +
        "Belum ada transaksi pada periode ini.\n" +
        "Mulai dengan <code>/tambah</code>.",
    };
  }

  const blocks = transactions.map((transaction) =>
    transactionLines(transaction).join("\n"),
  );

  return {
    text:
      `<b>Daftar transaksi</b>\n` +
      `Periode: ${escapeHtml(periodLabel)}\n\n` +
      blocks.join("\n\n") +
      `\n\n<i>Menampilkan ${transactions.length} transaksi terbaru` +
      (transactions.length >= limit ? " (maksimal)" : "") +
      ". Gunakan /edit atau /hapus dengan ID di atas.</i>",
  };
}

export function summaryView({ summary, periodLabel, topExpenses = [] }) {
  const totalTransactions = summary.countMasuk + summary.countKeluar;

  if (totalTransactions === 0) {
    return {
      text:
        `<b>Laporan Kas Gudang</b>\n` +
        `Periode: ${escapeHtml(periodLabel)}\n\n` +
        "Belum ada transaksi pada periode ini.\n" +
        "Mulai dengan <code>/tambah</code>.",
    };
  }

  const lines = [
    "<b>Laporan Kas Gudang</b>",
    `Periode: <b>${escapeHtml(periodLabel)}</b>`,
    "",
    `Dana masuk: ${formatRupiah(summary.totalBudget)}`,
    `Pengeluaran: ${formatRupiah(summary.totalExpense)}`,
    `Sisa: <b>${formatRupiah(summary.balance)}</b>`,
    "",
    `Transaksi: ${summary.countMasuk} masuk, ${summary.countKeluar} keluar`,
  ];

  if (topExpenses.length > 0) {
    lines.push("", "<b>Pengeluaran terbesar</b>");

    topExpenses.forEach((item, index) => {
      lines.push(
        `${index + 1}. ${escapeHtml(item.description)} — ${formatRupiah(item.total)}`,
      );
    });
  }

  return { text: lines.join("\n") };
}

export function editHelpView(transaction) {
  return {
    text:
      `<b>Ubah transaksi #${transaction.id}</b>\n\n` +
      "Format: <code>/edit &lt;id&gt; &lt;field&gt; &lt;nilai&gt;</code>\n" +
      "Field: <code>nama</code>, <code>qty</code>, <code>satuan</code>, <code>harga</code>, <code>nominal</code>, <code>tanggal</code>, <code>catatan</code>.\n" +
      (transaction.type === "masuk"
        ? "Untuk dana masuk, gunakan <code>nominal</code>.\n"
        : "Untuk pengeluaran, ubah <code>qty</code> atau <code>harga</code>; total dihitung otomatis.\n") +
      "\n<b>Data sekarang</b>\n" +
      transactionLines(transaction).join("\n") +
      "\n\nContoh: <code>/edit " +
      transaction.id +
      " tanggal 2026-12-01</code>",
  };
}

export function deleteConfirmView(transaction) {
  return {
    text:
      `<b>Hapus transaksi #${transaction.id}?</b>\n\n` +
      transactionLines(transaction).join("\n") +
      "\n\nTindakan ini tidak bisa dibatalkan.",
  };
}

export function deletedView(transaction) {
  return {
    text:
      `<b>🗑 Transaksi #${transaction.id} dihapus</b>\n` +
      `${escapeHtml(transaction.description)}\n` +
      `${formatRupiah(transaction.total)}`,
  };
}

export function exportCaption({ summary, periodLabel }) {
  return (
    `<b>Laporan Kas Gudang</b>\n` +
    `Periode: ${escapeHtml(periodLabel)}\n` +
    `Dana masuk: ${formatRupiah(summary.totalBudget)}\n` +
    `Pengeluaran: ${formatRupiah(summary.totalExpense)}\n` +
    `Sisa: <b>${formatRupiah(summary.balance)}</b>`
  );
}
