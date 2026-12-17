<?php
// ==============================================================================
// API Autentikasi (Login, OTP Email Kampus, Logout, Cek Sesi)
// Endpoint:
//   GET    controllers/api/auth.php?action=me         -> Cek sesi aktif saat ini
//   POST   controllers/api/auth.php?action=login      -> Masuk dengan Email Kampus/ID & sandi
//   POST   controllers/api/auth.php?action=send_otp   -> Validasi data daftar & kirim OTP ke email kampus
//   POST   controllers/api/auth.php?action=resend_otp -> Kirim ulang OTP pendaftaran tertunda
//   POST   controllers/api/auth.php?action=verify_otp -> Verifikasi OTP 6 digit & aktifkan akun
//   POST   controllers/api/auth.php?action=logout     -> Keluar & hapus sesi
//   DELETE controllers/api/auth.php                   -> Keluar & hapus sesi
// ==============================================================================

require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../config/mailer.php';
require_once __DIR__ . '/../../models/User.php';
require_once __DIR__ . '/../../models/Otp.php';
require_once __DIR__ . '/../../models/PasswordReset.php';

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
            $rows = User::all($pdo);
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
        $row = User::findById($pdo, $sessionUser['id']);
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

    if ($action === 'change_password') {
        handleChangePassword($pdo, $inputData);
        exit;
    }

    if ($action === 'forgot_password') {
        handleForgotPassword($pdo, $inputData);
        exit;
    }

    if ($action === 'reset_password') {
        handleResetPassword($pdo, $inputData);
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

/**
 * Cek apakah email adalah email kampus yang valid:
 * format benar DAN mengandung '@student' atau '@kampus.ac.id' (case-insensitive).
 */
function isValidCampusEmail($email) {
    $email = strtolower(trim((string)$email));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return false;
    }
    return strpos($email, '@student') !== false || strpos($email, '@kampus.ac.id') !== false;
}

/**
 * Validasi email kampus; kirim error 400 bila tidak valid.
 */
function validateCampusEmailOrExit($email) {
    if (!isValidCampusEmail($email)) {
        sendAuthError(400, 'Gunakan email kampus yang valid (mengandung @student atau @kampus.ac.id).');
    }
}

