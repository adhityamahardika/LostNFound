<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ajukan Klaim Barang - LostnFound</title>
  <link rel="icon" href="../../assets/nowrite.jpg" type="image/jpeg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../../assets/css/variables.css?v=20261214">
  <link rel="stylesheet" href="../../assets/css/base.css?v=20261214">
  <link rel="stylesheet" href="../../assets/css/components.css?v=20261214">
  <link rel="stylesheet" href="../../assets/css/navbar.css?v=20261214">
  <link rel="stylesheet" href="../../assets/css/status.css?v=20261214">
  <link rel="stylesheet" href="../../assets/css/klaim.css?v=20261214">
</head>
<body>

  <!-- Header Navigasi -->
  <header class="site-nav-wrapper">
    <nav class="container site-nav" aria-label="Navigasi Utama">
      <a class="brand-group" href="../../index.php">
        <img src="../../assets/nowrite.jpg" alt="LostnFound Logo" class="brand-logo">
        <span class="brand-title">LostnFound</span>
      </a>
      <ul class="nav-menu">
        <li><a class="nav-link" href="../../index.php">Beranda</a></li>
        <li><a class="nav-link" href="../laporan/index.php">Daftar Barang</a></li>
        <li><a class="nav-link" href="../laporan/form.php">Lapor</a></li>
        <li><a class="nav-link" href="../../index.php#cara-kerja">Tentang</a></li>
      </ul>
      <div class="nav-actions">
        <a class="btn-nav-action" href="../auth/login.php">Masuk</a>
      </div>
    </nav>
  </header>

  <main>
    <section class="klaim-page">
      <div class="container">
        <!-- Judul Halaman -->
        <header class="klaim-header">
          <h1 id="klaim-page-title">Ajukan Klaim Barang</h1>
          <p class="klaim-subtitle" id="klaim-page-subtitle">Isi formulir di bawah untuk mengajukan klaim kepemilikan barang ini.</p>
        </header>

        <!-- Kartu Ringkasan Barang -->
        <article class="item-summary">
          <div class="item-summary__image lnf-skeleton" id="klaim-img-container" style="overflow: hidden; position: relative;"></div>
          <div class="item-summary__content">
            <div class="item-summary__badges">
              <span class="status-badge lnf-skeleton" id="klaim-item-status" style="min-width:80px;display:inline-block;">&nbsp;</span>
            </div>
            <h2 class="item-summary__title lnf-skeleton" id="klaim-item-title" style="min-height:24px;width:65%;border-radius:6px;">&nbsp;</h2>
            <dl class="item-summary__meta">
              <div class="meta-row">
                <dt>Kategori</dt>
                <dd id="klaim-item-kategori" class="lnf-skeleton lnf-skel-line" style="width:110px;">&nbsp;</dd>
              </div>
              <div class="meta-row">
                <dt id="meta-label-lokasi">Lokasi Ditemukan</dt>
                <dd id="klaim-item-lokasi" class="lnf-skeleton lnf-skel-line" style="width:130px;">&nbsp;</dd>
              </div>
              <div class="meta-row">
                <dt id="meta-label-tanggal">Tanggal Ditemukan</dt>
                <dd id="klaim-item-tanggal" class="lnf-skeleton lnf-skel-line" style="width:140px;">&nbsp;</dd>
              </div>
              <div class="meta-row">
                <dt>Kode Laporan</dt>
                <dd id="klaim-item-kode" class="lnf-skeleton lnf-skel-line" style="width:120px;">&nbsp;</dd>
              </div>
            </dl>
          </div>
        </article>

        <!-- Form Klaim / Konfirmasi Penemuan -->
        <section class="klaim-form-section">
          <h2 id="form-section-title">Verifikasi Kepemilikan</h2>
          <p class="form-intro" id="form-section-intro">Sebutkan ciri spesifik atau rahasia dari barang ini yang tidak terlihat pada foto laporan untuk membuktikan kepemilikan Anda.</p>

          <form class="klaim-form" id="form-klaim" action="#" method="post" enctype="multipart/form-data">
            <!-- Petunjuk Verifikasi -->
            <div class="form-group" id="group-petunjuk">
              <label class="form-label" for="verification-question">Petunjuk Verifikasi Barang</label>
              <div class="verification-question-box">
                <p id="verification-question">Sebutkan detail isi, merk, goresan, atau ciri khusus pada barang ini.</p>
              </div>
            </div>

            <!-- Ciri Rahasia / Lokasi Penemuan (Wajib) -->
            <div class="form-group">
              <label class="form-label" id="label-ciri-rahasia" for="ciri-rahasia">Ciri Rahasia Barang <span class="required" aria-hidden="true">*</span></label>
              <textarea id="ciri-rahasia" name="ciri_rahasia" class="form-control" rows="3" required placeholder="Contoh: Di bagian dalam ada stiker kucing, terdapat goresan kecil di pojok kanan..."></textarea>
              <p class="form-hint" id="hint-ciri-rahasia">Jelaskan ciri rahasia yang hanya diketahui oleh pemilik asli barang.</p>
            </div>

            <!-- Upload Bukti (Opsional) -->
            <div class="form-group">
              <label class="form-label" id="label-bukti" for="bukti">Bukti Kepemilikan (Opsional)</label>
              <input type="file" id="bukti" name="bukti" class="form-control" accept="image/*">
              <p class="form-hint" id="hint-bukti">Unggah foto struk pembelian, foto lama barang, atau dokumen lain yang membuktikan kepemilikan. Maksimal 5 MB.</p>
            </div>

            <!-- Catatan Tambahan (Opsional) -->
            <div class="form-group">
              <label class="form-label" for="catatan">Catatan Tambahan (Opsional)</label>
              <textarea id="catatan" name="catatan" class="form-control" rows="3" placeholder="Tambahkan informasi tambahan atau waktu rencana pengambilan..."></textarea>
            </div>

            <!-- Checkbox Persetujuan (Wajib) -->
            <div class="form-group form-group--checkbox">
              <label class="checkbox-label">
                <input type="checkbox" name="persetujuan" id="persetujuan" required>
                <span class="checkbox-text" id="checkbox-text">Saya menyatakan barang ini benar milik saya dan informasi yang saya berikan adalah benar.</span>
              </label>
            </div>

            <!-- Tombol Aksi -->
            <div class="form-actions">
              <button type="submit" class="btn btn--primary" id="btn-submit-klaim">Ajukan Klaim & Hubungi Penemu</button>
              <a href="../laporan/index.php" class="btn btn--ghost" id="btn-batal-klaim">Batal</a>
            </div>
          </form>
        </section>

        <!-- Kotak Info -->
        <aside class="info-box">
          <p id="klaim-info-box"><strong>Info:</strong> Setelah mengajukan klaim, Anda akan langsung diarahkan ke ruang Chat dengan penemu/admin untuk proses serah terima.</p>
        </aside>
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
          <a href="../laporan/index.php">Daftar Barang</a><br>
          <a href="../laporan/form.php">Lapor</a>
        </p>
      </div>
      <div>
        <h3>Bantuan</h3>
        <p>
          <a href="../../index.php#cara-kerja">Tentang</a><br>
          <a href="#kontak">Kontak</a>
        </p>
      </div>
    </div>
  </footer>

  <script src="../../assets/js/utils.js"></script>
  <script src="../../assets/js/api.js"></script>
  <script src="../../assets/js/auth.js"></script>
  <script src="../../assets/js/klaim.js"></script>
</body>
</html>