<?php
// ==============================================================================
// Lightweight Native PHP SMTP Client untuk Mengirim Email OTP Verifikasi
// Mendukung STARTTLS (port 587) dan SSL (port 465) tanpa dependency eksternal.
// ==============================================================================

require_once __DIR__ . '/mail.php';

function smtpReadResponse($fp) {
    $response = '';
    while (($line = fgets($fp, 1024)) !== false) {
        $response .= $line;
        // Baris terakhir respon SMTP ditandai spasi pada karakter ke-4 (misal "250 OK")
        if (isset($line[3]) && $line[3] === ' ') {
            break;
        }
        if (strlen($line) < 4) {
            break;
        }
    }
    if ($response === '') {
        throw new RuntimeException('Koneksi SMTP terputus sebelum menerima respon server.');
    }
    return $response;
}

function smtpExpect($fp, array $expectedCodes, $stepLabel) {
    $response = smtpReadResponse($fp);
    $code = (int)substr($response, 0, 3);
    if (!in_array($code, $expectedCodes, true)) {
        throw new RuntimeException("SMTP gagal pada tahap {$stepLabel}: " . trim($response));
    }
    return $response;
}

function smtpCommand($fp, $command, array $expectedCodes, $stepLabel) {
    if (fwrite($fp, $command . "\r\n") === false) {
        throw new RuntimeException("Gagal mengirim perintah SMTP ({$stepLabel}).");
    }
    return smtpExpect($fp, $expectedCodes, $stepLabel);
}

function smtpEncodeHeader($text) {
    $clean = str_replace(["\r", "\n"], ' ', trim((string)$text));
    return '=?UTF-8?B?' . base64_encode($clean) . '?=';
}

function smtpFormatAddress($email, $name = '') {
    $safeEmail = str_replace(["\r", "\n", '<', '>'], '', trim((string)$email));
    if ($name === '') {
        return "<{$safeEmail}>";
    }
    return smtpEncodeHeader($name) . " <{$safeEmail}>";
}

