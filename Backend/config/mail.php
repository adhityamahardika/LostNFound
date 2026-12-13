<?php
// ==============================================================================
// Konfigurasi Mail / SMTP & Whitelist Domain Kampus
// ==============================================================================

function getMailConfig() {
    $config = [
        'smtp_host'              => getenv('LN_SMTP_HOST') ?: '',
        'smtp_port'              => (int)(getenv('LN_SMTP_PORT') ?: 587),
        'smtp_secure'            => strtolower((string)(getenv('LN_SMTP_SECURE') ?: 'tls')),
        'smtp_user'              => getenv('LN_SMTP_USER') ?: '',
        'smtp_pass'              => getenv('LN_SMTP_PASS') ?: '',
        'from_email'             => getenv('LN_SMTP_FROM_EMAIL') ?: '',
        'from_name'              => getenv('LN_SMTP_FROM_NAME') ?: 'LostnFound Kampus',
        'smtp_allow_self_signed' => false,
        'allowed_email_domains'  => ['student.unud.ac.id'],
    ];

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
