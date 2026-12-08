-- Tabel yang dipakai api/pengaturan.php dan api/auth.php. Aman dijalankan berulang.
USE `simba_db`;

CREATE TABLE IF NOT EXISTS `app_settings` (
  `setting_key` VARCHAR(100) NOT NULL,
  `setting_value` LONGTEXT DEFAULT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `password_resets` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` VARCHAR(20) NOT NULL,
  `nama` VARCHAR(150) DEFAULT NULL,
  `identifier` VARCHAR(150) DEFAULT NULL,
  `status` ENUM('menunggu_persetujuan','disetujui','ditolak') NOT NULL DEFAULT 'menunggu_persetujuan',
  `alasan` TEXT DEFAULT NULL,
  `waktu_pengajuan` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `waktu_disetujui` DATETIME DEFAULT NULL,
  `disetujui_oleh` VARCHAR(20) DEFAULT NULL,
  `catatan_admin` TEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_user_status` (`user_id`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- api/pengguna.php dan api/klien.php membaca/menulis klien.dokumen (JSON)
ALTER TABLE `klien` ADD COLUMN IF NOT EXISTS `dokumen` LONGTEXT DEFAULT NULL;
