<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>LostnFound</title>
  <link rel="icon" href="assets/nowrite.jpg" type="image/jpeg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/variables.css?v=20261214">
  <link rel="stylesheet" href="assets/css/base.css?v=20261214">
  <link rel="stylesheet" href="assets/css/navbar.css?v=20261214">
  <link rel="stylesheet" href="assets/css/components.css?v=20261214">
  <link rel="stylesheet" href="assets/css/style.css?v=20261214">
</head>
<body>

  <!-- Header Navigasi -->
  <header class="site-nav-wrapper">
    <nav class="container site-nav" aria-label="Navigasi Utama">
      <a class="brand-group" href="index.php">
        <img src="assets/nowrite.jpg" alt="LostnFound Logo" class="brand-logo">
        <span class="brand-title">LostnFound</span>
      </a>

      <ul class="nav-menu">
        <li><a class="nav-link active" href="index.php">Beranda</a></li>
        <li><a class="nav-link" href="views/laporan/index.php">Daftar Barang</a></li>
        <li><a class="nav-link" href="views/laporan/form.php">Lapor</a></li>
        <li><a class="nav-link" href="#cara-kerja">Tentang</a></li>
      </ul>
      <div class="nav-actions">
        <a class="btn-nav-action" href="views/auth/login.php">Masuk</a>
      </div>
    </nav>
  </header>

  <main>
    
    <!-- Hero Section -->
    <section class="hero">
      <div class="container hero__grid">
        <div class="hero__content">
          <h1>Barang hilang di kampus? Cari dan temukan di sini.</h1>
          <p>Semua laporan barang hilang dan temuan dari seluruh gedung kampus terkumpul di satu tempat. Temukan barangmu atau laporkan barang temuan dengan mudah.</p>
          
          <!-- Search Box -->
          <div class="hero__search">
            <form role="search" action="views/laporan/index.php" method="get">
              <div class="search-fields">
                <div class="search-field search-field--query">
                  <label for="hero-q">Cari Barang</label>
                  <input type="search" id="hero-q" name="q" placeholder="Contoh: dompet, kunci motor, KTM...">
                </div>
                <div class="search-field">
                  <label for="jenis">Jenis Barang</label>
                  <select id="jenis" name="jenis">
                    <option value="">Semua jenis</option>
                    <option value="Aksesoris">Aksesoris</option>
                    <option value="Kendaraan">Kendaraan</option>
                    <option value="Dokumen">Dokumen</option>
                    <option value="Elektronik">Elektronik</option>
                    <option value="Tas">Tas</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div class="search-field">
                  <label for="lokasi">Lokasi</label>
                  <select id="lokasi" name="lokasi">
                    <option value="">Semua lokasi</option>
                    <option value="Kantin Utama">Kantin Utama</option>
                    <option value="Gedung B">Gedung B</option>
                    <option value="Perpustakaan">Perpustakaan</option>
                    <option value="Lab Komputer">Lab Komputer</option>
                    <option value="Aula">Aula</option>
                    <option value="Parkiran Timur">Parkiran Timur</option>
                  </select>
                </div>
                <button class="btn search-submit-btn" type="submit">Cari</button>
              </div>
            </form>
          </div>

          <!-- CTA Actions -->
          <div class="hero__actions">
            <a href="views/laporan/form.php?tipe=hilang" class="btn">Saya kehilangan</a>
            <a href="views/laporan/form.php?tipe=ditemukan" class="btn btn--ghost">Saya menemukan</a>
          </div>
        </div>

        <!-- Illustration Placeholder -->
        <div class="hero__illustration" style="padding: 0; border: none; overflow: hidden; border-radius: 12px;">
        <img src="assets/TI.jpg" alt="Rektorat Universitas Udayana" style="width: 100%; height: 100%; object-fit: cover; display: block;">
        </div>
      </div>
    </section>

    <!-- Cara Kerja -->
    <section class="how-it-works" id="cara-kerja">
      <div class="container">
        <h2 class="section-title">Cara Kerja</h2>
        <p class="how-it-works__subtitle">Empat langkah dari laporan sampai barang kembali.</p>
        <ol class="steps">
          <li class="steps__item">
            <h3>Lapor</h3>
            <p>Buat laporan barang hilang atau barang yang kamu temukan, tambahkan foto dan lokasi.</p>
          </li>
          <li class="steps__item">
            <h3>Cari</h3>
            <p>Telusuri daftar barang dengan filter jenis, lokasi, dan tanggal untuk menemukan barangmu.</p>
          </li>
          <li class="steps__item">
            <h3>Klaim dan verifikasi</h3>
            <p>Jawab pertanyaan tentang ciri barang yang tidak terlihat di foto untuk membuktikan kepemilikan.</p>
          </li>
          <li class="steps__item">
            <h3>Serah terima</h3>
            <p>Hubungi penemu melalui chat, sepakati tempat pengambilan, dan barang kembali ke pemiliknya.</p>
          </li>
        </ol>
      </div>
    </section>

    <!-- Laporan Terbaru -->
    <section class="latest-reports">
      <div class="container">
        <div class="latest-reports__header">
          <div class="latest-reports__title-wrapper">
            <h2 class="section-title">Laporan Terbaru</h2>
            <p>Barang yang baru dilaporkan minggu ini</p>
          </div>
          <a href="views/laporan/index.php" class="btn btn--secondary">Lihat semua</a>
        </div>

        <div class="grid" id="latest-reports-grid" aria-live="polite">
          <!-- Skeleton Loading Cards (diganti dinamis oleh index.js) -->
          <article class="item-card" aria-hidden="true">
            <div class="item-card__image skeleton-shimmer"></div>
            <div class="item-card__body">
              <span class="skeleton-shimmer skeleton-line--badge"></span>
              <div class="skeleton-shimmer skeleton-line skeleton-line--title"></div>
              <div class="skeleton-shimmer skeleton-line skeleton-line--meta"></div>
            </div>
          </article>
          <article class="item-card" aria-hidden="true">
            <div class="item-card__image skeleton-shimmer"></div>
            <div class="item-card__body">
              <span class="skeleton-shimmer skeleton-line--badge"></span>
              <div class="skeleton-shimmer skeleton-line skeleton-line--title"></div>
              <div class="skeleton-shimmer skeleton-line skeleton-line--meta"></div>
            </div>
          </article>
          <article class="item-card" aria-hidden="true">
            <div class="item-card__image skeleton-shimmer"></div>
            <div class="item-card__body">
              <span class="skeleton-shimmer skeleton-line--badge"></span>
              <div class="skeleton-shimmer skeleton-line skeleton-line--title"></div>
              <div class="skeleton-shimmer skeleton-line skeleton-line--meta"></div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section class="faq">
      <div class="container">
        <h2 class="section-title">Pertanyaan Umum</h2>
        <p class="faq__subtitle">Soal verifikasi dan privasi.</p>
        <div class="faq__list">
          
          <details class="faq__item">
            <summary>Bagaimana saya membuktikan barang itu milik saya?</summary>
            <div class="faq__answer">
              <p>Saat mengklaim barang, kamu akan diminta menjawab pertanyaan tentang ciri-ciri barang yang tidak ditampilkan di foto, seperti isi dompet, warna pelapis dalam tas, atau detail lain yang hanya pemilik asli yang tahu. Sistem akan mencocokkan jawabanmu dengan ciri rahasia yang diisi oleh penemu atau pelapor.</p>
            </div>
          </details>

          <details class="faq__item">
            <summary>Apakah nomor HP saya ditampilkan?</summary>
            <div class="faq__answer">
              <p>Tidak. Nomor HP dan data pribadi kamu tidak ditampilkan secara terbuka. Komunikasi antara pemilik dan penemu dilakukan melalui fitur chat internal yang menjaga privasi kedua belah pihak. Kontak langsung hanya dibagikan jika kedua pihak menyetujuinya.</p>
            </div>
          </details>

          <details class="faq__item">
            <summary>Berapa lama laporan aktif?</summary>
            <div class="faq__answer">
              <p>Laporan akan tetap aktif dan dapat dicari selama 90 hari sejak tanggal pelaporan. Jika barang sudah ditemukan atau dikembalikan sebelum batas waktu, status laporan akan diubah menjadi "Dikembalikan" dan tidak lagi muncul di pencarian aktif. Kamu juga bisa menutup laporan sendiri kapan saja.</p>
            </div>
          </details>

        </div>
      </div>
    </section>

  </main>

  <!-- Footer -->
  <footer class="site-footer" id="kontak">
    <div class="container footer-grid">
      <div>
        <h3>LostnFound</h3>
        <p>Layanan barang hilang dan temuan untuk civitas kampus. Memudahkan proses pengembalian barang dengan sistem verifikasi kepemilikan.</p>
      </div>
      <div>
        <h3>Jelajahi</h3>
        <p>
          <a href="views/laporan/index.php">Daftar Barang</a><br>
          <a href="views/laporan/form.php">Lapor</a>
        </p>
      </div>
      <div>
        <h3>Bantuan</h3>
        <p>
          <a href="#cara-kerja">Tentang</a><br>
          <a href="#kontak">Kontak</a>
        </p>
      </div>
    </div>
  </footer>

  <script src="assets/js/utils.js"></script>
  <script src="assets/js/api.js"></script>
  <script src="assets/js/auth.js"></script>
  <script src="assets/js/index.js"></script>
</body>
</html>
