# Project Instructions — Bot Manajemen Laporan Kas Gudang

## Tech Stack & Architecture
- Runtime: Node.js (ESM), Telegram Bot (`grammy`), Database (`better-sqlite3` / SQLite WAL), Excel Generator (`exceljs`).
- Pertahankan arsitektur layer yang sudah ada (`repositories`, `services`, `presenters`, `views`).

## Standar Desain & Template Excel (`src/services/export.service.js`)
Setiap pembuatan atau pembaruan fitur export `.xlsx` WAJIB mengikuti spesifikasi berikut tanpa penyimpangan:

### 1. Batasan Struktur & Estetika (Anti-Slop)
- **Single Sheet Only:** Hanya boleh ada **1 worksheet** bernama `Buku_Kas_Gudang`. Dilarang membuat sheet tambahan.
- **Target Pengguna Awam:** Semua kalkulasi total dan saldo berjalan wajib menggunakan **rumus Excel dinamis** (bukan angka statis hasil hitung JavaScript) agar tetap akurat jika file diedit manual.
- **Clean Corporate Aesthetic:** Dilarang menggunakan emoji, ikon dekoratif, warna neon, atau gradasi mencolok di dalam sel Excel.

### 2. Design Tokens (Warna & Tipografi)
Gunakan font **`Calibri`** (atau `Arial`) secara seragam di seluruh sel, dengan kode warna ARGB berikut di `exceljs`:
- **Primary Navy (Banner Judul & Header Tabel):** Fill `FF1B365D`, Teks Putih `FFFFFFFF` (Bold).
- **Secondary Slate (Subjudul, Latar Kartu KPI & Baris Total):** Fill `FFF1F5F9`.
- **Zebra Striping Tabel:** Baris genap `FFF8FAFC`, baris ganjil `FFFFFFFF`.
- **Border Sel:** Garis tipis `FFCBD5E1` (style `thin`) di seluruh tabel; baris `TOTAL` memakai `top: thin` dan `bottom: double` (garis ganda akuntansi).
- **Warna Teks Utama:** Dark Slate `FF1E293B`.
- **Warna Semantik Nominal:**
  - Kas Masuk: Hijau Tua `FF15803D`
  - Kas Keluar: Merah Tua `FFB91C1C`
  - Sisa Saldo Kas: Deep Navy `FF1B365D` (Bold)

### 3. Tata Letak Baris & Kolom (`Buku_Kas_Gudang`)
- **Baris 1 (`A1:J1` merged):** Judul `LAPORAN BUKU KAS OPERASIONAL GUDANG` (14pt Bold, Fill `FF1B365D`, Teks `FFFFFFFF`, tinggi 30).
- **Baris 2 (`A2:J2` merged):** Subjudul periode & mata uang `Periode: <awal> – <akhir> | Mata Uang: IDR (Rp)` (10pt, Fill `FFF1F5F9`, Teks `FF475569`, tinggi 22).
- **Baris 3:** Baris pemisah kosong (tinggi 10).
- **Baris 4–5 (4 Kartu Ringkasan KPI):**
  - `A4:B5`: **TOTAL KAS MASUK** -> Rumus `=SUM(G9:G<lastRow>)` (Teks `FF15803D`, Bold 12pt).
  - `C4:E5`: **TOTAL KAS KELUAR** -> Rumus `=SUM(H9:H<lastRow>)` (Teks `FFB91C1C`, Bold 12pt).
  - `F4:H5`: **SISA SALDO KAS** -> Rumus `=G<totalRow>-H<totalRow>` (Teks `FF1B365D`, Bold 12pt).
  - `I4:J5`: **TOTAL TRANSAKSI** -> Rumus `=COUNTA(A9:A<lastRow>)` (Teks `FF1E293B`, Bold 12pt).
- **Baris 6–7:** Baris pemisah kosong (tinggi 10).
- **Baris 8 (`A8:J8` Header Tabel, tinggi 28):**
  - `A`: `No` (Center)
  - `B`: `Tanggal` (Center, format `dd/mm/yyyy`)
  - `C`: `Uraian Transaksi` (Left, wrapText)
  - `D`: `Satuan` (Center)
  - `E`: `Qty` (Right, format `#,##0.##`)
  - `F`: `Harga Satuan` (Right, format `"Rp "#,##0;("Rp "#,##0);"-"`)
  - `G`: `Kas Masuk` (Right, teks `FF15803D`, format `"Rp "#,##0;("Rp "#,##0);"-"`)
  - `H`: `Kas Keluar` (Right, teks `FFB91C1C`, format `"Rp "#,##0;("Rp "#,##0);"-"`, rumus `=E<r>*F<r>` jika `type === 'keluar'`, nilai `0` jika `masuk`)
  - `I`: `Saldo Kas` (Right, Bold, format `"Rp "#,##0;("Rp "#,##0);"-"`, baris 9: `=G9-H9`, baris >=10: `=I<r-1>+G<r>-H<r>`)
  - `J`: `Catatan` (Left, wrapText)
- **Baris `<lastRow + 1>` (Baris TOTAL):**
  - `A:F` merged: `TOTAL` (Right, Bold).
  - `G`: `=SUM(G9:G<lastRow>)` | `H`: `=SUM(H9:H<lastRow>)` | `I`: `=G<totalRow>-H<totalRow>`.
- **Blok Tanda Tangan (`<totalRow + 3>` s.d. `<totalRow + 7>`):**
  - Kiri (`B:C`): `Dibuat Oleh,` / `Kepala Gudang` (jarak 3 baris kosong untuk tanda tangan).
  - Kanan (`H:I`): `Disetujui Oleh,` / `Pimpinan` (jarak 3 baris kosong untuk tanda tangan).

### 4. Kerapihan Otomatis & Siap Cetak
- **Freeze Pane & AutoFilter:** Kunci baris header (`views: [{ state: 'frozen', ySplit: 8 }]`) dan aktifkan `autoFilter` pada `A8:J8`.
- **Auto-Fit Lebar Kolom:** Hitung panjang string terpanjang tiap kolom (termasuk format Rupiah +5 karakter padding, minimal lebar 12, maksimal 38 untuk kolom teks panjang) agar angka tidak pernah berubah menjadi `###`.
- **Auto-Fit Tinggi Baris:** Hitung estimasi jumlah baris teks yang ter-wrap pada kolom `Uraian Transaksi` dan `Catatan`, lalu set tinggi baris `Math.max(22, lineCount * 16 + 8)`.
- **Page Setup Cetak:** `paperSize: 9` (A4), `orientation: 'landscape'`, `fitToPage: true`, `fitToWidth: 1`, `fitToHeight: 0`.