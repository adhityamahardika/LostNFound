# Panduan Refactor Struktur MVC — LostNFound

Dokumen ini adalah patokan **WAJIB** saat merapikan struktur proyek **LostNFound** ke pola arsitektur **PHP Native MVC**.

## 1. Aturan Utama (Strict Rules)
- **HANYA ubah struktur folder/file**, BUKAN isi logika kode atau desain UI.
- **DILARANG** mengubah query SQL, skema database, validasi bisnis, session, atau fitur yang sudah berjalan normal (Auth/OTP SMTP, login email/username, register strict email kampus, profil user, daftar barang, modal detail pelapor, chat).
- **DIPERBOLEHKAN** mengubah ekstensi file tampilan dari `.html` menjadi `.php` (masuk ke `views/`) selama **output HTML, class CSS, dan perilakunya tetap sama persis**.
- **DIPERBOLEHKAN** menyesuaikan path `require`, `require_once`, `include`, `action` form, atau link aset (`href`/`src`) akibat pemindahan file agar tidak ada error *file not found*.
- Jangan menghapus file lama sebelum memastikan file baru sudah berada di tempatnya dan terhubung dengan benar.

## 2. Target Struktur Folder MVC

```text
LostNFound/
├── index.php                  # Entry point & routing utama
├── .env                       # Konfigurasi DB & SMTP (jangan diubah/dihapus)
├── .env.example
├── .gitignore
├── config/                    # Koneksi DB, helper, mailer SMTP
├── controllers/               # Pengatur alur request, validasi, panggil Model & View
├── models/                    # Seluruh query database (PDO prepared statements)
├── views/                     # File tampilan HTML/PHP (.html -> .php)
│   ├── layouts/               # Header, navbar, footer (jika dipisah)
│   ├── auth/                  # Login, register, lupa password / OTP
│   ├── profile/               # Profil user & admin
│   ├── laporan/               # Form lapor & daftar barang
│   └── chat/                  # Halaman ruang chat
├── public/                    # Aset statis yang diakses browser (atau assets/ sesuai struktur awal)
│   ├── css/                   # File .css terpisah
│   ├── js/                    # File .js terpisah
│   └── img/ / uploads/        # Gambar & foto laporan barang
├── database/
│   └── database.sql           # Skema & seed database (jangan diubah)
└── storage/                   # Log aplikasi (misal mail_otp.log)

## Sumber Kebenaran (Source of Truth)
- Seluruh tampilan terbaru (HTML, CSS, JS, gambar) dan logika fitur terbaru berada di dalam folder **`Frontend/`** dan **`Backend/`**.
- **DILARANG** memindahkan `Frontend/` dan `Backend/` ke folder `legacy/` atau mengabaikannya.
- Jika terdapat file dengan nama atau fungsi serupa di `views/`, `controllers/`, atau `models/` yang masih berisi versi lama/minim progres, **ganti dengan isi dari `Frontend/` dan `Backend/`** (bukan sebaliknya).
- Folder `assets/` tetap dipakai untuk menampung file CSS, JS, dan gambar yang dipindah dari `Frontend/`.