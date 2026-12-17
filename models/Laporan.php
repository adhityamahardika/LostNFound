<?php
// ==============================================================================
// Model: Laporan
// Seluruh query SQL untuk tabel `laporan` (PDO prepared statements).
// ==============================================================================

class Laporan
{
    /**
     * Ambil satu baris laporan berdasarkan id.
     * @return array|false
     */
    public static function findById($pdo, $id)
    {
        $stmt = $pdo->prepare("SELECT * FROM `laporan` WHERE `id` = ?");
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    /**
     * Ambil daftar laporan berdasarkan kondisi & parameter filter.
     * @param array $conditions Array klausa WHERE (mis. "`status` = :status").
     * @param array $params     Parameter terikat (mis. [':status' => 'Hilang']).
     * @param int|null $limit   Batas jumlah baris (null = tanpa batas).
     */
    public static function listFiltered($pdo, array $conditions, array $params, $limit = null)
    {
        $sql = "SELECT * FROM `laporan`";
        if (!empty($conditions)) {
            $sql .= " WHERE " . implode(" AND ", $conditions);
        }
        $sql .= " ORDER BY `tanggal` DESC, `id` DESC";

        if ($limit !== null && $limit > 0) {
            $sql .= " LIMIT " . $limit;
        }

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    /**
     * Buat laporan baru. Mengembalikan id hasil insert.
     * @param array $values 14 nilai terurut sesuai kolom INSERT.
     */
    public static function create($pdo, array $values)
    {
        $stmt = $pdo->prepare("
            INSERT INTO `laporan` 
                (`tipe`, `nama_barang`, `jenis_barang`, `tanggal`, `lokasi`, `penitipan`, `deskripsi`, `ciri_rahasia`, `foto`, `foto_2`, `foto_3`, `status`, `pelapor_email`, `pelapor_name`)
            VALUES 
                (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute($values);
        return (int)$pdo->lastInsertId();
    }

    /**
     * Perbarui laporan berdasarkan id.
     * @param array $values 12 nilai terurut sesuai kolom SET.
     */
    public static function update($pdo, $id, array $values)
    {
        $stmt = $pdo->prepare("
            UPDATE `laporan`
            SET `tipe` = ?,
                `nama_barang` = ?,
                `jenis_barang` = ?,
                `tanggal` = ?,
                `lokasi` = ?,
                `penitipan` = ?,
                `deskripsi` = ?,
                `ciri_rahasia` = ?,
                `foto` = ?,
                `foto_2` = ?,
                `foto_3` = ?,
                `status` = ?
            WHERE `id` = ?
        ");
        $stmt->execute(array_merge($values, [$id]));
    }

    /**
     * Hapus laporan berdasarkan id.
     */
    public static function delete($pdo, $id)
    {
        $stmt = $pdo->prepare("DELETE FROM `laporan` WHERE `id` = ?");
        $stmt->execute([$id]);
    }

    /**
     * Perbarui status laporan.
     */
    public static function updateStatus($pdo, $id, $status)
    {
        $stmt = $pdo->prepare("UPDATE `laporan` SET `status` = ? WHERE `id` = ?");
        $stmt->execute([$status, $id]);
    }

    /**
     * Pastikan kolom foto_2 & foto_3 tersedia (migrasi ringan).
     */
    public static function ensureFotoColumns($pdo)
    {
        try {
            if (!$pdo->query("SHOW COLUMNS FROM `laporan` LIKE 'foto_2'")->fetch()) {
                $pdo->exec("ALTER TABLE `laporan` ADD COLUMN `foto_2` VARCHAR(255) DEFAULT NULL AFTER `foto`");
            }
            if (!$pdo->query("SHOW COLUMNS FROM `laporan` LIKE 'foto_3'")->fetch()) {
                $pdo->exec("ALTER TABLE `laporan` ADD COLUMN `foto_3` VARCHAR(255) DEFAULT NULL AFTER `foto_2`");
            }
        } catch (PDOException $e) {
            // Abaikan jika gagal mengecek kolom
        }
    }
}
