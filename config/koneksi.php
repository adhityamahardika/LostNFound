<?php
/**
 * LostNFound - Koneksi Database (PDO)
 *
 * Koneksi dibuat lazy: baru tersambung saat db() dipanggil.
 */

declare(strict_types=1);

/**
 * Muat file `.env` di root proyek (jika ada) ke environment.
 *
 * - Mengabaikan baris kosong dan baris komentar (diawali `#`).
 * - Format: `KEY=VALUE`, dipisahkan pada tanda `=` pertama.
 * - Nilai di-trim; tanda kutip pembungkus (`'` atau `"`) dihapus jika ada.
 * - Tidak menimpa environment variable yang sudah ter-set di sistem.
 */
function muatFileEnv(): void
{
    static $sudahDimuat = false;

    if ($sudahDimuat) {
        return;
    }

    $sudahDimuat = true;

    $fileEnv = dirname(__DIR__) . '/.env';

    if (!is_file($fileEnv) || !is_readable($fileEnv)) {
        return;
    }

    $baris = @file($fileEnv, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

    if ($baris === false) {
        return;
    }

    foreach ($baris as $barisTunggal) {
        $barisTunggal = trim($barisTunggal);

        // Abaikan baris kosong dan komentar.
        if ($barisTunggal === '' || $barisTunggal[0] === '#') {
            continue;
        }

        // Pisahkan KEY=VALUE pada tanda '=' pertama.
        $posisiSamaDengan = strpos($barisTunggal, '=');

        if ($posisiSamaDengan === false) {
            continue;
        }

        $key   = trim(substr($barisTunggal, 0, $posisiSamaDengan));
        $value = trim(substr($barisTunggal, $posisiSamaDengan + 1));

        if ($key === '') {
            continue;
        }

        // Hapus tanda kutip pembungkus (' atau ").
        $panjang = strlen($value);

        if ($panjang >= 2) {
            $awal  = $value[0];
            $akhir = $value[$panjang - 1];

            if (($awal === '"' && $akhir === '"') || ($awal === "'" && $akhir === "'")) {
                $value = substr($value, 1, $panjang - 2);
            }
        }

        // Jangan menimpa environment variable yang sudah ter-set di sistem.
        if (getenv($key) === false) {
            $_ENV[$key] = $value;
            putenv($key . '=' . $value);
        }
    }
}

/**
 * Mengembalikan koneksi PDO tunggal (singleton per request).
 */
function db(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    muatFileEnv();

    $host = getenv('DB_HOST') ?: 'localhost';
    $port = getenv('DB_PORT') ?: '3306';
    $name = getenv('DB_NAME') ?: 'lostnfound_db';
    $user = getenv('DB_USER') ?: 'root';
    $pass = getenv('DB_PASS') ?: '';

    $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";

    try {
        $pdo = new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
    } catch (PDOException $e) {
        // Jangan bocorkan detail koneksi ke pengguna.
        throw new RuntimeException('Koneksi database gagal. Periksa konfigurasi MySQL.', 0, $e);
    }

    return $pdo;
}
