<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Dashboard Admin – LostnFound</title>
  <link rel="icon" href="../../assets/nowrite.jpg" type="image/jpeg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">

  <!-- Core CSS (variables, base, components, dll lewat main.css) -->
  <link rel="stylesheet" href="../../assets/css/main.css">
  <!-- Navbar CSS (aman kalau main.css sudah meng-import, tidak bentrok) -->
  <link rel="stylesheet" href="../../assets/css/navbar.css">
  <!-- Komponen profil yang dipakai ulang: stat-card, tab, header card -->
  <link rel="stylesheet" href="../../assets/css/profile.css">
  <!-- Style khusus admin -->
  <link rel="stylesheet" href="../../assets/css/adminpage.css">
</head>
<body>

  <!-- Header Navigasi (sama dengan halaman lain; tombol kanan dirender auth.js) -->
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
      <div class="nav-actions"></div>
    </nav>
  </header>

  <main class="profile-page">
    <div class="container">

      <!-- 1. Identitas Admin -->
      <section class="profile-header-card" aria-label="Identitas Admin">
        <div class="profile-identity-row">
          <div class="profile-user-info">
            <div class="profile-avatar-wrap">
              <div class="profile-avatar" id="admin-avatar" aria-hidden="true">--</div>
              <span class="avatar-online-status" title="Akun Aktif"></span>
            </div>
            <div class="user-meta-details">
              <h1 id="admin-name-heading">
                Memuat profil...
                <span class="badge badge-role">Administrator</span>
              </h1>
              <p class="user-academic-line">
                Pengelola sistem laporan barang hilang &amp; temuan · Unit Layanan Kampus
              </p>
              <div class="user-contacts-line">
                <span class="contact-pill" id="admin-email-pill">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                    <polyline points="22,6 12,13 2,6"></polyline>
                  </svg>
                  -
                </span>
              </div>
            </div>
          </div>
          <div class="profile-header-actions">
            <a href="../laporan/index.php" class="btn btn-outline">Lihat Daftar Barang</a>
          </div>
        </div>
      </section>

      <!-- 2. Statistik Sistem -->
      <section class="profile-stats-grid" aria-label="Statistik Sistem">
        <div class="stat-card">
          <div class="stat-icon klaim" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
          </div>
          <div class="stat-info"><span class="stat-value" id="stat-total">0</span><span class="stat-label">Total Laporan</span></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon hilang" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
          </div>
          <div class="stat-info"><span class="stat-value" id="stat-pending">0</span><span class="stat-label">Barang Hilang</span></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon ditemukan" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg>
          </div>
          <div class="stat-info"><span class="stat-value" id="stat-approved">0</span><span class="stat-label">Temuan / Dalam Klaim</span></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon kembali" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
          </div>
          <div class="stat-info"><span class="stat-value" id="stat-kembali">0</span><span class="stat-label">Berhasil Dikembalikan</span></div>
        </div>
      </section>

      <!-- 3. Tab Admin (Murni CSS) -->
      <input type="radio" name="admin-tabs" id="tab-a-laporan" class="profile-tab-input" checked>
      <input type="radio" name="admin-tabs" id="tab-a-report" class="profile-tab-input">
      <input type="radio" name="admin-tabs" id="tab-a-user" class="profile-tab-input">

      <nav class="profile-nav-tabs" role="tablist" aria-label="Menu Admin">
        <label for="tab-a-laporan" class="tab-btn-label" role="tab">Daftar Laporan <span class="tab-count-badge" id="tab-count-laporan">0</span></label>
        <label for="tab-a-report" class="tab-btn-label" role="tab">Report <span class="tab-count-badge is-red" id="tab-count-report">0</span></label>
        <label for="tab-a-user" class="tab-btn-label" role="tab">Pengguna</label>
      </nav>

      <!-- TAB 1: MODERASI LAPORAN -->
      <section class="profile-tab-pane" id="pane-a-laporan" aria-label="Moderasi Laporan">
        <div class="admin-toolbar">
          <input type="search" id="admin-search" class="form-control" placeholder="Cari nama barang atau pelapor...">
          <select id="admin-filter" class="form-control" aria-label="Filter status">
            <option value="all">Semua Status</option>
            <option value="Hilang">Hilang</option>
            <option value="Ditemukan">Ditemukan</option>
            <option value="Diklaim">Diklaim</option>
            <option value="Dikembalikan">Dikembalikan</option>
          </select>
        </div>

        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr><th>Barang</th><th>Tipe</th><th>Pelapor</th><th>Tanggal</th><th>Status</th><th class="col-actions">Aksi</th></tr>
            </thead>
            <tbody id="admin-tbody">
              <tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:1.5rem;">Memuat daftar laporan...</td></tr>
            </tbody>
          </table>
        </div>
        <p class="admin-empty" id="admin-empty" hidden>Tidak ada laporan yang cocok.</p>
      </section>

      <!-- TAB 2: REPORT -->
      <section class="profile-tab-pane" id="pane-a-report" aria-label="Report Laporan">
        <div class="report-summary" id="report-summary" hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line></svg>
          <span><strong id="report-count-text">0</strong> laporan di-report pengguna dan menunggu tinjauan admin.</span>
        </div>
        <div class="items-list-wrapper" id="report-list"></div>
        <p class="admin-empty" id="report-empty">Belum ada aduan laporan dari pengguna.</p>
      </section>

      <!-- TAB 3: PENGGUNA -->
      <section class="profile-tab-pane" id="pane-a-user" aria-label="Daftar Pengguna">
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead><tr><th>Nama</th><th>Email Kampus</th><th>Peran</th><th>Verifikasi</th></tr></thead>
            <tbody id="admin-users-tbody">
              <tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:1.5rem;">Memuat daftar pengguna...</td></tr>
            </tbody>
          </table>
        </div>
      </section>

    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-bottom">
      <p>© 2026 Temu Kembali Kampus. Seluruh hak cipta dilindungi.</p>
      <p>Panel Administrasi Lost &amp; Found Civitas Kampus.</p>
    </div>
  </footer>

  <script src="../../assets/js/utils.js"></script>
  <script src="../../assets/js/api.js"></script>
  <script src="../../assets/js/auth.js"></script>
  <script src="../../assets/js/adminpage.js"></script>
</body>
</html>