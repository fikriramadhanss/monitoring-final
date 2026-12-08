<?php
require_once __DIR__ . '/config/database.php';

$pdo = getDb();
$method = $_SERVER['REQUEST_METHOD'];
$me = requireRole($pdo);
$isKlien = $me['role'] === 'klien'; // klien hanya boleh membaca data dirinya sendiri
if (!$isKlien) requireFeature($pdo, $me, '/klien');
if ($method !== 'GET') requireRole($pdo, $method === 'DELETE' ? ['admin', 'kepala'] : ['admin', 'kepala', 'pk']);

// Helper to fetch riwayat for a client
function getRiwayat($pdo, $klienId) {
    $stmt = $pdo->prepare("SELECT id, tanggal, jenis, hadir, catatan FROM klien_riwayat WHERE klien_id = ? ORDER BY tanggal DESC");
    $stmt->execute([$klienId]);
    return $stmt->fetchAll();
}

function normalizeKlienInput($data) {
    $map = [
        'tempatLahir' => 'tempat_lahir',
        'tanggalLahir' => 'tanggal_lahir',
        'jenisKelamin' => 'jenis_kelamin',
        'jenisKasus' => 'jenis_kasus',
        'pasalDasar' => 'pasal_dasar',
        'nomorPutusan' => 'nomor_putusan',
        'pidanaPokok' => 'pidana_pokok',
        'jenisBimbingan' => 'jenis_bimbingan',
        'tanggalMulai' => 'tanggal_mulai',
        'tanggalSelesai' => 'tanggal_selesai',
        'pkPenanggungJawab' => 'pk_penanggung_jawab',
        'kepatuhanWajibLapor' => 'kepatuhan_wajib_lapor',
        'totalSesiBimbingan' => 'total_sesi_bimbingan',
        'sesiTerakhir' => 'sesi_terakhir',
        'sesiBerikutnya' => 'sesi_berikutnya',
        'kontakDarurat' => 'kontak_darurat',
    ];
    foreach ($map as $camel => $snake) {
        if (isset($data[$camel]) && !isset($data[$snake])) {
            $data[$snake] = $data[$camel];
        }
    }
    return $data;
}

