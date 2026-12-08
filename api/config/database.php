<?php
// CORS Headers & Preflight Handling
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#', $origin)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Vary: Origin');
}
ini_set('display_errors', '0');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Content-Type: application/json; charset=UTF-8');

if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

function getDb() {
    // Env dari Vercel (DB_* atau TIDB_*); tanpa env tetap XAMPP lokal.
    $env = fn($k, $d) => getenv($k) !== false && getenv($k) !== '' ? getenv($k) : $d;
    $host = $env('DB_HOST', $env('TIDB_HOST', '127.0.0.1'));
    $port = (int)$env('DB_PORT', $env('TIDB_PORT', 3306));
    $db   = $env('DB_NAME', $env('TIDB_DATABASE', 'simba_db'));
    $user = $env('DB_USER', $env('TIDB_USER', 'root'));
    $pass = $env('DB_PASS', $env('TIDB_PASSWORD', ''));
    $charset = 'utf8mb4';

    $dsn = "mysql:host=$host;port=$port;dbname=$db;charset=$charset";
    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];
    // Database cloud wajib TLS
    if (!in_array($host, ['127.0.0.1', 'localhost'], true)) {
        foreach (['/etc/pki/tls/certs/ca-bundle.crt', '/etc/ssl/certs/ca-certificates.crt'] as $ca) {
            if (is_file($ca)) { $options[PDO::MYSQL_ATTR_SSL_CA] = $ca; break; }
        }
        if (empty($options[PDO::MYSQL_ATTR_SSL_CA])) {
            $options[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = false; // shortcut: TLS tanpa verifikasi CA, upgrade jika path CA diketahui
        }
    }

    try {
        return new PDO($dsn, $user, $pass, $options);
    } catch (\PDOException $e) {
        http_response_code(500);
        error_log('SIMBA DB: ' . $e->getMessage());
        echo json_encode(['success' => false, 'error' => 'Koneksi database gagal']);
        exit();
    }
}

// shortcut: two simultaneous inserts can still pick the same ID (primary key then rejects one); upgrade to AUTO_INCREMENT if traffic grows.
function nextIdFrom(array $ids, string $prefix): string {
    $max = 0;
    foreach ($ids as $id) {
        if (preg_match('/^' . preg_quote($prefix, '/') . '-(\d+)$/', $id, $m)) $max = max($max, (int)$m[1]);
    }
    return $prefix . '-' . str_pad($max + 1, 3, '0', STR_PAD_LEFT);
}

function nextId(PDO $pdo, string $table, string $prefix): string {
    return nextIdFrom($pdo->query("SELECT id FROM `$table`")->fetchAll(PDO::FETCH_COLUMN), $prefix);
}

function jsonResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit();
}

function getRequestData() {
    $raw = file_get_contents('php://input');
    if (!empty($raw)) {
        $decoded = json_decode($raw, true);
        if (json_last_error() === JSON_ERROR_NONE) {
            return $decoded;
        }
    }
    return $_POST;
}

function mapUserRow($row) {
    if (!$row) return null;
    $row['roleLabel'] = $row['role_label'] ?? $row['roleLabel'] ?? null;
    $row['pkId'] = $row['pk_id'] ?? $row['pkId'] ?? null;
    $row['klienId'] = $row['klien_id'] ?? $row['klienId'] ?? null;
    $row['terakhirLogin'] = $row['terakhir_login'] ?? $row['terakhirLogin'] ?? null;
    if (($row['role'] ?? '') === 'klien') {
        $row['nik'] = $row['nik'] ?? $row['nip'] ?? null;
        $tel = $row['klien_telepon'] ?? null;
        if (empty($tel) && !empty($row['email']) && strpos($row['email'], '@klien.simba.go.id') !== false) {
            $tel = str_replace('@klien.simba.go.id', '', $row['email']);
        }
        $row['telepon'] = $tel;
        $row['noWhatsapp'] = $tel;
        $row['jabatan'] = '';
        $row['jenisKasus'] = $row['jenis_kasus'] ?? null;
        if (!empty($row['dokumen']) && is_string($row['dokumen'])) {
            $dec = json_decode($row['dokumen'], true);
            $row['dokumen'] = (json_last_error() === JSON_ERROR_NONE) ? $dec : [];
        } else {
            $row['dokumen'] = is_array($row['dokumen'] ?? null) ? $row['dokumen'] : [];
        }
    }
    return $row;
}

