<?php
require_once __DIR__ . '/config/database.php';

$pdo = getDb();
$method = $_SERVER['REQUEST_METHOD'];
$me = requireRole($pdo);
requireFeature($pdo, $me, '/notifikasi');
$userId = $me['id']; // notifikasi selalu milik pengguna yang login, bukan dari parameter

if ($method === 'GET') {
    $query = "SELECT * FROM notifikasi WHERE 1=1";
    $params = [];

    if (!empty($userId)) {
        $query .= " AND user_id = ?";
        $params[] = $userId;
    }

    $query .= " ORDER BY waktu DESC LIMIT 50";

    $stmt = $pdo->prepare($query);
    $stmt->execute($params);
    $items = $stmt->fetchAll();

    // Count unread
    $cQuery = "SELECT COUNT(*) as unread FROM notifikasi WHERE dibaca = 0";
    $cParams = [];
    if (!empty($userId)) {
        $cQuery .= " AND user_id = ?";
        $cParams[] = $userId;
    }
    $cStmt = $pdo->prepare($cQuery);
    $cStmt->execute($cParams);
    $unreadCount = (int)$cStmt->fetch()['unread'];

    jsonResponse([
        'success' => true,
        'unread_count' => $unreadCount,
        'data' => $items
    ]);
}

if ($method === 'POST') {
    $data = getRequestData();
    $userId = $data['user_id'] ?? ($data['userId'] ?? ''); // tujuan notifikasi (boleh pengguna lain)
    $judul = $data['judul'] ?? 'Notifikasi Baru';
    $pesan = $data['pesan'] ?? '';
    $tipe = $data['tipe'] ?? 'jadwal';
    $link = $data['link'] ?? '/jadwal';
    $klienId = $data['klien_id'] ?? ($data['klienId'] ?? null);

    if (empty($userId)) {
        jsonResponse(['success' => false, 'error' => 'User ID diperlukan'], 400);
    }

    $id = 'NTF-' . uniqid();
    $stmt = $pdo->prepare("INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, link) VALUES (?, ?, ?, ?, ?, ?)");
    $stmt->execute([$id, $userId, $judul, $pesan, $tipe, $link]);

    $fetch = $pdo->prepare("SELECT * FROM notifikasi WHERE id = ?");
    $fetch->execute([$id]);

    jsonResponse(['success' => true, 'message' => 'Notifikasi berhasil ditambahkan', 'data' => $fetch->fetch()]);
}

if ($method === 'PUT') {

    $data = getRequestData();
    $action = $_GET['action'] ?? ($data['action'] ?? 'mark_read');

    if ($action === 'mark_all_read') {
        $pdo->prepare("UPDATE notifikasi SET dibaca = 1 WHERE user_id = ?")->execute([$me['id']]);
        jsonResponse(['success' => true, 'message' => 'Semua notifikasi ditandai sudah dibaca']);
    }

    $id = $_GET['id'] ?? ($data['id'] ?? null);
    if ($id) {
        $pdo->prepare("UPDATE notifikasi SET dibaca = 1 WHERE id = ? AND user_id = ?")->execute([$id, $me['id']]);
        jsonResponse(['success' => true, 'message' => 'Notifikasi ditandai sudah dibaca']);
    }

    jsonResponse(['success' => false, 'error' => 'ID notifikasi diperlukan'], 400);
}

if ($method === 'DELETE') {
    $id = $_GET['id'] ?? null;
    if (!$id) {
        jsonResponse(['success' => false, 'error' => 'ID notifikasi diperlukan'], 400);
    }

    $pdo->prepare("DELETE FROM notifikasi WHERE id = ? AND user_id = ?")->execute([$id, $me['id']]);
    jsonResponse(['success' => true, 'message' => 'Notifikasi berhasil dihapus']);
}

jsonResponse(['success' => false, 'error' => 'Metode HTTP tidak didukung'], 405);
