<?php
// ==============================================================================
// Model: User
// Seluruh query SQL untuk tabel `users` (PDO prepared statements).
// ==============================================================================

class User
{
    /**
     * Ambil satu baris user berdasarkan email (case-insensitive).
     * @return array|false
     */
    public static function findByEmail($pdo, $email)
    {
        $stmt = $pdo->prepare("
            SELECT * FROM `users`
            WHERE LOWER(`email`) = LOWER(?)
            LIMIT 1
        ");
        $stmt->execute([$email]);
        return $stmt->fetch();
    }

    /**
     * Cek apakah email sudah terdaftar.
     */
    public static function emailExists($pdo, $email)
    {
        $stmt = $pdo->prepare("SELECT `id` FROM `users` WHERE LOWER(`email`) = LOWER(?) LIMIT 1");
        $stmt->execute([$email]);
        return (bool)$stmt->fetch();
    }

    /**
     * Ambil satu baris user berdasarkan id.
     * @return array|false
     */
    public static function findById($pdo, $id)
    {
        $stmt = $pdo->prepare("SELECT * FROM `users` WHERE `id` = ? LIMIT 1");
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    /**
     * Daftar seluruh user (untuk panel admin).
     */
    public static function all($pdo)
    {
        $stmt = $pdo->query("
            SELECT `id`, `name`, `initials`, `email`, `role`, `access_role`, `phone`, `email_verified_at`, `created_at`
            FROM `users`
            ORDER BY `id` DESC
        ");
        return $stmt->fetchAll();
    }

    /**
     * Buat user baru (Mahasiswa). Mengembalikan id hasil insert.
     */
    public static function create($pdo, $name, $initials, $email, $passwordHash, $phone)
    {
        $stmt = $pdo->prepare("
            INSERT INTO `users` (`name`, `initials`, `email`, `password_hash`, `role`, `access_role`, `phone`, `email_verified_at`)
            VALUES (?, ?, ?, ?, 'Mahasiswa', 'user', ?, NOW())
        ");
        $stmt->execute([
            $name,
            $initials,
            $email,
            $passwordHash,
            $phone ?: null
        ]);
        return (int)$pdo->lastInsertId();
    }

    /**
     * Perbarui password_hash berdasarkan id.
     */
    public static function updatePasswordById($pdo, $id, $newHash)
    {
        $stmt = $pdo->prepare("UPDATE `users` SET `password_hash` = ? WHERE `id` = ?");
        $stmt->execute([$newHash, $id]);
    }

    /**
     * Perbarui password_hash berdasarkan email (case-insensitive).
     */
    public static function updatePasswordByEmail($pdo, $email, $newHash)
    {
        $stmt = $pdo->prepare("UPDATE `users` SET `password_hash` = ? WHERE LOWER(`email`) = LOWER(?)");
        $stmt->execute([$newHash, $email]);
    }
}