function ensureEmailNotRegistered($pdo, $email) {
    if (User::emailExists($pdo, $email)) {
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

    // Validasi email kampus hanya bila identifier berupa email (mengandung '@').
    // Username (tanpa '@') tetap diizinkan untuk login.
    if (strpos($email, '@') !== false && !isValidCampusEmail($email)) {
        sendAuthError(400, 'Gunakan email kampus yang valid (mengandung @student atau @kampus.ac.id).');
    }

    try {
        $row = User::findByEmail($pdo, $email);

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

        $existingPending = Otp::findCooldownByEmail($pdo, $email);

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

        Otp::upsert($pdo, $email, $name, $passwordHash, $phone, $otpHash, OTP_TTL_SECONDS);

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

        $pending = Otp::findResendByEmail($pdo, $email);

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

        Otp::updateCode($pdo, $pending['id'], $otpHash, OTP_TTL_SECONDS);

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

        $pending = Otp::findPendingByEmail($pdo, $email);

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
            Otp::incrementAttempts($pdo, $pending['id'], $newAttempts);
            $remaining = max(0, OTP_MAX_ATTEMPTS - $newAttempts);
            if ($remaining === 0) {
                sendAuthError(429, 'Kode OTP salah dan batas percobaan habis. Silakan klik Kirim Ulang OTP.');
            }
            sendAuthError(400, "Kode OTP tidak sesuai. Sisa percobaan: {$remaining} kali.");
        }

        $pdo->beginTransaction();

        $initials = computeInitials($pending['name']);
        $newId = User::create($pdo, $pending['name'], $initials, $pending['email'], $pending['password_hash'], $pending['phone']);

        Otp::delete($pdo, $pending['id']);

        $pdo->commit();

        $userPayload = formatUserPayload(User::findById($pdo, $newId));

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

function handleChangePassword($pdo, $inputData) {
    $sessionUser = getSessionUser();
    if (!$sessionUser || empty($sessionUser['id'])) {
        sendAuthError(401, 'Silakan masuk terlebih dahulu untuk mengganti kata sandi.');
    }

    $oldPassword     = (string)($inputData['old_password'] ?? '');
    $newPassword     = (string)($inputData['new_password'] ?? '');
    $confirmPassword = array_key_exists('confirm_password', $inputData) ? (string)$inputData['confirm_password'] : $newPassword;

    if ($oldPassword === '' || $newPassword === '') {
        sendAuthError(400, 'Kata sandi saat ini dan kata sandi baru wajib diisi.');
    }

    if (strlen($newPassword) < 8) {
        sendAuthError(400, 'Kata sandi baru minimal 8 karakter.');
    }

    if ($newPassword !== $confirmPassword) {
        sendAuthError(400, 'Konfirmasi kata sandi baru tidak cocok.');
    }

    if ($oldPassword === $newPassword) {
        sendAuthError(400, 'Kata sandi baru harus berbeda dari kata sandi saat ini.');
    }

    try {
        $row = User::findById($pdo, (int)$sessionUser['id']);

        if (!$row || !password_verify($oldPassword, $row['password_hash'])) {
            sendAuthError(400, 'Kata sandi saat ini salah.');
        }

        $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
        User::updatePasswordById($pdo, (int)$row['id'], $newHash);

        echo json_encode([
            'success' => true,
            'message' => 'Kata sandi berhasil diperbarui.'
        ]);
    } catch (PDOException $e) {
        sendAuthError(500, 'Gagal memperbarui kata sandi: ' . $e->getMessage());
    }
}

function handleForgotPassword($pdo, $inputData) {
    $email = strtolower(trim((string)($inputData['email'] ?? '')));
    if ($email === '') {
        sendAuthError(400, 'Masukkan alamat email yang valid.');
    }
    validateCampusEmailOrExit($email);

    try {
        $userRow = User::findByEmail($pdo, $email);

        if (!$userRow) {
            sendAuthError(404, 'Email tersebut belum terdaftar.');
        }

        PasswordReset::ensureTable($pdo);

        $existingPending = PasswordReset::findCooldownByEmail($pdo, $userRow['email']);

        if ($existingPending && $existingPending['elapsed_seconds'] !== null) {
            $elapsed = (int)$existingPending['elapsed_seconds'];
            if ($elapsed < OTP_RESEND_COOLDOWN_SECONDS) {
                $wait = OTP_RESEND_COOLDOWN_SECONDS - $elapsed;
                sendAuthError(
                    429,
                    "Tunggu {$wait} detik sebelum meminta kode OTP reset sandi lagi.",
                    ['retryAfter' => $wait]
                );
            }
        }

        $otpCode = generateOtpCode();
        $otpHash = password_hash($otpCode, PASSWORD_DEFAULT);

        $pdo->beginTransaction();

        PasswordReset::upsert($pdo, $userRow['email'], $otpHash, OTP_TTL_SECONDS);

        sendPasswordResetOtpEmail($userRow['email'], $userRow['name'], $otpCode, (int)(OTP_TTL_SECONDS / 60));

        $pdo->commit();

        echo json_encode([
            'success'   => true,
            'message'   => "Kode OTP reset kata sandi telah dikirim ke {$userRow['email']}.",
            'email'     => $userRow['email'],
            'expiresIn' => OTP_TTL_SECONDS,
            'cooldown'  => OTP_RESEND_COOLDOWN_SECONDS
        ]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        sendAuthError(500, 'Gagal mengirim OTP reset kata sandi: ' . $e->getMessage());
    }
}

function handleResetPassword($pdo, $inputData) {
    $email           = strtolower(trim((string)($inputData['email'] ?? '')));
    $otp             = preg_replace('/\s+/', '', (string)($inputData['otp'] ?? ''));
    $newPassword     = (string)($inputData['new_password'] ?? '');
    $confirmPassword = array_key_exists('confirm_password', $inputData) ? (string)$inputData['confirm_password'] : $newPassword;

    if ($email === '') {
        sendAuthError(400, 'Alamat email tidak valid.');
    }
    validateCampusEmailOrExit($email);

    if (!preg_match('/^\d{6}$/', $otp)) {
        sendAuthError(400, 'Kode OTP harus berupa 6 digit angka.');
    }

    if (strlen($newPassword) < 8) {
        sendAuthError(400, 'Kata sandi baru minimal 8 karakter.');
    }

    if ($newPassword !== $confirmPassword) {
        sendAuthError(400, 'Konfirmasi kata sandi baru tidak cocok.');
    }

    try {
        PasswordReset::ensureTable($pdo);

        $pending = PasswordReset::findPendingByEmail($pdo, $email);

        if (!$pending) {
            sendAuthError(404, 'Permintaan reset kata sandi tidak ditemukan. Silakan kirim OTP lagi.');
        }

        if ((int)$pending['is_expired'] === 1) {
            sendAuthError(400, 'Kode OTP sudah kedaluwarsa. Silakan kirim ulang kode OTP.');
        }

        $attempts = (int)$pending['attempts'];
        if ($attempts >= OTP_MAX_ATTEMPTS) {
            sendAuthError(429, 'Terlalu banyak percobaan OTP yang salah. Silakan kirim ulang kode OTP baru.');
        }

        if (!password_verify($otp, $pending['otp_hash'])) {
            $newAttempts = $attempts + 1;
            PasswordReset::incrementAttempts($pdo, $pending['id'], $newAttempts);
            $remaining = max(0, OTP_MAX_ATTEMPTS - $newAttempts);
            if ($remaining === 0) {
                sendAuthError(429, 'Kode OTP salah dan batas percobaan habis. Silakan kirim ulang kode OTP.');
            }
            sendAuthError(400, "Kode OTP tidak sesuai. Sisa percobaan: {$remaining} kali.");
        }

        $pdo->beginTransaction();

        $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
        User::updatePasswordByEmail($pdo, $email, $newHash);

        PasswordReset::delete($pdo, $pending['id']);

        $pdo->commit();

        echo json_encode([
            'success' => true,
            'message' => 'Kata sandi berhasil direset. Silakan masuk dengan kata sandi baru.'
        ]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        sendAuthError(500, 'Gagal mereset kata sandi: ' . $e->getMessage());
    }
}
