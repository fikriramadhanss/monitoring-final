// Jalankan (server dev + XAMPP hidup): node --test api/tests/auth_flow.test.mjs
// Opsional: BASE=https://situs-anda.vercel.app/api
import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.BASE || 'http://127.0.0.1:5173/api';
const J = { 'Content-Type': 'application/json' };
const ADMIN = { email: 'budi.santoso@kemenkumham.go.id', password: process.env.ADMIN_PW || 'demo1234' };
const post = (path, body, cookie) => fetch(`${BASE}${path}`, { method: 'POST', headers: { ...J, ...(cookie && { Cookie: cookie }) }, body: JSON.stringify(body) });
const cookieOf = (res) => (res.headers.get('set-cookie') || '').split(';')[0];

test('tanpa login semua endpoint data menolak (401)', async () => {
  for (const ep of ['pengguna', 'klien', 'jadwal', 'laporan', 'notifikasi', 'statistik', 'pengaturan']) {
    assert.equal((await fetch(`${BASE}/${ep}.php`)).status, 401, ep);
  }
});

test('login tanpa password atau dengan bapas1234 ditolak', async () => {
  assert.equal((await post('/auth.php', { email: ADMIN.email })).status, 400);
  const r = await post('/auth.php', { email: ADMIN.email, password: 'bapas1234' });
  assert.equal(r.status, 401);
});

test('admin masuk, klien tidak bisa membaca pengguna lain atau mengubah hak akses', async () => {
  const login = await post('/auth.php', ADMIN);
  assert.equal(login.status, 200);
  const cookie = cookieOf(login);
  assert.match(cookie, /^simba_session=[a-f0-9]{64}$/);
  assert.equal((await fetch(`${BASE}/laporan.php`, { headers: { Cookie: cookie } })).status, 200);

  const klien = cookieOf(await post('/auth.php', { email: 'ahmad.suryadi.klien@simba.go.id', password: ADMIN.password }));
  assert.equal((await fetch(`${BASE}/laporan.php`, { headers: { Cookie: klien } })).status, 403);
  assert.equal((await post('/pengaturan.php', { key: 'role_permissions', value: { klien: ['/pengguna'] } }, klien)).status, 403);
  assert.equal((await fetch(`${BASE}/klien.php?id=KL-002`, { headers: { Cookie: klien } })).status, 403);
});
