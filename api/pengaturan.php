<?php
require_once __DIR__ . '/config/database.php';

$pdo = getDb();
$method = $_SERVER['REQUEST_METHOD'];

$defaultPermissions = defaultPermissions();

$me = requireRole($pdo);

if ($method === 'GET') {
    $key = $_GET['key'] ?? 'role_permissions';
    if ($key !== 'role_permissions') jsonResponse(['success' => false, 'error' => 'Pengaturan tidak dikenal'], 400);

    $stmt = $pdo->prepare("SELECT setting_value FROM app_settings WHERE setting_key = ?");
    $stmt->execute([$key]);
    $row = $stmt->fetch();

    if ($row && !empty($row['setting_value'])) {
        $decoded = json_decode($row['setting_value'], true);
        if ($decoded) {
            jsonResponse(['success' => true, 'key' => $key, 'data' => $decoded]);
        }
    }

    // Default response if not found
    if ($key === 'role_permissions') {
        jsonResponse(['success' => true, 'key' => $key, 'data' => $defaultPermissions]);
    }

    jsonResponse(['success' => true, 'key' => $key, 'data' => null]);
}

if ($method === 'POST') {
    requireRole($pdo, ['admin']); // hanya administrator yang boleh mengubah hak akses
    $data = getRequestData();
    $key = $data['key'] ?? 'role_permissions';
    if ($key !== 'role_permissions') jsonResponse(['success' => false, 'error' => 'Pengaturan tidak dikenal'], 400);
    $value = $data['value'] ?? null;

    if ($value === null) {
        jsonResponse(['success' => false, 'error' => 'Data pengaturan tidak boleh kosong'], 400);
    }

    // If array or object, json_encode it
    $jsonVal = is_string($value) ? $value : json_encode($value, JSON_UNESCAPED_UNICODE);

    $stmt = $pdo->prepare("INSERT INTO app_settings (setting_key, setting_value) 
                           VALUES (?, ?) 
                           ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)");
    $stmt->execute([$key, $jsonVal]);

    jsonResponse([
        'success' => true,
        'message' => 'Pengaturan berhasil disimpan ke database',
        'data' => is_string($value) ? json_decode($value, true) : $value
    ]);
}

jsonResponse(['success' => false, 'error' => 'Metode HTTP tidak didukung'], 405);
