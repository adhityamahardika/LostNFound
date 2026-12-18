<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Profil Saya – LostnFound</title>
  <link rel="icon" href="../../assets/nowrite.jpg" type="image/jpeg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../../assets/css/main.css?v=20261214">
  <link rel="stylesheet" href="../../assets/css/navbar.css?v=20261214">
  <link rel="stylesheet" href="../../assets/css/profile.css?v=20261214">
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
        <a class="btn-nav-action btn-nav-outline" href="#" onclick="logout(); return false;">Keluar</a>
      </div>
    </nav>
  </header>

  <!-- Konten Utama Profil -->
  <main class="profile-page">
    <div class="container">

      <!-- 1. Header Identitas Pengguna -->
      <section class="profile-header-card" aria-label="Identitas Pengguna">
        <div class="profile-identity-row">
          <div class="profile-user-info">
            <div class="profile-avatar-wrap">
              <div class="profile-avatar" aria-hidden="true">--</div>
              <span class="avatar-online-status" title="Akun Aktif"></span>
            </div>
            <div class="user-meta-details">
              <h1>Memuat profil...</h1>
              <p class="user-academic-line">-</p>
              <div class="user-contacts-line">
                <span class="contact-pill">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                    <polyline points="22,6 12,13 2,6"></polyline>
                  </svg>
                  -
                </span>
                <span class="contact-pill">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="5" y="2" width="14" height="20" rx="2"></rect>
                    <line x1="12" y1="18" x2="12.01" y2="18"></line>
                  </svg>
                  -
                </span>
              </div>
            </div>
          </div>

          <div class="profile-header-actions">
            <a href="../laporan/form.php" class="btn btn-primary">
              + Lapor Barang Baru
            </a>
          </div>
        </div>
      </section>

      <!-- 2. Ringkasan Statistik Aktivitas -->
      <section class="profile-stats-grid" aria-label="Statistik Aktivitas">
        <div class="stat-card">
          <div class="stat-icon hilang" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
          </div>
          <div class="stat-info">
            <span class="stat-value" id="stat-hilang">0</span>
            <span class="stat-label">Barang Hilang Aktif</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon ditemukan" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
            </svg>
          </div>
          <div class="stat-info">
            <span class="stat-value" id="stat-ditemukan">0</span>
            <span class="stat-label">Barang Temuan Dilaporkan</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon kembali" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <div class="stat-info">
            <span class="stat-value" id="stat-kembali">0</span>
            <span class="stat-label">Berhasil Dikembalikan</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon klaim" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
          </div>
          <div class="stat-info">
            <span class="stat-value" id="stat-klaim">0</span>
            <span class="stat-label">Klaim Diajukan</span>
          </div>
        </div>
      </section>

      <!-- 3. Navigasi Tab Profil (Murni CSS) -->
      <input type="radio" name="profile-tabs" id="tab-laporan" class="profile-tab-input" checked>
      <input type="radio" name="profile-tabs" id="tab-klaim" class="profile-tab-input">
      <input type="radio" name="profile-tabs" id="tab-settings" class="profile-tab-input">

      <nav class="profile-nav-tabs" role="tablist" aria-label="Navigasi Menu Profil">
        <label for="tab-laporan" class="tab-btn-label" role="tab">
          Laporan Saya
          <span class="tab-count-badge" id="badge-count-laporan">0</span>
        </label>
        <label for="tab-klaim" class="tab-btn-label" role="tab">
          Klaim Saya
          <span class="tab-count-badge" id="badge-count-klaim">0</span>
        </label>
        <label for="tab-settings" class="tab-btn-label" role="tab">
          Pengaturan Akun & Privasi
        </label>
      </nav>

      <!-- TAB 1: LAPORAN SAYA -->
      <section class="profile-tab-pane" id="pane-laporan" aria-label="Daftar Laporan Saya">
        <div class="items-list-wrapper" id="profile-laporan-list">
          <article class="item-report-card" aria-hidden="true">
            <div class="lnf-skel-row">
              <div class="lnf-skeleton lnf-skel-thumb"></div>
              <div style="flex:1;display:flex;flex-direction:column;gap:0.5rem;">
                <span class="lnf-skeleton lnf-skel-line" style="width:45%;height:18px;"></span>
                <span class="lnf-skeleton lnf-skel-line" style="width:65%;"></span>
              </div>
            </div>
            <span class="lnf-skeleton lnf-skel-line" style="width:100%;height:12px;"></span>
          </article>
          <article class="item-report-card" aria-hidden="true">
            <div class="lnf-skel-row">
              <div class="lnf-skeleton lnf-skel-thumb"></div>
              <div style="flex:1;display:flex;flex-direction:column;gap:0.5rem;">
                <span class="lnf-skeleton lnf-skel-line" style="width:38%;height:18px;"></span>
                <span class="lnf-skeleton lnf-skel-line" style="width:55%;"></span>
              </div>
            </div>
            <span class="lnf-skeleton lnf-skel-line" style="width:100%;height:12px;"></span>
          </article>
        </div>
      </section>

      <!-- TAB 2: KLAIM SAYA -->
      <section class="profile-tab-pane" id="pane-klaim" aria-label="Daftar Klaim Saya">
        <div class="items-list-wrapper" id="profile-klaim-list">
          <article class="item-report-card" aria-hidden="true">
            <div class="lnf-skel-row">
              <div class="lnf-skeleton lnf-skel-thumb"></div>
              <div style="flex:1;display:flex;flex-direction:column;gap:0.5rem;">
                <span class="lnf-skeleton lnf-skel-line" style="width:42%;height:18px;"></span>
                <span class="lnf-skeleton lnf-skel-line" style="width:60%;"></span>
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- TAB 3: PENGATURAN AKUN & PRIVASI -->
      <section class="profile-tab-pane" id="pane-settings" aria-label="Pengaturan Akun">
        <div class="settings-box">
          <h3>Keamanan &amp; Ganti Kata Sandi</h3>

          <div class="setting-toggle-row" style="margin-bottom: 1.25rem; padding-bottom: 1rem; border-bottom: 1px solid var(--border-subtle);">
            <div class="info">
              <strong>Privasi Nomor Telepon Terjaga</strong>
              <p>Nomor telepon tidak pernah dipublikasikan pada daftar barang maupun halaman detail. Komunikasi hanya lewat chat internal.</p>
            </div>
          </div>

          <form id="change-password-form">
            <div class="settings-group">
              <div id="change-pass-feedback" role="alert" hidden style="padding:0.75rem 1rem;border-radius:10px;font-size:0.875rem;font-weight:600;margin-bottom:1rem;"></div>

              <div class="form-group">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;margin-bottom:0.4rem;">
                  <label for="change-old-pass" class="form-label" style="margin:0;">Kata Sandi Saat Ini</label>
                  <button type="button" id="btn-profile-forgot-pass" style="background:none;border:none;padding:0;color:var(--brand-teal);font-size:0.84rem;font-weight:600;cursor:pointer;text-decoration:underline;">
                    Lupa kata sandi? Reset via OTP email
                  </button>
                </div>
                <input type="password" id="change-old-pass" class="form-control" placeholder="Masukkan kata sandi lama" autocomplete="current-password" required>
              </div>

              <div class="form-group">
                <label for="change-new-pass" class="form-label">Kata Sandi Baru</label>
                <input type="password" id="change-new-pass" class="form-control" placeholder="Minimal 8 karakter" autocomplete="new-password" required>
              </div>

              <div class="form-group">
                <label for="change-confirm-pass" class="form-label">Konfirmasi Kata Sandi Baru</label>
                <input type="password" id="change-confirm-pass" class="form-control" placeholder="Ulangi kata sandi baru" autocomplete="new-password" required>
              </div>

              <div style="margin-top: 1rem; display: flex; gap: 0.75rem;">
                <button type="submit" class="btn btn-primary" id="btn-save-password">Simpan Kata Sandi</button>
                <button type="reset" class="btn btn-outline">Batal</button>
              </div>

            </div>
          </form>

          <div id="profile-otp-reset-panel" hidden>
            <div id="profile-otp-feedback" role="alert" hidden style="padding:0.75rem 1rem;border-radius:10px;font-size:0.875rem;font-weight:600;margin-bottom:1rem;"></div>

            <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:0.9rem 1rem;margin-bottom:1rem;">
              <p style="margin:0 0 0.2rem;font-size:0.86rem;color:var(--text-muted);">Kirim kode OTP 6 digit untuk mereset kata sandi ke email akun Anda:</p>
              <strong id="profile-otp-email" style="font-size:0.95rem;color:var(--brand-teal);word-break:break-all;">-</strong>
            </div>

            <div style="display:flex;gap:0.75rem;flex-wrap:wrap;margin-bottom:1rem;">
              <button type="button" class="btn btn-primary" id="btn-profile-send-otp">Kirim Kode OTP ke Email</button>
              <button type="button" class="btn btn-outline" id="btn-profile-back-pass">Pakai Kata Sandi Lama</button>
            </div>

            <form id="profile-otp-reset-form" hidden>
              <div class="settings-group">
                <div class="form-group">
                  <label for="profile-otp-code" class="form-label">Kode OTP (6 Digit)</label>
                  <input type="text" id="profile-otp-code" class="form-control" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="000000" style="letter-spacing:0.35rem;font-weight:700;text-align:center;" required>
                </div>

                <div class="form-group">
                  <label for="profile-otp-new-pass" class="form-label">Kata Sandi Baru</label>
                  <input type="password" id="profile-otp-new-pass" class="form-control" placeholder="Minimal 8 karakter" autocomplete="new-password" required>
                </div>

                <div class="form-group">
                  <label for="profile-otp-confirm-pass" class="form-label">Konfirmasi Kata Sandi Baru</label>
                  <input type="password" id="profile-otp-confirm-pass" class="form-control" placeholder="Ulangi kata sandi baru" autocomplete="new-password" required>
                </div>

                <div style="margin-top: 1rem;">
                  <button type="submit" class="btn btn-primary" id="btn-profile-otp-submit">Verifikasi OTP &amp; Simpan Sandi</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </section>

    </div>
  </main>

  <!-- Footer (Sesuai Wireframe: Muted slate-navy bar) -->
  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <h4>LostnFound</h4>
        <p>Layanan terpusat laporan barang hilang dan temuan untuk seluruh civitas kampus.</p>
      </div>
      <div>
        <h4>Navigasi</h4>
        <p><a href="../../index.php">Beranda</a> · <a href="../laporan/index.php">Daftar Barang</a> · <a href="../laporan/form.php">Lapor</a></p>
      </div>
      <div>
        <h4>Bantuan</h4>
        <p>Pertanyaan seputar alur verifikasi klaim barang & serah terima.</p>
      </div>
    </div>
    <div class="container footer-bottom">
      <p>© 2026 Temu Kembali Kampus. Seluruh hak cipta dilindungi.</p>
      <p>Sistem Informasi Lost & Found Civitas Kampus.</p>
    </div>
  </footer>

  <script src="../../assets/js/utils.js"></script>
  <script src="../../assets/js/api.js"></script>
  <script src="../../assets/js/auth.js"></script>
  <script src="../../assets/js/profile.js"></script>
</body>
</html>
