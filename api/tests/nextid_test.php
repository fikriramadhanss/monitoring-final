<?php
// Jalankan: php api/tests/nextid_test.php
// Hanya fungsi murni nextIdFrom; tidak butuh database.
$src = file_get_contents(__DIR__ . '/../config/database.php');
preg_match('/function nextIdFrom.*?\n}\n/s', $src, $m);
eval($m[0]);

function check($got, $want, $name) {
    if ($got !== $want) { fwrite(STDERR, "GAGAL $name: dapat $got, harusnya $want\n"); exit(1); }
    echo "ok $name\n";
}

check(nextIdFrom([], 'USR'), 'USR-001', 'tabel kosong');
check(nextIdFrom(['USR-001', 'USR-002'], 'USR'), 'USR-003', 'urutan biasa');
check(nextIdFrom(['USR-999', 'USR-1000'], 'USR'), 'USR-1001', 'lewat 999 (dulu bentrok)');
check(nextIdFrom(['KL-001', 'USR-009'], 'KL'), 'KL-002', 'prefix lain diabaikan');
