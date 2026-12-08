<?php
require_once __DIR__ . '/config/database.php';

$pdo = getDb();
$method = $_SERVER['REQUEST_METHOD'];

$me = requireRole($pdo);
$isManager = in_array($me['role'], ['admin', 'kepala'], true);

if ($method === 'GET') {
    $id = $_GET['id'] ?? null;
    if ($id) {
        if (!$isManager && $id !== $me['id']) {
            jsonResponse(['success' => false, 'error' => 'Anda tidak memiliki akses ke fitur ini'], 403);
        }
        $stmt = $pdo->prepare("SELECT u.id, u.nama, COALESCE(u.nip, k.nik) AS nip, u.email, u.role, u.role_label, 
                                      CASE WHEN u.role = 'klien' THEN '' ELSE u.jabatan END AS jabatan, 
                                      u.pk_id, u.klien_id, u.status, u.terakhir_login, u.created_at,
                                      COALESCE(u.nip, k.nik) AS nik, k.telepon AS klien_telepon,
                                      k.jenis_kasus, k.dokumen
                               FROM users u
                               LEFT JOIN klien k ON (u.klien_id = k.id OR (u.role = 'klien' AND u.nama = k.nama))
                               WHERE u.id = ?");
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) {
            jsonResponse(['success' => false, 'error' => 'Pengguna tidak ditemukan'], 404);
        }
        jsonResponse(['success' => true, 'data' => mapUserRow($row)]);
    }

    $stmt = $pdo->query("SELECT u.id, u.nama, COALESCE(u.nip, k.nik) AS nip, u.email, u.role, u.role_label, 
                                CASE WHEN u.role = 'klien' THEN '' ELSE u.jabatan END AS jabatan, 
                                u.pk_id, u.klien_id, u.status, u.terakhir_login, u.created_at,
                                COALESCE(u.nip, k.nik) AS nik, k.telepon AS klien_telepon,
                                k.jenis_kasus, k.dokumen
                         FROM users u
                         LEFT JOIN klien k ON (u.klien_id = k.id OR (u.role = 'klien' AND u.nama = k.nama))
                         ORDER BY u.id ASC");
    $list = $stmt->fetchAll();
    $list = array_map('mapUserRow', $list);
    if (!$isManager) {
        // Non-pengelola hanya melihat data dasar; klien tidak melihat klien lain
        $keep = array_flip(['id', 'nama', 'role', 'roleLabel', 'role_label', 'pkId', 'pk_id', 'klienId', 'klien_id', 'status', 'jabatan']);
        $list = array_values(array_filter($list, fn($r) => $me['role'] !== 'klien' || $r['role'] !== 'klien' || $r['id'] === $me['id']));
        $list = array_map(fn($r) => array_intersect_key($r, $keep), $list);
    }
    jsonResponse(['success' => true, 'data' => $list]);
}

if ($method === 'POST') {
    requireRole($pdo, ['admin', 'kepala']);
    $data = getRequestData();
    if (($data['role'] ?? '') === 'admin' && $me['role'] !== 'admin') {
        jsonResponse(['success' => false, 'error' => 'Hanya administrator yang dapat membuat akun administrator'], 403);
    }

    $email = trim($data['email'] ?? '');
    $nama = trim($data['nama'] ?? '');
    $role = $data['role'] ?? 'pk';

    if (empty($email) && !empty($data['telepon'])) {
        $cleanTel = preg_replace('/\D/', '', $data['telepon']);
        $email = ($cleanTel ?: 'klien') . '@klien.simba.go.id';
    }

    if (empty($email) || empty($nama)) {
        jsonResponse(['success' => false, 'error' => 'Nama dan Email/WhatsApp wajib diisi'], 400);
    }

    // Check email uniqueness
    $dup = $pdo->prepare("SELECT id FROM users WHERE LOWER(email) = LOWER(?)");
    $dup->execute([$email]);
    if ($dup->fetch()) {
        jsonResponse(['success' => false, 'error' => 'Email sudah terdaftar untuk pengguna lain'], 400);
    }

    // Generate ID: USR-xxx
    $newId = nextId($pdo, 'users', 'USR');

    $nip = ($role === 'klien' ? ($data['nik'] ?? $data['nip'] ?? null) : ($data['nip'] ?? null));
    $password = !empty($data['password']) ? $data['password'] : 'bapas1234';
    if (strlen($password) < 8) {
        jsonResponse(['success' => false, 'error' => 'Kata sandi minimal 8 karakter'], 400);
    }
    $role = $data['role'] ?? 'pk';
    $roleLabel = $data['role_label'] ?? $data['roleLabel'] ?? ($role === 'klien' ? 'Klien Pemasyarakatan' : 'Pembimbing Kemasyarakatan');
    $jabatan = ($role === 'klien' ? '' : ($data['jabatan'] ?? ''));
    $pkId = $data['pk_id'] ?? $data['pkId'] ?? null;
    $klienId = $data['klien_id'] ?? $data['klienId'] ?? null;
    $status = $data['status'] ?? 'aktif';

    // Auto-generate pk_id if role is pk and empty
    if ($role === 'pk' && empty($pkId)) {
        $lastPk = $pdo->query("SELECT pk_id FROM users WHERE pk_id IS NOT NULL ORDER BY pk_id DESC LIMIT 1")->fetch();
        $pkNum = 1;
        if ($lastPk && preg_match('/PK-(\d+)/', $lastPk['pk_id'], $m)) {
            $pkNum = (int)$m[1] + 1;
        }
        $pkId = 'PK-' . str_pad($pkNum, 3, '0', STR_PAD_LEFT);
    }

    // Auto-create or link klien in table klien when role is klien
    if ($role === 'klien') {
        $cleanTel = preg_replace('/\D/', '', $data['telepon'] ?? ($data['noWhatsapp'] ?? ''));
        $assignedPk = !empty($pkId) ? $pkId : 'PK-001';

        $findK = null;
        if (!empty($klienId)) {
            $chkK = $pdo->prepare("SELECT id FROM klien WHERE id = ? LIMIT 1");
            $chkK->execute([$klienId]);
            $findK = $chkK->fetch();
        }
        if (!$findK && !empty($nip)) {
            $findK2 = $pdo->prepare("SELECT id FROM klien WHERE nik = ? LIMIT 1");
            $findK2->execute([$nip]);
            $findK = $findK2->fetch();
        }
        if (!$findK && !empty($nama)) {
            $findK3 = $pdo->prepare("SELECT id FROM klien WHERE nama = ? LIMIT 1");
            $findK3->execute([$nama]);
            $findK = $findK3->fetch();
        }

        $jenisKasus = $data['jenis_kasus'] ?? ($data['jenisKasus'] ?? 'Tindak Pidana Umum');
        $dokumenRaw = $data['dokumen'] ?? null;
        $dokumenJson = !empty($dokumenRaw) ? (is_string($dokumenRaw) ? $dokumenRaw : json_encode($dokumenRaw, JSON_UNESCAPED_UNICODE)) : null;

        if ($findK) {
            $klienId = $findK['id'];
            $updK = $pdo->prepare("UPDATE klien SET pk_penanggung_jawab = ?, telepon = COALESCE(?, telepon), nik = COALESCE(?, nik), nama = ?, jenis_kasus = COALESCE(?, jenis_kasus), dokumen = COALESCE(?, dokumen) WHERE id = ?");
            $updK->execute([$assignedPk, $cleanTel ?: null, $nip, $nama, $jenisKasus, $dokumenJson, $klienId]);
        } else {
            // Generate new KL-xxx
            $klienId = nextId($pdo, 'klien', 'KL');

            $jenisBimbingan = $data['jenis_bimbingan'] ?? ($data['jenisBimbingan'] ?? 'Pembebasan Bersyarat');
            $tglMulai = date('Y-m-d');
            $tglSelesai = date('Y-m-d', strtotime('+1 year'));

            $insK = $pdo->prepare("INSERT INTO klien (id, nik, nama, tempat_lahir, tanggal_lahir, jenis_kelamin, agama, pendidikan, pekerjaan, alamat, telepon, jenis_kasus, pasal_dasar, nomor_putusan, pidana_pokok, jenis_bimbingan, tanggal_mulai, tanggal_selesai, pk_penanggung_jawab, status, kepatuhan_wajib_lapor, total_sesi_bimbingan, dokumen) 
                                   VALUES (?, ?, ?, 'Jakarta', '1995-01-01', 'L', 'Islam', 'SMA', 'Wiraswasta', 'DKI Jakarta', ?, ?, 'Pasal 362 KUHP', 'W10.PAS.PK-2026', '1 Tahun 6 Bulan', ?, ?, ?, ?, 'aktif', 'lancar', 0, ?)");
            $insK->execute([$klienId, $nip ?: '3201010000000000', $nama, $cleanTel ?: '081234567890', $jenisKasus, $jenisBimbingan, $tglMulai, $tglSelesai, $assignedPk, $dokumenJson]);
        }
        $pkId = $assignedPk;
    }

    $insert = $pdo->prepare("INSERT INTO users (id, nama, nip, email, password, role, role_label, jabatan, pk_id, klien_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $insert->execute([$newId, $nama, $nip, $email, hashPassword($password), $role, $roleLabel, $jabatan, $pkId, $klienId, $status]);

    $fetchCreated = $pdo->prepare("SELECT u.id, u.nama, COALESCE(u.nip, k.nik) AS nip, u.email, u.role, u.role_label, 
                                          CASE WHEN u.role = 'klien' THEN '' ELSE u.jabatan END AS jabatan, 
                                          u.pk_id, u.klien_id, u.status, u.terakhir_login, u.created_at,
                                          COALESCE(u.nip, k.nik) AS nik, k.telepon AS klien_telepon,
                                          k.jenis_kasus, k.dokumen
                                   FROM users u
                                   LEFT JOIN klien k ON (u.klien_id = k.id OR (u.role = 'klien' AND u.nama = k.nama))
                                   WHERE u.id = ?");
    $fetchCreated->execute([$newId]);

    jsonResponse([
        'success' => true,
        'message' => "Pengguna $nama berhasil ditambahkan",
        'data' => mapUserRow($fetchCreated->fetch())
    ], 201);
}

if ($method === 'PUT') {
    $data = getRequestData();
    $id = $_GET['id'] ?? ($data['id'] ?? null);

    if (!$isManager) {
        // Pengguna biasa hanya boleh mengubah profilnya sendiri, tanpa peran, status, atau kata sandi
        if ($id !== $me['id']) {
            jsonResponse(['success' => false, 'error' => 'Anda tidak memiliki akses ke fitur ini'], 403);
        }
        foreach (['role', 'roleLabel', 'role_label', 'pk_id', 'pkId', 'klien_id', 'klienId', 'status', 'password', 'nip', 'nik', 'jabatan'] as $locked) unset($data[$locked]);
    }
    if (($data['role'] ?? '') === 'admin' && $me['role'] !== 'admin') {
        jsonResponse(['success' => false, 'error' => 'Hanya administrator yang dapat menetapkan peran administrator'], 403);
    }

    if (!$id) {
        jsonResponse(['success' => false, 'error' => 'ID pengguna diperlukan'], 400);
    }

    $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
    $stmt->execute([$id]);
    $existing = $stmt->fetch();
    if (!$existing) {
        jsonResponse(['success' => false, 'error' => 'Pengguna tidak ditemukan'], 404);
    }

    // Check email uniqueness if modified
    if (!empty($data['email']) && strtolower($data['email']) !== strtolower($existing['email'])) {
        $chk = $pdo->prepare("SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND id != ?");
        $chk->execute([trim($data['email']), $id]);
        if ($chk->fetch()) {
            jsonResponse(['success' => false, 'error' => 'Email sudah digunakan pengguna lain'], 400);
        }
    }

    // Map camelCase input to snake_case
    if (isset($data['roleLabel']) && !isset($data['role_label'])) $data['role_label'] = $data['roleLabel'];
    if (isset($data['pkId']) && !isset($data['pk_id'])) $data['pk_id'] = $data['pkId'];
    if (isset($data['klienId']) && !isset($data['klien_id'])) $data['klien_id'] = $data['klienId'];
    if (isset($data['nik']) && !isset($data['nip'])) $data['nip'] = $data['nik'];
    if (isset($data['role']) && $data['role'] === 'klien') $data['jabatan'] = '';

    $allowedFields = ['nama', 'nip', 'email', 'role', 'role_label', 'jabatan', 'pk_id', 'klien_id', 'status'];
    $updates = [];
    $params = [];

    foreach ($allowedFields as $field) {
        if (array_key_exists($field, $data)) {
            $updates[] = "`$field` = ?";
            $params[] = $data[$field];
        }
    }

    if (!empty($data['password']) && strlen($data['password']) < 8) {
        jsonResponse(['success' => false, 'error' => 'Kata sandi minimal 8 karakter'], 400);
    }
    if (!empty($data['password'])) {
        $updates[] = "`password` = ?";
        $params[] = hashPassword($data['password']);
        $pdo->prepare("DELETE FROM sessions WHERE user_id = ?")->execute([$id]); // paksa login ulang
    }

    if (!empty($updates)) {
        $params[] = $id;
        $sql = "UPDATE users SET " . implode(', ', $updates) . " WHERE id = ?";
        $pdo->prepare($sql)->execute($params);
    }

    // Sync to klien table if it is a client
    if ($existing['role'] === 'klien' || (isset($data['role']) && $data['role'] === 'klien')) {
        $targetKlienId = $data['klien_id'] ?? $existing['klien_id'];
        $newPkId = $data['pk_id'] ?? ($existing['pk_id'] ?? 'PK-001');
        $cleanTel = isset($data['telepon']) ? preg_replace('/\D/', '', $data['telepon']) : null;
        $newNik = $data['nik'] ?? ($data['nip'] ?? $existing['nip']);
        $newNama = $data['nama'] ?? $existing['nama'];

        $findK = null;
        if (!empty($targetKlienId)) {
            $chk = $pdo->prepare("SELECT id FROM klien WHERE id = ? LIMIT 1");
            $chk->execute([$targetKlienId]);
            $findK = $chk->fetch();
        }
        if (!$findK && !empty($newNik)) {
            $chk = $pdo->prepare("SELECT id FROM klien WHERE nik = ? LIMIT 1");
            $chk->execute([$newNik]);
            $findK = $chk->fetch();
        }
        if (!$findK && !empty($newNama)) {
            $chk = $pdo->prepare("SELECT id FROM klien WHERE nama = ? LIMIT 1");
            $chk->execute([$newNama]);
            $findK = $chk->fetch();
        }

        $newJenisKasus = $data['jenis_kasus'] ?? ($data['jenisKasus'] ?? null);
        $newDokumenRaw = $data['dokumen'] ?? null;
        $newDokumenJson = !empty($newDokumenRaw) ? (is_string($newDokumenRaw) ? $newDokumenRaw : json_encode($newDokumenRaw, JSON_UNESCAPED_UNICODE)) : null;

        if ($findK) {
            $targetKlienId = $findK['id'];
            $updK = $pdo->prepare("UPDATE klien SET 
                                      pk_penanggung_jawab = COALESCE(?, pk_penanggung_jawab),
                                      telepon = COALESCE(?, telepon),
                                      nik = COALESCE(?, nik),
                                      nama = COALESCE(?, nama),
                                      jenis_kasus = COALESCE(?, jenis_kasus),
                                      dokumen = COALESCE(?, dokumen)
                                   WHERE id = ?");
            $updK->execute([$newPkId, $cleanTel, $newNik, $newNama, $newJenisKasus, $newDokumenJson, $targetKlienId]);
        } else {
            // Generate new KL-xxx if completely missing
            $targetKlienId = nextId($pdo, 'klien', 'KL');
            $insK = $pdo->prepare("INSERT INTO klien (id, nik, nama, tempat_lahir, tanggal_lahir, jenis_kelamin, agama, pendidikan, pekerjaan, alamat, telepon, jenis_kasus, pasal_dasar, nomor_putusan, pidana_pokok, jenis_bimbingan, tanggal_mulai, tanggal_selesai, pk_penanggung_jawab, status, kepatuhan_wajib_lapor, total_sesi_bimbingan, dokumen) 
                                   VALUES (?, ?, ?, 'Jakarta', '1995-01-01', 'L', 'Islam', 'SMA', 'Wiraswasta', 'DKI Jakarta', ?, ?, 'Pasal 362 KUHP', 'W10.PAS.PK-2026', '1 Tahun 6 Bulan', 'Pembebasan Bersyarat', CURRENT_DATE, DATE_ADD(CURRENT_DATE, INTERVAL 1 YEAR), ?, 'aktif', 'lancar', 0, ?)");
            $insK->execute([$targetKlienId, $newNik ?: '3201010000000000', $newNama, $cleanTel ?: '081234567890', $newJenisKasus ?: 'Tindak Pidana Umum', $newPkId, $newDokumenJson]);
        }

        // Always update users table to guarantee accurate klien_id and pk_id
        $pdo->prepare("UPDATE users SET klien_id = ?, pk_id = ? WHERE id = ?")
            ->execute([$targetKlienId, $newPkId, $id]);
    }

    $fetchUpdated = $pdo->prepare("SELECT u.id, u.nama, COALESCE(u.nip, k.nik) AS nip, u.email, u.role, u.role_label, 
                                          CASE WHEN u.role = 'klien' THEN '' ELSE u.jabatan END AS jabatan, 
                                          u.pk_id, u.klien_id, u.status, u.terakhir_login, u.created_at,
                                          COALESCE(u.nip, k.nik) AS nik, k.telepon AS klien_telepon,
                                          k.jenis_kasus, k.dokumen
                                   FROM users u
                                   LEFT JOIN klien k ON (u.klien_id = k.id OR (u.role = 'klien' AND u.nama = k.nama))
                                   WHERE u.id = ?");
    $fetchUpdated->execute([$id]);

    jsonResponse([
        'success' => true,
        'message' => 'Data pengguna berhasil diperbarui',
        'data' => mapUserRow($fetchUpdated->fetch())
    ]);
}

if ($method === 'DELETE') {
    requireRole($pdo, ['admin', 'kepala']);
    $id = $_GET['id'] ?? null;
    if ($id === $me['id']) {
        jsonResponse(['success' => false, 'error' => 'Anda tidak dapat menghapus akun sendiri'], 403);
    }
    if (!$id) {
        jsonResponse(['success' => false, 'error' => 'ID pengguna diperlukan'], 400);
    }

    if ($id === 'USR-001') {
        jsonResponse(['success' => false, 'error' => 'Akun Kepala Bapas utama tidak dapat dihapus'], 403);
    }

    $pdo->prepare("DELETE FROM sessions WHERE user_id = ?")->execute([$id]);
    $pdo->prepare("DELETE FROM users WHERE id = ?")->execute([$id]);
    jsonResponse(['success' => true, 'message' => "Pengguna $id berhasil dihapus"]);
}

jsonResponse(['success' => false, 'error' => 'Metode HTTP tidak didukung'], 405);