function sendSmtpHtmlEmail($toEmail, $toName, $subject, $htmlBody, $textBody) {
    $cfg = getMailConfig();

    $host = trim((string)($cfg['smtp_host'] ?? ''));
    $port = (int)($cfg['smtp_port'] ?? 587);
    $secure = strtolower(trim((string)($cfg['smtp_secure'] ?? 'tls')));
    $user = trim((string)($cfg['smtp_user'] ?? ''));
    $pass = (string)($cfg['smtp_pass'] ?? '');
    $fromEmail = trim((string)($cfg['from_email'] ?? $user));
    $fromName = trim((string)($cfg['from_name'] ?? 'LostnFound Kampus'));
    $allowSelfSigned = !empty($cfg['smtp_allow_self_signed']);

    if ($host === '' || $user === '' || $pass === '' || $pass === 'GMAIL_APP_PASSWORD' || $fromEmail === '') {
        throw new RuntimeException(
            'App Password Gmail belum diisi. Isi GMAIL_APP_PASSWORD di config/mail.php (atau set environment variable GMAIL_APP_PASSWORD).'
        );
    }

    if (in_array($secure, ['tls', 'ssl'], true) && !extension_loaded('openssl')) {
        throw new RuntimeException(
            'Ekstensi PHP OpenSSL belum aktif. Aktifkan extension=openssl di php.ini Laragon untuk mengirim email via TLS/SSL.'
        );
    }

    $contextOptions = [];
    if ($allowSelfSigned) {
        $contextOptions['ssl'] = [
            'verify_peer'       => false,
            'verify_peer_name'  => false,
            'allow_self_signed' => true,
        ];
    }
    $context = stream_context_create($contextOptions);

    $remote = ($secure === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $errno = 0;
    $errstr = '';
    $fp = @stream_socket_client($remote, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $context);
    if (!$fp) {
        throw new RuntimeException("Tidak dapat terhubung ke server SMTP ({$host}:{$port}): {$errstr}");
    }

    stream_set_timeout($fp, 15);

    try {
        smtpExpect($fp, [220], 'koneksi awal');

        $ehloHost = preg_replace('/[^a-zA-Z0-9.-]/', '', (string)($_SERVER['SERVER_NAME'] ?? 'localhost')) ?: 'localhost';
        smtpCommand($fp, "EHLO {$ehloHost}", [250], 'EHLO awal');

        if ($secure === 'tls') {
            smtpCommand($fp, 'STARTTLS', [220], 'STARTTLS');
            $cryptoMethod = STREAM_CRYPTO_METHOD_TLS_CLIENT;
            if (defined('STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT')) {
                $cryptoMethod |= STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT;
            }
            if (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT')) {
                $cryptoMethod |= STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT;
            }
            if (!@stream_socket_enable_crypto($fp, true, $cryptoMethod)) {
                throw new RuntimeException('Gagal mengaktifkan enkripsi STARTTLS saat menghubungi server SMTP.');
            }
            smtpCommand($fp, "EHLO {$ehloHost}", [250], 'EHLO setelah TLS');
        }

        smtpCommand($fp, 'AUTH LOGIN', [334], 'AUTH LOGIN');
        smtpCommand($fp, base64_encode($user), [334], 'SMTP username');
        smtpCommand($fp, base64_encode($pass), [235], 'SMTP password');

        $cleanFrom = str_replace(["\r", "\n", '<', '>'], '', $fromEmail);
        $cleanTo = str_replace(["\r", "\n", '<', '>'], '', trim((string)$toEmail));

        smtpCommand($fp, "MAIL FROM:<{$cleanFrom}>", [250], 'MAIL FROM');
        smtpCommand($fp, "RCPT TO:<{$cleanTo}>", [250, 251], 'RCPT TO');
        smtpCommand($fp, 'DATA', [354], 'DATA');

        $boundary = 'lnf_' . bin2hex(random_bytes(12));
        $headers = [
            'Date: ' . date('r'),
            'From: ' . smtpFormatAddress($cleanFrom, $fromName),
            'To: ' . smtpFormatAddress($cleanTo, $toName),
            'Subject: ' . smtpEncodeHeader($subject),
            'MIME-Version: 1.0',
            "Content-Type: multipart/alternative; boundary=\"{$boundary}\"",
        ];

        $messageBody = "--{$boundary}\r\n"
            . "Content-Type: text/plain; charset=UTF-8\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split(base64_encode($textBody)) . "\r\n"
            . "--{$boundary}\r\n"
            . "Content-Type: text/html; charset=UTF-8\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split(base64_encode($htmlBody)) . "\r\n"
            . "--{$boundary}--";

        $rawMessage = implode("\r\n", $headers) . "\r\n\r\n" . $messageBody;
        // Dot-stuffing sesuai RFC 5321
        $rawMessage = preg_replace('/^\./m', '..', $rawMessage);

        if (fwrite($fp, $rawMessage . "\r\n.\r\n") === false) {
            throw new RuntimeException('Gagal menulis isi email ke koneksi SMTP.');
        }
        smtpExpect($fp, [250], 'pengiriman isi email');

        @fwrite($fp, "QUIT\r\n");
    } finally {
        fclose($fp);
    }
}

/**
 * Fallback: catat email tujuan & kode OTP ke storage/mail_otp.log
 * bila pengiriman SMTP gagal atau App Password belum diisi (untuk uji lokal).
 */
function logMailOtpFallback($toEmail, $toName, $otpCode, $purpose, $errorMessage = '') {
    $dir = __DIR__ . '/../storage';
    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }
    $line = sprintf(
        "[%s] %-16s to=%-40s name=%-24s OTP=%s\n",
        date('Y-m-d H:i:s'),
        $purpose,
        $toEmail,
        $toName,
        $otpCode
    );
    if ($errorMessage !== '') {
        $line .= '    ERROR: ' . trim((string)$errorMessage) . "\n";
    }
    @file_put_contents($dir . '/mail_otp.log', $line, FILE_APPEND | LOCK_EX);
}

