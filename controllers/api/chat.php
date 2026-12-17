<?php
// ==============================================================================
// API Chat (Percakapan & Pesan Antar Pengguna LostnFound)
// Endpoint:
//   GET  controllers/api/chat.php                       -> Daftar percakapan user aktif
//   GET  controllers/api/chat.php?action=unread_count   -> Total pesan belum dibaca
//   GET  controllers/api/chat.php?conversation_id=1     -> Detail room + semua pesan
//   GET  controllers/api/chat.php?conversation_id=1&after_id=5 -> Delta polling pesan baru
//   POST controllers/api/chat.php?action=start          -> Mulai/buka room untuk laporan_id
//   POST controllers/api/chat.php?action=send           -> Kirim pesan baru ke room
//   POST/PATCH controllers/api/chat.php?action=update_status -> Verifikasi klaim / Selesai
// ==============================================================================

require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../models/Laporan.php';
require_once __DIR__ . '/../../models/Chat.php';

header('Content-Type: application/json; charset=utf-8');

initAuthSession();
$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

$sessionUser = getSessionUser();
if (!$sessionUser || empty($sessionUser['email'])) {
    sendChatError(401, 'Silakan masuk terlebih dahulu untuk mengakses fitur pesan.');
}

$inputData = $_POST;
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
if (stripos($contentType, 'application/json') !== false) {
    $raw = file_get_contents('php://input');
    $json = json_decode($raw, true);
    if (is_array($json)) {
        $inputData = array_merge($inputData, $json);
    }
}

$action = strtolower(trim($_GET['action'] ?? $inputData['action'] ?? ''));

// ==============================================================================
// 1. GET Requests
// ==============================================================================
if ($method === 'GET') {
    // A. Jumlah pesan belum dibaca untuk badge navbar
    if ($action === 'unread_count') {
        $unread = Chat::unreadCount($pdo, $sessionUser['email']);
        echo json_encode([
            'success' => true,
            'unread'  => $unread
        ]);
        exit;
    }

    // B. Ambil isi pesan di satu room (mendukung delta polling ?after_id=)
    if (!empty($_GET['conversation_id'])) {
        $convId  = (int)$_GET['conversation_id'];
        $afterId = isset($_GET['after_id']) ? (int)$_GET['after_id'] : 0;

        $conv = Chat::fetchWithItem($pdo, $convId);
        if (!$conv) {
            sendChatError(404, 'Percakapan tidak ditemukan.');
        }

        if (!canAccessConversation($conv, $sessionUser)) {
            sendChatError(403, 'Akses ditolak: Anda tidak tergabung dalam percakapan ini.');
        }

        // Tandai pesan dari lawan bicara sebagai sudah dibaca
        Chat::markMessagesRead($pdo, $convId, $sessionUser['email']);

        // Ambil pesan baru (atau seluruh pesan bila after_id = 0)
        $msgRows = Chat::fetchMessages($pdo, $convId, $afterId);

        // Daftar ID pesan milik user ini yang sudah dibaca lawan (untuk update ✓ -> ✓✓)
        $readIds = Chat::fetchReadIds($pdo, $convId, $sessionUser['email']);

        $formattedConv = formatConversation($conv, $sessionUser['email']);
        $formattedMsgs = array_map(function ($m) use ($sessionUser) {
            return formatMessage($m, $sessionUser['email']);
        }, $msgRows);

        echo json_encode([
            'success'      => true,
            'conversation' => $formattedConv,
            'messages'     => $formattedMsgs,
            'read_ids'     => $readIds
        ]);
        exit;
    }

    // C. Ambil daftar semua percakapan milik user (atau semua jika Admin)
    $isAdmin = (strtolower($sessionUser['accessRole'] ?? '') === 'admin');
    $laporanFilter = !empty($_GET['laporan_id']) ? (int)$_GET['laporan_id'] : 0;

    $rows = Chat::list($pdo, $isAdmin, $laporanFilter, $sessionUser['email']);

    $data = array_map(function ($row) use ($sessionUser) {
        return formatConversation($row, $sessionUser['email']);
    }, $rows);

    echo json_encode([
        'success' => true,
        'count'   => count($data),
        'data'    => $data
    ]);
    exit;
}

