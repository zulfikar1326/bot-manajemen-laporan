# Bot Manajemen Laporan Kas Gudang

Bot Telegram untuk mencatat dana masuk dan pengeluaran kas gudang, melihat laporan, dan mengekspor data ke Excel. Dibuat dengan Grammy, SQLite (`node:sqlite`), dan ExcelJS.

## Fitur

- Catat dana masuk dan pengeluaran.
- Input cepat lewat command atau panduan langkah demi langkah dari HP.
- Edit satu field tanpa menghapus transaksi.
- Hapus dengan konfirmasi.
- Laporan ringkasan per bulan, per tahun, atau semua periode.
- Daftar transaksi lengkap dengan ID.
- Export Excel dengan kolom sesuai format kas gudang.
- Data tersimpan permanen di SQLite, bukan di memori.

## Instalasi

```bash
npm install
cp .env_example .env
```

Isi `TOKEN` di `.env`:

```env
TOKEN="123456:ABC-token-bot-kamu"
```

Jalankan:

```bash
npm start
```

Database otomatis dibuat di `data/kas-gudang.db`.

## Command

Daftarkan command berikut di BotFather. Kodenya sudah menangani semuanya; daftar ini hanya untuk menu command di Telegram.

```text
start - Mulai bot
help - Panduan lengkap
tambah - Input transaksi lewat panduan
masuk - Catat dana masuk
keluar - Catat pengeluaran
daftar - Daftar transaksi
laporan - Ringkasan laporan
edit - Ubah transaksi
hapus - Hapus transaksi
export - Unduh laporan Excel
batal - Batalkan input
```

## Format input

### Dana masuk

```text
/masuk <nominal> [keterangan] [@tanggal]
```

Contoh:

```text
/masuk 5000000 Dana awal Desember
/masuk 250000 Tambahan kas @2026-12-01
```

Jika tanggal tidak diisi, dipakai tanggal hari ini.

### Pengeluaran

```text
/keluar <nama> <qty> <satuan> <harga> [@tanggal]
```

Contoh:

```text
/keluar Cat Tembok 2 pcs 75000
/keluar Pasir 1,5 m3 300000 @2026-12-02
```

Nama barang yang mengandung angka bisa memakai pemisah pipa:

```text
/keluar Cat Tembok 5 kg | 2 | pcs | 75000
```

### Panduan interaktif

```text
/tambah
```

Bot menanyakan jenis transaksi, nama, quantity, satuan, harga, dan tanggal satu per satu. Cocok dipakai dari HP. Sebelum menyimpan, bot menampilkan konfirmasi.

### Melihat data

```text
/daftar
/daftar 12 2026
/daftar 2026
/daftar semua

/laporan
/laporan 12 2026
/laporan 2026
/laporan semua
```

`/laporan` tanpa argumen memakai bulan berjalan.

### Mengubah data

```text
/edit <id> <field> <nilai>
```

Field yang bisa diubah:

| Field | Contoh | Keterangan |
|---|---|---|
| `nama` | `/edit 13 nama Cat Tembok Premium` | Nama pengeluaran |
| `qty` | `/edit 13 qty 3` | Total dihitung ulang otomatis |
| `satuan` | `/edit 13 satuan dus` | Satuan barang |
| `harga` | `/edit 13 harga 80000` | Total dihitung ulang otomatis |
| `nominal` | `/edit 1 nominal 5500000` | Hanya untuk dana masuk |
| `tanggal` | `/edit 13 tanggal 2026-12-01` | Format `YYYY-MM-DD` |
| `catatan` | `/edit 13 catatan harga naik` | Catatan tambahan |

`/edit <id>` tanpa field menampilkan data sekarang dan contoh formatnya.

### Menghapus data

```text
/hapus 13
```

Bot menampilkan detail transaksi dan meminta konfirmasi sebelum menghapus.

### Export Excel

```text
/export
/export 12 2026
/export 2026
/export semua
```

File dikirim langsung lewat Telegram.

## Data dummy

