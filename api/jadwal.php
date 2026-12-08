<?php
require_once __DIR__ . '/config/database.php';

$pdo = getDb();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// Ensure table jadwal schema supports 'menunggu_persetujuan' & 'ditolak'
try {
    $pdo->query("ALTER TABLE `jadwal` MODIFY COLUMN `status` ENUM('menunggu_persetujuan', 'terjadwal', 'selesai', 'izin', 'tidak_hadir', 'ditolak') NOT NULL DEFAULT 'terjadwal'");
    $pdo->query("UPDATE `jadwal` SET `status` = 'menunggu_persetujuan' WHERE `status` = '' OR `status` IS NULL");
} catch (\Exception $e) {}

function normalizeJadwalInput($data) {
    if (isset($data['klienId']) && !isset($data['klien_id'])) $data['klien_id'] = $data['klienId'];
    if (isset($data['klienNama']) && !isset($data['klien_nama'])) $data['klien_nama'] = $data['klienNama'];
    if (isset($data['pkId']) && !isset($data['pk_id'])) $data['pk_id'] = $data['pkId'];
    if (isset($data['pkNama']) && !isset($data['pk_nama'])) $data['pk_nama'] = $data['pkNama'];
    return $data;
}

$me = requireRole($pdo);
requireFeature($pdo, $me, '/jadwal');
$isKlien = $me['role'] === 'klien'; // klien hanya melihat dan mengajukan jadwal dirinya sendiri
if (in_array($method, ['PUT', 'DELETE'], true)) requireRole($pdo, ['admin', 'kepala', 'pk']);

if ($method === 'GET') {
    $id = $_GET['id'] ?? null;
    if ($id) {
        $stmt = $pdo->prepare("SELECT * FROM jadwal WHERE id = ?");
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) {
            jsonResponse(['success' => false, 'error' => 'Jadwal tidak ditemukan'], 404);
        }
        if ($isKlien && $row['klien_id'] !== $me['klien_id']) {
            jsonResponse(['success' => false, 'error' => 'Anda tidak memiliki akses ke fitur ini'], 403);
        }
        jsonResponse(['success' => true, 'data' => mapJadwalRow($row)]);
    }

    $pkId = $_GET['pk_id'] ?? ($_GET['pkId'] ?? '');
    $klienId = $_GET['klien_id'] ?? ($_GET['klienId'] ?? '');
    $status = $_GET['status'] ?? '';
    $bulan = $_GET['bulan'] ?? ''; // e.g. 2026-08
    if ($isKlien) $klienId = $me['klien_id'];

    $sql = "SELECT * FROM jadwal WHERE 1=1";
    $params = [];

    if (!empty($pkId)) {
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

    if (!empty($bulan)) {
        $sql .= " AND tanggal LIKE ?";
        $params[] = "$bulan%";
    }

    $sql .= " ORDER BY tanggal ASC, jam ASC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    jsonResponse(['success' => true, 'data' => array_map('mapJadwalRow', $rows)]);
}

