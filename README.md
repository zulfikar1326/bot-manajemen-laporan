<div align="center">

<!-- Animated Wave Header -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0d1117,50:161b22,100:1f6feb&height=190&section=header&text=Bot%20Kas%20Gudang&fontSize=42&fontColor=ffffff&fontAlignY=38&desc=Telegram%20Bot%20%E2%80%A2%20SQLite%20Native%20%E2%80%A2%20ExcelJS%20Export&descSize=15&descAlignY=58&animation=fadeIn" width="100%" alt="Bot Manajemen Laporan Kas Gudang" />

<!-- Animated Live Command Typing Preview -->
<a href="#panduan-command">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=500&size=15&duration=2800&pause=900&color=58A6FF&center=true&vCenter=true&width=640&lines=%2Fmasuk+5000000+Dana+awal+Desember;%2Fkeluar+Cat+Tembok+5+kg+%7C+2+%7C+pcs+%7C+75000;%2Flaporan+12+2026+%E2%86%92+Ringkasan+Kas+Real-Time;%2Fexport+12+2026+%E2%86%92+Buku_Kas_Gudang.xlsx" alt="Live Command Typing" />
</a>

<p>
  Bot Telegram untuk mencatat dana masuk dan pengeluaran kas gudang, melihat laporan periodik, dan mengekspor data ke Excel.
</p>

<!-- Status Badges -->
<p>
  <img src="https://img.shields.io/badge/Node.js-%3E%3D22.13-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js 22.13+" />
  <img src="https://img.shields.io/badge/Architecture-MVP%20%2B%20Repository-6E5494?style=for-the-badge" alt="MVP Architecture" />
  <img src="https://img.shields.io/badge/Storage-node%3Asqlite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
</p>

<!-- Quick Jump Navigation -->
<p>
  <a href="#tech-stack"><b>Tech Stack</b></a> &nbsp;•&nbsp;
  <a href="#fitur"><b>Fitur</b></a> &nbsp;•&nbsp;
  <a href="#instalasi"><b>Instalasi</b></a> &nbsp;•&nbsp;
  <a href="#panduan-command"><b>Panduan Command</b></a> &nbsp;•&nbsp;
  <a href="#struktur-file-excel"><b>Format Excel</b></a> &nbsp;•&nbsp;
  <a href="#arsitektur--struktur-project"><b>Arsitektur</b></a>
</p>

</div>

---

## Tech Stack

<table>
  <tr>
    <td align="center" width="20%">
      <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/javascript/javascript-original.svg" width="38" height="38" alt="JavaScript" />
      <br/><b>JavaScript</b>
      <br/><sub>ES Modules</sub>
    </td>
    <td align="center" width="20%">
      <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/nodejs/nodejs-original.svg" width="38" height="38" alt="Node.js" />
      <br/><b>Node.js</b>
      <br/><sub>v22.13+ Runtime</sub>
    </td>
    <td align="center" width="20%">
      <img src="https://cdn.simpleicons.org/telegram/26A5E4" width="38" height="38" alt="grammY" />
      <br/><b>grammY</b>
      <br/><sub>Telegram Bot API</sub>
    </td>
    <td align="center" width="20%">
      <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/sqlite/sqlite-original.svg" width="38" height="38" alt="SQLite" />
      <br/><b>node:sqlite</b>
      <br/><sub>Native Database</sub>
    </td>
    <td align="center" width="20%">
      <img src="https://cdn.simpleicons.org/googlesheets/1D6F42" width="38" height="38" alt="ExcelJS" />
      <br/><b>ExcelJS</b>
      <br/><sub>XLSX & Formula</sub>
    </td>
  </tr>
</table>

## Fitur

- Catat dana masuk dan pengeluaran.
- Input cepat lewat command atau panduan langkah demi langkah dari HP.
- Edit satu field tanpa menghapus transaksi.
- Hapus transaksi dengan konfirmasi.
- Laporan ringkasan per bulan, per tahun, atau semua periode.
- Daftar transaksi lengkap dengan ID.
- Export Excel dengan kolom sesuai format kas gudang (rumus dinamis).
- Data tersimpan permanen di SQLite, bukan di memori.

## Instalasi