Untuk mengisi database dengan 10 contoh transaksi tanggal 1–9 bulan berjalan:

```bash
npm run seed
```

Semua data contoh diberi catatan `Data contoh`. Jalankan ulang perintah di atas untuk mengganti data dummy lama, atau hapus semuanya dengan:

```bash
npm run seed:clear
```

Data selain dummy tidak disentuh.

## Simulasi export (lintas bulan, aman)

Untuk melihat hasil export tanpa menyentuh database asli, pakai script simulasi. Script ini memakai 10 data dummy lintas bulan (Nov 2026, Des 2026, Jan 2027) di DB in-memory (`:memory:`), lalu menghasilkan file Excel ke `data/simulations/`.

```bash
npm run simulate
```

File yang dihasilkan:
- `data/simulations/simulasi-2026-11.xlsx`
- `data/simulations/simulasi-2026-12.xlsx`
- `data/simulations/simulasi-2027-01.xlsx`
- `data/simulations/simulasi-semua.xlsx`

Hapus file simulasi:

```bash
npm run simulate:clear
```

Catatan: simulasi tidak mengubah `data/kas-gudang.db`.

## Struktur file Excel

Export menghasilkan **1 worksheet** bernama **Buku_Kas_Gudang** (A4 landscape, siap cetak, freeze header + auto filter).

Layout utama:

- **Baris 1-2**: judul laporan dan periode (`Periode: <awal> – <akhir> | Mata Uang: IDR (Rp)`).
- **Baris 4-5 (KPI)**: Total Kas Masuk, Total Kas Keluar, Sisa Saldo Kas, Total Transaksi (rumus Excel dinamis).
- **Baris 8 (header tabel)**:
  | No | Tanggal | Uraian Transaksi | Satuan | Qty | Harga Satuan | Kas Masuk | Kas Keluar | Saldo Kas | Catatan |
  |---|---|---|---|---|---|---|---:|---:|---:|---:|---|
- **Data (mulai baris 9)**: transaksi urut periode. `Kas Keluar` dihitung dengan rumus `Qty x Harga Satuan`; `Saldo Kas` dihitung berjalan (`saldo sebelumnya + kas masuk - kas keluar`).
- **Baris TOTAL**: total kas masuk/keluar dan saldo akhir (rumus `SUM`/delta).
- **Blok tanda tangan**: area "Dibuat Oleh (Kepala Gudang)" dan "Disetujui Oleh (Pimpinan)".

Semua total/saldo memakai rumus Excel (bukan angka statis) agar tetap benar jika file diedit manual.

## Struktur project

```text
src/
├── bot/
│   ├── create-bot.js
│   └── registrasi-handler.js
├── config/
│   └── CONFIGENV.js
├── models/
│   └── transaction.js
├── presenters/
│   ├── transaction.presenter.js
│   └── wizard.presenter.js
├── repositories/
│   └── transaction.repository.js
├── services/
│   ├── transaction.service.js
│   └── export.service.js
├── utils/
│   ├── date.js
│   ├── format.js
│   ├── parse.js
│   └── period.js
└── views/
    ├── transaction.view.js
    └── wizard.view.js
```

Alurnya mengikuti MVP:

1. **Presenter** membaca `ctx` dan memanggil service.
2. **Service** menjalankan use case dan validasi model.
3. **Repository** satu-satunya lapisan yang menyentuh SQLite.
4. **View** menyusun teks dan tidak tahu Telegram.

## Catatan data

- Database: `data/kas-gudang.db`.
- Folder `data/` sudah masuk `.gitignore`.
- Untuk backup, hentikan bot lalu salin seluruh folder `data/`.
- Nominal rupiah tidak memakai pecahan. Titik dan koma dibaca sebagai pemisah ribuan.
- Quantity boleh pecahan, misalnya `1,5`.
- Zona waktu default `Asia/Jakarta`. Bisa diubah lewat `TZ_APP` di `.env`.
- Lokasi database bisa diubah lewat `DB_PATH` di `.env`.
