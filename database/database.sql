-- Database: lostnfound_db
-- Dibuat untuk Sistem Pelaporan Barang Hilang & Temuan (LostnFound)

CREATE DATABASE IF NOT EXISTS `lostnfound3_db` 
DEFAULT CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE `lostnfound3_db`;

-- Tabel: users
CREATE TABLE IF NOT EXISTS `users` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL,
    `initials` VARCHAR(5) NOT NULL DEFAULT 'US',
    `email` VARCHAR(100) NOT NULL UNIQUE,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` VARCHAR(50) NOT NULL DEFAULT 'Mahasiswa',
    `access_role` ENUM('user', 'petugas', 'admin') NOT NULL DEFAULT 'user',
    `phone` VARCHAR(30) DEFAULT NULL,
    `email_verified_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Data Awal Akun Sistem (Password demo: admin123 / petugas123)
INSERT IGNORE INTO `users` (`id`, `name`, `initials`, `email`, `password_hash`, `role`, `access_role`, `phone`, `email_verified_at`) VALUES
(1, 'Admin LostnFound', 'AD', 'admin@kampus.ac.id', '$2y$10$Iecx0e0bxazYuWh6NFFV..ttRsPxbKm73c63Bwu/uQgiPZPkezRTa', 'Administrator', 'admin', '-', NOW()),
(6, 'Petugas Satpam', 'PS', 'satpam@kampus.ac.id', '$2y$10$0Kt7vzO5C6i58LEAUsu8cethOS.0aQLCvMb7GiTDjD45yjj0xjHAu', 'Petugas Pos Satpam', 'petugas', '0811-0000-1111', NOW());

-- Tabel: email_otps (Registrasi tertunda sebelum OTP email kampus terverifikasi)
CREATE TABLE IF NOT EXISTS `email_otps` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `email` VARCHAR(100) NOT NULL UNIQUE,
    `name` VARCHAR(100) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `phone` VARCHAR(30) DEFAULT NULL,
    `otp_hash` VARCHAR(255) NOT NULL,
    `attempts` TINYINT UNSIGNED NOT NULL DEFAULT 0,
    `sent_count` SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    `last_sent_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `expires_at` DATETIME NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabel: password_resets (OTP lupa kata sandi)
CREATE TABLE IF NOT EXISTS `password_resets` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `email` VARCHAR(100) NOT NULL UNIQUE,
    `otp_hash` VARCHAR(255) NOT NULL,
    `attempts` TINYINT UNSIGNED NOT NULL DEFAULT 0,
    `sent_count` SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    `last_sent_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `expires_at` DATETIME NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabel: laporan
CREATE TABLE IF NOT EXISTS `laporan` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `tipe` ENUM('Hilang', 'Ditemukan') NOT NULL DEFAULT 'Hilang',
    `nama_barang` VARCHAR(100) NOT NULL,
    `jenis_barang` VARCHAR(50) NOT NULL,
    `tanggal` DATE NOT NULL,
    `lokasi` VARCHAR(150) NOT NULL,
    `penitipan` VARCHAR(100) DEFAULT NULL,
    `deskripsi` TEXT NOT NULL,
    `ciri_rahasia` TEXT DEFAULT NULL,
    `foto` VARCHAR(255) DEFAULT NULL,
    `foto_2` VARCHAR(255) DEFAULT NULL,
    `foto_3` VARCHAR(255) DEFAULT NULL,
    `status` ENUM('Hilang', 'Ditemukan', 'Diklaim', 'Dikembalikan') NOT NULL DEFAULT 'Hilang',
    `pelapor_email` VARCHAR(100) DEFAULT NULL,
    `pelapor_name` VARCHAR(100) DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabel: conversations (Ruang obrolan antara pelapor dan pengklaim)
CREATE TABLE IF NOT EXISTS `conversations` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `laporan_id` INT NOT NULL,
    `pelapor_email` VARCHAR(100) NOT NULL,
    `pelapor_name` VARCHAR(100) NOT NULL,
    `pengklaim_email` VARCHAR(100) NOT NULL,
    `pengklaim_name` VARCHAR(100) NOT NULL,
    `status` ENUM('Menunggu', 'Terverifikasi', 'Selesai') NOT NULL DEFAULT 'Menunggu',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY `uq_laporan_pengklaim` (`laporan_id`, `pengklaim_email`),
    INDEX `idx_conv_pelapor` (`pelapor_email`),
    INDEX `idx_conv_pengklaim` (`pengklaim_email`),
    CONSTRAINT `fk_conv_laporan` FOREIGN KEY (`laporan_id`) REFERENCES `laporan`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabel: messages (Riwayat pesan di dalam setiap conversation)
CREATE TABLE IF NOT EXISTS `messages` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `conversation_id` INT NOT NULL,
    `sender_email` VARCHAR(100) NOT NULL,
    `sender_type` ENUM('user', 'sys') NOT NULL DEFAULT 'user',
    `message` TEXT NOT NULL,
    `attachment` VARCHAR(255) DEFAULT NULL,
    `is_read` TINYINT(1) NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_msg_conv_id` (`conversation_id`, `id`),
    CONSTRAINT `fk_msg_conv` FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