// ==============================================================================
// 2. POST / PATCH: Mulai Room, Kirim Pesan, atau Update Status Verifikasi
// ==============================================================================
if ($method === 'POST' || $method === 'PATCH') {
    // A. Update status verifikasi klaim / serah terima
    if ($action === 'update_status') {
        $convId    = (int)($inputData['conversation_id'] ?? 0);
        $newStatus = trim($inputData['status'] ?? '');

        if ($convId <= 0 || !in_array($newStatus, ['Terverifikasi', 'Selesai'], true)) {
            sendChatError(400, 'ID percakapan atau status tidak valid.');
        }

        $conv = Chat::fetchWithItem($pdo, $convId);
        if (!$conv) {
            sendChatError(404, 'Percakapan tidak ditemukan.');
        }

        $role = strtolower($sessionUser['accessRole'] ?? 'user');
        $isPrivileged = in_array($role, ['admin', 'petugas'], true);
        $isOwner = strtolower($conv['pelapor_email']) === strtolower($sessionUser['email']);

        if (!$isPrivileged && !$isOwner) {
            sendChatError(403, 'Hanya penemu/pelapor atau petugas yang dapat memverifikasi klaim ini.');
        }

        $currentLaporanStatus = trim((string)($conv['laporan_status'] ?? ''));
        $isLostReport = (($conv['laporan_tipe'] ?? 'Ditemukan') === 'Hilang');

        if ($currentLaporanStatus === 'Dikembalikan' || ($conv['status'] ?? '') === 'Selesai') {
            sendChatError(400, 'Barang ini sudah ditandai dikembalikan.');
        }

        if ($newStatus === 'Terverifikasi') {
            if (($conv['status'] ?? '') !== 'Menunggu') {
                sendChatError(400, 'Percakapan ini sudah diverifikasi sebelumnya.');
            }
            if (Chat::existsActiveForLaporan($pdo, $conv['laporan_id'], $convId)) {
                sendChatError(409, 'Barang ini sudah terverifikasi di percakapan lain.');
            }
            if ((!$isLostReport && $currentLaporanStatus === 'Diklaim') || ($isLostReport && $currentLaporanStatus === 'Ditemukan')) {
                sendChatError(409, 'Status barang sudah diproses pada percakapan lain.');
            }
        } elseif ($newStatus === 'Selesai') {
            if (($conv['status'] ?? '') === 'Menunggu') {
                if (Chat::existsActiveForLaporan($pdo, $conv['laporan_id'], $convId)) {
                    sendChatError(409, 'Barang ini sedang diproses di percakapan lain.');
                }
            }
        }

        try {
            $pdo->beginTransaction();

            Chat::updateStatus($pdo, $convId, $newStatus);

            if ($newStatus === 'Selesai') {
                $laporanStatus = 'Dikembalikan';
                $sysText = 'Barang telah ditandai dikembalikan kepada pemiliknya. Terima kasih telah menggunakan LostnFound!';
                // Tutup percakapan lain untuk laporan yang sama jika masih terbuka
                Chat::closeOtherConversations($pdo, $conv['laporan_id'], $convId);
            } elseif ($isLostReport) {
                $laporanStatus = 'Ditemukan';
                $sysText = 'Pemilik telah mengonfirmasi penemuan barang! Silakan lanjutkan koordinasi waktu dan tempat serah terima.';
            } else {
                $laporanStatus = 'Diklaim';
                $sysText = 'Penemu telah menyetujui verifikasi klaim! Silakan sepakati lokasi dan waktu serah terima di area kampus.';
            }

            Laporan::updateStatus($pdo, $conv['laporan_id'], $laporanStatus);

            Chat::insertSystemMessage($pdo, $convId, $sysText);

            $pdo->commit();

            $freshConv = Chat::fetchWithItem($pdo, $convId);
            echo json_encode([
                'success'      => true,
                'message'      => 'Status berhasil diperbarui.',
                'conversation' => formatConversation($freshConv, $sessionUser['email'])
            ]);
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            sendChatError(500, 'Gagal memperbarui status percakapan: ' . $e->getMessage());
        }
        exit;
    }

    // B. Mulai atau ambil percakapan untuk suatu laporan (dari klaim.php / detail.php)
    if ($action === 'start') {
        $laporanId    = (int)($inputData['laporan_id'] ?? $inputData['id'] ?? 0);
        $ciriRahasia  = trim($inputData['ciri_rahasia'] ?? '');
        $lokasiTemuan = trim($inputData['lokasi_temuan'] ?? '');
        $catatan      = trim($inputData['catatan'] ?? '');

        if ($laporanId <= 0) {
            sendChatError(400, 'ID laporan tidak valid.');
        }

        $laporan = Laporan::findById($pdo, $laporanId);

        if (!$laporan) {
            sendChatError(404, 'Laporan barang tidak ditemukan.');
        }

        $isLostReport = (($laporan['tipe'] ?? 'Ditemukan') === 'Hilang');
        $pelaporEmail = trim($laporan['pelapor_email'] ?? '');
        $pelaporName  = trim($laporan['pelapor_name'] ?? 'Civitas Kampus');
        if ($pelaporEmail === '') {
            $pelaporEmail = 'admin@kampus.ac.id';
            $pelaporName  = 'Admin LostnFound';
        }

        if (strtolower($pelaporEmail) === strtolower($sessionUser['email'])) {
            $selfErr = $isLostReport
                ? 'Anda tidak dapat melaporkan penemuan pada laporan yang Anda buat sendiri.'
                : 'Anda tidak dapat mengajukan klaim pada laporan yang Anda buat sendiri.';
            sendChatError(400, $selfErr);
        }

        $laporanStatus = trim($laporan['status'] ?? '');
        if ($laporanStatus === 'Dikembalikan') {
            sendChatError(400, 'Barang ini sudah dikembalikan kepada pemiliknya, pengajuan baru tidak lagi diterima.');
        }

        try {
            // Cek apakah room antara barang & pengklaim/penemu ini sudah ada
            $existingId = Chat::findByLaporanPengklaim($pdo, $laporanId, $sessionUser['email']);

            $convId = $existingId ? (int)$existingId : 0;

            if ($convId === 0) {
                if (!$isLostReport && $laporanStatus === 'Diklaim') {
                    sendChatError(400, 'Barang ini sedang dalam proses verifikasi klaim dengan pengklaim lain.');
                }
                if ($isLostReport && $laporanStatus === 'Ditemukan') {
                    sendChatError(400, 'Barang hilang ini sudah dikonfirmasi ditemukan dan sedang dalam proses serah terima.');
                }
            }

            // Validasi & simpan lampiran bukti bila diunggah
            $attachmentPath = handleChatAttachmentUpload('bukti');
            if ($attachmentPath === '' && isset($_FILES['attachment'])) {
                $attachmentPath = handleChatAttachmentUpload('attachment');
            }
            if (!empty($attachmentPath)) {
                Chat::ensureAttachmentColumn($pdo);
            }

            $pdo->beginTransaction();

            if ($convId === 0) {
                $convId = Chat::create($pdo, $laporanId, $pelaporEmail, $pelaporName, $sessionUser['email'], $sessionUser['name']);

                $sysMsg = $isLostReport
                    ? 'Kabar penemuan dikirim untuk "' . $laporan['nama_barang'] . '". Silakan koordinasikan verifikasi dan serah terima dengan pemilik.'
                    : 'Klaim diajukan untuk "' . $laporan['nama_barang'] . '". Sebutkan ciri yang tidak terlihat di foto untuk verifikasi.';
                Chat::insertSystemMessage($pdo, $convId, $sysMsg);
            }

            // Kirim pesan pembuka sesuai jenis laporan (Hilang vs Ditemukan)
            $detailInfo = $isLostReport ? ($lokasiTemuan !== '' ? $lokasiTemuan : $ciriRahasia) : $ciriRahasia;
            if ($detailInfo !== '' || !empty($attachmentPath)) {
                $claimText = $isLostReport
                    ? 'Halo, saya menemukan barang "' . $laporan['nama_barang'] . '" yang Anda laporkan hilang. Info lokasi/penitipan: ' . ($detailInfo !== '' ? $detailInfo : '(Lihat lampiran)')
                    : 'Halo, saya mengajukan klaim kepemilikan untuk "' . $laporan['nama_barang'] . '". Ciri khusus barang: ' . ($detailInfo !== '' ? $detailInfo : '(Lihat lampiran)');
                if ($catatan !== '') {
                    $claimText .= "\nCatatan tambahan: " . $catatan;
                }

                Chat::insertUserMessage($pdo, $convId, $sessionUser['email'], $claimText, $attachmentPath);

                Chat::touch($pdo, $convId);
            }

            $pdo->commit();

            $freshConv = Chat::fetchWithItem($pdo, $convId);
            echo json_encode([
                'success'         => true,
                'conversation_id' => $convId,
                'conversation'    => formatConversation($freshConv, $sessionUser['email'])
            ]);
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            sendChatError(500, 'Gagal membuka ruang percakapan: ' . $e->getMessage());
        }
        exit;
    }

    // C. Kirim pesan baru ke conversation
    if ($action === 'send' || $action === '') {
        $convId  = (int)($inputData['conversation_id'] ?? 0);
        $message = trim((string)($inputData['message'] ?? ''));

        if ($convId <= 0) {
            sendChatError(400, 'ID percakapan tidak valid.');
        }

        if ($message === '') {
            sendChatError(400, 'Pesan tidak boleh kosong.');
        }

        $msgLen = function_exists('mb_strlen') ? mb_strlen($message, 'UTF-8') : strlen($message);
        if ($msgLen > 2000) {
            sendChatError(400, 'Pesan terlalu panjang (maksimal 2000 karakter).');
        }

        $conv = Chat::fetchWithItem($pdo, $convId);
        if (!$conv) {
            sendChatError(404, 'Percakapan tidak ditemukan.');
        }

        if (!canAccessConversation($conv, $sessionUser)) {
            sendChatError(403, 'Akses ditolak: Anda tidak berhak mengirim pesan ke percakapan ini.');
        }

        try {
            $pdo->beginTransaction();

            $msgId = Chat::insertUserMessage($pdo, $convId, $sessionUser['email'], $message);

            Chat::touch($pdo, $convId);

            $pdo->commit();

            $msgRow = Chat::findMessageById($pdo, $msgId);

            http_response_code(201);
            echo json_encode([
                'success' => true,
                'message' => formatMessage($msgRow, $sessionUser['email'])
            ]);
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            sendChatError(500, 'Gagal mengirim pesan: ' . $e->getMessage());
        }
        exit;
    }

    sendChatError(400, 'Aksi chat tidak dikenal.');
}