function mapKlienRow($row) {
    if (!$row) return null;
    $row['noRegistrasi'] = $row['no_registrasi'] ?? $row['noRegistrasi'] ?? null;
    $row['jenisKasus'] = $row['jenis_kasus'] ?? $row['jenisKasus'] ?? null;
    $row['lamaPidana'] = $row['lama_pidana'] ?? $row['lamaPidana'] ?? null;
    $row['tanggalMulai'] = $row['tanggal_mulai'] ?? $row['tanggalMulai'] ?? null;
    $row['tanggalSelesai'] = $row['tanggal_selesai'] ?? $row['tanggalSelesai'] ?? null;
    $row['pkPenanggungJawab'] = $row['pk_penanggung_jawab'] ?? $row['pkPenanggungJawab'] ?? null;
    $row['pk_penanggung_jawab'] = $row['pkPenanggungJawab'];
    $row['sesiTerakhir'] = $row['sesi_terakhir'] ?? $row['sesiTerakhir'] ?? null;
    $row['sesiBerikutnya'] = $row['sesi_berikutnya'] ?? $row['sesiBerikutnya'] ?? null;
    $row['totalSesiBimbingan'] = (int)($row['total_sesi_bimbingan'] ?? $row['totalSesiBimbingan'] ?? 0);
    $row['kepatuhanWajibLapor'] = $row['kepatuhan_wajib_lapor'] ?? $row['kepatuhanWajibLapor'] ?? 'lancar';
    $row['kepatuhan_wajib_lapor'] = $row['kepatuhanWajibLapor'];
    $row['jenisBimbingan'] = $row['jenis_bimbingan'] ?? $row['jenisBimbingan'] ?? null;
    $row['jenis_bimbingan'] = $row['jenisBimbingan'];
    $row['pasalDasar'] = $row['pasal_dasar'] ?? $row['pasalDasar'] ?? null;
    $row['nomorPutusan'] = $row['nomor_putusan'] ?? $row['nomorPutusan'] ?? null;
    $row['pidanaPokok'] = $row['pidana_pokok'] ?? $row['pidanaPokok'] ?? null;
    $row['tempatLahir'] = $row['tempat_lahir'] ?? $row['tempatLahir'] ?? null;
    $row['tanggalLahir'] = $row['tanggal_lahir'] ?? $row['tanggalLahir'] ?? null;
    $row['jenisKelamin'] = $row['jenis_kelamin'] ?? $row['jenisKelamin'] ?? null;
    $row['kontakDarurat'] = $row['kontak_darurat'] ?? $row['kontakDarurat'] ?? null;
    if (!empty($row['dokumen']) && is_string($row['dokumen'])) {
        $dec = json_decode($row['dokumen'], true);
        $row['dokumen'] = (json_last_error() === JSON_ERROR_NONE) ? $dec : [];
    } else {
        $row['dokumen'] = is_array($row['dokumen'] ?? null) ? $row['dokumen'] : [];
    }
    return $row;
}

function mapJadwalRow($row) {
    if (!$row) return null;
    $row['klienId'] = $row['klien_id'] ?? $row['klienId'] ?? null;
    $row['klienNama'] = $row['klien_nama'] ?? $row['klienNama'] ?? null;
    $row['pkId'] = $row['pk_id'] ?? $row['pkId'] ?? null;
    $row['pkNama'] = $row['pk_nama'] ?? $row['pkNama'] ?? null;
    if (empty($row['status'])) {
        $row['status'] = 'menunggu_persetujuan';
    }
    return $row;
}

function mapLaporanRow($row) {
    if (!$row) return null;
    $row['nomorLaporan'] = $row['nomor_laporan'] ?? $row['nomorLaporan'] ?? null;
    $row['klienId'] = $row['klien_id'] ?? $row['klienId'] ?? null;
    $row['klienNama'] = $row['klien_nama'] ?? $row['klienNama'] ?? null;
    $row['noRegistrasi'] = $row['no_registrasi'] ?? $row['noRegistrasi'] ?? null;
    $row['pkId'] = $row['pk_id'] ?? $row['pkId'] ?? null;
    $row['pkNama'] = $row['pk_nama'] ?? $row['pkNama'] ?? null;
    $row['programBimbingan'] = $row['program_bimbingan'] ?? $row['programBimbingan'] ?? null;
    $row['periodeBulan'] = $row['periode_bulan'] ?? $row['periodeBulan'] ?? null;
    $row['tahapBimbingan'] = $row['tahap_bimbingan'] ?? $row['tahapBimbingan'] ?? null;
    $row['ringkasanBimbingan'] = $row['ringkasan_bimbingan'] ?? $row['ringkasanBimbingan'] ?? null;
    $row['perkembanganKlien'] = $row['perkembangan_klien'] ?? $row['perkembanganKlien'] ?? null;
    $row['kendalaDihadapi'] = $row['kendala_dihadapi'] ?? $row['kendalaDihadapi'] ?? null;
    $row['rekomendasiTindakLanjut'] = $row['rekomendasi_tindak_lanjut'] ?? $row['rekomendasiTindakLanjut'] ?? null;
    $row['catatanKepala'] = $row['catatan_kepala'] ?? $row['catatanKepala'] ?? null;
    $row['tanggalSubmit'] = $row['tanggal_submit'] ?? $row['tanggalSubmit'] ?? null;
    $row['tanggalDisetujui'] = $row['tanggal_disetujui'] ?? $row['tanggalDisetujui'] ?? null;
    return $row;
}

function mapNotifikasiRow($row) {
    if (!$row) return null;
    $row['userId'] = $row['user_id'] ?? $row['userId'] ?? null;
    $row['dibaca'] = (bool)($row['dibaca'] ?? false);
    return $row;
}


