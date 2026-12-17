<?php
// ==============================================================================
// Model: PasswordReset
// Seluruh query SQL untuk tabel `password_resets` (OTP lupa kata sandi).
// ==============================================================================

class PasswordReset
{
    /**
     * Pastikan tabel password_resets tersedia (migrasi ringan).
     */
    public static function ensureTable($pdo)
    {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS `password_resets` (
                `id` INT AUTO_INCREMENT PRIMARY KEY,
                `email` VARCHAR(100) NOT NULL UNIQUE,
                `otp_hash` VARCHAR(255) NOT NULL,
                `attempts` TINYINT UNSIGNED NOT NULL DEFAULT 0,
                `sent_count` SMALLINT UNSIGNED NOT NULL DEFAULT 1,
                `last_sent_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                `expires_at` DATETIME NOT NULL,
                `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ");
    }

    /**
     * Ambil data pending untuk keperluan cooldown kirim ulang.
     * @return array|false
     */
    public static function findCooldownByEmail($pdo, $email)
    {
        $stmt = $pdo->prepare("
            SELECT `id`, TIMESTAMPDIFF(SECOND, `last_sent_at`, NOW()) AS `elapsed_seconds`
            FROM `password_resets`
            WHERE LOWER(`email`) = LOWER(?)
            LIMIT 1
        ");
        $stmt->execute([$email]);
        return $stmt->fetch();
    }

    /**
     * Insert / update data OTP reset sandi.
     */
    public static function upsert($pdo, $email, $otpHash, $ttlSeconds)
    {
        $stmt = $pdo->prepare("
            INSERT INTO `password_resets`
                (`email`, `otp_hash`, `attempts`, `sent_count`, `last_sent_at`, `expires_at`)
            VALUES
                (?, ?, 0, 1, NOW(), DATE_ADD(NOW(), INTERVAL ? SECOND))
            ON DUPLICATE KEY UPDATE
                `otp_hash`     = VALUES(`otp_hash`),
                `attempts`     = 0,
                `sent_count`   = `sent_count` + 1,
                `last_sent_at` = NOW(),
                `expires_at`   = VALUES(`expires_at`)
        ");
        $stmt->execute([
            strtolower($email),
            $otpHash,
            $ttlSeconds
        ]);
    }

    /**
     * Ambil data pending untuk verifikasi OTP reset (seluruh kolom + is_expired).
     * @return array|false
     */
    public static function findPendingByEmail($pdo, $email)
    {
        $stmt = $pdo->prepare("
            SELECT *, (`expires_at` < NOW()) AS `is_expired`
            FROM `password_resets`
            WHERE LOWER(`email`) = LOWER(?)
            LIMIT 1
        ");
        $stmt->execute([$email]);
        return $stmt->fetch();
    }

    /**
     * Tambah jumlah percobaan OTP reset yang gagal.
     */
    public static function incrementAttempts($pdo, $id, $attempts)
    {
        $stmt = $pdo->prepare("UPDATE `password_resets` SET `attempts` = ? WHERE `id` = ?");
        $stmt->execute([$attempts, $id]);
    }

    /**
     * Hapus data reset (setelah reset sukses).
     */
    public static function delete($pdo, $id)
    {
        $stmt = $pdo->prepare("DELETE FROM `password_resets` WHERE `id` = ?");
        $stmt->execute([$id]);
    }
}