sendChatError(405, 'Metode HTTP tidak diizinkan.');


// ==============================================================================
// Helper Functions
// ==============================================================================

function sendChatError($statusCode, $message) {
    http_response_code($statusCode);
    echo json_encode([
        'success' => false,
        'message' => $message
    ]);
    exit;
}

function canAccessConversation($conv, $user) {
    if (!$conv || !$user) return false;
    if (strtolower($user['accessRole'] ?? '') === 'admin') return true;
    $me = strtolower($user['email']);
    return strtolower($conv['pelapor_email']) === $me || strtolower($conv['pengklaim_email']) === $me;
}

function formatConversation($row, $viewerEmail) {
    $isOwner = strtolower($row['pelapor_email']) === strtolower($viewerEmail);
    $isLostReport = (($row['laporan_tipe'] ?? 'Ditemukan') === 'Hilang');
    $otherName = $isOwner ? $row['pengklaim_name'] : $row['pelapor_name'];

    if ($isLostReport) {
        $otherRoleLabel = $isOwner ? 'Penemu · identitas dijaga' : 'Pemilik Barang · identitas dijaga';
    } else {
        $otherRoleLabel = $isOwner ? 'Pengklaim · identitas dijaga' : 'Penemu / Pelapor · identitas dijaga';
    }

    $tglKode = str_replace('-', '', $row['laporan_tanggal'] ?? '20261001');
    $itemCode = 'LF-' . $tglKode . '-' . str_pad((string)$row['laporan_id'], 3, '0', STR_PAD_LEFT);

    $lastAt = $row['last_message_at'] ?? $row['updated_at'] ?? $row['created_at'];
    $lastFromMe = !empty($row['last_sender_email'])
        && ($row['last_sender_type'] ?? 'user') === 'user'
        && strtolower($row['last_sender_email']) === strtolower($viewerEmail);

    return [
        'id'              => (int)$row['id'],
        'laporanId'       => (int)$row['laporan_id'],
        'laporanTipe'     => $row['laporan_tipe'] ?? 'Ditemukan',
        'itemCode'        => $itemCode,
        'itemTitle'       => $row['nama_barang'] ?? 'Barang',
        'itemLokasi'      => $row['laporan_lokasi'] ?? '-',
        'itemStatus'      => $row['laporan_status'] ?? 'Ditemukan',
        'status'          => $row['status'] ?? 'Menunggu',
        'isOwner'         => $isOwner,
        'otherName'       => $otherName ?: 'Civitas Kampus',
        'otherRoleLabel'  => $otherRoleLabel,
        'unread'          => (int)($row['unread_count'] ?? 0),
        'lastMessage'     => $row['last_message'] ?? '',
        'lastFromMe'      => $lastFromMe,
        'updatedTs'       => $lastAt ? (strtotime($lastAt) * 1000) : (time() * 1000)
    ];
}