Membutuhkan **Node.js 22.13+** untuk dukungan native `node:sqlite`.

```bash
git clone [https://github.com/zulfikar1326/bot-manajemen-laporan.git](https://github.com/zulfikar1326/bot-manajemen-laporan.git)
cd bot-manajemen-laporan
npm install
cp .env_example .env
```

Isi konfigurasi di `.env`:

```env
TOKEN="123456:ABC-token-bot-kamu"
```

| Variabel | Wajib | Default | Keterangan |
| :--- | :---: | :--- | :--- |
| `TOKEN` | Ya | - | Token bot dari `@BotFather` |
| `TZ_APP` | Tidak | `Asia/Jakarta` | Zona waktu default untuk tanggal otomatis |
| `DB_PATH` | Tidak | `data/kas-gudang.db` | Lokasi penyimpanan file database |

Jalankan bot:

```bash
npm start
```

Database otomatis dibuat di `data/kas-gudang.db` saat pertama kali dijalankan.

<details>
<summary><b>Daftar command untuk menu BotFather (klik untuk menyalin)</b></summary>
<br/>
Kodenya sudah menangani seluruh command berikut. Salin daftar ini ke pengaturan <b>Edit Commands</b> di <code>@BotFather</code> untuk memunculkan menu pintasan di Telegram:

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

## Panduan Command

### Simulasi interaksi di chat

```text
User : /masuk 5000000 Dana awal Desember
Bot  : Dana masuk tercatat (ID #1) — Rp 5.000.000

User : /keluar Cat Tembok 5 kg | 2 | pcs | 75000
Bot  : Pengeluaran tercatat (ID #2) — Cat Tembok 5 kg (2 pcs x Rp 75.000 = Rp 150.000)

User : /laporan
Bot  : Ringkasan Kas (Desember 2026) | Masuk: Rp 5.000.000 | Keluar: Rp 150.000 | Saldo: Rp 4.850.000
```

<details open>
<summary><b>1. Mencatat transaksi (<code>/masuk</code>, <code>/keluar</code>, <code>/tambah</code>)</b></summary>
<br/>

**Dana masuk** (jika `@tanggal` tidak diisi, dipakai tanggal hari ini):
```text
/masuk <nominal> [keterangan] [@tanggal]
```
Contoh:
```text
/masuk 5000000 Dana awal Desember
/masuk 250000 Tambahan kas @2026-12-01
```

**Pengeluaran:**
```text
/keluar <nama> <qty> <satuan> <harga> [@tanggal]
```
Contoh:
```text
/keluar Cat Tembok 2 pcs 75000
/keluar Pasir 1,5 m3 300000 @2026-12-02
```
Nama barang yang mengandung angka bisa memakai pemisah pipa (`|`):
```text
/keluar Cat Tembok 5 kg | 2 | pcs | 75000
```

**Panduan interaktif:**
```text
/tambah
```
Bot menanyakan jenis transaksi, nama, quantity, satuan, harga, dan tanggal satu per satu, lalu menampilkan konfirmasi sebelum menyimpan. Cocok dipakai dari HP. Gunakan `/batal` untuk membatalkan input.

</details>

<details>
<summary><b>2. Melihat daftar & laporan (<code>/daftar</code>, <code>/laporan</code>)</b></summary>
<br/>

Tanpa argumen, `/daftar` dan `/laporan` memakai bulan berjalan.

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

</details>

<details>
<summary><b>3. Mengubah & menghapus data (<code>/edit</code>, <code>/hapus</code>)</b></summary>
<br/>

**Mengubah satu field (`/edit`):**
Menjalankan `/edit <id>` tanpa field akan menampilkan data sekarang dan contoh formatnya.

```text
/edit <id> <field> <nilai>
```

| Field | Contoh | Keterangan |
| :--- | :--- | :--- |
| `nama` | `/edit 13 nama Cat Tembok Premium` | Nama pengeluaran |
| `qty` | `/edit 13 qty 3` | Total dihitung ulang otomatis |
| `satuan` | `/edit 13 satuan dus` | Satuan barang |
| `harga` | `/edit 13 harga 80000` | Total dihitung ulang otomatis |
| `nominal` | `/edit 1 nominal 5500000` | Hanya untuk dana masuk |
| `tanggal` | `/edit 13 tanggal 2026-12-01` | Format `YYYY-MM-DD` |
| `catatan` | `/edit 13 catatan harga naik` | Catatan tambahan |