if ($method === 'GET') {
    $id = $_GET['id'] ?? null;

    if ($id) {
        if ($isKlien && $id !== $me['klien_id']) {
            jsonResponse(['success' => false, 'error' => 'Anda tidak memiliki akses ke fitur ini'], 403);
        }
        $stmt = $pdo->prepare("SELECT * FROM klien WHERE id = ? LIMIT 1");
        $stmt->execute([$id]);
        $klien = $stmt->fetch();

        if (!$klien) {
            jsonResponse(['success' => false, 'error' => 'Data klien tidak ditemukan'], 404);
        }

        $klien['riwayat'] = getRiwayat($pdo, $id);
        jsonResponse(['success' => true, 'data' => mapKlienRow($klien)]);
    }

    // List with filters
    $search = $_GET['search'] ?? '';
    $status = $_GET['status'] ?? '';
    $kepatuhan = $_GET['kepatuhan'] ?? '';
    $pk = $_GET['pk'] ?? ($_GET['pk_id'] ?? ($_GET['pkId'] ?? ''));

    // Auto-sync any client user from users table that is missing from klien table
    try {
        $missingClients = $pdo->query("SELECT u.id as user_id, u.nama, COALESCE(u.nip, '3201010000000000') as nik, 
                                              u.email, u.pk_id, u.klien_id
                                       FROM users u 
                                       WHERE u.role = 'klien' 
                                         AND NOT EXISTS (SELECT 1 FROM klien k WHERE k.id = u.klien_id OR k.nama = u.nama)");
        while ($missing = $missingClients->fetch()) {
            $mPkId = !empty($missing['pk_id']) ? $missing['pk_id'] : 'PK-001';
            $mKId = $missing['klien_id'];
            if (empty($mKId) || $mKId === 'KL-1') {
                $mKId = nextId($pdo, 'klien', 'KL');
                $pdo->prepare("UPDATE users SET klien_id = ? WHERE id = ?")->execute([$mKId, $missing['user_id']]);
            }
            $cleanTel = preg_replace('/\D/', '', $missing['email']);
            if (strlen($cleanTel) < 8) $cleanTel = '081234567890';
            $ins = $pdo->prepare("INSERT INTO klien (id, nik, nama, tempat_lahir, tanggal_lahir, jenis_kelamin, agama, pendidikan, pekerjaan, alamat, telepon, jenis_kasus, pasal_dasar, nomor_putusan, pidana_pokok, jenis_bimbingan, tanggal_mulai, tanggal_selesai, pk_penanggung_jawab, status, kepatuhan_wajib_lapor, total_sesi_bimbingan)
                                  VALUES (?, ?, ?, 'Jakarta', '1995-01-01', 'L', 'Islam', 'SMA', 'Wiraswasta', 'DKI Jakarta', ?, 'Narkotika', 'Pasal 114 ayat (1) UU No. 35 Tahun 2009', 'W10.PAS.PK-2026', '1 Tahun 6 Bulan', 'Pembebasan Bersyarat', CURRENT_DATE, DATE_ADD(CURRENT_DATE, INTERVAL 1 YEAR), ?, 'aktif', 'lancar', 0)");
            $ins->execute([$mKId, $missing['nik'], $missing['nama'], $cleanTel, $mPkId]);
        }
    } catch (Exception $e) {
        // Silently continue if auto-sync fails
    }

    $query = "SELECT * FROM klien WHERE 1=1";
    $params = [];

    if (!empty($search)) {
        $query .= " AND (nama LIKE ? OR nik LIKE ? OR jenis_kasus LIKE ? OR id LIKE ?)";
        $term = "%$search%";
        $params[] = $term;
        $params[] = $term;
        $params[] = $term;
        $params[] = $term;
    }

    if (!empty($status) && $status !== 'semua') {
        $query .= " AND status = ?";
        $params[] = $status;
    }

    if (!empty($kepatuhan) && $kepatuhan !== 'semua') {
        $query .= " AND kepatuhan_wajib_lapor = ?";
        $params[] = $kepatuhan;
    }

    if (!empty($pk) && $pk !== 'semua') {
        $query .= " AND pk_penanggung_jawab = ?";
        $params[] = $pk;
    }

    $query .= " ORDER BY created_at DESC";

    $stmt = $pdo->prepare($query);
    $stmt->execute($params);
    $list = $stmt->fetchAll();
    if ($isKlien) $list = array_values(array_filter($list, fn($r) => $r['id'] === $me['klien_id']));

    // Attach riwayat for each client to match frontend structure
    $riwayatByKlien = [];
    if ($list) {
        $in = implode(',', array_fill(0, count($list), '?'));
        $rs = $pdo->prepare("SELECT klien_id, id, tanggal, jenis, hadir, catatan FROM klien_riwayat WHERE klien_id IN ($in) ORDER BY tanggal DESC");
        $rs->execute(array_column($list, 'id'));
        foreach ($rs->fetchAll() as $r) { $k = $r['klien_id']; unset($r['klien_id']); $riwayatByKlien[$k][] = $r; }
    }
    foreach ($list as &$item) {
        $item['riwayat'] = $riwayatByKlien[$item['id']] ?? [];
        $item = mapKlienRow($item);
    }

    jsonResponse(['success' => true, 'data' => $list]);
}

if ($method === 'POST') {
    $data = getRequestData();
    $data = normalizeKlienInput($data);

    // Check if adding riwayat to existing client
    $action = $_GET['action'] ?? ($data['action'] ?? '');
    if ($action === 'add_riwayat') {
        $klienId = $data['klien_id'] ?? ($data['klienId'] ?? '');
        $tanggal = $data['tanggal'] ?? date('Y-m-d');
        $jenis = $data['jenis'] ?? 'Wajib Lapor';
        $hadir = isset($data['hadir']) ? (int)$data['hadir'] : 1;
        $catatan = $data['catatan'] ?? '';

        if (!$klienId) {
            jsonResponse(['success' => false, 'error' => 'klien_id diperlukan'], 400);
        }

        $stmt = $pdo->prepare("INSERT INTO klien_riwayat (klien_id, tanggal, jenis, hadir, catatan) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([$klienId, $tanggal, $jenis, $hadir, $catatan]);

        // Update client total_sesi and sesi_terakhir
        $pdo->prepare("UPDATE klien SET total_sesi_bimbingan = total_sesi_bimbingan + 1, sesi_terakhir = ? WHERE id = ?")
            ->execute([$tanggal, $klienId]);

        jsonResponse(['success' => true, 'message' => 'Riwayat bimbingan berhasil dicatat']);
    }

    // Insert new client
    // Generate next ID: KL-00X
    $newId = nextId($pdo, 'klien', 'KL');

    $nik = $data['nik'] ?? '';
    $nama = $data['nama'] ?? '';
    $tempatLahir = $data['tempat_lahir'] ?? 'Jakarta';
    $tanggalLahir = $data['tanggal_lahir'] ?? '1990-01-01';
    $jenisKelamin = $data['jenis_kelamin'] ?? 'L';
    $agama = $data['agama'] ?? 'Islam';
    $pendidikan = $data['pendidikan'] ?? 'SMA';
    $pekerjaan = $data['pekerjaan'] ?? 'Wiraswasta';
    $alamat = $data['alamat'] ?? '';
    $telepon = $data['telepon'] ?? '';
    $jenisKasus = $data['jenis_kasus'] ?? 'Umum';
    $pasalDasar = $data['pasal_dasar'] ?? '-';
    $nomorPutusan = $data['nomor_putusan'] ?? '-';
    $pidanaPokok = $data['pidana_pokok'] ?? '-';
    $jenisBimbingan = $data['jenis_bimbingan'] ?? 'Pembebasan Bersyarat';
    $tanggalMulai = $data['tanggal_mulai'] ?? date('Y-m-d');
    $tanggalSelesai = $data['tanggal_selesai'] ?? date('Y-m-d', strtotime('+1 year'));
    $pkPj = $data['pk_penanggung_jawab'] ?? 'PK-001';
    $status = $data['status'] ?? 'aktif';
    $kepatuhan = $data['kepatuhan_wajib_lapor'] ?? 'lancar';

    if (empty($nama) || empty($nik)) {
        jsonResponse(['success' => false, 'error' => 'Nama dan NIK wajib diisi'], 400);
    }

    $insertStmt = $pdo->prepare("INSERT INTO klien (
        id, nik, nama, tempat_lahir, tanggal_lahir, jenis_kelamin, agama, pendidikan,
        pekerjaan, alamat, telepon, jenis_kasus, pasal_dasar, nomor_putusan, pidana_pokok,
        jenis_bimbingan, tanggal_mulai, tanggal_selesai, pk_penanggung_jawab, status,
        kepatuhan_wajib_lapor, total_sesi_bimbingan
    ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, 0
    )");

    $insertStmt->execute([
        $newId, $nik, $nama, $tempatLahir, $tanggalLahir, $jenisKelamin, $agama, $pendidikan,
        $pekerjaan, $alamat, $telepon, $jenisKasus, $pasalDasar, $nomorPutusan, $pidanaPokok,
        $jenisBimbingan, $tanggalMulai, $tanggalSelesai, $pkPj, $status,
        $kepatuhan
    ]);

    // Insert first history record if note provided
    if (!empty($data['catatan_awal'])) {
        $pdo->prepare("INSERT INTO klien_riwayat (klien_id, tanggal, jenis, hadir, catatan) VALUES (?, ?, ?, 1, ?)")
            ->execute([$newId, $tanggalMulai, 'Registrasi Penerimaan Klien', $data['catatan_awal']]);
    }

    // Create system notification for PK/Admin
    $notifId = 'NOTIF-' . uniqid();
    $pdo->prepare("INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, link) VALUES (?, 'USR-001', 'Registrasi Klien Baru', ?, 'info', ?)")
        ->execute([$notifId, "Klien baru $nama ($newId) berhasil didaftarkan ke sistem.", "/klien"]);

    $fetchNew = $pdo->prepare("SELECT * FROM klien WHERE id = ?");
    $fetchNew->execute([$newId]);
    $createdKlien = $fetchNew->fetch();
    $createdKlien['riwayat'] = getRiwayat($pdo, $newId);

    jsonResponse([
        'success' => true,
        'message' => "Klien $nama berhasil didaftarkan dengan ID $newId",
        'data' => mapKlienRow($createdKlien)
    ], 201);
}

if ($method === 'PUT') {
    $data = getRequestData();
    $data = normalizeKlienInput($data);
    $id = $_GET['id'] ?? ($data['id'] ?? null);

    if (!$id) {
        jsonResponse(['success' => false, 'error' => 'ID klien diperlukan'], 400);
    }

    // Build update query dynamically based on supplied fields
    $allowedFields = [
        'nik', 'nama', 'tempat_lahir', 'tanggal_lahir', 'jenis_kelamin', 'agama',
        'pendidikan', 'pekerjaan', 'alamat', 'telepon', 'jenis_kasus', 'pasal_dasar',
        'nomor_putusan', 'pidana_pokok', 'jenis_bimbingan', 'tanggal_mulai',
        'tanggal_selesai', 'pk_penanggung_jawab', 'status', 'kepatuhan_wajib_lapor',
        'total_sesi_bimbingan', 'sesi_terakhir', 'sesi_berikutnya', 'dokumen'
    ];

    $updates = [];
    $params = [];

    foreach ($allowedFields as $field) {
        if (array_key_exists($field, $data)) {
            $val = $data[$field];
            if ($field === 'dokumen' && is_array($val)) {
                $val = json_encode($val, JSON_UNESCAPED_UNICODE);
            }
            $updates[] = "`$field` = ?";
            $params[] = $val;
        }
    }

    if (empty($updates)) {
        jsonResponse(['success' => false, 'error' => 'Tidak ada field yang diperbarui'], 400);
    }

    $params[] = $id;
    $sql = "UPDATE klien SET " . implode(', ', $updates) . " WHERE id = ?";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $fetchUpdated = $pdo->prepare("SELECT * FROM klien WHERE id = ?");
    $fetchUpdated->execute([$id]);
    $updatedKlien = $fetchUpdated->fetch();
    $updatedKlien['riwayat'] = getRiwayat($pdo, $id);

    jsonResponse([
        'success' => true,
        'message' => 'Data klien berhasil diperbarui',
        'data' => mapKlienRow($updatedKlien)
    ]);
}

if ($method === 'DELETE') {
    $id = $_GET['id'] ?? null;
    if (!$id) {
        jsonResponse(['success' => false, 'error' => 'ID klien diperlukan'], 400);
    }

    $del = $pdo->prepare("DELETE FROM klien WHERE id = ?");
    $del->execute([$id]);

    jsonResponse(['success' => true, 'message' => "Klien $id berhasil dihapus"]);
}

jsonResponse(['success' => false, 'error' => 'Metode HTTP tidak didukung'], 405);
