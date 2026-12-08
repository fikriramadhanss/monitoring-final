<?php
require_once __DIR__ . '/config/database.php';

$pdo = getDb();
$method = $_SERVER['REQUEST_METHOD'];
$me = requireRole($pdo, ['admin', 'kepala', 'pk']); // laporan bimbingan khusus petugas
requireFeature($pdo, $me, '/laporan');
if ($method === 'DELETE') requireRole($pdo, ['admin', 'kepala']);

if ($method === 'GET') {
    $id = $_GET['id'] ?? null;
    if ($id) {
        $stmt = $pdo->prepare("SELECT * FROM laporan WHERE id = ?");
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) {
            jsonResponse(['success' => false, 'error' => 'Berita Acara tidak ditemukan'], 404);
        }
        jsonResponse(['success' => true, 'data' => $row]);
    }

    $pkId = $_GET['pk_id'] ?? '';
    $klienId = $_GET['klien_id'] ?? '';
    $status = $_GET['status'] ?? '';
    $search = $_GET['search'] ?? '';

    $sql = "SELECT * FROM laporan WHERE 1=1";
    $params = [];

    if (!empty($pkId) && $pkId !== 'semua') {
        $sql .= " AND pk_id = ?";
        $params[] = $pkId;
    }

    if (!empty($klienId)) {
        $sql .= " AND klien_id = ?";
        $params[] = $klienId;
    }

    if (!empty($status) && $status !== 'semua') {
        $sql .= " AND status = ?";
        $params[] = $status;
    }

    if (!empty($search)) {
        $sql .= " AND (klien_nama LIKE ? OR id LIKE ? OR materi LIKE ?)";
        $term = "%$search%";
        $params[] = $term;
        $params[] = $term;
        $params[] = $term;
    }

    $sql .= " ORDER BY tanggal_sesi DESC, created_at DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    jsonResponse(['success' => true, 'data' => $rows]);
}

if ($method === 'POST') {
    $data = getRequestData();

    // Generate ID: LAP-xxx
    $newId = nextId($pdo, 'laporan', 'LAP');

    $klienId = $data['klien_id'] ?? '';
    $klienNama = $data['klien_nama'] ?? '';
    $pkId = $data['pk_id'] ?? 'PK-001';
    $pkNama = $data['pk_nama'] ?? 'Sari Dewi, S.H.';
    $jenisBimbingan = $data['jenis_bimbingan'] ?? 'Pembebasan Bersyarat';
    $periodeKe = (int)($data['periode_ke'] ?? 1);
    $tanggalSesi = $data['tanggal_sesi'] ?? date('Y-m-d');
    $tempat = $data['tempat'] ?? 'Kantor Bapas Jakarta Timur/Utara';
    $materi = $data['materi'] ?? '';
    $perkembangan = $data['perkembangan'] ?? '';
    $kepatuhan = $data['kepatuhan'] ?? '';
    $kendala = $data['kendala'] ?? '';
    $rekomendasi = $data['rekomendasi'] ?? '';
    $status = $data['status'] ?? 'draft';
    $tanggalDibuat = date('Y-m-d');
    $tanggalDiajukan = ($status === 'diajukan') ? date('Y-m-d') : null;

    if (empty($klienId) && !empty($klienNama)) {
        $kQuery = $pdo->prepare("SELECT id, jenis_bimbingan FROM klien WHERE nama LIKE ? LIMIT 1");
        $kQuery->execute(["%$klienNama%"]);
        $kRow = $kQuery->fetch();
        if ($kRow) {
            $klienId = $kRow['id'];
            if (empty($jenisBimbingan)) $jenisBimbingan = $kRow['jenis_bimbingan'];
        }
    }

    if (empty($klienNama) && !empty($klienId)) {
        $kQuery = $pdo->prepare("SELECT nama, jenis_bimbingan FROM klien WHERE id = ?");
        $kQuery->execute([$klienId]);
        $kRow = $kQuery->fetch();
        if ($kRow) {
            $klienNama = $kRow['nama'];
            if (empty($jenisBimbingan)) $jenisBimbingan = $kRow['jenis_bimbingan'];
        }
    }

    $insert = $pdo->prepare("INSERT INTO laporan (
        id, klien_id, klien_nama, pk_id, pk_nama, jenis_bimbingan, periode_ke,
        tanggal_sesi, tempat, materi, perkembangan, kepatuhan, kendala, rekomendasi,
        status, tanggal_dibuat, tanggal_diajukan
    ) VALUES (
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?
    )");

    $insert->execute([
        $newId, $klienId, $klienNama, $pkId, $pkNama, $jenisBimbingan, $periodeKe,
        $tanggalSesi, $tempat, $materi, $perkembangan, $kepatuhan, $kendala, $rekomendasi,
        $status, $tanggalDibuat, $tanggalDiajukan
    ]);

    // If submitted, notify Kepala Bapas
    if ($status === 'diajukan') {
        $notifId = 'NOTIF-' . uniqid();
        $pdo->prepare("INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, link) VALUES (?, 'USR-001', 'Pengajuan Berita Acara Baru', ?, 'pengajuan_laporan', ?)")
            ->execute([$notifId, "PK $pkNama mengajukan Berita Acara sesi ke-$periodeKe untuk Klien $klienNama.", "/laporan/$newId"]);
    }

    $fetchNew = $pdo->prepare("SELECT * FROM laporan WHERE id = ?");
    $fetchNew->execute([$newId]);

    jsonResponse([
        'success' => true,
        'message' => "Berita Acara $newId berhasil dibuat",
        'data' => $fetchNew->fetch()
    ], 201);
}

