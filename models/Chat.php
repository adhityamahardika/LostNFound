<?php
// ==============================================================================
// Model: Chat
// Seluruh query SQL untuk tabel `conversations` & `messages`.
// ==============================================================================

class Chat
{
    /**
     * Total pesan belum dibaca milik user (badge navbar).
     */
    public static function unreadCount($pdo, $userEmail)
    {
        $stmt = $pdo->prepare("
            SELECT COUNT(*) FROM `messages` m
            INNER JOIN `conversations` c ON c.id = m.conversation_id
            WHERE (LOWER(c.pelapor_email) = LOWER(?) OR LOWER(c.pengklaim_email) = LOWER(?))
              AND m.sender_type = 'user'
              AND LOWER(m.sender_email) != LOWER(?)
              AND m.is_read = 0
        ");
        $stmt->execute([$userEmail, $userEmail, $userEmail]);
        return (int)$stmt->fetchColumn();
    }

    /**
     * Ambil satu room percakapan beserta data laporan terkait.
     * @return array|false
     */
    public static function fetchWithItem($pdo, $convId)
    {
        $stmt = $pdo->prepare("
            SELECT c.*,
                   l.nama_barang, l.tanggal AS laporan_tanggal, l.lokasi AS laporan_lokasi,
                   l.status AS laporan_status, l.tipe AS laporan_tipe, l.foto AS laporan_foto
            FROM `conversations` c
            INNER JOIN `laporan` l ON l.id = c.laporan_id
            WHERE c.id = ?
            LIMIT 1
        ");
        $stmt->execute([$convId]);
        return $stmt->fetch();
    }

    /**
     * Ambil daftar percakapan (semua jika admin, milik user jika bukan).
     */
    public static function list($pdo, $isAdmin, $laporanFilter, $userEmail)
    {
        $sql = "
            SELECT c.*,
                   l.nama_barang, l.tanggal AS laporan_tanggal, l.lokasi AS laporan_lokasi,
                   l.status AS laporan_status, l.tipe AS laporan_tipe, l.foto AS laporan_foto,
                   (
                       SELECT m.message FROM `messages` m
                       WHERE m.conversation_id = c.id
                       ORDER BY m.id DESC LIMIT 1
                   ) AS last_message,
                   (
                       SELECT m.sender_email FROM `messages` m
                       WHERE m.conversation_id = c.id
                       ORDER BY m.id DESC LIMIT 1
                   ) AS last_sender_email,
                   (
                       SELECT m.sender_type FROM `messages` m
                       WHERE m.conversation_id = c.id
                       ORDER BY m.id DESC LIMIT 1
                   ) AS last_sender_type,
                   (
                       SELECT m.created_at FROM `messages` m
                       WHERE m.conversation_id = c.id
                       ORDER BY m.id DESC LIMIT 1
                   ) AS last_message_at,
                   (
                       SELECT COUNT(*) FROM `messages` m
                       WHERE m.conversation_id = c.id
                         AND m.sender_type = 'user'
                         AND LOWER(m.sender_email) != LOWER(:me_unread)
                         AND m.is_read = 0
                   ) AS unread_count
            FROM `conversations` c
            INNER JOIN `laporan` l ON l.id = c.laporan_id
        ";

        $conditions = [];
        $params = [':me_unread' => $userEmail];

        if (!$isAdmin) {
            $conditions[] = "(LOWER(c.pelapor_email) = LOWER(:me_owner) OR LOWER(c.pengklaim_email) = LOWER(:me_claimer))";
            $params[':me_owner'] = $userEmail;
            $params[':me_claimer'] = $userEmail;
        }

        if ($laporanFilter > 0) {
            $conditions[] = "c.laporan_id = :laporan_id";
            $params[':laporan_id'] = $laporanFilter;
        }

        if (!empty($conditions)) {
            $sql .= " WHERE " . implode(" AND ", $conditions);
        }
        $sql .= " ORDER BY COALESCE(last_message_at, c.updated_at) DESC, c.id DESC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    /**
     * Tandai pesan lawan bicara sebagai sudah dibaca.
     */
    public static function markMessagesRead($pdo, $convId, $userEmail)
    {
        $stmt = $pdo->prepare("
            UPDATE `messages`
            SET `is_read` = 1
            WHERE `conversation_id` = ?
              AND `sender_type` = 'user'
              AND LOWER(`sender_email`) != LOWER(?)
              AND `is_read` = 0
        ");
        $stmt->execute([$convId, $userEmail]);
    }

    /**
     * Ambil pesan baru (atau seluruh pesan bila after_id = 0).
     */
    public static function fetchMessages($pdo, $convId, $afterId)
    {
        $stmt = $pdo->prepare("
            SELECT * FROM `messages`
            WHERE `conversation_id` = ? AND `id` > ?
            ORDER BY `id` ASC
        ");
        $stmt->execute([$convId, $afterId]);
        return $stmt->fetchAll();
    }

    /**
     * Daftar id pesan milik user yang sudah dibaca lawan (✓ -> ✓✓).
     */
    public static function fetchReadIds($pdo, $convId, $userEmail)
    {
        $stmt = $pdo->prepare("
            SELECT `id` FROM `messages`
            WHERE `conversation_id` = ?
              AND `sender_type` = 'user'
              AND LOWER(`sender_email`) = LOWER(?)
              AND `is_read` = 1
        ");
        $stmt->execute([$convId, $userEmail]);
        return array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));
    }

    /**
     * Cek apakah ada room lain yang sudah Terverifikasi/Selesai untuk laporan ini.
     */
    public static function existsActiveForLaporan($pdo, $laporanId, $excludeConvId)
    {
        $stmt = $pdo->prepare("
            SELECT `id` FROM `conversations`
            WHERE `laporan_id` = ? AND `id` != ? AND `status` IN ('Terverifikasi', 'Selesai')
            LIMIT 1
        ");
        $stmt->execute([$laporanId, $excludeConvId]);
        return (bool)$stmt->fetch();
    }

    /**
     * Perbarui status room.
     */
    public static function updateStatus($pdo, $convId, $status)
    {
        $stmt = $pdo->prepare("UPDATE `conversations` SET `status` = ?, `updated_at` = NOW() WHERE `id` = ?");
        $stmt->execute([$status, $convId]);
    }

    /**
     * Tutup room lain untuk laporan yang sama (kecuali room tertentu).
     */
    public static function closeOtherConversations($pdo, $laporanId, $excludeConvId)
    {
        $stmt = $pdo->prepare("
            UPDATE `conversations` SET `status` = 'Selesai', `updated_at` = NOW()
            WHERE `laporan_id` = ? AND `id` != ? AND `status` != 'Selesai'
        ");
        $stmt->execute([$laporanId, $excludeConvId]);
    }

    /**
     * Tutup semua room terbuka untuk suatu laporan (dipakai update_status).
     */
    public static function closeConversationsForLaporan($pdo, $laporanId)
    {
        $stmt = $pdo->prepare("
            UPDATE `conversations` SET `status` = 'Selesai', `updated_at` = NOW()
            WHERE `laporan_id` = ? AND `status` != 'Selesai'
        ");
        $stmt->execute([$laporanId]);
    }

    /**
     * Ambil id room yang masih terbuka untuk suatu laporan.
     */
    public static function findOpenConversationIds($pdo, $laporanId)
    {
        $stmt = $pdo->prepare("SELECT `id` FROM `conversations` WHERE `laporan_id` = ? AND `status` != 'Selesai'");
        $stmt->execute([$laporanId]);
        return $stmt->fetchAll(PDO::FETCH_COLUMN);
    }

    /**
     * Cari room antara laporan & pengklaim (id atau false).
     */
    public static function findByLaporanPengklaim($pdo, $laporanId, $pengklaimEmail)
    {
        $stmt = $pdo->prepare("
            SELECT `id` FROM `conversations`
            WHERE `laporan_id` = ? AND LOWER(`pengklaim_email`) = LOWER(?)
            LIMIT 1
        ");
        $stmt->execute([$laporanId, $pengklaimEmail]);
        return $stmt->fetchColumn();
    }

    /**
     * Buat room baru. Mengembalikan id hasil insert.
     */
    public static function create($pdo, $laporanId, $pelaporEmail, $pelaporName, $pengklaimEmail, $pengklaimName)
    {
        $stmt = $pdo->prepare("
            INSERT INTO `conversations` (`laporan_id`, `pelapor_email`, `pelapor_name`, `pengklaim_email`, `pengklaim_name`, `status`)
            VALUES (?, ?, ?, ?, ?, 'Menunggu')
        ");
        $stmt->execute([
            $laporanId,
            $pelaporEmail,
            $pelaporName,
            $pengklaimEmail,
            $pengklaimName
        ]);
        return (int)$pdo->lastInsertId();
    }

    /**
     * Sisipkan pesan sistem.
     */
    public static function insertSystemMessage($pdo, $convId, $message)
    {
        $stmt = $pdo->prepare("INSERT INTO `messages` (`conversation_id`, `sender_email`, `sender_type`, `message`, `is_read`) VALUES (?, 'system', 'sys', ?, 1)");
        $stmt->execute([$convId, $message]);
    }

    /**
     * Sisipkan pesan user (dengan/tanpa lampiran). Mengembalikan id pesan.
     */
    public static function insertUserMessage($pdo, $convId, $email, $message, $attachment = null)
    {
        if ($attachment) {
            $stmt = $pdo->prepare("INSERT INTO `messages` (`conversation_id`, `sender_email`, `sender_type`, `message`, `attachment`, `is_read`) VALUES (?, ?, 'user', ?, ?, 0)");
            $stmt->execute([$convId, $email, $message, $attachment]);
        } else {
            $stmt = $pdo->prepare("INSERT INTO `messages` (`conversation_id`, `sender_email`, `sender_type`, `message`, `is_read`) VALUES (?, ?, 'user', ?, 0)");
            $stmt->execute([$convId, $email, $message]);
        }
        return (int)$pdo->lastInsertId();
    }

    /**
     * Sentuh updated_at room.
     */
    public static function touch($pdo, $convId)
    {
        $stmt = $pdo->prepare("UPDATE `conversations` SET `updated_at` = NOW() WHERE `id` = ?");
        $stmt->execute([$convId]);
    }

    /**
     * Ambil satu pesan berdasarkan id.
     * @return array|false
     */
    public static function findMessageById($pdo, $msgId)
    {
        $stmt = $pdo->prepare("SELECT * FROM `messages` WHERE `id` = ?");
        $stmt->execute([$msgId]);
        return $stmt->fetch();
    }

    /**
     * Pastikan kolom attachment pada messages tersedia (migrasi ringan).
     */
    public static function ensureAttachmentColumn($pdo)
    {
        try {
            $colCheck = $pdo->query("SHOW COLUMNS FROM `messages` LIKE 'attachment'");
            if (!$colCheck->fetch()) {
                $pdo->exec("ALTER TABLE `messages` ADD COLUMN `attachment` VARCHAR(255) DEFAULT NULL AFTER `message`");
            }
        } catch (PDOException $e) {
            // Abaikan jika gagal memeriksa/mengubah skema
        }
    }
}
