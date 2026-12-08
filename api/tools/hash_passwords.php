<?php
// Sekali jalan setelah migrasi: ubah password teks biasa jadi hash.
// Jalankan: php api/tools/hash_passwords.php   (hanya lewat CLI)
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/../config/database.php';
$pdo = getDb();
$n = 0;
foreach ($pdo->query("SELECT id, password FROM users")->fetchAll() as $u) {
    if (str_starts_with($u['password'], '$2y$') || str_starts_with($u['password'], '$argon')) continue;
    $pdo->prepare("UPDATE users SET password = ? WHERE id = ?")->execute([hashPassword($u['password']), $u['id']]);
    $n++;
}
echo "$n password di-hash\n";
