<div align="center">

# Bot Manajemnt Kas

Bot Telegram untuk mencatat kas masuk dan pengeluaran gudang, melihat laporan per periode, dan mengekspor buku kas ke Excel.

<p>
  <img src="https://img.shields.io/badge/Node.js-%3E%3D22.5-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js >= 22.5" />
  <img src="https://img.shields.io/badge/grammY-Telegram_Bot-26A5E4?style=flat-square&logo=telegram&logoColor=white" alt="grammY" />
  <img src="https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="node:sqlite" />
  <img src="https://img.shields.io/badge/ExcelJS-Export-1D6F42?style=flat-square&logo=googlesheets&logoColor=white" alt="ExcelJS" />
  <img src="https://img.shields.io/badge/License-MIT-6E7681?style=flat-square" alt="MIT License" />
</p>

<p>
  <a href="#mulai-pakai">Mulai pakai</a> ·
  <a href="#command">Command</a> ·
  <a href="#export-excel">Export Excel</a> ·
  <a href="#data-dummy-dan-simulasi">Simulasi</a> ·
  <a href="#struktur-project">Struktur project</a>
</p>

</div>

## Apa yang bisa dilakukan

- Mencatat dana masuk dan pengeluaran lewat command cepat atau panduan langkah demi langkah.
- Menyimpan transaksi di SQLite lokal (`node:sqlite`), bukan di memori.
- Menampilkan daftar transaksi dan ringkasan kas per bulan, per tahun, atau semua periode.
- Mengubah satu field transaksi atau menghapus transaksi dengan konfirmasi.
- Mengekspor laporan ke file `.xlsx` dengan rumus Excel (bukan angka statis).

## Mulai pakai

Butuh **Node.js 22.5+** karena project ini memakai `node:sqlite`.

```bash
git clone https://github.com/zulfikar1326/bot-manajemen-laporan.git
cd bot-manajemen-laporan
npm install
cp .env_example .env
```

Isi `.env`:

```env
TOKEN="123456:ABC-token-bot-kamu"
```

| Variabel | Wajib | Default | Keterangan |
| :--- | :---: | :--- | :--- |
| `TOKEN` | Ya | - | Token bot dari `@BotFather` |
| `TZ_APP` | Tidak | `Asia/Jakarta` | Zona waktu untuk tanggal otomatis |
| `DB_PATH` | Tidak | `data/kas-gudang.db` | Lokasi file database SQLite |

Jalankan bot:

```bash
npm start
```

Database dibuat otomatis saat pertama kali jalan.

<details>
<summary><b>Daftar command untuk BotFather</b></summary>
<br/>

Salin ke menu <b>Edit Commands</b> di <code>@BotFather</code>:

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

</details>

## Command

### Contoh cepat

```text
/masuk 5000000 Dana awal Desember
/keluar Cat Tembok 2 pcs 75000
/laporan
/export 12 2026
```

### Catat transaksi

**Dana masuk**

```text
/masuk <nominal> [keterangan] [@tanggal]
```

```text
/masuk 5000000 Dana awal Desember
/masuk 250000 Tambahan kas @2026-12-01
```

Kalau tanggal tidak diisi, dipakai tanggal hari ini.

**Pengeluaran**

```text
/keluar <nama> <qty> <satuan> <harga> [@tanggal]
```

```text
/keluar Cat Tembok 2 pcs 75000
/keluar Pasir 1,5 m3 300000 @2026-12-02
```

Kalau nama barang mengandung angka, pakai pemisah pipa (`|`):

```text
/keluar Cat Tembok 5 kg | 2 | pcs | 75000
```

**Panduan interaktif**

```text
/tambah
```

Bot akan menanyakan jenis transaksi, nama, quantity, satuan, harga, dan tanggal satu per satu, lalu minta konfirmasi sebelum menyimpan. Gunakan `/batal` untuk membatalkan.

### Lihat data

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

Tanpa argumen, `/daftar` dan `/laporan` memakai bulan berjalan.

### Ubah dan hapus

**Ubah satu field**

```text
/edit <id> <field> <nilai>
```

Jalankan `/edit <id>` tanpa field untuk melihat data transaksi dan contoh formatnya.

