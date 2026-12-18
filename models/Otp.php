<?php
// ==============================================================================
// Model: Otp
// Seluruh query SQL untuk tabel `email_otps` (registrasi OTP email kampus).
// ==============================================================================

class Otp
{
    /**
     * Ambil data pending untuk keperluan cooldown kirim ulang.
     * @return array|false
     */
    public static function findCooldownByEmail($pdo, $email)
    {
        $stmt = $pdo->prepare("
            SELECT `id`, TIMESTAMPDIFF(SECOND, `last_sent_at`, NOW()) AS `elapsed_seconds`
            FROM `email_otps`
            WHERE LOWER(`email`) = LOWER(?)
            LIMIT 1
        ");
        $stmt->execute([$email]);
        return $stmt->fetch();
    }

    /**
     * Ambil data pending untuk proses resend OTP (butuh id & name).
     * @return array|false
     */
    public static function findResendByEmail($pdo, $email)
    {
        $stmt = $pdo->prepare("
            SELECT `id`, `name`, TIMESTAMPDIFF(SECOND, `last_sent_at`, NOW()) AS `elapsed_seconds`
            FROM `email_otps`
            WHERE LOWER(`email`) = LOWER(?)
            LIMIT 1
        ");
        $stmt->execute([$email]);
        return $stmt->fetch();
    }

    /**
     * Ambil data pending untuk verifikasi OTP (butuh seluruh kolom + is_expired).
     * @return array|false
     */
    public static function findPendingByEmail($pdo, $email)
    {
        $stmt = $pdo->prepare("
            SELECT *, (`expires_at` < NOW()) AS `is_expired`
            FROM `email_otps`
            WHERE LOWER(`email`) = LOWER(?)
            LIMIT 1
        ");
        $stmt->execute([$email]);
        return $stmt->fetch();
    }

    /**
     * Insert / update data OTP pendaftaran.
     */
    public static function upsert($pdo, $email, $name, $passwordHash, $phone, $otpHash, $ttlSeconds)
    {
        $stmt = $pdo->prepare("
            INSERT INTO `email_otps`
                (`email`, `name`, `password_hash`, `phone`, `otp_hash`, `attempts`, `sent_count`, `last_sent_at`, `expires_at`)
            VALUES
                (?, ?, ?, ?, ?, 0, 1, NOW(), DATE_ADD(NOW(), INTERVAL ? SECOND))
            ON DUPLICATE KEY UPDATE
                `name`          = VALUES(`name`),
                `password_hash` = VALUES(`password_hash`),
                `phone`         = VALUES(`phone`),
                `otp_hash`      = VALUES(`otp_hash`),
                `attempts`      = 0,
                `sent_count`    = `sent_count` + 1,
                `last_sent_at`  = NOW(),
                `expires_at`    = VALUES(`expires_at`)
        ");
        $stmt->execute([
            $email,
            $name,
            $passwordHash,
            $phone ?: null,
            $otpHash,
            $ttlSeconds
        ]);
    }

    /**
     * Perbarui kode OTP saat resend.
     */
    public static function updateCode($pdo, $id, $otpHash, $ttlSeconds)
    {
        $stmt = $pdo->prepare("
            UPDATE `email_otps`
            SET `otp_hash`     = ?,
                `attempts`     = 0,
                `sent_count`   = `sent_count` + 1,
                `last_sent_at` = NOW(),
                `expires_at`   = DATE_ADD(NOW(), INTERVAL ? SECOND)
            WHERE `id` = ?
        ");
        $stmt->execute([$otpHash, $ttlSeconds, $id]);
    }

    /**
     * Tambah jumlah percobaan OTP yang gagal.
     */
    public static function incrementAttempts($pdo, $id, $attempts)
    {
        $stmt = $pdo->prepare("UPDATE `email_otps` SET `attempts` = ? WHERE `id` = ?");
        $stmt->execute([$attempts, $id]);
    }

    /**
     * Hapus data OTP (setelah verifikasi sukses).
     */
    public static function delete($pdo, $id)
    {
        $stmt = $pdo->prepare("DELETE FROM `email_otps` WHERE `id` = ?");
        $stmt->execute([$id]);
    }
}
