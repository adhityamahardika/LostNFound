<?php
// ==============================================================================
// API Autentikasi (Login, OTP Email Kampus, Logout, Cek Sesi)
// Endpoint:
//   GET    Backend/api/auth.php?action=me         -> Cek sesi aktif saat ini
//   POST   Backend/api/auth.php?action=login      -> Masuk dengan Email Kampus/ID & sandi
//   POST   Backend/api/auth.php?action=send_otp   -> Validasi data daftar & kirim OTP ke email kampus
//   POST   Backend/api/auth.php?action=resend_otp -> Kirim ulang OTP pendaftaran tertunda
//   POST   Backend/api/auth.php?action=verify_otp -> Verifikasi OTP 6 digit & aktifkan akun
//   POST   Backend/api/auth.php?action=logout     -> Keluar & hapus sesi
//   DELETE Backend/api/auth.php                   -> Keluar & hapus sesi
// ==============================================================================

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/mailer.php';

header('Content-Type: application/json; charset=utf-8');

const OTP_TTL_SECONDS = 600;             // 10 menit
const OTP_RESEND_COOLDOWN_SECONDS = 60;  // 60 detik
const OTP_MAX_ATTEMPTS = 5;

initAuthSession();
$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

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
// 1. GET / Cek Sesi Aktif
// ==============================================================================
if ($method === 'GET') {
    $sessionUser = getSessionUser();

    if ($action === 'users') {
        if (!$sessionUser) {
            sendAuthError(401, 'Silakan login terlebih dahulu.');
        }
        if (strtolower((string)($sessionUser['accessRole'] ?? '')) !== 'admin') {
            sendAuthError(403, 'Akses ditolak: hanya admin yang dapat melihat daftar pengguna.');
        }
        try {
            $stmtUsers = $pdo->query("
                SELECT `id`, `name`, `initials`, `email`, `role`, `access_role`, `phone`, `email_verified_at`, `created_at`
                FROM `users`
                ORDER BY `id` DESC
            ");
            $rows = $stmtUsers->fetchAll();
            $users = array_map(function ($row) {
                return formatUserPayload($row);
            }, $rows);
            echo json_encode([
                'success' => true,
                'data'    => $users
            ]);
        } catch (PDOException $e) {
            sendAuthError(500, 'Gagal memuat daftar pengguna: ' . $e->getMessage());
        }
        exit;
    }

    if (!$sessionUser) {
        echo json_encode([
            'success'       => true,
            'authenticated' => false,
            'user'          => null
        ]);
        exit;
    }

    // Sinkronkan data user terbaru dari database
    try {
        $stmt = $pdo->prepare("SELECT * FROM `users` WHERE `id` = ? LIMIT 1");
        $stmt->execute([$sessionUser['id']]);
        $row = $stmt->fetch();
        if (!$row) {
            clearAuthSession();
            echo json_encode([
                'success'       => true,
                'authenticated' => false,
                'user'          => null
            ]);
            exit;
        }
        $freshUser = formatUserPayload($row);
        $_SESSION['user'] = $freshUser;

        echo json_encode([
            'success'       => true,
            'authenticated' => true,
            'user'          => $freshUser
        ]);
    } catch (PDOException $e) {
        sendAuthError(500, 'Gagal memeriksa sesi pengguna: ' . $e->getMessage());
    }
    exit;
}

// ==============================================================================
// 2. DELETE / Logout
// ==============================================================================
if ($method === 'DELETE' || ($method === 'POST' && $action === 'logout')) {
    clearAuthSession();
    echo json_encode([
        'success' => true,
        'message' => 'Berhasil keluar dari akun.'
    ]);
    exit;
}

// ==============================================================================
// 3. POST: Login atau Alur Pendaftaran OTP
// ==============================================================================
if ($method === 'POST') {
    if ($action === 'send_otp' || $action === 'register') {
        handleSendOtp($pdo, $inputData);
        exit;
    }

    if ($action === 'resend_otp') {
        handleResendOtp($pdo, $inputData);
        exit;
    }

    if ($action === 'verify_otp') {
        handleVerifyOtp($pdo, $inputData);
        exit;
    }

    if ($action === 'login' || $action === '') {
        handleLogin($pdo, $inputData);
        exit;
    }

    sendAuthError(400, 'Aksi autentikasi tidak dikenal.');
}

sendAuthError(405, 'Metode HTTP tidak diizinkan.');


// ==============================================================================
// Helper Functions
// ==============================================================================

function sendAuthError($statusCode, $message, array $extra = []) {
    http_response_code($statusCode);
    echo json_encode(array_merge([
        'success' => false,
        'message' => $message
    ], $extra));
    exit;
}

function clearAuthSession() {
    initAuthSession();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $params['path'],
            $params['domain'],
            $params['secure'],
            $params['httponly']
        );
    }
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_destroy();
    }
}

