<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Detail barang hilang atau temuan di kampus.">
    <title>Detail Barang - LostnFound</title>
    <link rel="icon" href="../../assets/nowrite.jpg" type="image/jpeg">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="../../assets/css/variables.css?v=20261214">
    <link rel="stylesheet" href="../../assets/css/base.css?v=20261214">
    <link rel="stylesheet" href="../../assets/css/navbar.css?v=20261214">
    <link rel="stylesheet" href="../../assets/css/components.css?v=20261214">
    <link rel="stylesheet" href="../../assets/css/detail_barang.css?v=20261214">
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
                <li><a class="nav-link active" href="index.php">Daftar Barang</a></li>
                <li><a class="nav-link" href="form.php">Lapor</a></li>
                <li><a class="nav-link" href="../../index.php#cara-kerja">Tentang</a></li>
            </ul>
            <div class="nav-actions">
                <a class="btn-nav-action" href="../auth/login.php">Masuk</a>
            </div>
        </nav>
    </header>

    <main class="container detail-main">
        <h1 class="page-title">Detail barang</h1>

        <div class="detail-card">
            <div class="detail-content">
                <!-- Kolom Kiri: Galeri Foto -->
                <div class="gallery-section">
                    <div class="main-image skeleton" id="main-image" role="img" aria-label="Memuat foto utama barang..."></div>
                    <div class="thumbnail-list">
                        <button type="button" class="thumbnail skeleton" aria-hidden="true" tabindex="-1"></button>
                        <button type="button" class="thumbnail skeleton" aria-hidden="true" tabindex="-1"></button>
                        <button type="button" class="thumbnail skeleton" aria-hidden="true" tabindex="-1"></button>
                    </div>
                </div>

                <!-- Kolom Kanan: Informasi Barang -->
                <div class="info-section">
                    <span class="badge skeleton skeleton-badge" id="item-badge">&nbsp;</span>
                    <h2 class="item-title skeleton skeleton-title" id="item-title">&nbsp;</h2>
                    <p class="item-id skeleton skeleton-id" id="item-id">&nbsp;</p>

                    <div class="info-grid">
                        <div class="info-row">
                            <span class="info-label">Jenis barang</span>
                            <span class="info-value skeleton skeleton-value">&nbsp;</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Tanggal kejadian</span>
                            <span class="info-value skeleton skeleton-value">&nbsp;</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Tipe laporan</span>
                            <span class="info-value skeleton skeleton-value">&nbsp;</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Lokasi</span>
                            <span class="info-value skeleton skeleton-value">&nbsp;</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Barang sekarang di</span>
                            <span class="info-value skeleton skeleton-value">&nbsp;</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Dilaporkan oleh</span>
                            <span class="info-value skeleton skeleton-value">&nbsp;</span>
                        </div>
                    </div>

                    <p class="item-desc">
                        <span class="skeleton-desc-line skeleton"></span>
                        <span class="skeleton-desc-line short skeleton"></span>
                    </p>

                    <!-- Kotak Peringatan Klaim -->
                    <div class="claim-warning skeleton skeleton-warning">&nbsp;</div>

                    <div class="action-buttons">
                        <button type="button" class="btn-primary" id="btn-klaim" disabled>Memuat...</button>
                        <a href="index.php" class="btn-secondary">Kembali ke daftar</a>
                        <button type="button" class="btn-secondary btn-danger" id="btn-hapus" style="color: #dc2626; border-color: #fca5a5; display: none; align-items: center; gap: 6px;">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="18" height="18"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                            Hapus Laporan
                        </button>
                        <button type="button" class="btn-secondary btn-report" id="btn-report" style="display: none;">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="18" height="18"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line></svg>
                            Report
                        </button>
                    </div>
                </div>
            </div>

            <!-- Bagian Bawah: Timeline Status -->
            <div class="timeline-section is-loading">
                <div class="timeline-step">
                    <div class="dot"></div>
                    <span>&nbsp;</span>
                </div>
                <div class="timeline-line"></div>
                
                <div class="timeline-step">
                    <div class="dot"></div>
                    <span>&nbsp;</span>
                </div>
                <div class="timeline-line"></div>
                
                <div class="timeline-step">
                    <div class="dot"></div>
                    <span>&nbsp;</span>
                </div>
                <div class="timeline-line"></div>
                
                <div class="timeline-step">
                    <div class="dot"></div>
                    <span>&nbsp;</span>
                </div>
            </div>
        </div>
    </main>

    <script src="../../assets/js/utils.js"></script>
    <script src="../../assets/js/api.js"></script>
    <script src="../../assets/js/auth.js"></script>
    <script src="../../assets/js/detail_barang.js"></script>
</body>
</html>