function formatMessage($row, $viewerEmail) {
    if (($row['sender_type'] ?? 'user') === 'sys') {
        $from = 'sys';
    } elseif (strtolower($row['sender_email']) === strtolower($viewerEmail)) {
        $from = 'me';
    } else {
        $from = 'them';
    }

    return [
        'id'         => (int)$row['id'],
        'from'       => $from,
        'text'       => $row['message'],
        'attachment' => $row['attachment'] ?? null,
        'read'       => (bool)$row['is_read'],
        'ts'         => strtotime($row['created_at']) * 1000
    ];
}

function handleChatAttachmentUpload($fieldName) {
    if (!isset($_FILES[$fieldName]) || $_FILES[$fieldName]['error'] === UPLOAD_ERR_NO_FILE) {
        return '';
    }

    $file = $_FILES[$fieldName];
    if ($file['error'] !== UPLOAD_ERR_OK) {
        sendChatError(400, 'Gagal mengunggah file bukti (kode error: ' . $file['error'] . ').');
    }

    if ($file['size'] > 5 * 1024 * 1024) {
        sendChatError(400, 'Ukuran file bukti maksimal 5 MB.');
    }

    $mimeMap = [
        'image/jpeg' => 'jpg',
        'image/jpg'  => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp'
    ];
    $fileInfo = @getimagesize($file['tmp_name']);
    $mime = $fileInfo['mime'] ?? '';
    if (!$fileInfo || !isset($mimeMap[$mime])) {
        sendChatError(400, 'Format file bukti harus gambar JPG, PNG, atau WebP.');
    }

    $uploadDir = __DIR__ . '/../../assets/uploads/';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0777, true);
    }

    $fileName = 'chat_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $mimeMap[$mime];
    $targetPath = $uploadDir . $fileName;

    if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
        sendChatError(500, 'Gagal menyimpan file bukti ke server.');
    }

    return 'assets/uploads/' . $fileName;
}