**Menghapus transaksi (`/hapus`):**
```text
/hapus 13
```
Bot menampilkan detail transaksi dan meminta konfirmasi sebelum menghapus.

</details>

<details>
<summary><b>4. Export Excel (<code>/export</code>)</b></summary>
<br/>

```text
/export
/export 12 2026
/export 2026
/export semua
```
File `.xlsx` dikirim langsung lewat chat Telegram.

</details>

## Data Dummy & Simulasi

<table>
  <tr>
    <th width="50%">Data dummy database utama (<code>seed</code>)</th>
    <th width="50%">Simulasi export lintas bulan (<code>simulate</code>)</th>
  </tr>
  <tr>
    <td valign="top">
      Mengisi database dengan 10 contoh transaksi tanggal 1–9 bulan berjalan (diberi catatan <code>Data contoh</code>):
      <pre lang="bash">npm run seed        # Isi / timpa dummy lama
npm run seed:clear  # Hapus dummy saja</pre>
      <sub>Data selain dummy tidak disentuh.</sub>
    </td>
    <td valign="top">
      Menguji export lintas bulan (Nov 2026, Des 2026, Jan 2027) di DB in-memory (<code>:memory:</code>) tanpa mengubah <code>kas-gudang.db</code>:
      <pre lang="bash">npm run simulate        # Hasilkan 4 file .xlsx
npm run simulate:clear  # Hapus file simulasi</pre>
      <sub>Output tersimpan di <code>data/simulations/</code>.</sub>
    </td>
  </tr>
</table>

## Struktur File Excel

Export menghasilkan **1 worksheet** bernama **`Buku_Kas_Gudang`** (A4 landscape, siap cetak, freeze header + auto filter).

- **Baris 1–2:** Judul laporan dan periode (`Periode: <awal> – <akhir> | Mata Uang: IDR (Rp)`).
- **Baris 4–5 (KPI):** Total Kas Masuk, Total Kas Keluar, Sisa Saldo Kas, Total Transaksi (rumus Excel dinamis).
- **Baris 8 (header tabel):**

  | No | Tanggal | Uraian Transaksi | Satuan | Qty | Harga Satuan | Kas Masuk | Kas Keluar | Saldo Kas | Catatan |
  | :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |

- **Data (mulai baris 9):** Transaksi urut periode. `Kas Keluar` dihitung dengan rumus `Qty x Harga Satuan`; `Saldo Kas` dihitung berjalan (`saldo sebelumnya + kas masuk - kas keluar`).
- **Baris TOTAL:** Total kas masuk/keluar dan saldo akhir memakai rumus `SUM`/delta agar tetap sinkron jika file diedit manual.

## Arsitektur & Struktur Project

```mermaid
flowchart LR
    TG[Telegram] --> Bot[Bot Handler]
    Bot --> Presenter
    Presenter --> Service
    Service --> Model[Model Validation]
    Service --> Repository
    Repository <--> DB[(SQLite)]
    Service --> Export[Export Service]
    Presenter --> View
    View --> TG
```

<details>
<summary><b>Lihat pohon direktori <code>src/</code></b></summary>
<br/>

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

Alurnya mengikuti pola MVP:
1. **Presenter** membaca `ctx` dan memanggil service.
2. **Service** menjalankan use case dan validasi model.
3. **Repository** satu-satunya lapisan yang menyentuh SQLite.
4. **View** menyusun teks dan tidak tahu Telegram.

</details>

## Catatan Data

- Database utama berada di `data/kas-gudang.db` dan folder `data/` sudah masuk `.gitignore`.
- Untuk backup, hentikan bot terlebih dahulu lalu salin seluruh folder `data/`.
- Nominal Rupiah tidak memakai pecahan; titik dan koma dibaca sebagai pemisah ribuan.
- Quantity boleh pecahan, misalnya `1,5`.

<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:1f6feb,50:161b22,100:0d1117&height=90&section=footer" width="100%" alt="Footer Wave" />
</div>