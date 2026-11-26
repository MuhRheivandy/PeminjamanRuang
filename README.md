# RuangKampus

RuangKampus adalah aplikasi peminjaman ruang kampus berbasis Laravel 13, React 18, Inertia 2, Tailwind CSS 3, dan PostgreSQL. Bahasa produk Indonesia dan seluruh jadwal ditampilkan dalam WIB (`Asia/Jakarta`). Dokumen spesifikasi sumber tersimpan di `docs/ruangkampus`.

## Fitur

- Registrasi/login email, reset kata sandi, profil peminjam, dan role `borrower`/`admin` yang diproteksi server.
- Katalog 5 gedung dan tepat 28 ruang dari CSV, pencarian/filter, detail, fasilitas, dan jadwal harian tersanitasi.
- Form tiga langkah, interval 30 menit (05.00–24.00), logo opsional, tanda tangan canvas atau upload, dan idempotency key.
- Slot `pending` dan `approved` menahan jadwal; transaksi row-lock dan PostgreSQL exclusion constraint mencegah bentrok.
- Pengajuan milik sendiri, edit/batal pending, riwayat status, inbox admin, approve/reject/cancel dengan alasan.
- Surat PDF privat bernomor tahunan, snapshot immutable, hash SHA-256, serta invalidasi jika booking dibatalkan.
- CRUD + arsip gedung/ruang dengan perlindungan booking aktif, expiry pending setiap menit, dan UI responsif.
- Enam aset WebP konseptual hasil image generation; semua ditampilkan sebagai ilustrasi, bukan foto gedung asli.

## Kebutuhan

- PHP 8.3+ dan Composer 2
- Node.js 20+ dan npm
- PostgreSQL 15+ dengan izin membuat extension `btree_gist`

## Menjalankan secara lokal

```bash
composer install
npm install --legacy-peer-deps
cp .env.example .env
php artisan key:generate
```

Buat database PostgreSQL bernama `ruangkampus`, lalu sesuaikan `DB_HOST`, `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` di `.env`. Migrasi akan menjalankan `CREATE EXTENSION IF NOT EXISTS btree_gist`; akun database perlu izin untuk itu.

Isi variabel demo di `.env` atau ganti nilainya sebelum seed:

```dotenv
DEMO_ADMIN_EMAIL=admin@ruangkampus.test
DEMO_ADMIN_PASSWORD=RuangKampus-Admin-2026
DEMO_BORROWER_EMAIL=peminjam@ruangkampus.test
DEMO_BORROWER_PASSWORD=RuangKampus-Demo-2026
```

Nilai tersebut hanya untuk development. Jangan gunakan kata sandi demo pada deployment nyata.

```bash
php artisan migrate --seed
npm run build
php artisan serve
```

Buka `http://127.0.0.1:8000`. Untuk development dengan hot reload, jalankan `npm run dev` pada terminal kedua.

Scheduler harus aktif agar pending kedaluwarsa tepat waktu:

```bash
php artisan schedule:work
```

Reset password menggunakan mail transport. Konfigurasi default development adalah `MAIL_MAILER=log`; tautan akan ditulis ke `storage/logs/laravel.log`. Login Google tidak ditampilkan karena integrasi OAuth/kredensial belum dikonfigurasi.

## Pengujian

```bash
php artisan test
npm run build
```

Uji dasar memakai SQLite in-memory agar cepat, tetapi **tidak** membuktikan exclusion constraint atau konkurensi PostgreSQL. Untuk rilis, jalankan migration/test pada PostgreSQL dan tambahkan uji dua koneksi simultan terhadap `bookings_no_overlap`.

## Storage dan operasi

- Tanda tangan, logo booking, dan PDF disimpan di `storage/app/private`; tidak perlu `storage:link` untuk dokumen tersebut.
- Jalankan `php artisan bookings:expire` untuk expiry manual.
- Surat dibuat sinkron saat approval pada versi ini. Kolom status generasi tetap mencatat `queued`, `ready`, atau `failed`; worker queue terpisah dapat ditambahkan saat skala produksi membutuhkan retry asinkron.
- Google OAuth bersifat opsional sesuai spesifikasi dan belum diaktifkan tanpa kredensial.

## Catatan keamanan

Registrasi selalu menghasilkan `borrower`; role dari request diabaikan. Endpoint admin memakai middleware role, dan detail/signature/PDF hanya tersedia bagi pemilik atau admin. File upload dibatasi MIME, ukuran, serta dimensi; gambar didekode dan di-encode ulang sebagai PNG sebelum disimpan privat. Untuk produksi, tambahkan pemindaian malware sesuai infrastruktur deployment.