if ($method === 'PUT') {
    $data = getRequestData();
    $id = $_GET['id'] ?? ($data['id'] ?? null);

    if (!$id) {
        jsonResponse(['success' => false, 'error' => 'ID laporan diperlukan'], 400);
    }

    $stmt = $pdo->prepare("SELECT * FROM laporan WHERE id = ?");
    $stmt->execute([$id]);
    $existing = $stmt->fetch();
    if (!$existing) {
        jsonResponse(['success' => false, 'error' => 'Berita Acara tidak ditemukan'], 404);
    }

    $action = $_GET['action'] ?? ($data['action'] ?? '');

    if ($action === 'setujui') {
        requireRole($pdo, ['admin', 'kepala']);
        $today = date('Y-m-d');
        $pdo->prepare("UPDATE laporan SET status = 'disetujui', tanggal_disetujui = ? WHERE id = ?")
            ->execute([$today, $id]);

        // Find user PK to send notification
        $pkUserStmt = $pdo->prepare("SELECT id FROM users WHERE pk_id = ?");
        $pkUserStmt->execute([$existing['pk_id']]);
        $pkUser = $pkUserStmt->fetch();
        if ($pkUser) {
            $notifId = 'NOTIF-' . uniqid();
            $pdo->prepare("INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, link) VALUES (?, ?, 'Laporan Disetujui Kepala Bapas', ?, 'laporan_disetujui', ?)")
                ->execute([$notifId, $pkUser['id'], "Berita Acara bimbingan {$existing['klien_nama']} ($id) telah disetujui dan disahkan.", "/laporan/$id"]);
        }

        $fetchUpdated = $pdo->prepare("SELECT * FROM laporan WHERE id = ?");
        $fetchUpdated->execute([$id]);
        jsonResponse(['success' => true, 'message' => 'Berita Acara berhasil disetujui', 'data' => $fetchUpdated->fetch()]);
    }

    if ($action === 'tolak') {
        requireRole($pdo, ['admin', 'kepala']);
        $catatan = $data['catatan_penolakan'] ?? 'Perlu perbaikan data bimbingan';
        $pdo->prepare("UPDATE laporan SET status = 'ditolak', catatan_penolakan = ? WHERE id = ?")
            ->execute([$catatan, $id]);

        $pkUserStmt = $pdo->prepare("SELECT id FROM users WHERE pk_id = ?");
        $pkUserStmt->execute([$existing['pk_id']]);
        $pkUser = $pkUserStmt->fetch();
        if ($pkUser) {
            $notifId = 'NOTIF-' . uniqid();
            $pdo->prepare("INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, link) VALUES (?, ?, 'Berita Acara Perlu Perbaikan', ?, 'peringatan', ?)")
                ->execute([$notifId, $pkUser['id'], "Berita Acara {$existing['klien_nama']} ($id) dikembalikan: $catatan", "/laporan/$id"]);
        }

        $fetchUpdated = $pdo->prepare("SELECT * FROM laporan WHERE id = ?");
        $fetchUpdated->execute([$id]);
        jsonResponse(['success' => true, 'message' => 'Berita Acara dikembalikan untuk perbaikan', 'data' => $fetchUpdated->fetch()]);
    }

    if ($action === 'ajukan') {
        $today = date('Y-m-d');
        $pdo->prepare("UPDATE laporan SET status = 'diajukan', tanggal_diajukan = ? WHERE id = ?")
            ->execute([$today, $id]);

        $notifId = 'NOTIF-' . uniqid();
        $pdo->prepare("INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, link) VALUES (?, 'USR-001', 'Pengajuan Berita Acara Baru', ?, 'pengajuan_laporan', ?)")
            ->execute([$notifId, "PK {$existing['pk_nama']} mengajukan Berita Acara untuk Klien {$existing['klien_nama']} ($id).", "/laporan/$id"]);

        $fetchUpdated = $pdo->prepare("SELECT * FROM laporan WHERE id = ?");
        $fetchUpdated->execute([$id]);
        jsonResponse(['success' => true, 'message' => 'Berita Acara berhasil diajukan ke Kepala Bapas', 'data' => $fetchUpdated->fetch()]);
    }

    // Standard update
    $allowedFields = [
        'klien_id', 'klien_nama', 'pk_id', 'pk_nama', 'jenis_bimbingan', 'periode_ke',
        'tanggal_sesi', 'tempat', 'materi', 'perkembangan', 'kepatuhan', 'kendala',
        'rekomendasi', 'status', 'catatan_penolakan'
    ];
    $updates = [];
    $params = [];

    foreach ($allowedFields as $field) {
        if (array_key_exists($field, $data)) {
            $updates[] = "`$field` = ?";
            $params[] = $data[$field];
        }
    }

    if (!empty($updates)) {
        $params[] = $id;
        $sql = "UPDATE laporan SET " . implode(', ', $updates) . " WHERE id = ?";
        $pdo->prepare($sql)->execute($params);
    }

    $fetchUpdated = $pdo->prepare("SELECT * FROM laporan WHERE id = ?");
    $fetchUpdated->execute([$id]);

    jsonResponse([
        'success' => true,
        'message' => 'Berita Acara berhasil diperbarui',
        'data' => $fetchUpdated->fetch()
    ]);
}

if ($method === 'DELETE') {
    $id = $_GET['id'] ?? null;
    if (!$id) {
        jsonResponse(['success' => false, 'error' => 'ID laporan diperlukan'], 400);
    }

    $pdo->prepare("DELETE FROM laporan WHERE id = ?")->execute([$id]);
    jsonResponse(['success' => true, 'message' => "Berita Acara $id berhasil dihapus"]);
}

jsonResponse(['success' => false, 'error' => 'Metode HTTP tidak didukung'], 405);