// ============================================================
// Keamanan: sesi, peran, dan perlindungan CSRF
// ============================================================
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function defaultPermissions(): array {
    return [
        'kepala' => ['/dashboard', '/klien', '/jadwal', '/laporan', '/statistik', '/notifikasi', '/pengguna'],
        'pk'     => ['/dashboard', '/klien', '/jadwal', '/laporan', '/statistik', '/notifikasi'],
        'klien'  => ['/dashboard', '/jadwal', '/notifikasi'],
        'admin'  => ['/dashboard', '/klien', '/jadwal', '/laporan', '/statistik', '/notifikasi', '/pengguna'],
    ];
}

function isHttps(): bool {
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
}

// Tolak request tulis dari situs lain (cookie sesi ikut terkirim browser otomatis).
function csrfGuard(): void {
    if (in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET', 'HEAD', 'OPTIONS'], true)) return;
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '') return; // klien non-browser tidak membawa cookie korban
    $originHost = parse_url($origin, PHP_URL_HOST);
    $host = explode(':', $_SERVER['HTTP_X_FORWARDED_HOST'] ?? $_SERVER['HTTP_HOST'] ?? '')[0];
    $local = fn($h) => in_array($h, ['localhost', '127.0.0.1'], true);
    if ($originHost === $host || ($local($originHost) && $local($host))) return;
    jsonResponse(['success' => false, 'error' => 'Asal permintaan tidak diizinkan'], 403);
}
csrfGuard();

function startSession(PDO $pdo, string $userId): void {
    $token = bin2hex(random_bytes(32));
    $pdo->prepare("DELETE FROM sessions WHERE expires_at < NOW()")->execute();
    $pdo->prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 8 HOUR))")
        ->execute([hash('sha256', $token), $userId]);
    setcookie('simba_session', $token, [
        'expires' => time() + 8 * 3600, 'path' => '/',
        'secure' => isHttps(), 'httponly' => true, 'samesite' => 'Lax',
    ]);
}

function endSession(PDO $pdo): void {
    $t = $_COOKIE['simba_session'] ?? '';
    if ($t !== '') $pdo->prepare("DELETE FROM sessions WHERE token_hash = ?")->execute([hash('sha256', $t)]);
    setcookie('simba_session', '', ['expires' => time() - 3600, 'path' => '/', 'secure' => isHttps(), 'httponly' => true, 'samesite' => 'Lax']);
}

function currentUser(PDO $pdo): ?array {
    static $cache = [];
    $t = $_COOKIE['simba_session'] ?? '';
    if (!preg_match('/^[a-f0-9]{64}$/', $t)) return null;
    if (!array_key_exists($t, $cache)) {
        $st = $pdo->prepare("SELECT u.id, u.nama, u.role, u.pk_id, u.klien_id
                             FROM sessions s JOIN users u ON u.id = s.user_id
                             WHERE s.token_hash = ? AND s.expires_at > NOW() AND u.status = 'aktif'");
        $st->execute([hash('sha256', $t)]);
        $cache[$t] = $st->fetch() ?: null;
    }
    return $cache[$t];
}

// Wajib login; $roles kosong = semua peran. Mengembalikan user dari sesi (bukan dari input klien).
function requireRole(PDO $pdo, array $roles = []): array {
    $u = currentUser($pdo);
    if (!$u) jsonResponse(['success' => false, 'error' => 'Sesi berakhir, silakan masuk kembali'], 401);
    if ($roles && !in_array($u['role'], $roles, true)) {
        jsonResponse(['success' => false, 'error' => 'Anda tidak memiliki akses ke fitur ini'], 403);
    }
    return $u;
}

// Hormati matriks hak akses yang diatur admin (app_settings), admin selalu penuh.
function requireFeature(PDO $pdo, array $user, string $path): void {
    if ($user['role'] === 'admin') return;
    $perms = defaultPermissions();
    $row = $pdo->query("SELECT setting_value FROM app_settings WHERE setting_key = 'role_permissions'")->fetch();
    if ($row && ($saved = json_decode($row['setting_value'], true)) && is_array($saved)) $perms = array_merge($perms, $saved);
    if (!in_array($path, $perms[$user['role']] ?? [], true)) {
        jsonResponse(['success' => false, 'error' => 'Fitur ini tidak diizinkan untuk peran Anda'], 403);
    }
}

function hashPassword(string $plain): string {
    return password_hash($plain, PASSWORD_DEFAULT);
}

// Mode demo SEMENTARA: login cepat tanpa kata sandi untuk akun pejabat contoh.
// Aktif otomatis di localhost; di server publik hanya jika env DEMO_MODE=1. HAPUS env itu setelah demo.
const DEMO_USER_IDS = ['USR-001', 'USR-002', 'USR-003', 'USR-005'];
function demoEnabled(): bool {
    $env = getenv('DEMO_MODE');
    if ($env !== false && $env !== '') return $env === '1';
    return in_array(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0], ['localhost', '127.0.0.1'], true);
}
