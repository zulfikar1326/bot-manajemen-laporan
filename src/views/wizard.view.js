import { formatDateID, todayISO } from "../utils/date.js";
import {
  escapeHtml,
  formatQuantity,
  formatRupiah,
} from "../utils/format.js";

export function wizardTypeView() {
  return (
    "<b>Tambah transaksi</b>\n" +
    "Mau mencatat apa?\n\n" +
    "Pilih tombol di bawah, atau ketik <code>masuk</code> / <code>keluar</code>."
  );
}

export function wizardPromptView(type, step) {
  const prompts = {
    "masuk:amount":
      "<b>Dana masuk</b>\n\nBerapa nominalnya?\nContoh: <code>500000</code>",
    "masuk:description":
      "<b>Dana masuk</b>\n\nKeterangan dana ini?\nContoh: <code>Dana awal Desember</code>\nKetik <code>-</code> untuk memakai keterangan default.",
    "masuk:date":
      "<b>Dana masuk</b>\n\nTanggal transaksi?\nFormat <code>YYYY-MM-DD</code>, contoh <code>2026-12-09</code>.\nKetik <code>-</code> untuk hari ini.",
    "keluar:description":
      "<b>Pengeluaran</b>\n\nNama barang atau pengeluaran?\nContoh: <code>Cat Tembok</code>",
    "keluar:quantity":
      "<b>Pengeluaran</b>\n\nJumlahnya berapa?\nContoh: <code>2</code> atau <code>2,5</code>",
    "keluar:unit":
      "<b>Pengeluaran</b>\n\nSatuannya apa?\nContoh: <code>pcs</code>, <code>kg</code>, <code>dus</code>",
    "keluar:price":
      "<b>Pengeluaran</b>\n\nHarga satuan?\nContoh: <code>75000</code>",
    "keluar:date":
      "<b>Pengeluaran</b>\n\nTanggal transaksi?\nFormat <code>YYYY-MM-DD</code>, contoh <code>2026-12-09</code>.\nKetik <code>-</code> untuk hari ini.",
  };

  return prompts[`${type}:${step}`] ?? "Lanjutkan input.";
}

export function wizardConfirmView(wizard) {
  const data = wizard.data;
  const date = data.date ? formatDateID(data.date) : formatDateID(todayISO());

  if (wizard.type === "masuk") {
    return (
      "<b>Konfirmasi dana masuk</b>\n\n" +
      `Keterangan: ${escapeHtml(data.description || "Dana masuk")}\n` +
      `Nominal: <b>${formatRupiah(data.amount)}</b>\n` +
      `Tanggal: ${date}`
    );
  }

  const total = Math.round(data.quantity * data.price * 100) / 100;

  return (
    "<b>Konfirmasi pengeluaran</b>\n\n" +
    `Nama: ${escapeHtml(data.description)}\n` +
    `Jumlah: ${formatQuantity(data.quantity)} ${escapeHtml(data.unit)}\n` +
    `Harga satuan: ${formatRupiah(data.price)}\n` +
    `Total: <b>${formatRupiah(total)}</b>\n` +
    `Tanggal: ${date}`
  );
}

export function wizardCancelledView() {
  return "Input dibatalkan.";
}