function computeInitials($name) {
    $words = preg_split('/\s+/', trim($name));
    $initials = '';
    foreach ($words as $w) {
        if ($w !== '') {
            $initials .= strtoupper(substr($w, 0, 1));
        }
        if (strlen($initials) >= 2) break;
    }
    return $initials ?: 'US';
}

function validateCampusEmailOrExit($email) {
    $mailCfg = getMailConfig();
    $allowedDomains = $mailCfg['allowed_email_domains'] ?? ['student.unud.ac.id'];
    $allowedDomains = array_map('strtolower', (array)$allowedDomains);

    $emailDomain = strtolower(substr((string)strrchr($email, '@'), 1));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !in_array($emailDomain, $allowedDomains, true)) {
        $domainLabels = implode(' / ', array_map(function ($d) {
            return '@' . $d;
        }, $allowedDomains));
        sendAuthError(400, "Gunakan email kampus yang valid ({$domainLabels}).");
    }
}

function ensureEmailNotRegistered($pdo, $email) {
    $check = $pdo->prepare("SELECT `id` FROM `users` WHERE LOWER(`email`) = LOWER(?) LIMIT 1");
    $check->execute([$email]);
    if ($check->fetch()) {
        sendAuthError(409, 'Email tersebut sudah terdaftar. Silakan masuk.');
    }
}

function generateOtpCode() {
    return str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
}

