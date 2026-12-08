<?php
require_once __DIR__ . '/config/database.php';

$pdo = getDb();
$method = $_SERVER['REQUEST_METHOD'];

// Batasi percobaan: $max gagal per 15 menit untuk satu identitas, dan 4x lipatnya per IP.
function throttleCheck(PDO $pdo, string $ident, int $max): void {
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    $st = $pdo->prepare("SELECT SUM(ident = ?) AS a, COUNT(*) AS b FROM login_attempts WHERE (ident = ? OR ip = ?) AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)");
    $st->execute([$ident, $ident, $ip]);
    $r = $st->fetch();
    if ((int)$r['a'] >= $max || (int)$r['b'] >= $max * 4) {
        jsonResponse(['success' => false, 'error' => 'Terlalu banyak percobaan. Coba lagi dalam 15 menit'], 429);
    }
}
function throttleRecord(PDO $pdo, string $ident): void {
    $pdo->prepare("INSERT INTO login_attempts (ident, ip) VALUES (?, ?)")->execute([$ident, $_SERVER['REMOTE_ADDR'] ?? '']);
    $pdo->prepare("DELETE FROM login_attempts WHERE created_at < DATE_SUB(NOW(), INTERVAL 1 DAY)")->execute();
}

if ($method === 'GET') {
    $action = $_GET['action'] ?? '';
    if ($action === 'demo_enabled') {
        jsonResponse(['success' => true, 'enabled' => demoEnabled()]);
    }

    if ($action === 'list') {
        requireRole($pdo, ['admin', 'kepala', 'pk']);
        $stmt = $pdo->query("SELECT id, nama, nip, email, role, role_label, jabatan, pk_id, klien_id, status, terakhir_login FROM users WHERE status = 'aktif' ORDER BY id ASC");
        $users = $stmt->fetchAll();
        $users = array_map('mapUserRow', $users);
        jsonResponse(['success' => true, 'data' => $users]);
    }

    if ($action === 'reset_requests') {
        requireRole($pdo, ['admin', 'kepala']);
        $stmt = $pdo->query("SELECT pr.*, u.email, u.role, u.role_label, k.telepon AS klien_telepon, k.nik AS klien_nik, k.id AS klien_id
                              FROM password_resets pr
                              LEFT JOIN users u ON pr.user_id = u.id
                              LEFT JOIN klien k ON (u.klien_id = k.id OR (u.role = 'klien' AND u.nama = k.nama))
                              ORDER BY pr.id DESC");
        $res = $stmt->fetchAll();
        jsonResponse(['success' => true, 'data' => $res]);
    }

    if ($action === 'me') {
        $userId = requireRole($pdo)['id']; // selalu pengguna dari sesi, bukan dari input
        $stmt = $pdo->prepare("SELECT id, nama, nip, email, role, role_label, jabatan, pk_id, klien_id, status, terakhir_login FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $user = $stmt->fetch();
        if ($user) {
            jsonResponse(['success' => true, 'data' => mapUserRow($user)]);
        } else {
            jsonResponse(['success' => false, 'error' => 'User tidak ditemukan'], 404);
        }
    }

    jsonResponse(['success' => false, 'error' => 'Action tidak valid'], 400);
}

if ($method === 'POST') {
    $data = getRequestData();
    $action = $_GET['action'] ?? ($data['action'] ?? '');

    // 1. Klien Klik Lupa Password
    if ($action === 'forgot_password') {
        $fid = 'forgot:' . ($_SERVER['REMOTE_ADDR'] ?? '');
        throttleCheck($pdo, $fid, 5);
        throttleRecord($pdo, $fid);
        $identifier = trim($data['identifier'] ?? ($data['email'] ?? ''));
        if (empty($identifier)) {
            jsonResponse(['success' => false, 'error' => 'Harap masukkan Nomor WhatsApp, NIK, Email, atau Nama Klien'], 400);
        }

        // Cari data pengguna di users & klien
        $stmt = $pdo->prepare("SELECT u.*, k.id AS k_id, k.telepon AS k_telepon, k.nik AS k_nik, k.nama AS k_nama
                               FROM users u 
                               LEFT JOIN klien k ON (u.klien_id = k.id OR (u.role = 'klien' AND u.nama = k.nama))
                               WHERE LOWER(u.email) = LOWER(?) 
                                  OR u.nip = ? 
                                  OR u.id = ? 
                                  OR LOWER(u.nama) = LOWER(?)
                                  OR k.nik = ?
                                  OR k.id = ?
                               LIMIT 1");
        $stmt->execute([$identifier, $identifier, $identifier, $identifier, $identifier, $identifier]);
        $user = $stmt->fetch();

        if (!$user) {
            // Nomor telepon: cocokkan persis setelah dibersihkan, bukan LIKE sebagian
            $cleanPhone = preg_replace('/\D/', '', $identifier);
            if (strlen($cleanPhone) >= 8) {
                $stmt = $pdo->prepare("SELECT u.*, k.id AS k_id, k.telepon AS k_telepon, k.nik AS k_nik, k.nama AS k_nama
                                       FROM users u
                                       LEFT JOIN klien k ON (u.klien_id = k.id OR (u.role = 'klien' AND u.nama = k.nama))
                                       WHERE REPLACE(REPLACE(REPLACE(k.telepon, '-', ''), ' ', ''), '+', '') = ? OR u.email = ? LIMIT 1");
                $stmt->execute([$cleanPhone, $cleanPhone . '@klien.simba.go.id']);
                $user = $stmt->fetch();
            }
        }

        if (!$user) {
            jsonResponse(['success' => false, 'error' => 'Data klien tidak ditemukan. Pastikan Nomor WhatsApp, NIK, atau Nama terdaftar di sistem.'], 404);
        }

        $userId = $user['id'];
        $nama = $user['nama'];
        $alasan = $data['alasan'] ?? 'Permohonan lupa kata sandi oleh klien';

        // Cek request pending yang sudah ada
        $chkPending = $pdo->prepare("SELECT id FROM password_resets WHERE user_id = ? AND status = 'menunggu_persetujuan' ORDER BY id DESC LIMIT 1");
        $chkPending->execute([$userId]);
        $existing = $chkPending->fetch();

        if ($existing) {
            $requestId = $existing['id'];
        } else {
            $insPr = $pdo->prepare("INSERT INTO password_resets (user_id, nama, identifier, status, alasan) VALUES (?, ?, ?, 'menunggu_persetujuan', ?)");
            $insPr->execute([$userId, $nama, $identifier, $alasan]);
            $requestId = $pdo->lastInsertId();
        }

        // Kirim Notifikasi ke Admin & Kepala Bapas
        $admStmt = $pdo->query("SELECT id FROM users WHERE role IN ('admin', 'kepala') OR id = 'USR-005'");
        $admList = $admStmt->fetchAll();
        $notifCount = 0;

        foreach ($admList as $adm) {
            $notifId = 'NTF-' . uniqid();
            $notifJudul = 'Permohonan Lupa Password: ' . $nama;
            $notifPesan = 'Klien ' . $nama . ' (' . ($user['nip'] ?: ($user['k_nik'] ?: ($user['k_telepon'] ?: $user['email']))) . ') mengklik Lupa Password. Menunggu persetujuan Administrator untuk reset kata sandi.';
            $insN = $pdo->prepare("INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, link) VALUES (?, ?, ?, ?, 'reset_password', '/pengguna')");
            $insN->execute([$notifId, $adm['id'], $notifJudul, $notifPesan]);
            $notifCount++;
        }

        jsonResponse([
            'success' => true,
            'message' => 'Tunggu persetujuan adminuntuk mengubah password',
            'data' => [
                'requestId' => $requestId,
                'userId' => $userId,
                'nama' => $nama,
                'status' => 'menunggu_persetujuan',
                'notifiedAdmins' => $notifCount,
                'waktu' => date('Y-m-d H:i:s')
            ]
        ]);
    }

    // 2. Admin Menyetujui Reset Password
    if ($action === 'approve_reset') {
        $admin = requireRole($pdo, ['admin', 'kepala']);
        $requestId = $data['request_id'] ?? ($data['requestId'] ?? null);
        $userId = $data['user_id'] ?? ($data['userId'] ?? null);
        $newPassword = !empty($data['new_password']) ? trim($data['new_password']) : 'bapas1234';
        $adminId = $admin['id'];
        $catatan = $data['catatan'] ?? 'Disetujui oleh Administrator Bapas';
        if (strlen($newPassword) < 8) {
            jsonResponse(['success' => false, 'error' => 'Kata sandi minimal 8 karakter'], 400);
        }

        if (!$requestId && !$userId) {
            jsonResponse(['success' => false, 'error' => 'ID permohonan atau User ID diperlukan'], 400);
        }

        if ($requestId) {
            $stmtR = $pdo->prepare("SELECT * FROM password_resets WHERE id = ?");
            $stmtR->execute([$requestId]);
            $req = $stmtR->fetch();
            if ($req) {
                $userId = $req['user_id'];
            }
        }

        if (!$userId) {
            jsonResponse(['success' => false, 'error' => 'User ID tidak ditemukan'], 404);
        }

        // Update password di tabel users (gunakan backtick karena password adalah reserved word)
        $updUser = $pdo->prepare("UPDATE users SET `password` = ? WHERE id = ?");
        $updUser->execute([hashPassword($newPassword), $userId]);

        // Update status di password_resets
        if ($requestId) {
            $updPr = $pdo->prepare("UPDATE password_resets SET status = 'disetujui', waktu_disetujui = NOW(), disetujui_oleh = ?, catatan_admin = ? WHERE id = ?");
            $updPr->execute([$adminId, $catatan, $requestId]);
        } else {
            $updPr = $pdo->prepare("UPDATE password_resets SET status = 'disetujui', waktu_disetujui = NOW(), disetujui_oleh = ?, catatan_admin = ? WHERE user_id = ? AND status = 'menunggu_persetujuan'");
            $updPr->execute([$adminId, $catatan, $userId]);
        }

        // Ambil nama klien
        $stmtU = $pdo->prepare("SELECT nama FROM users WHERE id = ?");
        $stmtU->execute([$userId]);
        $uRow = $stmtU->fetch();
        $userName = $uRow['nama'] ?? 'Klien';

        // Kirim notifikasi persetujuan ke Klien
        $notifId = 'NTF-' . uniqid();
        $cJudul = 'Permohonan Reset Password Disetujui';
        $cPesan = 'Permohonan reset kata sandi Anda telah disetujui oleh Administrator. Kata sandi akun Anda telah diubah menjadi: ' . $newPassword . '. Silakan masuk ke aplikasi.';
        $stmtCl = $pdo->prepare("INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, link) VALUES (?, ?, ?, ?, 'info', '/login')");
        $stmtCl->execute([$notifId, $userId, $cJudul, $cPesan]);

        jsonResponse([
            'success' => true,
            'message' => 'Permohonan reset password ' . $userName . ' berhasil disetujui. Password direset ke: ' . $newPassword,
            'data' => [
                'userId' => $userId,
                'nama' => $userName,
                'newPassword' => $newPassword
            ]
        ]);
    }

    // 3. Admin Menolak Reset Password
    if ($action === 'reject_reset') {
        $admin = requireRole($pdo, ['admin', 'kepala']);
        $requestId = $data['request_id'] ?? ($data['requestId'] ?? null);
        $userId = $data['user_id'] ?? ($data['userId'] ?? null);
        $alasan = $data['alasan'] ?? 'Data verifikasi tidak sesuai';
        $adminId = $admin['id'];

        if ($requestId) {
            $stmtR = $pdo->prepare("SELECT * FROM password_resets WHERE id = ?");
            $stmtR->execute([$requestId]);
            $req = $stmtR->fetch();
            if ($req) $userId = $req['user_id'];
            $pdo->prepare("UPDATE password_resets SET status = 'ditolak', waktu_disetujui = NOW(), disetujui_oleh = ?, catatan_admin = ? WHERE id = ?")->execute([$adminId, $alasan, $requestId]);
        } else if ($userId) {
            $pdo->prepare("UPDATE password_resets SET status = 'ditolak', waktu_disetujui = NOW(), disetujui_oleh = ?, catatan_admin = ? WHERE user_id = ? AND status = 'menunggu_persetujuan'")->execute([$adminId, $alasan, $userId]);
        }

        if ($userId) {
            $notifId = 'NTF-' . uniqid();
            $stmtCl = $pdo->prepare("INSERT INTO notifikasi (id, user_id, judul, pesan, tipe, link) VALUES (?, ?, 'Permohonan Reset Password Ditolak', ?, 'peringatan', '/login')");
            $stmtCl->execute([$notifId, $userId, 'Permohonan reset kata sandi Anda tidak disetujui: ' . $alasan . '. Silakan hubungi Pembimbing Kemasyarakatan Anda.']);
        }

        jsonResponse([
            'success' => true,
            'message' => 'Permohonan reset password berhasil ditolak'
        ]);
    }
    if ($action === 'demo_login') {
        if (!demoEnabled()) jsonResponse(['success' => false, 'error' => 'Mode demo tidak aktif'], 403);
        $uid = (string)($data['user_id'] ?? '');
        if (!in_array($uid, DEMO_USER_IDS, true)) jsonResponse(['success' => false, 'error' => 'Akun demo tidak valid'], 400);
        $st = $pdo->prepare("SELECT * FROM users WHERE id = ? AND status = 'aktif'");
        $st->execute([$uid]);
        $u = $st->fetch();
        if (!$u) jsonResponse(['success' => false, 'error' => 'Akun demo tidak ditemukan'], 404);
        $pdo->prepare("UPDATE users SET terakhir_login = NOW() WHERE id = ?")->execute([$uid]);
        startSession($pdo, $uid);
        unset($u['password']);
        jsonResponse(['success' => true, 'data' => mapUserRow($u)]);
    }

    if ($action === 'logout') {
        endSession($pdo);
        jsonResponse(['success' => true]);
    }

    $email = trim($data['email'] ?? '');
    $password = (string)($data['password'] ?? '');

    if ($email === '' || $password === '') {
        jsonResponse(['success' => false, 'error' => 'Email dan kata sandi wajib diisi'], 400);
    }

    $ident = strtolower(mb_substr($email, 0, 190));
    throttleCheck($pdo, $ident, 5);

    // Cocokkan persis: email, NIP, ID, atau nomor telepon klien (setelah dibersihkan)
    $stmt = $pdo->prepare("SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR nip = ? OR id = ? LIMIT 2");
    $stmt->execute([$email, $email, $email]);
    $found = $stmt->fetchAll();

    if (!$found) {
        $cleanPhone = preg_replace('/\D/', '', $email);
        if (strlen($cleanPhone) >= 8) {
            $stmt = $pdo->prepare("SELECT u.* FROM users u
                                   LEFT JOIN klien k ON (u.klien_id = k.id OR (u.role = 'klien' AND u.nama = k.nama))
                                   WHERE u.email = ? OR REPLACE(REPLACE(REPLACE(k.telepon, '-', ''), ' ', ''), '+', '') = ? LIMIT 2");
            $stmt->execute([$cleanPhone . '@klien.simba.go.id', $cleanPhone]);
            $found = $stmt->fetchAll();
        }
    }

    // Satu kecocokan saja; ambigu atau tidak ada = gagal. Pesan sama agar akun tidak bisa ditebak.
    $user = count($found) === 1 ? $found[0] : null;
    $ok = $user && password_verify($password, $user['password']);

    if (!$ok) {
        throttleRecord($pdo, $ident);
        jsonResponse(['success' => false, 'error' => 'Email atau kata sandi salah'], 401);
    }

    if ($user['status'] !== 'aktif') {
        jsonResponse(['success' => false, 'error' => 'Akun Anda dinonaktifkan oleh administrator'], 403);
    }

    $pdo->prepare("DELETE FROM login_attempts WHERE ident = ?")->execute([$ident]);
    $pdo->prepare("UPDATE users SET terakhir_login = NOW() WHERE id = ?")->execute([$user['id']]);
    if (password_needs_rehash($user['password'], PASSWORD_DEFAULT)) {
        $pdo->prepare("UPDATE users SET password = ? WHERE id = ?")->execute([hashPassword($password), $user['id']]);
    }
    startSession($pdo, $user['id']);

    unset($user['password']);
    jsonResponse([
        'success' => true,
        'message' => 'Login berhasil',
        'data' => mapUserRow($user),
    ]);
}

jsonResponse(['success' => false, 'error' => 'Metode HTTP tidak didukung'], 405);
