<?php
// ==============================================================================
// Script Setup & Inisialisasi Database MySQL
// Jalankan script ini sekali untuk membuat database 'lostnfound_db', tabel,
// dan mengisinya dengan data awal.
// Bisa dibuka melalui browser (http://localhost/.../Backend/setup_db.php)
// atau dijalankan via CLI: php Backend/setup_db.php
// ==============================================================================

header('Content-Type: text/plain; charset=utf-8');

$host = '127.0.0.1';
$port = '3306';
$user = 'root';
$pass = '';
$dbName = 'lostnfound3_db';

echo "=== Setup Database LostnFound ===\n\n";

$isConnected = false;

try {
    // 1. Hubungkan ke MySQL server tanpa memilih database dulu
    $pdo = new PDO("mysql:host=$host;port=$port;charset=utf8mb4", $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION
    ]);
    $isConnected = true;
    echo "[✓] Berhasil terhubung ke server MySQL ($host:$port).\n";

    // 2. Buat database jika belum ada
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `$dbName` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;");
    echo "[✓] Database '$dbName' siap.\n";

    // 3. Gunakan database
    $pdo->exec("USE `$dbName`;");

    // 3b. Migrasi kolom tabel lama SEBELUM mengeksekusi database.sql (agar INSERT IGNORE pada database.sql tidak gagal)
    $usersTableExists = (bool)$pdo->query("SHOW TABLES LIKE 'users'")->fetch();
    if ($usersTableExists) {
        $verifiedCheck = $pdo->query("SHOW COLUMNS FROM `users` LIKE 'email_verified_at'");
        if (!$verifiedCheck->fetch()) {
            $pdo->exec("ALTER TABLE `users` ADD COLUMN `email_verified_at` TIMESTAMP NULL DEFAULT NULL AFTER `phone`");
            $pdo->exec("UPDATE `users` SET `email_verified_at` = `created_at` WHERE `email_verified_at` IS NULL");
        }
        foreach (['nim', 'prodi', 'fakultas'] as $legacyCol) {
            $legacyCheck = $pdo->query("SHOW COLUMNS FROM `users` LIKE '$legacyCol'");
            if ($legacyCheck->fetch()) {
                $pdo->exec("ALTER TABLE `users` DROP COLUMN `$legacyCol`");
            }
        }
    }

    // 4. Baca dan eksekusi skema dari file database.sql
    $sqlFile = __DIR__ . '/database.sql';
    if (!file_exists($sqlFile)) {
        throw new Exception("File database.sql tidak ditemukan di: $sqlFile");
    }

    $sqlContent = file_get_contents($sqlFile);
    $pdo->exec($sqlContent);

    // Pastikan kolom attachment pada tabel messages tersedia untuk DB yang sudah terlanjur dibuat
    $colCheck = $pdo->query("SHOW COLUMNS FROM `messages` LIKE 'attachment'");
    if (!$colCheck->fetch()) {
        $pdo->exec("ALTER TABLE `messages` ADD COLUMN `attachment` VARCHAR(255) DEFAULT NULL AFTER `message`");
    }

    // Pastikan kolom foto_2 dan foto_3 tersedia pada tabel laporan untuk multi-foto (maks 3 gambar)
    if (!$pdo->query("SHOW COLUMNS FROM `laporan` LIKE 'foto_2'")->fetch()) {
        $pdo->exec("ALTER TABLE `laporan` ADD COLUMN `foto_2` VARCHAR(255) DEFAULT NULL AFTER `foto`");
    }
    if (!$pdo->query("SHOW COLUMNS FROM `laporan` LIKE 'foto_3'")->fetch()) {
        $pdo->exec("ALTER TABLE `laporan` ADD COLUMN `foto_3` VARCHAR(255) DEFAULT NULL AFTER `foto_2`");
    }

    echo "[✓] Tabel 'users', 'email_otps', 'password_resets', 'laporan', 'conversations', 'messages', dan data awal berhasil dibuat/diperbarui.\n";

    // 5. Verifikasi isi tabel
    $stmtUsers = $pdo->query("SELECT COUNT(*) AS total FROM `users`");
    $countUsers = $stmtUsers->fetchColumn();
    echo "[✓] Total data pengguna di tabel users: $countUsers akun.\n";

    $stmt = $pdo->query("SELECT COUNT(*) AS total FROM `laporan`");
    $count = $stmt->fetchColumn();
    echo "[✓] Total data laporan di tabel laporan: $count data.\n";

    $stmtConv = $pdo->query("SELECT COUNT(*) AS total FROM `conversations`");
    $countConv = $stmtConv->fetchColumn();
    echo "[✓] Total percakapan di tabel conversations: $countConv room.\n\n";

    echo "=================================================\n";
    echo "SETUP DATABASE SELESAI & BERHASIL!\n";
    echo "=================================================\n";

} catch (PDOException $e) {
    echo "[!] Kesalahan PDO / MySQL: " . $e->getMessage() . "\n";
    if (!$isConnected) {
        echo "Pastikan service MySQL di Laragon / XAMPP sudah dinyalakan (START).\n";
    }
} catch (Exception $e) {
    echo "[!] Kesalahan: " . $e->getMessage() . "\n";
}
