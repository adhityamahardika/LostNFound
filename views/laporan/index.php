<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Daftar barang hilang dan temuan di kampus.">
    <title>Daftar Laporan - LostnFound</title>
    <link rel="icon" href="../../assets/nowrite.jpg" type="image/jpeg">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="../../assets/css/variables.css?v=20261214">
    <link rel="stylesheet" href="../../assets/css/base.css?v=20261214">
    <link rel="stylesheet" href="../../assets/css/navbar.css?v=20261214">
    <link rel="stylesheet" href="../../assets/css/components.css?v=20261214">
    <link rel="stylesheet" href="../../assets/css/laporan.css?v=20261214">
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

    <main class="container">
        <h1>Laporan terbaru</h1>

        <!-- Kotak Filter Utama -->
        <div class="filter-box">
            <div class="filter-group">
                <label for="filter-q">Cari barang</label>
                <input type="search" id="filter-q" placeholder="Nama atau ciri barang...">
            </div>
            <div class="filter-group">
                <label for="filter-jenis">Jenis barang</label>
                <select id="filter-jenis">
                    <option value="Semua">Semua jenis</option>
                    <option value="Aksesoris">Aksesoris</option>
                    <option value="Kendaraan">Kendaraan</option>
                    <option value="Dokumen">Dokumen</option>
                    <option value="Elektronik">Elektronik</option>
                    <option value="Tas">Tas</option>
                    <option value="Lainnya">Lainnya</option>
                </select>
            </div>
            <div class="filter-group">
                <label for="filter-lokasi">Lokasi</label>
                <select id="filter-lokasi">
                    <option value="Semua">Semua lokasi</option>
                    <option value="Kantin Utama">Kantin Utama</option>
                    <option value="Gedung B">Gedung B</option>
                    <option value="Perpustakaan">Perpustakaan</option>
                    <option value="Lab Komputer">Lab Komputer</option>
                    <option value="Aula">Aula</option>
                    <option value="Parkiran Timur">Parkiran Timur</option>
                </select>
            </div>
            <div class="filter-group">
                <label for="filter-start-date">Dari tanggal</label>
                <input type="date" id="filter-start-date">
            </div>
            <div class="filter-group">
                <label for="filter-end-date">Sampai tanggal</label>
                <input type="date" id="filter-end-date">
            </div>
            <div class="filter-actions">
                <button type="button" class="btn-terapkan" id="btn-terapkan">Terapkan</button>
                <button type="button" class="btn-reset" id="btn-reset">Reset</button>
            </div>
        </div>

        <!-- Info & Filter Status -->
        <p class="summary-text" id="summary-text" role="status" aria-live="polite"></p>
        <div class="status-tabs" role="group" aria-label="Filter status">
            <button type="button" class="status-btn active" data-status="Semua" aria-pressed="true">Semua</button>
            <button type="button" class="status-btn" data-status="Hilang" aria-pressed="false">Hilang</button>
            <button type="button" class="status-btn" data-status="Ditemukan" aria-pressed="false">Ditemukan</button>
            <button type="button" class="status-btn" data-status="Diklaim" aria-pressed="false">Diklaim</button>
            <button type="button" class="status-btn" data-status="Dikembalikan" aria-pressed="false">Dikembalikan</button>
        </div>

        <!-- Grid Container untuk Kartu -->
        <div class="grid-container" id="card-container"></div>

    </main>

    <!-- ================= MODAL POPUP DETAIL ================= -->
    <div id="detail-modal" class="modal-overlay" hidden>
        <div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <!-- Tombol Silang untuk Close (X) -->
            <button type="button" class="close-btn" id="modal-close" aria-label="Tutup detail">&times;</button>
            
            <div id="modal-body"></div>
        </div>
    </div>

    <script src="../../assets/js/utils.js"></script>
    <script src="../../assets/js/api.js"></script>
    <script src="../../assets/js/auth.js"></script>
    <script src="../../assets/js/laporan.js"></script>
</body>
</html>