function sendOtpTemplateEmail($toEmail, $toName, $subject, $heading, $introLine, $otpCode, $expiresMinutes, $footerNote, $purpose = 'OTP') {
    $safeName = htmlspecialchars((string)$toName, ENT_QUOTES, 'UTF-8');
    $safeOtp = htmlspecialchars((string)$otpCode, ENT_QUOTES, 'UTF-8');
    $safeHeading = htmlspecialchars((string)$heading, ENT_QUOTES, 'UTF-8');
    $safeIntro = htmlspecialchars((string)$introLine, ENT_QUOTES, 'UTF-8');
    $safeFooter = htmlspecialchars((string)$footerNote, ENT_QUOTES, 'UTF-8');
    $minutes = (int)$expiresMinutes;

    $textBody = "Halo {$toName},\n\n"
        . "{$introLine}\n"
        . "Kode OTP Anda: {$otpCode}\n"
        . "Kode ini berlaku selama {$minutes} menit. Jangan bagikan kode ini kepada siapa pun.\n\n"
        . "{$footerNote}\n";

    $htmlBody = <<<HTML
<!DOCTYPE html>
<html lang="id">
<body style="margin:0;padding:24px;background:#f4f7f9;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;padding:28px;">
    <h2 style="margin:0 0 12px;color:#0f4c5c;font-size:20px;">{$safeHeading}</h2>
    <p style="margin:0 0 16px;font-size:14px;line-height:1.6;">
      Halo <strong>{$safeName}</strong>,<br>
      {$safeIntro}
    </p>
    <div style="margin:20px 0;padding:16px;background:#f0fdfa;border:1px dashed #0f766e;border-radius:10px;text-align:center;">
      <span style="font-size:30px;font-weight:700;letter-spacing:8px;color:#0f4c5c;">{$safeOtp}</span>
    </div>
    <p style="margin:0 0 10px;font-size:13px;color:#475569;line-height:1.5;">
      Kode berlaku selama <strong>{$minutes} menit</strong>. Demi keamanan, jangan bagikan kode ini kepada siapa pun.
    </p>
    <p style="margin:0;font-size:12px;color:#94a3b8;">
      {$safeFooter}
    </p>
  </div>
</body>
</html>
HTML;

    try {
        sendSmtpHtmlEmail($toEmail, $toName, $subject, $htmlBody, $textBody);
    } catch (Throwable $e) {
        logMailOtpFallback($toEmail, $toName, $otpCode, $purpose, $e->getMessage());
    }
}

function sendCampusOtpEmail($toEmail, $toName, $otpCode, $expiresMinutes = 10) {
    sendOtpTemplateEmail(
        $toEmail,
        $toName,
        "Kode Verifikasi Akun LostnFound: {$otpCode}",
        'Verifikasi Email Kampus',
        'Gunakan kode OTP berikut untuk menyelesaikan pendaftaran akun LostnFound Kampus Anda:',
        $otpCode,
        $expiresMinutes,
        'Jika Anda tidak merasa melakukan pendaftaran, Anda dapat mengabaikan email ini.',
        'REGISTER'
    );
}

function sendPasswordResetOtpEmail($toEmail, $toName, $otpCode, $expiresMinutes = 10) {
    sendOtpTemplateEmail(
        $toEmail,
        $toName,
        "Kode Reset Kata Sandi LostnFound: {$otpCode}",
        'Reset Kata Sandi Akun',
        'Kami menerima permintaan untuk mereset kata sandi akun LostnFound Kampus Anda. Masukkan kode OTP berikut:',
        $otpCode,
        $expiresMinutes,
        'Jika Anda tidak merasa meminta reset kata sandi, segera abaikan email ini dan amankan akun Anda.',
        'RESET_PASSWORD'
    );
}
