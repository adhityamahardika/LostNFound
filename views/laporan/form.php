<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Buat laporan barang hilang atau barang temuan di kampus.">
    <title>Lapor Barang - LostnFound</title>
    <link rel="stylesheet" href="../../assets/css/laporan_pop_up.css">
</head>
<body>
    <!-- Navbar sederhana untuk navigasi -->
    <nav class="navbar" aria-label="Navigasi utama">
        <div class="logo">LostnFound</div>
        <a href="../../index.php">Kembali ke Beranda</a>
    </nav>

    <main class="container-laporan">
        <h1>Buat Laporan</h1>
        
        <!-- Tab Pilihan -->
        <div class="tabs" role="group" aria-label="Jenis laporan">
            <button type="button" class="tab-btn active" id="tab-hilang" aria-pressed="true">Saya Kehilangan</button>
            <button type="button" class="tab-btn" id="tab-nemu" aria-pressed="false">Saya Menemukan</button>
        </div>

        <form id="form-laporan">
            <!-- Tipe Laporan (Hidden) -->
            <input type="hidden" id="tipe-laporan" value="Hilang">

            <!-- Area Upload Foto di Paling Atas (maksimal 3 foto) -->
            <div class="form-group foto-upload-wrapper">
                <div class="foto-upload-area" id="foto-drop-area">
                    <label for="foto-barang" id="foto-label">
                        <span class="icon-plus" aria-hidden="true">+</span>
                        <span class="upload-text" id="upload-text-label">Klik untuk unggah foto barang (maks. 3 foto, PNG/JPG, maks. 2 MB/foto)</span>
                    </label>
                    <input type="file" id="foto-barang" accept="image/png, image/jpeg" multiple aria-describedby="foto-error">
                </div>
                <div class="foto-preview-grid" id="foto-preview-grid" hidden></div>
            </div>
            <p class="field-error" id="foto-error" role="alert" hidden></p>

            <div class="form-grid">
                <div class="form-group">
                    <label for="nama-barang">Nama Barang</label>
                    <input type="text" id="nama-barang" placeholder="Contoh: Dompet cokelat" maxlength="80" required>
                </div>
                <div class="form-group">
                    <label for="jenis-barang">Jenis Barang</label>
                    <select id="jenis-barang" required>
                        <option value="">Pilih jenis...</option>
                        <option value="Aksesoris">Aksesoris</option>
                        <option value="Kendaraan">Kendaraan</option>
                        <option value="Dokumen">Dokumen</option>
                        <option value="Elektronik">Elektronik</option>
                        <option value="Tas">Tas</option>
                        <option value="Lainnya">Lainnya</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="tanggal">Tanggal Kejadian</label>
                    <input type="date" id="tanggal" required>
                </div>
                <div class="form-group">
                    <label for="lokasi">Lokasi</label>
                    <select id="lokasi" required>
                        <option value="">Pilih lokasi...</option>
                        <option value="Kantin Utama">Kantin Utama</option>
                        <option value="Gedung B">Gedung B</option>
                        <option value="Perpustakaan">Perpustakaan</option>
                        <option value="Lab Komputer">Lab Komputer</option>
                        <option value="Aula">Aula</option>
                        <option value="Parkiran Timur">Parkiran Timur</option>
                        <option value="Lainnya">Lainnya (tulis sendiri)</option>
                    </select>
                    <input type="text" id="lokasi-lain" placeholder="Tulis lokasi, contoh: Musala Fakultas" maxlength="100" aria-label="Lokasi lainnya" hidden>
                </div>
            </div>

            <!-- Field khusus "Saya Menemukan"  -->
            <div class="form-group" id="field-penitipan" hidden>
                <label for="penitipan">Barang sekarang di mana?</label>
                <select id="penitipan">
                    <option value="">Pilih lokasi penitipan...</option>
                    <option value="Pos Satpam Depan">Pos Satpam Depan</option>
                    <option value="Tata Usaha">Tata Usaha Fakultas</option>
                    <option value="Bawa Sendiri">Saya bawa sendiri</option>
                </select>
            </div>

            <div class="form-group">
                <label for="deskripsi">Deskripsi Umum</label>
                <textarea id="deskripsi" rows="3" maxlength="500" placeholder="Warna, merek, ukuran, kondisi..." required></textarea>
            </div>

            <div class="form-group">
                <label for="ciri-rahasia">Ciri Rahasia (Untuk Verifikasi)</label>
                <textarea id="ciri-rahasia" rows="2" maxlength="300" aria-describedby="ciri-hint" placeholder="Isi barang, goresan, stiker"></textarea>
                <small id="ciri-hint">Tidak dipublikasikan. Wajib diisi untuk laporan barang temuan.</small>
            </div>

            <p class="form-status" id="form-status" role="status" hidden></p>
            <button type="submit" class="btn-submit">Kirim Laporan</button>
        </form>
    </main>

    <script src="../../assets/js/utils.js"></script>
    <script src="../../assets/js/api.js"></script>
    <script src="../../assets/js/auth.js"></script>
    <script src="../../assets/js/laporan_pop_up.js"></script>
</body>
</html>