| Field | Contoh | Keterangan |
| :--- | :--- | :--- |
| `nama` | `/edit 13 nama Cat Tembok Premium` | Nama pengeluaran |
| `qty` | `/edit 13 qty 3` | Total dihitung ulang otomatis |
| `satuan` | `/edit 13 satuan dus` | Satuan barang |
| `harga` | `/edit 13 harga 80000` | Total dihitung ulang otomatis |
| `nominal` | `/edit 1 nominal 5500000` | Khusus dana masuk |
| `tanggal` | `/edit 13 tanggal 2026-12-01` | Format `YYYY-MM-DD` |
| `catatan` | `/edit 13 catatan harga naik` | Catatan tambahan |

**Hapus transaksi**

```text
/hapus 13
```

Bot menampilkan detail transaksi dan meminta konfirmasi sebelum menghapus.

## Export Excel

```text
/export
/export 12 2026
/export 2026
/export semua
```

Bot mengirim file `.xlsx` langsung ke chat.

File export berisi **1 worksheet** bernama **`Buku_Kas_Gudang`** (A4 landscape, siap cetak, freeze header, auto filter).

| Bagian | Isi |
| :--- | :--- |
| Baris 1-2 | Judul laporan dan periode (`Periode: <awal> - <akhir> \| Mata Uang: IDR (Rp)`) |
| Baris 4-5 | KPI: Total Kas Masuk, Total Kas Keluar, Sisa Saldo Kas, Total Transaksi |
| Baris 8 | Header tabel: `No`, `Tanggal`, `Uraian Transaksi`, `Satuan`, `Qty`, `Harga Satuan`, `Kas Masuk`, `Kas Keluar`, `Saldo Kas`, `Catatan` |
| Baris 9 dst. | Data transaksi urut periode |
| Baris TOTAL | Total kas masuk/keluar dan saldo akhir |

`Kas Keluar` dihitung dengan rumus `Qty x Harga Satuan`. `Saldo Kas` berjalan dari baris sebelumnya. Total dan KPI memakai rumus Excel (`SUM`, `COUNTA`), jadi nilai tetap sinkron kalau file diedit manual.

## Data dummy dan simulasi

### Seed data dummy (database lokal)

Mengisi database dengan 10 contoh transaksi tanggal 1-9 bulan berjalan. Data dummy diberi catatan `Data contoh`.

```bash
npm run seed
npm run seed:clear
```

`seed` mengganti dummy lama. `seed:clear` hanya menghapus data dummy. Data selain dummy tidak disentuh.

### Simulasi export lintas bulan

Menghasilkan file Excel contoh tanpa menyentuh `data/kas-gudang.db`. Simulasi memakai 10 transaksi lintas bulan (Nov 2026, Des 2026, Jan 2027) di database in-memory (`:memory:`).

```bash
npm run simulate
npm run simulate:clear
```

Output:

- `data/simulations/simulasi-2026-11.xlsx`
- `data/simulations/simulasi-2026-12.xlsx`
- `data/simulations/simulasi-2027-01.xlsx`
- `data/simulations/simulasi-semua.xlsx`

Opsi periode utama:

```bash
node scripts/simulate-export.js --period "12 2026"
```

## Struktur project

```mermaid
flowchart LR
    TG[Telegram] --> Bot[Bot handler]
    Bot --> Presenter
    Presenter --> Service
    Service --> Model[Model / validasi]
    Service --> Repository
    Repository <--> DB[(SQLite)]
    Service --> Export[Export service]
    Presenter --> View
    View --> TG
```

```text
src/
├── bot/          # bootstrap bot dan registrasi handler
├── config/       # baca env (TOKEN, DB_PATH, TZ)
├── models/       # bentuk/validasi transaksi
├── presenters/   # alur command dan callback Telegram
├── repositories/ # akses SQLite
├── services/     # use case transaksi dan export Excel
├── utils/        # tanggal, format, parser, periode
└── views/        # susun teks balasan
```

Pola dasarnya MVP:

1. **Presenter** membaca `ctx` dan memanggil service.
2. **Service** menjalankan use case dan validasi model.
3. **Repository** satu-satunya lapisan yang menyentuh SQLite.
4. **View** menyusun teks dan tidak tahu Telegram.

## Catatan data

- Database utama: `data/kas-gudang.db` (folder `data/` masuk `.gitignore`).
- Untuk backup, hentikan bot lalu salin seluruh folder `data/`.
- Nominal Rupiah tidak memakai pecahan. Titik dan koma dibaca sebagai pemisah ribuan.
- Quantity boleh pecahan, misalnya `1,5`.
- Zona waktu default `Asia/Jakarta` (bisa diubah lewat `TZ_APP`).

## Lisensi

[MIT](./LICENSE)
