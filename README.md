# LostNFound — Sistem Informasi Pelaporan Barang Hilang & Temuan Kampus

**LostNFound** adalah aplikasi web berbasis **PHP Native** dengan pola arsitektur **Model–View–Controller (MVC)** yang dirancang untuk memfasilitasi pelaporan, pencarian, dan verifikasi klaim barang hilang maupun barang temuan di lingkungan kampus. Sistem ini memisahkan lapisan pengelolaan data (*Model*), antarmuka pengguna (*View*), dan alur kendali permintaan (*Controller*) secara terstruktur tanpa bergantung pada *framework* pihak ketiga.

---

## Daftar Isi

- [Deskripsi & Fitur Utama](#deskripsi--fitur-utama)
- [Arsitektur & Struktur Direktori](#arsitektur--struktur-direktori)
- [Prasyarat Sistem](#prasyarat-sistem)
- [Panduan Instalasi & Menjalankan Aplikasi](#panduan-instalasi--menjalankan-aplikasi)
  - [Opsi A: Pengguna Linux (Linux Mint / Ubuntu / Debian)](#opsi-a-pengguna-linux-linux-mint--ubuntu--debian)
  - [Opsi B: Pengguna Windows (XAMPP / Laragon)](#opsi-b-pengguna-windows-xampp--laragon)
- [Akun Pengujian Default](#akun-pengujian-default)
- [Troubleshooting Umum](#troubleshooting-umum)

---

## Deskripsi & Fitur Utama

Aplikasi ini dibangun untuk menggantikan proses pengumuman barang hilang konvensional menjadi terpusat dan terverifikasi:

* **Arsitektur MVC Murni (PHP Native):** Seluruh *request* diarahkan melalui satu *front controller* (`index.php`), diproses oleh *Controller*, berinteraksi dengan *database* melalui *Model* berbasis **PDO (Prepared Statements)**, dan dirender menggunakan *View* yang terproteksi dari XSS.
* **Pelaporan Barang Hilang & Temuan:** Pengguna (Civitas Kampus) dapat membuat, memperbarui, dan memantau laporan barang lengkap dengan unggahan foto serta detail lokasi.
* **Verifikasi Ciri Rahasia:** Mekanisme validasi klaim kepemilikan sebelum barang diserahkan untuk mencegah klaim tidak sah.
* **Dashboard Administrasi & Moderasi:** Admin dapat memantau statistik laporan, memverifikasi atau mengelola status barang, serta mengelola data pengguna.
* **Keamanan Dasar Web:** Dilengkapi proteksi CSRF token, enkripsi *password* (`password_hash`), pembatasan direktori melalui `.htaccess`, validasi tipe file unggahan, serta pemisahan kredensial menggunakan `.env`.

---

## Arsitektur & Struktur Direktori

```text
LostNFound/
├── index.php                     # Front Controller & Router utama aplikasi
├── .env.example                  # Template konfigurasi kredensial database
├── .htaccess                     # Konfigurasi keamanan & routing Apache
├── README.md                     # Dokumentasi panduan proyek
│
├── config/
│   ├── koneksi.php               # Koneksi database PDO Singleton & auto-loader .env
│   └── helpers.php               # Fungsi pembantu (CSRF, session, flash message, upload)
│
├── controllers/                  # Pengatur alur request (Model <-> View)
│   ├── Controller.php            # Base Controller
│   ├── HomeController.php        # Halaman beranda & informasi umum
│   ├── AuthController.php        # Autentikasi login, registrasi, & logout
│   ├── ErrorController.php       # Penanganan halaman error (403, 404, 500)
│   ├── member/                   # Controller fitur pengguna/mahasiswa
│   └── admin/                    # Controller fitur administrator
│
├── models/                       # Pengelola query SQL & aturan data
│   ├── Model.php                 # Base Model
│   ├── User.php                  # Manajemen data pengguna
│   ├── Laporan.php               # Operasi umum data laporan
│   ├── LaporanHilang.php         # Logika spesifik laporan barang hilang
│   └── LaporanTemuan.php         # Logika spesifik laporan barang temuan
│
├── views/                        # Antarmuka pengguna (HTML + PHP templating)
│   ├── layouts/                  # Template kerangka utama (header & footer)
│   ├── home/                     # Tampilan halaman beranda
│   ├── auth/                     # Tampilan halaman login & daftar akun
│   ├── member/                   # Tampilan katalog, detail, & form laporan
│   └── admin/                    # Tampilan dashboard admin
│
├── database/
│   └── database.sql              # Skema database, tabel, dan data awal (seeder)
│
├── assets/
│   ├── css/                      # Stylesheet antarmuka
│   ├── js/                       # Script interaksi sisi klien
│   ├── items/                    # Aset gambar bawaan
│   └── uploads/                  # Direktori penyimpanan foto unggahan pengguna
│
└── docs/
    └── DOKUMENTASI_SISTEM.md     # Dokumentasi teknis arsitektur sistem
```

---

## Prasyarat Sistem

Pastikan perangkat sudah terpasang komponen berikut sebelum menjalankan aplikasi:

* **PHP** versi **8.0 atau lebih baru** dengan ekstensi `pdo_mysql`, `mbstring`, dan `fileinfo` aktif.
* **MariaDB** versi **10.4+** atau **MySQL** versi **8.0+**.
* **Web Server:** PHP Built-in Server (untuk pengembangan cepat) atau **Apache** (dengan `mod_rewrite` aktif).
* **Git** untuk melakukan *clone* repositori.

---

## Panduan Instalasi & Menjalankan Aplikasi

Langkah pertama untuk semua sistem operasi adalah meng-*clone* repositori ini dan masuk ke direktori proyek:

```bash
git clone <URL_REPOSITORI_GITHUB_ANDA>
cd LostNFound
```

Selanjutnya, ikuti panduan sesuai sistem operasi masing-masing di bawah ini.

---

### Opsi A: Pengguna Linux (Linux Mint / Ubuntu / Debian)

#### 1. Instalasi Paket yang Dibutuhkan
Buka terminal dan pastikan PHP, ekstensi MySQL, serta MariaDB sudah terpasang:

```bash
sudo apt update
sudo apt install -y php php-cli php-mysql php-mbstring mariadb-server
```

Pastikan layanan MariaDB dalam kondisi berjalan:

```bash
sudo systemctl start mariadb
```

#### 2. Membuat User Database
MariaDB di Linux secara bawaan menggunakan autentikasi `unix_socket` untuk `root`. Buat user khusus (misalnya `dev` dengan password `123456`) agar aplikasi PHP dan DBeaver dapat terhubung tanpa kendala:

```bash
sudo mariadb -e "CREATE USER IF NOT EXISTS 'dev'@'localhost' IDENTIFIED BY '123456';"
sudo mariadb -e "GRANT ALL PRIVILEGES ON *.* TO 'dev'@'localhost' WITH GRANT OPTION;"
sudo mariadb -e "FLUSH PRIVILEGES;"
```

#### 3. Konfigurasi File `.env`
Salin template `.env.example` menjadi `.env` di folder root proyek:

```bash
cp .env.example .env
```

Buka file `.env` (menggunakan `nano .env` atau editor teks) dan pastikan isinya sesuai dengan kredensial di atas:

```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=lostnfound_db
DB_USER=dev
DB_PASS=123456
```

#### 4. Import Skema Database
Jalankan perintah berikut dari dalam folder root `LostNFound/` untuk membuat database `lostnfound_db`, struktur tabel, dan data contoh:

```bash
mariadb -u dev -p123456 < database/database.sql
```

*(Opsional)* Pastikan folder unggahan memiliki izin tulis:

```bash
chmod -R 775 assets/uploads
```

#### 5. Menjalankan Aplikasi
Jalankan server lokal PHP menggunakan argumen router `index.php` agar keamanan akses file `.env` tetap aktif:

```bash
php -S localhost:8000 index.php
```

Buka browser dan akses alamat: **`http://localhost:8000`**

---

### Opsi B: Pengguna Windows (XAMPP / Laragon)

#### 1. Nyalakan Layanan Web & Database
* Buka **XAMPP Control Panel** (atau **Laragon**).
* Klik **Start** pada modul **MySQL** (dan **Apache** jika ingin menjalankan lewat `htdocs`/`www`).

#### 2. Konfigurasi File `.env`
* Buka folder `LostNFound` di File Explorer atau VS Code.
* Salin file `.env.example` dan ubah namanya menjadi **`.env`**.
* Sesuaikan isinya dengan konfigurasi bawaan XAMPP/Laragon (biasanya user `root` tanpa *password*):

```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=lostnfound_db
DB_USER=root
DB_PASS=
```

#### 3. Import Skema Database
Pilih salah satu cara berikut untuk mengimpor `database/database.sql`:

* **Cara 1 (Via phpMyAdmin / DBeaver):**
  1. Buka `http://localhost/phpmyadmin` di browser.
  2. Klik tab **Import** -> **Choose File** -> pilih file `LostNFound/database/database.sql`.
  3. Klik tombol **Go / Import** di bagian bawah dan tunggu hingga proses selesai.
* **Cara 2 (Via Terminal / CMD / Git Bash di folder proyek):**
  ```bash
  mysql -u root < database/database.sql
  ```

#### 4. Menjalankan Aplikasi
* **Via PHP Built-in Server (Direkomendasikan agar konsisten dengan Linux):**
  Buka terminal/CMD di dalam folder `LostNFound`, lalu jalankan:
  ```bash
  php -S localhost:8000 index.php
  ```
  Kemudian buka browser di **`http://localhost:8000`**.
* **Via Apache (XAMPP):**
  Letakkan folder `LostNFound` di dalam `C:\xampp\htdocs\LostNFound`, lalu akses **`http://localhost/LostNFound`**.

---

## Akun Pengujian Default

Setelah mengimpor `database/database.sql`, gunakan akun berikut untuk menguji fitur sistem:

| Peran (Role) | Username / NIM | Password | Keterangan |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `admin123` | Akses penuh ke dashboard moderasi & manajemen user |

---

## Troubleshooting Umum

* **Muncul pesan *"Layanan database belum siap. Import database/database.sql terlebih dahulu."* saat login:**
  * Pastikan file `.env` sudah dibuat (bukan hanya `.env.example`) dan kredensial `DB_USER` serta `DB_PASS` sudah benar.
  * Pastikan `database/database.sql` sudah diimpor sehingga database `lostnfound_db` dan tabel `users` tersedia.
  * Khusus pengguna Linux, pastikan paket `php-mysql` sudah terpasang (`php -m | grep pdo_mysql`).
* **Error `Access denied for user 'root'@'localhost'` di Linux:**
  * Jangan gunakan user `root` untuk koneksi aplikasi PHP di Linux Mint/Ubuntu. Gunakan user `dev` sesuai panduan pada [Langkah 2 Opsi A](#2-membuat-user-database).
* **Gambar hasil unggahan tidak muncul atau gagal upload:**
  * Pastikan folder `assets/uploads/` ada di dalam root proyek dan memiliki hak akses tulis (*write permission*).