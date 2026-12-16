# DOKUMENTASI SISTEM — LostNFound

> **LostNFound** — *Barang Hilang Barang Temuan*
> Sistem pelaporan barang hilang & temuan untuk civitas kampus, dibangun dengan **PHP Native MVC**, dengan verifikasi kepemilikan (ciri rahasia), moderasi admin, dan export CSV.

Dokumen ini menjelaskan **seluruh isi folder `LostNFound`** secara rinci: struktur, fungsi tiap file, alur kerja, skema database, dan cara menjalankan.

---

## Daftar Isi

1. [Gambaran Umum](#1-gambaran-umum)
2. [Struktur Direktori Lengkap](#2-struktur-direktori-lengkap)
3. [Folder Root (File Utama)](#3-folder-root-file-utama)
4. [config/ — Konfigurasi & Helper](#4-config--konfigurasi--helper)
5. [controllers/ — Controller MVC](#5-controllers--controller-mvc)
6. [models/ — Model MVC](#6-models--model-mvc)
7. [views/ — View MVC](#7-views--view-mvc)
8. [database/ — Skema Database](#8-database--skema-database)
9. [assets/ — Aset Statis](#9-assets--aset-statis)
10. [docs/ — Dokumentasi](#10-docs--dokumentasi)
11. [Alur Request MVC](#11-alur-request-mvc)
12. [Skema Database](#12-skema-database)
13. [Cara Menjalankan](#13-cara-menjalankan)
14. [Keamanan](#14-keamanan)

---

## 1. Gambaran Umum

LostNFound adalah aplikasi web **laporan barang hilang & temuan di kampus**. Alur bisnis utamanya:

1. **Lapor** — pengguna (civitas kampus) membuat laporan barang hilang atau temuan, disertai foto, lokasi, dan **ciri rahasia** (untuk verifikasi pemilik).
2. **Cari** — publik bisa menelusuri daftar barang dengan filter jenis, lokasi, tanggal, status, dan kata kunci.
3. **Klaim / verifikasi** — pengklaim menyebutkan ciri rahasia; pemilik/penemu memverifikasi.
4. **Serah terima** — barang ditandai **Dikembalikan**.
5. **Moderasi admin** — admin mengubah status laporan, menonaktifkan pengguna, dan mengekspor data ke CSV.

Aplikasi dibangun dengan arsitektur **PHP Native MVC** (tanpa framework):

```
Browser ──> index.php (front controller/router)
               ├─> Controller (Home/Auth/MemberLaporan/Admin/AdminLaporan/Error)
               │       ├─> Model (User, Laporan, LaporanHilang, LaporanTemuan)
               │       │       └─> config/koneksi.php -> db() -> PDO -> MySQL `lostnfound_db`
               │       └─> View (views/**) dirender lewat Controller::view()
               └─> assets/ (CSS, JS, gambar) sebagai file statis
```

---

## 2. Struktur Direktori Lengkap

```
LostNFound/
├── .htaccess                     # Hardening Apache (root)
├── .gitignore                    # Abaikan kredensial lokal (.env)
├── index.php                     # Front controller MVC (entry point aplikasi)
├── README.md                     # Panduan singkat proyek
├── .env.example                  # Template variabel environment database
│
├── config/                       # Konfigurasi & helper aplikasi
│   ├── koneksi.php               # Koneksi PDO singleton (env var + default)
│   ├── helpers.php               # Fungsi bantu global (session, CSRF, upload, CSV, dll)
│   └── .htaccess                 # Blokir akses HTTP ke folder config
│
├── controllers/                  # Controller MVC
│   ├── Controller.php            # Base controller (method view())
│   ├── HomeController.php        # Beranda
│   ├── AuthController.php        # Login / daftar / logout
│   ├── ErrorController.php       # 404 / 403 / 500
│   ├── member/
│   │   └── MemberLaporanController.php   # Katalog, detail, buat, hapus laporan (member)
│   ├── admin/
│   │   ├── AdminController.php          # Dashboard & moderasi admin
│   │   └── AdminLaporanController.php   # Export CSV laporan
│   └── .htaccess                 # Blokir akses HTTP ke folder controller
│
├── models/                       # Model MVC
│   ├── Model.php                 # Base model (koneksi PDO lazy)
│   ├── User.php                  # Query tabel users
│   ├── Laporan.php               # Query tabel laporan (dasar, filter, CRUD)
│   ├── LaporanHilang.php         # Subclass: tipe Hilang
│   ├── LaporanTemuan.php         # Subclass: tipe Ditemukan
│   └── .htaccess                 # Blokir akses HTTP ke folder model
│
├── views/                        # View MVC (HTML + PHP)
│   ├── 403.php                   # Halaman akses ditolak
│   ├── 404.php                   # Halaman tidak ditemukan
│   ├── 500.php                   # Halaman kesalahan server
│   ├── home/index.php            # Halaman beranda
│   ├── auth/login.php            # Halaman masuk & daftar (tab)
│   ├── admin/index.php           # Dashboard admin
│   ├── member/laporan/
│   │   ├── index.php             # Katalog daftar laporan
│   │   ├── detail.php            # Detail barang + timeline status
│   │   └── form.php              # Form lapor barang (popup)
│   ├── layouts/                  # Template layout
│   │   ├── header.php            # <head> + navbar umum
│   │   ├── footer.php            # Footer umum
│   │   ├── auth-footer.php       # Footer halaman auth
│   │   ├── admin-footer.php      # Footer dashboard admin
│   │   ├── minimal-footer.php    # Penutup tanpa footer
│   │   ├── popup-header.php      # Pembuka halaman form lapor (popup)
│   │   └── popup-footer.php      # Penutup halaman form lapor
│   └── .htaccess                 # Blokir akses HTTP langsung ke view
│
├── database/                     # Skema database
│   ├── database.sql              # Skema `lostnfound_db` (users + laporan + data contoh)
│   └── .htaccess                 # Blokir akses HTTP ke file skema
│
├── assets/                       # Aset statis aplikasi
│   ├── css/                      # 12 file CSS (base, navbar, home, laporan, dll)
│   ├── js/                       # 4 file JS ringan (admin, catalog, form, galeri)
│   ├── items/                    # 6 gambar contoh barang
│   ├── uploads/
│   │   └── .htaccess             # Gambar boleh diakses, skrip tidak boleh dieksekusi
│   ├── nowrite.jpg               # Placeholder / fallback foto
│   └── TI.jpg                    # Gambar hero beranda
│
└── docs/                         # Dokumentasi
    └── DOKUMENTASI_SISTEM.md     # Dokumen ini
```

---

## 3. Folder Root (File Utama)

### `index.php` — Front Controller
Pintu masuk **satu-satunya** aplikasi. Isinya:

1. **Konfigurasi PHP & sesi**
   - `display_errors = 0`, `log_errors = 1` (error disembunyikan dari pengguna, ditulis ke log).
   - Session strict mode, cookie `HttpOnly`, `SameSite=Lax`, `secure` menyesuaikan HTTPS.
2. **Header keamanan** — menghapus `X-Powered-By`, mengatur `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, dan `Cache-Control: no-store`.
3. **Autoload sederhana** — `spl_autoload_register` mencari class di `controllers/`, `controllers/member/`, `controllers/admin/`, dan `models/`.
4. **Exception handler global** — error tak tertangani dicatat ke log, lalu menampilkan halaman 500 (`ErrorController::serverError`).
5. **`refreshSessionUser()`** — validasi ulang user ke database sekali per request (cek status aktif + idle timeout 2 jam).
6. **Peta route** (lihat tabel di bawah) dan **dispatch** ke method controller.

Tabel route:

| `?page=` | Controller | `?aksi=` (method) |
|---|---|---|
| `home` | `HomeController` | `index` (default) |
| `auth/login` | `AuthController` | `login` (default), `proses` → `prosesLogin` |
| `auth/register` | `AuthController` | `register` (default), `proses` → `prosesRegister` |
| `auth/logout` | `AuthController` | `logout` |
| `laporan` | `MemberLaporanController` | `index`, `detail`, `baru`, `simpan`, `hapus` |
| `admin` | `AdminController` | `index`, `updateStatus`, `toggleUser` |
| `admin/laporan` | `AdminLaporanController` | `index`, `export` |

Aksi di luar daftar menghasilkan **404** (method controller tidak bisa dipanggil sembarangan dari URL).

### `.htaccess` (root) — Hardening Apache
- `Options -Indexes` (matikan daftar direktori), `ServerSignature Off`.
- Header keamanan (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, hapus `X-Powered-By`).
- Blokir akses dotfile (`.git`, `.env`, `.htaccess`).

### `README.md`
Panduan singkat proyek: deskripsi, prasyarat, setup database, akun admin default, dan cara menjalankan.

### `.gitignore`
Mengecualikan file `.env` (kredensial lokal) agar tidak ikut ter-commit ke Git. `.env.example` tetap di-commit sebagai template.

### `.env.example`
Template variabel environment untuk koneksi database (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`). Salin menjadi `.env` untuk konfigurasi lokal — lihat bagian 13.

---

## 4. config/ — Konfigurasi & Helper

### `config/koneksi.php`
Koneksi database **lazy singleton** via fungsi `db()`:

- Fungsi `muatFileEnv()` memuat file `.env` di root (jika ada) ke environment: mengabaikan baris kosong/komentar (`#`), memisahkan `KEY=VALUE` pada `=` pertama, men-trim nilai, menghapus tanda kutip, dan **tidak menimpa** env var yang sudah ter-set.
- Membaca env var `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`.
- Default: `localhost`, `3306`, `lostnfound_db`, `root`, password kosong (cocok untuk Laragon/XAMPP/Linux).
- PDO dengan `ERRMODE_EXCEPTION`, `FETCH_ASSOC`, `EMULATE_PREPARES=false`.
- Jika gagal, melempar `RuntimeException` (bukan menampilkan detail PDO ke pengguna).

### `config/helpers.php`
Kumpulan fungsi bantu global:

| Fungsi | Fungsi |
|---|---|
| `esc()` | Escape output HTML (anti-XSS) |
| `url()`, `asset()` | Membangun URL internal / aset |
| `redirect()` | Redirect + exit |
| `isPost()` | Cek method POST |
| `currentUser()`, `sudahLogin()`, `isAdmin()` | Ambil status user dari sesi |
| `refreshSessionUser()` | Validasi ulang user + idle timeout |
| `loginUser()` | Simpan user ke sesi (dengan `session_regenerate_id`) |
| `inisial()` | Inisial nama (2 huruf) untuk avatar |
| `wajibLogin()`, `wajibAdmin()` | **Guard** akses (redirect / 403) |
| `setFlash()`, `getFlash()` | Pesan flash satu kali pakai |
| `tanggalIndonesia()`, `tanggalSingkatIndonesia()` | Format tanggal Bahasa Indonesia |
| `kodeLaporan()` | Kode laporan `LF-YYYYMMDD-001` |
| `simpanFotoLaporan()`, `hapusFotoLaporan()` | Upload/hapus foto ke `assets/uploads/` |
| `kirimCsv()` | Kirim data sebagai file CSV (BOM UTF-8, anti formula-injection) |
| `csrfToken()`, `csrfField()`, `verifyCsrf()` | Proteksi CSRF |

### `config/.htaccess`
`Require all denied` — folder konfigurasi tidak bisa diakses langsung via HTTP.

---

## 5. controllers/ — Controller MVC

### `Controller.php` (base)
Abstract class dengan method `view($view, $data, $status)` yang merender view + memilih layout:
- `layout = 'popup'` → `popup-header.php` + view + `popup-footer.php`.
- Lainnya → `header.php` + view + footer sesuai `layout` (`auth`, `admin`, `minimal`, `default`).

### `HomeController.php`
`index()` — menampilkan beranda: 6 laporan terbaru (dari `Laporan::terbaru(6)`), di-map ke badge status, dan menampilkan pesan jika database belum siap.

### `AuthController.php`
Menangani autentikasi:
- `login()` / `prosesLogin()` — cek identifier (NIM/email) + password (`password_verify`), validasi status akun aktif, `redirect_after_login` hanya mengizinkan path internal.
- `register()` / `prosesRegister()` — validasi (nama, NIM, email, password ≥8 char, phone, setuju), cek duplikat, `password_hash`, lalu simpan via `User::create`.
- `logout()` — hapus sesi + cookie, redirect ke login.

### `ErrorController.php`
- `notFound()` → 404, `forbidden()` → 403, `serverError()` → 500.

### `member/MemberLaporanController.php`
Controller laporan untuk member/publik:
- `index()` — katalog dengan filter (status, jenis, lokasi, tanggal, `q`).
- `detail()` — detail barang + timeline status + izin hapus.
- `baru()` — form lapor (wajib login), `tipe` dari `?tipe=hilang|ditemukan`.
- `simpan()` — validasi, upload foto, simpan via `LaporanHilang`/`LaporanTemuan`.
- `hapus()` — hanya pemilik laporan atau admin (`bolehHapus`).
- Validasi lengkap: panjang field, format tanggal, tanggal tidak boleh masa depan, laporan temuan wajib isi `penitipan` + `ciri_rahasia`.

### `admin/AdminController.php`
Dashboard & moderasi (semua aksi `wajibAdmin()` + CSRF):
- `index()` — statistik, daftar laporan terfilter, daftar pengguna, 3 tab (Moderasi / Report / Pengguna).
- `updateStatus()` — ubah status laporan (Hilang/Ditemukan/Diklaim/Dikembalikan).
- `toggleUser()` — aktifkan/nonaktifkan akun (tidak boleh menonaktifkan diri sendiri).

### `admin/AdminLaporanController.php`
- `index()` — redirect ke dashboard.
- `export()` — export CSV laporan sesuai filter aktif (via `kirimCsv`), wajib admin.

### `controllers/.htaccess`
Blokir akses HTTP langsung ke file controller.

---

## 6. models/ — Model MVC

### `Model.php` (base)
Koneksi PDO **lazy** — model bisa dibuat tanpa MySQL aktif; koneksi terjadi saat query pertama.

### `User.php`
| Method | Fungsi |
|---|---|
| `findByIdentifier()` | Cari user by `username` (NIM) atau `email` |
| `findById()` | Ambil user aman (tanpa `password_hash`) |
| `semua()` | Semua user (untuk admin) |
| `setStatus()` | Ubah status aktif/nonaktif |
| `usernameExists()`, `emailExists()` | Cek duplikat |
| `create()` | Buat akun member baru |

### `Laporan.php`
| Method | Fungsi |
|---|---|
| `semua()` | Semua laporan + filter (JOIN `users` untuk nama pelapor) |
| `hitung()` | Jumlah laporan sesuai filter |
| `terbaru()` | Laporan terbaru (limit) |
| `find()` | Detail 1 laporan (JOIN pelapor) |
| `buat()` | Insert laporan baru (dipanggil subclass) |
| `hapus()` | Delete laporan |
| `updateStatus()` | Ubah status |
| `filterSql()` | Bangun klausa WHERE dari filter |

### `LaporanHilang.php` / `LaporanTemuan.php`
Subclass `Laporan` — `buat()` menyetel `tipe` + `status` awal (`Hilang`/`Hilang` dan `Ditemukan`/`Ditemukan`) lalu memanggil `parent::buat()`.

### `models/.htaccess`
Blokir akses HTTP langsung ke file model.

---

## 7. views/ — View MVC

### Layouts (`views/layouts/`)
- `header.php` — `<head>` (font Google, CSS), navbar (logo, menu Beranda/Daftar/Lapor/Tentang, badge user/keluar/masuk).
- `footer.php` — footer umum (3 kolom).
- `auth-footer.php` — footer halaman masuk/daftar.
- `admin-footer.php` — footer dashboard admin.
- `minimal-footer.php` — penutup halaman tanpa footer (katalog & detail).
- `popup-header.php` / `popup-footer.php` — pembuka/penutup halaman form lapor (mode pop-up).

### Halaman
- `home/index.php` — hero + pencarian, cara kerja (4 langkah), laporan terbaru, FAQ.
- `auth/login.php` — dua tab (Masuk / Daftar) dalam satu halaman (radio CSS), form login & register.
- `admin/index.php` — identitas admin, 4 kartu statistik, 3 tab moderasi (moderasi laporan / report / pengguna), form export CSV.
- `member/laporan/index.php` — filter + status tabs + grid kartu + modal detail (data dirender server di `<template>`).
- `member/laporan/detail.php` — galeri + info barang + tombol klaim/hapus/report + timeline status.
- `member/laporan/form.php` — form lapor (tab Hilang/Nemu, upload foto, lokasi "Lainnya", field khusus temuan).
- `403.php`, `404.php`, `500.php` — halaman error.

### `views/.htaccess`
Blokir akses HTTP langsung ke view.

---

## 8. database/ — Skema Database

### `database/database.sql`
Skema **aktif** aplikasi. Membuat database `lostnfound_db` lalu:

1. **Tabel `users`** — `id`, `username` (NIM/NIP), `nama`, `nim`, `email`, `phone`, `password_hash`, `role` ENUM(`member`,`admin`), `status` ENUM(`aktif`,`nonaktif`), timestamps. Ada akun admin awal `admin` / `admin123` (bcrypt).
2. **Tabel `laporan`** — `id`, `tipe` ENUM(`Hilang`,`Ditemukan`), `nama_barang`, `jenis_barang`, `tanggal`, `lokasi`, `penitipan`, `deskripsi`, `ciri_rahasia`, `foto`, `status` ENUM, **`pelapor_id` FK → `users.id`** (ON DELETE RESTRICT), timestamps, index.
3. **6 data contoh** laporan (foto memakai `assets/items/*`).

> ⚠️ Script ini **DROP lalu CREATE ulang** `laporan` dan `users` (fresh install) — data lama hilang.

### `database/.htaccess`
`Require all denied` — file skema (berisi hash admin) tidak bisa diakses via HTTP.

---

## 9. assets/ — Aset Statis

| Subfolder | Isi |
|---|---|
| `assets/css/` | `variables.css`, `base.css`, `components.css`, `navbar.css`, `main.css`, `home.css`, `laporan.css`, `detail_barang.css`, `laporan_pop_up.css`, `login.css`, `profile.css`, `adminpage.css` |
| `assets/js/` | `admin.js` (auto-submit filter), `laporan-catalog.js` (modal detail), `laporan-form.js` (tab + pratinjau foto), `detail-galeri.js` (ganti foto utama) |
| `assets/items/` | 6 gambar contoh (`dompet.jpg`, `kunci.jpg`, `ktm.jpg`, `tumbler.jpg`, `tas.jpg`, `charger.jpg`) |
| `assets/uploads/` | Folder foto hasil upload; `.htaccess` memastikan gambar boleh diakses tapi skrip (`php`, dll) dilarang dieksekusi |
| `assets/nowrite.jpg` | Placeholder / fallback foto |
| `assets/TI.jpg` | Gambar hero beranda |

> **Catatan:** JS di `assets/js/` sengaja ringan — validasi utama & rendering data dilakukan **server-side** (di controller/view), bukan di browser.

---

## 10. docs/ — Dokumentasi

Berisi `DOKUMENTASI_SISTEM.md` (dokumen ini) — referensi lengkap arsitektur, struktur folder, dan cara kerja aplikasi.

---

## 11. Alur Request MVC

1. Browser meminta `index.php?page=laporan&aksi=detail&id=3`.
2. `index.php` memuat `helpers.php` + `koneksi.php`, lalu autoload controller/model.
3. `refreshSessionUser()` memvalidasi sesi.
4. Route map mencocokkan `page=laporan` → `MemberLaporanController`, `aksi=detail` → method `detail`.
5. `MemberLaporanController::detail()` memanggil `(new Laporan())->find(3)` (Model → PDO → MySQL).
6. Data diolah (format tanggal, kode laporan, timeline, izin hapus).
7. `$this->view('member/laporan/detail', ...)` merender `header.php` + `detail.php` + `minimal-footer.php`.
8. HTML dikirim ke browser; aset statis dimuat dari `assets/`.

**Guard & keamanan:**
- `wajibLogin()` / `wajibAdmin()` dipanggil di awal method yang memerlukannya.
- Semua POST memakai `verifyCsrf()`.
- Aksi di luar route map → 404.

---

## 12. Skema Database

Database `lostnfound_db` berisi 2 tabel:

### `users`
| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT UNSIGNED AUTO_INCREMENT | Kunci utama |
| `username` | VARCHAR(50) | NIM/NIP (unik) |
| `nama` | VARCHAR(100) | Nama lengkap |
| `nim` | VARCHAR(30) | Nomor induk (nullable) |
| `email` | VARCHAR(100) | Email (unik) |
| `phone` | VARCHAR(30) | Nomor telepon (nullable) |
| `password_hash` | VARCHAR(255) | Hash bcrypt |
| `role` | ENUM('member','admin') | Peran, default `member` |
| `status` | ENUM('aktif','nonaktif') | Status akun, default `aktif` |
| `created_at`, `updated_at` | TIMESTAMP | Waktu dibuat/diubah |

### `laporan`
| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT UNSIGNED AUTO_INCREMENT | Kunci utama |
| `tipe` | ENUM('Hilang','Ditemukan') | Jenis laporan |
| `nama_barang` | VARCHAR(100) | Nama barang |
| `jenis_barang` | VARCHAR(50) | Kategori |
| `tanggal` | DATE | Tanggal kejadian |
| `lokasi` | VARCHAR(150) | Lokasi |
| `penitipan` | VARCHAR(100) | Tempat titip (temuan) |
| `deskripsi` | TEXT | Deskripsi fisik |
| `ciri_rahasia` | TEXT | Ciri verifikasi pemilik |
| `foto` | VARCHAR(255) | Path foto |
| `status` | ENUM('Hilang','Ditemukan','Diklaim','Dikembalikan') | Status alur |
| `pelapor_id` | INT UNSIGNED | FK → `users.id` |
| `created_at`, `updated_at` | TIMESTAMP | Waktu dibuat/diubah |

Akun admin awal: **`admin` / `admin123`**.

---

## 13. Cara Menjalankan

### Prasyarat
- **PHP** ≥ 8.0 (dengan ekstensi `pdo_mysql`).
- **MariaDB / MySQL** server.

### 1. Siapkan database
Import skema (sekali):

```bash
mysql -u root < database/database.sql
```

atau lewat phpMyAdmin: buat/buka server → tab **Import** → pilih `database/database.sql`.

> Skema membuat database `lostnfound_db`, tabel `users` & `laporan`, plus akun admin dan 6 data contoh.

### 2. (Opsional) Atur kredensial database
Salin `.env.example` menjadi `.env` lalu sesuaikan kredensial lokalmu:

```bash
cp .env.example .env
```

File `.env` otomatis dimuat oleh `config/koneksi.php`. Jika `.env` tidak ada, dipakai default berikut:

| Variabel | Default |
|---|---|
| `DB_HOST` | `localhost` |
| `DB_PORT` | `3306` |
| `DB_NAME` | `lostnfound_db` |
| `DB_USER` | `root` |
| `DB_PASS` | *(kosong)* |

> `.env` berisi kredensial lokal dan **tidak di-commit** ke Git (sudah di-`.gitignore`).

### 3. Jalankan server

**Opsi A — PHP built-in server (Linux / tanpa Apache):**

```bash
php -S localhost:8000 index.php
```

lalu buka `http://localhost:8000`. `index.php` berperan sebagai router + front controller, sekaligus memblokir akses dotfile (`.env`, `.git`, dll.) dan menyajikan aset statis dari `assets/`.

**Opsi B — Apache (Laragon / XAMPP / LAMP):**

Letakkan proyek di document root (mis. `/var/www/html/LostNFound` atau `htdocs/LostNFound`), pastikan `mod_rewrite` & `AllowOverride All` aktif (agar `.htaccess` berlaku), lalu buka:

```
http://localhost/LostNFound/index.php
```

### 4. Login
Gunakan akun admin default: **`admin` / `admin123`**.

---

## 14. Keamanan

- **Sesi** — `HttpOnly`, `SameSite=Lax`, strict mode, idle timeout 2 jam.
- **CSRF** — token per sesi (`csrfToken`/`verifyCsrf`) di semua POST.
- **XSS** — semua output di-escape via `esc()`.
- **SQL Injection** — semua query memakai prepared statement (PDO).
- **Upload** — validasi MIME (`getimagesize`) + batas ukuran (2 MB), nama file acak, folder upload menonaktifkan eksekusi skrip.
- **Otorisasi** — `wajibLogin()` / `wajibAdmin()` + `bolehHapus()` (pemilik/admin).
- **Header** — `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store`.
- **Error** — detail error ke log, bukan ke pengguna.
- **Login** — `password_hash`/`password_verify`, `session_regenerate_id` saat login.
- **Kredensial DB** — dibaca dari file `.env` (di-*ignore* Git) atau env var, tidak di-hardcode; akses dotfile `.env` diblokir (`.htaccess` untuk Apache, guard di `index.php` untuk `php -S`).
