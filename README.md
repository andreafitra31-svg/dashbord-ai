# MedInsight AI

Ubah file Excel menjadi dashboard analitik profesional secara otomatis — 100% berjalan di browser Anda, tanpa server, tanpa database.

## Cara Menjalankan Secara Lokal

Prasyarat: Node.js 18+ dan npm.

```bash
# 1. Masuk ke folder project
cd medinsight-ai

# 2. Install semua dependency
npm install

# 3. Jalankan mode development
npm run dev
```

Buka `http://localhost:5173` di browser. Upload file `.xlsx`, `.xls`, atau `.csv` apa pun — dashboard akan otomatis terbentuk.

Untuk build produksi:

```bash
npm run build
npm run preview   # untuk mencoba hasil build di localhost
```

Hasil build statis ada di folder `dist/` — bisa di-deploy ke Vercel, Netlify, Cloudflare Pages, atau server statis apa pun (Nginx, dsb) karena tidak butuh backend.

## Arsitektur & Keputusan Desain Penting

Spesifikasi awal meminta **Node.js/Express sebagai backend** sekaligus **"semua data diproses lokal, tidak ada upload ke server eksternal, tidak menggunakan database."** Kedua hal ini saling bertentangan — kalau tidak ada data yang boleh dikirim keluar browser dan tidak ada database, maka Express tidak punya pekerjaan untuk dilakukan. Karena itu aplikasi ini dibangun sebagai **pure client-side app (Vite + React + TypeScript + Tailwind)**. Ini justru cara paling ketat untuk memenuhi persyaratan keamanan Anda: parsing Excel, cleaning, statistik, AI insight, forecasting, dan chat Copilot semuanya berjalan sebagai JavaScript di browser pengguna. Tidak ada `fetch()` ke server manapun, tidak ada penyimpanan permanen — refresh browser = semua data hilang, persis seperti yang diminta.

### Soal "AI"

Fitur AI Insight, AI Recommendation, Forecast, dan AI Copilot di aplikasi ini adalah **rule-based / statistical engine** yang berjalan lokal (regresi linear sederhana, deteksi outlier IQR, pattern-matching NLU berbahasa Indonesia untuk Copilot) — bukan large language model. Ini konsisten dengan syarat "tidak ada data yang dikirim ke server eksternal": memanggil API LLM sungguhan untuk menjawab pertanyaan bebas berarti mengirim data ke server pihak ketiga, yang melanggar persyaratan keamanan Anda sendiri.

Jika ke depannya Anda mau mengorbankan sedikit privasi untuk mendapatkan jawaban Copilot yang benar-benar generatif, aplikasi ini bisa diperluas dengan memanggil Anthropic API dari `src/ai/copilotEngine.ts` menggunakan API key milik Anda sendiri — namun ini di luar cakupan build saat ini karena bertentangan dengan spesifikasi keamanan yang diminta.

## Struktur Folder

```
src/
  components/   Komponen UI umum (Navbar, UploadZone, CopilotPanel, ExportMenu, dst)
  pages/        LandingPage, DashboardPage
  dashboard/    Komponen chart & kartu dashboard (TopItems, TopVendors, Trend, Cost, Donut, dst)
  services/     excelService.ts — parsing file Excel/CSV
  hooks/        useTheme, useDashboardData
  utils/        formatters, dataRecognition, dataCleaning, statistics, forecasting
  ai/           insightEngine, recommendationEngine, copilotEngine
  export/       pdfExport, pptxExport, excelExport, imageExport
  types/        Semua TypeScript type/interface
```

## Fitur yang Sudah Berjalan

- Upload Excel/CSV via drag-and-drop atau klik, dengan preview data sebelum diproses
- AI Data Recognition — deteksi otomatis kolom tanggal, currency, persentase, kategori, vendor, nama barang, jumlah, lokasi, operator, ruangan (tanpa template)
- AI Data Cleaning — deteksi & penanganan missing value, duplikat, outlier (metode IQR), normalisasi format tanggal & currency
- Dashboard interaktif: total transaksi/biaya/item/vendor, Top 10 Barang, Top Vendor, tren penggunaan, grafik biaya, distribusi kategori & ruangan, statistik penggunaan
- Klik grafik = filter otomatis ke seluruh dashboard (chip filter aktif, bisa dihapus satu per satu atau semua)
- AI Insight otomatis: barang terlaris, vendor terbesar, bulan pengeluaran tertinggi, tren naik/turun, perubahan MoM, barang jarang dipakai
- AI Recommendation: rekomendasi reorder stok, vendor paling efisien, narasi forecast
- Forecast bulan depan (regresi linear atas tren bulanan) + daftar barang berisiko habis
- AI Copilot chat panel: menjawab pertanyaan bahasa natural (ID) tentang data yang sedang dibuka — termasuk perbandingan antar bulan, total biaya per bulan, barang dengan kenaikan penggunaan, dan menunjuk ke grafik terkait
- Export: PDF (laporan lengkap dengan logo, judul, tanggal, dashboard, insight), PowerPoint (slide per KPI/chart/insight), Excel (data bersih + ringkasan + top list), PNG, JPG
- Dark mode / Light mode, glassmorphism ringan, animasi halus, responsif desktop/tablet/mobile
- Riwayat dashboard per sesi (hilang saat browser ditutup, sesuai persyaratan keamanan)

## Keterbatasan yang Jujur Perlu Anda Tahu

- **Copilot berbasis pola, bukan LLM bebas** — ia bisa menjawab pertanyaan yang cocok dengan pola yang sudah diprogram (barang terlaris, vendor termahal, perbandingan bulan, total biaya per bulan, tren naik, dsb). Pertanyaan yang sangat di luar pola ini akan dijawab dengan ringkasan umum data, bukan jawaban spesifik yang salah — ini disengaja agar Copilot tidak pernah mengarang angka.
- **Forecast bersifat indikatif** — regresi linear sederhana atas 2+ bulan data historis, bukan model time-series canggih. Cocok untuk sinyal kasar, bukan keputusan pengadaan besar tanpa verifikasi manusia.
- **Deteksi kolom berbasis heuristik** — bekerja baik untuk header berbahasa Indonesia/Inggris yang umum (tanggal, biaya, vendor, barang, ruangan, dst). Header yang sangat tidak biasa mungkin perlu diperiksa ulang di layar pratinjau sebelum lanjut ke dashboard.
- **Export PDF/PPTX/gambar** menangkap tampilan dashboard menggunakan `html2canvas`, jadi hasilnya adalah screenshot berkualitas tinggi dari chart, bukan grafik vektor yang bisa diedit lagi di PowerPoint/PDF.
