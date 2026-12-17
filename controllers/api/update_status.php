<?php
// ==============================================================================
// API Update Status Laporan
// Endpoint:
//   POST / PATCH / PUT controllers/api/update_status.php
// Body (JSON atau Form):
//   { "id": 1, "status": "Dikembalikan" }
// ==============================================================================

require_once __DIR__ . '/../../config/database.php';

header('Content-Type: application/json; charset=utf-8');

$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'POST' && $method !== 'PATCH' && $method !== 'PUT') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Metode HTTP harus POST, PUT, atau PATCH.'
    ]);
    exit;
}

$sessionUser = getSessionUser();
if (!$sessionUser || empty($sessionUser['email'])) {
    http_response_code(401);
    echo json_encode([
        'success' => false,
        'message' => 'Akses ditolak: Silakan login terlebih dahulu.'
    ]);
    exit;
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

$id = isset($inputData['id']) ? (int)$inputData['id'] : 0;
$status = trim($inputData['status'] ?? '');

$allowedStatuses = ['Hilang', 'Ditemukan', 'Diklaim', 'Dikembalikan'];

if ($id <= 0 || !in_array($status, $allowedStatuses, true)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'ID laporan tidak valid atau status tidak dikenali. Pilihan status: ' . implode(', ', $allowedStatuses)
    ]);
    exit;
}

try {
    $check = $pdo->prepare("SELECT `id`, `pelapor_email` FROM `laporan` WHERE `id` = ?");
    $check->execute([$id]);
    $item = $check->fetch();

    if (!$item) {
        http_response_code(404);
        echo json_encode([
            'success' => false,
            'message' => 'Laporan dengan ID ' . $id . ' tidak ditemukan.'
        ]);
        exit;
    }

    $role = strtolower($sessionUser['accessRole'] ?? 'user');
    $isPrivileged = in_array($role, ['admin', 'petugas'], true);
    $isOwner = !empty($item['pelapor_email']) && strtolower($sessionUser['email']) === strtolower($item['pelapor_email']);

    if (!$isPrivileged && !$isOwner) {
        http_response_code(403);
        echo json_encode([
            'success' => false,
            'message' => 'Akses ditolak: Hanya Admin, Petugas, atau pembuat laporan yang berhak mengubah status.'
        ]);
        exit;
    }

    $pdo->beginTransaction();

    $stmt = $pdo->prepare("UPDATE `laporan` SET `status` = ? WHERE `id` = ?");
    $stmt->execute([$status, $id]);

    if ($status === 'Dikembalikan') {
        $stmtOpenConvs = $pdo->prepare("SELECT `id` FROM `conversations` WHERE `laporan_id` = ? AND `status` != 'Selesai'");
        $stmtOpenConvs->execute([$id]);
        $openConvIds = $stmtOpenConvs->fetchAll(PDO::FETCH_COLUMN);

        if (!empty($openConvIds)) {
            $updConvs = $pdo->prepare("UPDATE `conversations` SET `status` = 'Selesai', `updated_at` = NOW() WHERE `laporan_id` = ? AND `status` != 'Selesai'");
            $updConvs->execute([$id]);

            $insSys = $pdo->prepare("INSERT INTO `messages` (`conversation_id`, `sender_email`, `sender_type`, `message`, `is_read`) VALUES (?, 'system', 'sys', ?, 1)");
            foreach ($openConvIds as $cid) {
                $insSys->execute([(int)$cid, 'Laporan barang ini telah ditandai selesai/dikembalikan.']);
            }
        }
    }

    $pdo->commit();

    echo json_encode([
        'success' => true,
        'message' => 'Status laporan berhasil diperbarui menjadi ' . $status . '.',
        'id'      => $id,
        'status'  => $status
    ]);
} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Gagal memperbarui status: ' . $e->getMessage()
    ]);
}
