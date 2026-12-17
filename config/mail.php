<?php
// ==============================================================================
// Konfigurasi Mail / SMTP & Whitelist Domain Kampus
// ==============================================================================
//
// PENGATURAN SMTP GMAIL (App Password):
//   Silakan ganti teks 'GMAIL_APP_PASSWORD' pada 'smtp_pass' di bawah dengan
//   App Password Gmail kamu, ATAU set environment variable GMAIL_APP_PASSWORD.
//
//   Cara membuat App Password Gmail:
//     Google Account > Security > 2-Step Verification > App passwords.
//   (Password login Gmail biasa TIDAK dapat dipakai untuk SMTP.)
//
//   Port: 465 = SSL (default), 587 = TLS. Ubah 'smtp_secure' menjadi 'tls'
//   dan 'smtp_port' menjadi 587 jika ingin memakai STARTTLS.

function getMailConfig() {
    $config = [
        'smtp_host'              => getenv('LN_SMTP_HOST') ?: 'smtp.gmail.com',
        'smtp_port'              => (int)(getenv('LN_SMTP_PORT') ?: 465),
        'smtp_secure'            => strtolower((string)(getenv('LN_SMTP_SECURE') ?: 'ssl')),
        'smtp_user'              => getenv('LN_SMTP_USER') ?: 'akutungbalyahahaha@gmail.com',
        'smtp_pass'              => getenv('GMAIL_APP_PASSWORD') ?: getenv('LN_SMTP_PASS') ?: 'ihxzahhklnplprkj',
        'from_email'             => getenv('LN_SMTP_FROM_EMAIL') ?: 'akutungbalyahahaha@gmail.com',
        'from_name'              => getenv('LN_SMTP_FROM_NAME') ?: 'LostnFound 2',
        'smtp_allow_self_signed' => false,
        'allowed_email_domains'  => ['student.unud.ac.id'],
    ];

    // Opsional: override lokal tanpa mengubah file ini.
    $localFile = __DIR__ . '/mail.local.php';
    if (is_file($localFile)) {
        $local = require $localFile;
        if (is_array($local)) {
            $config = array_merge($config, $local);
        }
    }

    if (empty($config['from_email']) && !empty($config['smtp_user'])) {
        $config['from_email'] = $config['smtp_user'];
    }

    return $config;
}