if ($method === 'POST') {
    $data = getRequestData();
    $data = normalizeJadwalInput($data);
    if ($isKlien) { // klien hanya boleh mengajukan untuk dirinya sendiri, selalu menunggu persetujuan
        $data['klien_id'] = $me['klien_id'];
        $data['status'] = 'menunggu_persetujuan';
    }

    // Generate ID: JDW-xxx
    $newId = nextId($pdo, 'jadwal', 'JDW');

    $klienId = $data['klien_id'] ?? '';
    $klienNama = $data['klien_nama'] ?? '';
    $pkId = $data['pk_id'] ?? 'PK-001';
    $pkNama = $data['pk_nama'] ?? 'Sari Dewi, S.H.';
    $tanggal = $data['tanggal'] ?? date('Y-m-d');
    $jam = $data['jam'] ?? '09:00';
    $jenis = $data['jenis'] ?? 'Wajib Lapor';
    $lokasi = $data['lokasi'] ?? 'Kantor Bapas Jakarta Timur/Utara';
    $status = $data['status'] ?? 'terjadwal';
    $catatan = $data['catatan'] ?? '';

    // If klienNama is empty, try to resolve from klien_id
    if (empty($klienNama) && !empty($klienId)) {
        $kQuery = $pdo->prepare("SELECT nama, pk_penanggung_jawab FROM klien WHERE id = ?");
        $kQuery->execute([$klienId]);
        $kRow = $kQuery->fetch();
        if ($kRow) {
            $klienNama = $kRow['nama'];
            if (empty($data['pk_id'])) {
                $pkId = $kRow['pk_penanggung_jawab'];
            }
        }
    }

    if (empty($klienNama)) {
        jsonResponse(['success' => false, 'error' => 'Nama klien atau ID klien wajib diisi'], 400);
    }

    $insert = $pdo->prepare("INSERT INTO jadwal (id, klien_id, klien_nama, pk_id, pk_nama, tanggal, jam, jenis, lokasi, status, catatan) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $insert->execute([$newId, $klienId, $klienNama, $pkId, $pkNama, $tanggal, $jam, $jenis, $lokasi, $status, $catatan]);

    if ($status === 'terjadwal') {
        // Update sesi_berikutnya in klien table
        if (!empty($klienId)) {
            $pdo->prepare("UPDATE klien SET sesi_berikutnya = ? WHERE id = ? AND (sesi_berikutnya IS NULL OR sesi_berikutnya <= ?)")
                ->execute([$tanggal, $klienId, $tanggal]);
        }

        // Add notif for Klien if registered as user
        $kUserStmt = $pdo->prepare("SELECT id FROM users WHERE klien_id = ?");
        $kUserStmt->execute([$klienId]);
        $kUser = $kUserStmt->fetch();
        if ($kUser) {
            $notifId = 'NOTIF-' . uniqid();
            $pdo->prepare("INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, link) VALUES (?, ?, 'Jadwal Bimbingan Baru', ?, 'jadwal', '/dashboard')")
                ->execute([$notifId, $kUser['id'], "Anda memiliki agenda $jenis pada tanggal $tanggal pukul $jam WIB di $lokasi."]);
        }
    } elseif ($status === 'menunggu_persetujuan') {
        // Add notif for PK to review/ACC
        $pkUserStmt = $pdo->prepare("SELECT id FROM users WHERE pk_id = ? OR id = ? OR nip = ? OR role = 'pk' LIMIT 1");
        $pkUserStmt->execute([$pkId, $pkId, $pkId]);
        $pkUser = $pkUserStmt->fetch();
        if ($pkUser) {
            $notifId = 'NOTIF-' . uniqid();
            $pdo->prepare("INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, link) VALUES (?, ?, 'Permohonan Jadwal Bimbingan (ACC)', ?, 'jadwal', '/jadwal')")
                ->execute([$notifId, $pkUser['id'], "Klien $klienNama mengajukan permohonan jadwal $jenis pada tanggal $tanggal pukul $jam WIB. Mohon tinjau & lakukan persetujuan (ACC)."]);
        }
    }

    $fetchCreated = $pdo->prepare("SELECT * FROM jadwal WHERE id = ?");
    $fetchCreated->execute([$newId]);

    jsonResponse([
        'success' => true,
        'message' => $status === 'menunggu_persetujuan'
            ? 'Pengajuan jadwal berhasil dikirim dan menunggu persetujuan (ACC) Pembimbing Kemasyarakatan'
            : 'Jadwal bimbingan berhasil ditambahkan',
        'data' => mapJadwalRow($fetchCreated->fetch())
    ], 201);
}

if ($method === 'PUT') {
    $data = getRequestData();
    $data = normalizeJadwalInput($data);
    $id = $_GET['id'] ?? ($data['id'] ?? null);

    if (!$id) {
        jsonResponse(['success' => false, 'error' => 'ID jadwal diperlukan'], 400);
    }

    $stmt = $pdo->prepare("SELECT * FROM jadwal WHERE id = ?");
    $stmt->execute([$id]);
    $existing = $stmt->fetch();
    if (!$existing) {
        jsonResponse(['success' => false, 'error' => 'Jadwal tidak ditemukan'], 404);
    }

    $allowedFields = ['klien_id', 'klien_nama', 'pk_id', 'pk_nama', 'tanggal', 'jam', 'jenis', 'lokasi', 'status', 'catatan'];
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
        $sql = "UPDATE jadwal SET " . implode(', ', $updates) . " WHERE id = ?";
        $pdo->prepare($sql)->execute($params);
    }

    $newStatus = $data['status'] ?? $existing['status'];

    // Handle ACC (from menunggu_persetujuan to terjadwal)
    if ($newStatus === 'terjadwal' && $existing['status'] === 'menunggu_persetujuan') {
        if (!empty($existing['klien_id'])) {
            $pdo->prepare("UPDATE klien SET sesi_berikutnya = ? WHERE id = ? AND (sesi_berikutnya IS NULL OR sesi_berikutnya <= ?)")
                ->execute([$existing['tanggal'], $existing['klien_id'], $existing['tanggal']]);

            $kUserStmt = $pdo->prepare("SELECT id FROM users WHERE klien_id = ?");
            $kUserStmt->execute([$existing['klien_id']]);
            $kUser = $kUserStmt->fetch();
            if ($kUser) {
                $notifId = 'NOTIF-' . uniqid();
                $pdo->prepare("INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, link) VALUES (?, ?, 'Jadwal Bimbingan Disetujui (ACC)', ?, 'jadwal', '/dashboard')")
                    ->execute([$notifId, $kUser['id'], "Pembimbing Kemasyarakatan telah menyetujui (ACC) jadwal bimbingan Anda pada tanggal {$existing['tanggal']} pukul {$existing['jam']} WIB."]);
            }
        }
    }

    // Handle rejection
    if ($newStatus === 'ditolak' && $existing['status'] !== 'ditolak') {
        if (!empty($existing['klien_id'])) {
            $kUserStmt = $pdo->prepare("SELECT id FROM users WHERE klien_id = ?");
            $kUserStmt->execute([$existing['klien_id']]);
            $kUser = $kUserStmt->fetch();
            if ($kUser) {
                $notifId = 'NOTIF-' . uniqid();
                $reason = $data['catatan'] ?? $existing['catatan'] ?? 'Silakan ajukan jadwal alternatif atau hubungi PK Anda.';
                $pdo->prepare("INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, link) VALUES (?, ?, 'Pengajuan Jadwal Belum Disetujui', ?, 'jadwal', '/dashboard')")
                    ->execute([$notifId, $kUser['id'], "Pengajuan jadwal pada tanggal {$existing['tanggal']} belum disetujui. Catatan: $reason"]);
            }
        }
    }

    // If status transitioned to 'selesai', automatically record to riwayat and update total sessions
    if ($newStatus === 'selesai' && $existing['status'] !== 'selesai' && !empty($existing['klien_id'])) {
        $pdo->prepare("INSERT INTO klien_riwayat (klien_id, tanggal, jenis, hadir, catatan) VALUES (?, ?, ?, 1, ?)")
            ->execute([$existing['klien_id'], $existing['tanggal'], $existing['jenis'], $data['catatan'] ?? $existing['catatan'] ?? 'Bimbingan selesai dilaksanakan.']);

        $pdo->prepare("UPDATE klien SET total_sesi_bimbingan = total_sesi_bimbingan + 1, sesi_terakhir = ? WHERE id = ?")
            ->execute([$existing['tanggal'], $existing['klien_id']]);
    }

    $fetchUpdated = $pdo->prepare("SELECT * FROM jadwal WHERE id = ?");
    $fetchUpdated->execute([$id]);

    jsonResponse([
        'success' => true,
        'message' => 'Status jadwal berhasil diperbarui',
        'data' => mapJadwalRow($fetchUpdated->fetch())
    ]);
}

if ($method === 'DELETE') {
    $id = $_GET['id'] ?? null;
    if (!$id) {
        jsonResponse(['success' => false, 'error' => 'ID jadwal diperlukan'], 400);
    }

    $pdo->prepare("DELETE FROM jadwal WHERE id = ?")->execute([$id]);
    jsonResponse(['success' => true, 'message' => "Jadwal $id berhasil dihapus"]);
}

jsonResponse(['success' => false, 'error' => 'Metode HTTP tidak didukung'], 405);
