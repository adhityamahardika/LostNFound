<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Masuk & Daftar – LostnFound</title>
  <link rel="icon" href="../../assets/nowrite.jpg" type="image/jpeg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../../assets/css/variables.css">
  <link rel="stylesheet" href="../../assets/css/base.css">
  <link rel="stylesheet" href="../../assets/css/navbar.css">
  <link rel="stylesheet" href="../../assets/css/main.css">
  <link rel="stylesheet" href="../../assets/css/login.css">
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
        <a class="btn-nav-action" href="login.php">Masuk</a>
      </div>
    </nav>
  </header>

  <!-- Konten Utama Auth -->
  <main class="auth-page">
    <div class="auth-container">
      
      <!-- Sisi Kiri: Hero Panel Khusus Civitas -->
      <section class="auth-hero-panel" aria-label="Informasi Portal">
        <div>
          <div class="hero-badge-tag">
            Portal Civitas Kampus
          </div>
          <h1 class="hero-heading">Barang hilang di kampus? Akses akunmu untuk lapor dan klaim.</h1>
          <p class="hero-subtitle">
            Pusat laporan barang hilang dan temuan kampus, dengan verifikasi kepemilikan ciri rahasia yang aman.
          </p>

          <div class="feature-list">
            <div class="feature-item">
              <div class="feature-icon-box" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
              </div>
              <div>
                <strong>Verifikasi Ciri Rahasia</strong>
                <p>Mencegah klaim keliru. Pengklaim wajib menyebutkan ciri yang tidak tampak pada foto laporan.</p>
              </div>
            </div>

            <div class="feature-item">
              <div class="feature-icon-box" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
              </div>
              <div>
                <strong>Chat Langsung Terproteksi</strong>
                <p>Ruang percakapan antara pemilik dan penemu langsung aktif segera setelah klaim diverifikasi.</p>
              </div>
            </div>

            <div class="feature-item">
              <div class="feature-icon-box" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                </svg>
              </div>
              <div>
                <strong>Privasi Kontak Aman</strong>
                <p>Nomor HP dan kontak personal tidak dipublikasikan ke publik demi kenyamanan sesama civitas.</p>
              </div>
            </div>
          </div>
        </div>

        <div class="hero-footer-note">
          Gunakan email kampus terverifikasi untuk mengelola laporan dan riwayat klaimmu.
        </div>
      </section>

      <!-- Sisi Kanan: Form Masuk / Daftar Dikhususkan Civitas -->
      <section class="auth-form-panel" aria-label="Form Autentikasi">
        
        <input type="radio" name="auth-tab" id="tab-masuk" class="auth-tab-control" checked>
        <input type="radio" name="auth-tab" id="tab-daftar" class="auth-tab-control">

        <!-- Navigasi Tab Masuk / Daftar -->
        <div class="auth-tab-nav" role="tablist">
          <label for="tab-masuk" class="auth-tab-label" role="tab">Masuk</label>
          <label for="tab-daftar" class="auth-tab-label" role="tab">Daftar Akun</label>
        </div>

        <!-- PANEL MASUK -->
        <div class="auth-tab-content" id="content-masuk">
          <div id="login-panel">
            <div class="auth-header">
              <h2>Masuk ke Akun</h2>
              <p>Masukkan Email Kampus yang telah terdaftar.</p>
            </div>

            <form id="login-form" action="../profile/index.php" method="get">
              <div class="form-group">
                <label for="login-id" class="form-label">Email Kampus</label>
                <input 
                  type="text" 
                  id="login-id" 
                  name="identifier" 
                  class="form-control" 
                  placeholder="nama@student.unud.ac.id" 
                  autocomplete="username"
                  required
                >
              </div>

              <div class="form-group" style="margin-top: 0.9rem;">
                <div class="form-label">
                  <span>Kata Sandi</span>
                  <a href="#lupa" id="btn-forgot-password" class="forgot-link">Lupa sandi?</a>
                </div>
                <input 
                  type="password" 
                  id="login-password" 
                  name="password" 
                  class="form-control" 
                  placeholder="Masukkan kata sandi akun"
                  autocomplete="current-password"
                  required
                >
              </div>

              <div class="form-helper-row" style="margin-top: 1.15rem; margin-bottom: 1.5rem;">
                <label class="custom-checkbox">
                  <input type="checkbox" name="remember" checked>
                  <span>Ingat saya di perangkat ini</span>
                </label>
              </div>

              <button type="submit" class="btn btn-primary btn-block">
                Masuk
              </button>
            </form>

            <div class="auth-divider">atau</div>

            <div class="guest-action">
              <span>Hanya ingin mengecek barang hilang? </span>
              <a href="../laporan/index.php">
                Lihat Daftar Barang →
              </a>
            </div>
          </div>

          <div id="forgot-panel" hidden>
            <div class="auth-header">
              <h2>Lupa Kata Sandi</h2>
              <p>Masukkan email akunmu untuk menerima kode OTP reset kata sandi.</p>
            </div>

            <form id="forgot-email-form">
              <div class="form-group">
                <label for="forgot-email" class="form-label">Email Terdaftar</label>
                <input
                  type="email"
                  id="forgot-email"
                  name="email"
                  class="form-control"
                  placeholder="nama@student.unud.ac.id"
                  autocomplete="email"
                  required
                >
              </div>

              <button type="submit" class="btn btn-primary btn-block" style="margin-top: 1.15rem;">
                Kirim Kode OTP Reset
              </button>

              <div class="otp-actions-row">
                <button type="button" id="btn-back-to-login-1" class="btn-link-muted">
                  ← Kembali ke Masuk
                </button>
              </div>
            </form>

            <form id="forgot-reset-form" hidden>
              <div class="otp-info-card">
                <p>Kode OTP reset kata sandi dikirim ke:</p>
                <strong id="forgot-target-email">-</strong>
                <small>Periksa folder Inbox atau Spam emailmu. Kode berlaku 10 menit.</small>
              </div>

              <div class="form-group" style="margin-top: 1rem;">
                <label for="forgot-otp" class="form-label">Kode OTP (6 Digit)</label>
                <input
                  type="text"
                  id="forgot-otp"
                  name="otp"
                  class="form-control otp-input-code"
                  inputmode="numeric"
                  maxlength="6"
                  autocomplete="one-time-code"
                  placeholder="000000"
                  required
                >
              </div>

              <div class="form-group" style="margin-top: 0.85rem;">
                <label for="forgot-new-pass" class="form-label">Kata Sandi Baru</label>
                <input
                  type="password"
                  id="forgot-new-pass"
                  class="form-control"
                  placeholder="Minimal 8 karakter"
                  autocomplete="new-password"
                  required
                >
              </div>

              <div class="form-group" style="margin-top: 0.85rem;">
                <label for="forgot-confirm-pass" class="form-label">Konfirmasi Kata Sandi Baru</label>
                <input
                  type="password"
                  id="forgot-confirm-pass"
                  class="form-control"
                  placeholder="Ulangi kata sandi baru"
                  autocomplete="new-password"
                  required
                >
              </div>

              <button type="submit" class="btn btn-primary btn-block" style="margin-top: 1.1rem;">
                Simpan Kata Sandi Baru
              </button>

              <div class="otp-actions-row">
                <button type="button" id="btn-resend-forgot-otp" class="btn-link-action">
                  Kirim Ulang OTP
                </button>
                <button type="button" id="btn-back-to-login-2" class="btn-link-muted">
                  ← Kembali ke Masuk
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- PANEL DAFTAR -->
        <div class="auth-tab-content" id="content-daftar">
          <div class="auth-header">
            <h2>Daftar Akun Baru</h2>
            <p>Gunakan email kampus <strong>@student.unud.ac.id</strong> untuk menerima kode verifikasi OTP.</p>
          </div>

          <form id="register-form" action="../profile/index.php" method="get">
            <div class="form-group">
              <label for="reg-nama" class="form-label">Nama Lengkap</label>
              <input type="text" id="reg-nama" name="nama" class="form-control" placeholder="Contoh: Made Wirawan" required>
            </div>

            <div class="form-group" style="margin-top: 0.85rem;">
              <label for="reg-email" class="form-label">Email Kampus (@student.unud.ac.id)</label>
              <input type="email" id="reg-email" name="email" class="form-control" placeholder="nama@student.unud.ac.id" required>
            </div>

            <div class="form-group" style="margin-top: 0.85rem;">
              <label for="reg-pass" class="form-label">Kata Sandi</label>
              <input type="password" id="reg-pass" name="password" class="form-control" placeholder="Minimal 8 karakter" required>
            </div>

            <div class="form-group" style="margin-top: 0.85rem;">
              <label for="reg-phone" class="form-label">Nomor Telepon</label>
              <input type="tel" id="reg-phone" name="phone" class="form-control" placeholder="Contoh: 0812-3456-7890" required>
            </div>

            <div class="form-group" style="margin-top: 0.85rem;">
              <label class="custom-checkbox">
                <input type="checkbox" name="setuju" required>
                <span>Saya bersedia menjaga kejujuran dan etika pelaporan barang di kampus.</span>
              </label>
            </div>

            <button type="submit" class="btn btn-primary btn-block" style="margin-top: 1.25rem;">
              Kirim Kode OTP
            </button>
          </form>

          <form id="otp-verify-form" hidden>
            <div class="otp-info-card">
              <p>Kode OTP 6 digit telah dikirim ke:</p>
              <strong id="otp-target-email">-</strong>
              <small>Periksa folder Inbox atau Spam email kampusmu. Kode berlaku 10 menit.</small>
            </div>

            <div class="form-group" style="margin-top: 1rem;">
              <label for="reg-otp" class="form-label">Kode OTP (6 Digit)</label>
              <input
                type="text"
                id="reg-otp"
                name="otp"
                class="form-control otp-input-code"
                inputmode="numeric"
                maxlength="6"
                autocomplete="one-time-code"
                placeholder="000000"
                required
              >
            </div>

            <button type="submit" class="btn btn-primary btn-block" style="margin-top: 1.1rem;">
              Verifikasi & Aktifkan Akun
            </button>

            <div class="otp-actions-row">
              <button type="button" id="btn-resend-otp" class="btn-link-action">
                Kirim Ulang OTP
              </button>
              <button type="button" id="btn-change-reg-email" class="btn-link-muted">
                Ubah Data / Email
              </button>
            </div>
          </form>

          <div class="guest-action" style="margin-top: 1.25rem;">
            <span>Sudah punya akun? </span>
            <label for="tab-masuk" style="color: var(--brand-teal); font-weight: 700; cursor: pointer; text-decoration: underline;">
              Masuk di sini
            </label>
          </div>
        </div>

      </section>

    </div>
  </main>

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
      <p>© 2026 LostnFound. Seluruh hak cipta dilindungi.</p>
      <p>Sistem Informasi Lost & Found Civitas Kampus.</p>
    </div>
  </footer>

  <script src="../../assets/js/utils.js"></script>
  <script src="../../assets/js/api.js"></script>
  <script src="../../assets/js/auth.js"></script>
</body>
</html>