function handleLogin($pdo, $inputData) {
    $email    = strtolower(trim($inputData['identifier'] ?? $inputData['email'] ?? ''));
    $password = (string)($inputData['password'] ?? '');

    if ($email === '' || $password === '') {
        sendAuthError(400, 'Email kampus dan kata sandi wajib diisi.');
    }

    try {
        $stmt = $pdo->prepare("
            SELECT * FROM `users`
            WHERE LOWER(`email`) = LOWER(?)
            LIMIT 1
        ");
        $stmt->execute([$email]);
        $row = $stmt->fetch();

        if (!$row || !password_verify($password, $row['password_hash'])) {
            sendAuthError(401, 'Email kampus atau kata sandi salah.');
        }

        initAuthSession();
        if (session_status() === PHP_SESSION_ACTIVE) {
            session_regenerate_id(true);
        }

        $userPayload = formatUserPayload($row);
        $_SESSION['user'] = $userPayload;

        echo json_encode([
            'success' => true,
            'message' => 'Login berhasil.',
            'user'    => $userPayload
        ]);
    } catch (PDOException $e) {
        sendAuthError(500, 'Gagal melakukan login: ' . $e->getMessage());
    }
}

function handleSendOtp($pdo, $inputData) {
    $name     = trim($inputData['nama'] ?? $inputData['name'] ?? '');
    $email    = strtolower(trim($inputData['email'] ?? ''));
    $password = (string)($inputData['password'] ?? '');
    $phone    = trim($inputData['phone'] ?? '');

    if ($name === '' || $email === '' || $password === '') {
        sendAuthError(400, 'Nama lengkap, email kampus, dan kata sandi wajib diisi.');
    }

    validateCampusEmailOrExit($email);

    if (strlen($password) < 8) {
        sendAuthError(400, 'Kata sandi minimal 8 karakter.');
    }

    try {
        ensureEmailNotRegistered($pdo, $email);

        $stmtCooldown = $pdo->prepare("
            SELECT `id`, TIMESTAMPDIFF(SECOND, `last_sent_at`, NOW()) AS `elapsed_seconds`
            FROM `email_otps`
            WHERE LOWER(`email`) = LOWER(?)
            LIMIT 1
        ");
        $stmtCooldown->execute([$email]);
        $existingPending = $stmtCooldown->fetch();

        if ($existingPending && $existingPending['elapsed_seconds'] !== null) {
            $elapsed = (int)$existingPending['elapsed_seconds'];
            if ($elapsed < OTP_RESEND_COOLDOWN_SECONDS) {
                $wait = OTP_RESEND_COOLDOWN_SECONDS - $elapsed;
                sendAuthError(
                    429,
                    "Tunggu {$wait} detik sebelum meminta kode OTP lagi.",
                    ['retryAfter' => $wait]
                );
            }
        }

        $otpCode      = generateOtpCode();
        $otpHash      = password_hash($otpCode, PASSWORD_DEFAULT);
        $passwordHash = password_hash($password, PASSWORD_DEFAULT);

        $pdo->beginTransaction();

        $upsert = $pdo->prepare("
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
        $upsert->execute([
            $email,
            $name,
            $passwordHash,
            $phone ?: null,
            $otpHash,
            OTP_TTL_SECONDS
        ]);

        sendCampusOtpEmail($email, $name, $otpCode, (int)(OTP_TTL_SECONDS / 60));

        $pdo->commit();

        echo json_encode([
            'success'   => true,
            'message'   => "Kode OTP 6 digit telah dikirim ke {$email}.",
            'email'     => $email,
            'expiresIn' => OTP_TTL_SECONDS,
            'cooldown'  => OTP_RESEND_COOLDOWN_SECONDS
        ]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        sendAuthError(500, 'Gagal mengirim OTP verifikasi: ' . $e->getMessage());
    }
}

function handleResendOtp($pdo, $inputData) {
    $email = strtolower(trim($inputData['email'] ?? ''));
    if ($email === '') {
        sendAuthError(400, 'Email kampus wajib diisi.');
    }

    validateCampusEmailOrExit($email);

    try {
        ensureEmailNotRegistered($pdo, $email);

        $stmt = $pdo->prepare("
            SELECT `id`, `name`, TIMESTAMPDIFF(SECOND, `last_sent_at`, NOW()) AS `elapsed_seconds`
            FROM `email_otps`
            WHERE LOWER(`email`) = LOWER(?)
            LIMIT 1
        ");
        $stmt->execute([$email]);
        $pending = $stmt->fetch();

        if (!$pending) {
            sendAuthError(404, 'Sesi pendaftaran tidak ditemukan. Silakan isi formulir daftar kembali.');
        }

        if ($pending['elapsed_seconds'] !== null) {
            $elapsed = (int)$pending['elapsed_seconds'];
            if ($elapsed < OTP_RESEND_COOLDOWN_SECONDS) {
                $wait = OTP_RESEND_COOLDOWN_SECONDS - $elapsed;
                sendAuthError(
                    429,
                    "Tunggu {$wait} detik sebelum mengirim ulang kode OTP.",
                    ['retryAfter' => $wait]
                );
            }
        }

        $otpCode = generateOtpCode();
        $otpHash = password_hash($otpCode, PASSWORD_DEFAULT);

        $pdo->beginTransaction();

        $update = $pdo->prepare("
            UPDATE `email_otps`
            SET `otp_hash`     = ?,
                `attempts`     = 0,
                `sent_count`   = `sent_count` + 1,
                `last_sent_at` = NOW(),
                `expires_at`   = DATE_ADD(NOW(), INTERVAL ? SECOND)
            WHERE `id` = ?
        ");
        $update->execute([$otpHash, OTP_TTL_SECONDS, $pending['id']]);

        sendCampusOtpEmail($email, $pending['name'], $otpCode, (int)(OTP_TTL_SECONDS / 60));

        $pdo->commit();

        echo json_encode([
            'success'   => true,
            'message'   => "Kode OTP baru telah dikirim ke {$email}.",
            'email'     => $email,
            'expiresIn' => OTP_TTL_SECONDS,
            'cooldown'  => OTP_RESEND_COOLDOWN_SECONDS
        ]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        sendAuthError(500, 'Gagal mengirim ulang OTP: ' . $e->getMessage());
    }
}

function handleVerifyOtp($pdo, $inputData) {
    $email = strtolower(trim($inputData['email'] ?? ''));
    $otp   = preg_replace('/\s+/', '', (string)($inputData['otp'] ?? ''));

    if ($email === '' || $otp === '') {
        sendAuthError(400, 'Email kampus dan kode OTP wajib diisi.');
    }

    validateCampusEmailOrExit($email);

    if (!preg_match('/^\d{6}$/', $otp)) {
        sendAuthError(400, 'Kode OTP harus berupa 6 digit angka.');
    }

    try {
        ensureEmailNotRegistered($pdo, $email);

        $stmt = $pdo->prepare("
            SELECT *, (`expires_at` < NOW()) AS `is_expired`
            FROM `email_otps`
            WHERE LOWER(`email`) = LOWER(?)
            LIMIT 1
        ");
        $stmt->execute([$email]);
        $pending = $stmt->fetch();

        if (!$pending) {
            sendAuthError(404, 'Permintaan OTP tidak ditemukan. Silakan isi formulir daftar kembali.');
        }

        if ((int)$pending['is_expired'] === 1) {
            sendAuthError(400, 'Kode OTP sudah kedaluwarsa. Silakan klik Kirim Ulang OTP.');
        }

        $attempts = (int)$pending['attempts'];
        if ($attempts >= OTP_MAX_ATTEMPTS) {
            sendAuthError(429, 'Terlalu banyak percobaan OTP yang salah. Silakan klik Kirim Ulang OTP untuk membuat kode baru.');
        }

        if (!password_verify($otp, $pending['otp_hash'])) {
            $newAttempts = $attempts + 1;
            $inc = $pdo->prepare("UPDATE `email_otps` SET `attempts` = ? WHERE `id` = ?");
            $inc->execute([$newAttempts, $pending['id']]);
            $remaining = max(0, OTP_MAX_ATTEMPTS - $newAttempts);
            if ($remaining === 0) {
                sendAuthError(429, 'Kode OTP salah dan batas percobaan habis. Silakan klik Kirim Ulang OTP.');
            }
            sendAuthError(400, "Kode OTP tidak sesuai. Sisa percobaan: {$remaining} kali.");
        }

        $pdo->beginTransaction();

        $initials = computeInitials($pending['name']);
        $insertUser = $pdo->prepare("
            INSERT INTO `users` (`name`, `initials`, `email`, `password_hash`, `role`, `access_role`, `phone`, `email_verified_at`)
            VALUES (?, ?, ?, ?, 'Mahasiswa', 'user', ?, NOW())
        ");
        $insertUser->execute([
            $pending['name'],
            $initials,
            $pending['email'],
            $pending['password_hash'],
            $pending['phone'] ?: null
        ]);

        $newId = (int)$pdo->lastInsertId();

        $delOtp = $pdo->prepare("DELETE FROM `email_otps` WHERE `id` = ?");
        $delOtp->execute([$pending['id']]);

        $pdo->commit();

        $stmtGet = $pdo->prepare("SELECT * FROM `users` WHERE `id` = ? LIMIT 1");
        $stmtGet->execute([$newId]);
        $userPayload = formatUserPayload($stmtGet->fetch());

        initAuthSession();
        if (session_status() === PHP_SESSION_ACTIVE) {
            session_regenerate_id(true);
        }
        $_SESSION['user'] = $userPayload;

        http_response_code(201);
        echo json_encode([
            'success' => true,
            'message' => 'Email kampus berhasil diverifikasi dan akun telah aktif.',
            'user'    => $userPayload
        ]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        sendAuthError(500, 'Gagal memverifikasi kode OTP: ' . $e->getMessage());
    }
}
