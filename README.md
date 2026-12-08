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

## Struktur file Excel

Sheet utama bernama **Kas Gudang**:

| Budget | Tanggal | Bulan | Tahun | Pengeluaran | Satuan | Quantity | Harga Satuan | Total Harga | Total Pengeluaran | Sisa Pengeluaran |
|---|---|---|---|---|---|---|---|---|---|---|
| 5000000 | 1 | Desember | 2026 | Dana awal | - | | | | 0 | 5000000 |
| | 2 | Desember | 2026 | Cat Tembok | pcs | 2 | 75000 | 150000 | 150000 | 4850000 |

Arti kolom:

- **Budget**: dana masuk pada baris tersebut.
- **Total Harga**: `Quantity × Harga Satuan`.
- **Total Pengeluaran**: akumulasi pengeluaran sampai baris itu.
- **Sisa Pengeluaran**: total budget dikurangi akumulasi pengeluaran.

File juga punya sheet **Ringkasan** dan **Rincian**. Sheet Rincian memuat ID transaksi dan catatan, sehingga memudahkan pencarian saat mau edit atau hapus lewat bot.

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
