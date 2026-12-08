<?php
require_once __DIR__ . '/config/database.php';

$pdo = getDb();
$method = $_SERVER['REQUEST_METHOD'];

$me = requireRole($pdo, ['admin', 'kepala', 'pk']);
requireFeature($pdo, $me, '/statistik');

if ($method !== 'GET') {
    jsonResponse(['success' => false, 'error' => 'Metode HTTP tidak didukung'], 405);
}

$pkId = $_GET['pk_id'] ?? '';
$klienWhere = '';
$klienParams = [];
if (!empty($pkId)) {
    $klienWhere = ' WHERE pk_penanggung_jawab = ?';
    $klienParams[] = $pkId;
}

// 1. Klien Stats
$kQuery = "SELECT 
    COUNT(*) as total,
    SUM(CASE WHEN status = 'aktif' THEN 1 ELSE 0 END) as aktif,
    SUM(CASE WHEN status = 'selesai' THEN 1 ELSE 0 END) as selesai,
    SUM(CASE WHEN status = 'batal' THEN 1 ELSE 0 END) as batal,
    SUM(CASE WHEN kepatuhan_wajib_lapor = 'lancar' THEN 1 ELSE 0 END) as lancar,
    SUM(CASE WHEN kepatuhan_wajib_lapor = 'perhatian' THEN 1 ELSE 0 END) as perhatian,
    SUM(CASE WHEN kepatuhan_wajib_lapor = 'pelanggaran' THEN 1 ELSE 0 END) as pelanggaran
FROM klien $klienWhere";

$kStmt = $pdo->prepare($kQuery);
$kStmt->execute($klienParams);
$klienStats = $kStmt->fetch();

$totalKlien = (int)($klienStats['total'] ?? 0);
$lancarKlien = (int)($klienStats['lancar'] ?? 0);
$tingkatKepatuhan = $totalKlien > 0 ? round(($lancarKlien / $totalKlien) * 100, 1) : 0;

// 2. Jadwal Stats
$jWhere = '';
$jParams = [];
if (!empty($pkId)) {
    $jWhere = ' WHERE pk_id = ?';
    $jParams[] = $pkId;
}
$today = date('Y-m-d');
$month = date('Y-m');

$jStmt = $pdo->prepare("SELECT 
    COUNT(*) as total,
    SUM(CASE WHEN tanggal = ? THEN 1 ELSE 0 END) as hari_ini,
    SUM(CASE WHEN tanggal LIKE ? THEN 1 ELSE 0 END) as bulan_ini,
    SUM(CASE WHEN status = 'terjadwal' THEN 1 ELSE 0 END) as terjadwal,
    SUM(CASE WHEN status = 'selesai' THEN 1 ELSE 0 END) as selesai,
    SUM(CASE WHEN status = 'izin' THEN 1 ELSE 0 END) as izin,
    SUM(CASE WHEN status = 'tidak_hadir' THEN 1 ELSE 0 END) as tidak_hadir
FROM jadwal $jWhere");
$jStmt->execute(array_merge([$today, "$month%"], $jParams));
$jadwalStats = $jStmt->fetch();

// 3. Laporan Stats
$lWhere = '';
$lParams = [];
if (!empty($pkId)) {
    $lWhere = ' WHERE pk_id = ?';
    $lParams[] = $pkId;
}
$lStmt = $pdo->prepare("SELECT 
    COUNT(*) as total,
    SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft,
    SUM(CASE WHEN status = 'diajukan' THEN 1 ELSE 0 END) as diajukan,
    SUM(CASE WHEN status = 'disetujui' THEN 1 ELSE 0 END) as disetujui,
    SUM(CASE WHEN status = 'ditolak' THEN 1 ELSE 0 END) as ditolak
FROM laporan $lWhere");
$lStmt->execute($lParams);
$laporanStats = $lStmt->fetch();

// 4. Kategori Bimbingan Breakdown
$bStmt = $pdo->prepare("SELECT jenis_bimbingan as nama, COUNT(*) as jumlah FROM klien $klienWhere GROUP BY jenis_bimbingan");
$bStmt->execute($klienParams);
$bimbinganBreakdown = $bStmt->fetchAll();

// 5. Kasus Breakdown
$kasusStmt = $pdo->prepare("SELECT jenis_kasus as nama, COUNT(*) as jumlah FROM klien $klienWhere GROUP BY jenis_kasus ORDER BY jumlah DESC");
$kasusStmt->execute($klienParams);
$kasusBreakdown = $kasusStmt->fetchAll();

jsonResponse([
    'success' => true,
    'data' => [
        'klien' => [
            'total' => (int)$klienStats['total'],
            'aktif' => (int)$klienStats['aktif'],
            'selesai' => (int)$klienStats['selesai'],
            'batal' => (int)$klienStats['batal'],
            'lancar' => (int)$klienStats['lancar'],
            'perhatian' => (int)$klienStats['perhatian'],
            'pelanggaran' => (int)$klienStats['pelanggaran'],
            'tingkat_kepatuhan' => $tingkatKepatuhan
        ],
        'jadwal' => [
            'total' => (int)$jadwalStats['total'],
            'hari_ini' => (int)$jadwalStats['hari_ini'],
            'bulan_ini' => (int)$jadwalStats['bulan_ini'],
            'terjadwal' => (int)$jadwalStats['terjadwal'],
            'selesai' => (int)$jadwalStats['selesai'],
            'izin' => (int)$jadwalStats['izin'],
            'tidak_hadir' => (int)$jadwalStats['tidak_hadir']
        ],
        'laporan' => [
            'total' => (int)$laporanStats['total'],
            'draft' => (int)$laporanStats['draft'],
            'diajukan' => (int)$laporanStats['diajukan'],
            'disetujui' => (int)$laporanStats['disetujui'],
            'ditolak' => (int)$laporanStats['ditolak']
        ],
        'distribusi_bimbingan' => $bimbinganBreakdown,
        'distribusi_kasus' => $kasusBreakdown
    ]
]);
