// ==========================================================
// SIMBA API CLIENT SERVICE
// Integrasi langsung dengan MySQL & phpMyAdmin melalui backend PHP
// ==========================================================

// Satu base URL; di dev, Vite meneruskan /api ke XAMPP (lihat vite.config.js)
const API_BASE = import.meta.env.VITE_API_BASE || '/api';

async function apiRequest(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...options.headers,
    },
  });
  if (res.status === 401 && !endpoint.startsWith('/auth.php')) {
    window.dispatchEvent(new Event('simba:unauthorized')); // sesi habis: AuthContext akan keluar
  }
  return res.json();
}

// --------------------------------------------------------
// Normalizers (Ensure both camelCase & snake_case compatibility)
// --------------------------------------------------------
export function normalizeUser(row) {
  if (!row) return row;
  const isKlien = row.role === 'klien';
  const rawNik = row.nik || (isKlien ? row.nip : '') || '';
  const rawTelepon = row.telepon || row.noWhatsapp || row.no_whatsapp || row.klien_telepon || (row.email && row.email.endsWith('@klien.simba.go.id') ? row.email.replace('@klien.simba.go.id', '') : '') || '';

  return {
    ...row,
    nik: rawNik,
    nip: isKlien ? '' : (row.nip || ''),
    telepon: rawTelepon,
    noWhatsapp: rawTelepon,
    jabatan: isKlien ? '' : (row.jabatan || ''),
    roleLabel: row.role_label ?? row.roleLabel ?? (isKlien ? 'Klien Pemasyarakatan' : 'Petugas'),
    terakhirLogin: row.terakhir_login ?? row.terakhirLogin,
    pkId: row.pk_id ?? row.pkId,
    klienId: row.klien_id ?? row.klienId,
  };
}

export function normalizeKlien(row) {
  if (!row) return row;
  return {
    ...row,
    nik: row.nik,
    nama: row.nama,
    tempatLahir: row.tempat_lahir ?? row.tempatLahir,
    tanggalLahir: row.tanggal_lahir ?? row.tanggalLahir,
    jenisKelamin: row.jenis_kelamin ?? row.jenisKelamin,
    agama: row.agama,
    pendidikan: row.pendidikan,
    pekerjaan: row.pekerjaan,
    alamat: row.alamat,
    telepon: row.telepon,
    jenisKasus: row.jenis_kasus ?? row.jenisKasus,
    pasalDasar: row.pasal_dasar ?? row.pasalDasar,
    nomorPutusan: row.nomor_putusan ?? row.nomorPutusan,
    pidanaPokok: row.pidana_pokok ?? row.pidanaPokok,
    jenisBimbingan: row.jenis_bimbingan ?? row.jenisBimbingan,
    tanggalMulai: row.tanggal_mulai ?? row.tanggalMulai,
    tanggalSelesai: row.tanggal_selesai ?? row.tanggalSelesai,
    pkPenanggungJawab: row.pk_penanggung_jawab ?? row.pkPenanggungJawab,
    status: row.status,
    kepatuhanWajibLapor: row.kepatuhan_wajib_lapor ?? row.kepatuhanWajibLapor,
    totalSesiBimbingan: Number(row.total_sesi_bimbingan ?? row.totalSesiBimbingan ?? 0),
    sesiTerakhir: row.sesi_terakhir ?? row.sesiTerakhir,
    sesiBerikutnya: row.sesi_berikutnya ?? row.sesiBerikutnya,
    riwayat: Array.isArray(row.riwayat)
      ? row.riwayat.map((r) => ({
          ...r,
          hadir: Boolean(Number(r.hadir)),
        }))
      : [],
    dokumen: row.dokumen || [
      { nama: 'Surat Keputusan Integrasi', tanggal: row.tanggal_mulai || '2024-01-15', jenis: 'SK' },
      { nama: 'Litmas Tahap Pertama', tanggal: '2023-12-20', jenis: 'Litmas' },
    ],
  };
}

export function normalizeJadwal(row) {
  if (!row) return row;
  const rawStatus = row.status;
  const status = (!rawStatus || rawStatus === 'pending') ? 'menunggu_persetujuan' : rawStatus;
  return {
    ...row,
    klienId: row.klien_id ?? row.klienId,
    klienNama: row.klien_nama ?? row.klienNama,
    pkId: row.pk_id ?? row.pkId,
    pkNama: row.pk_nama ?? row.pkNama,
    tanggal: row.tanggal,
    jam: row.jam,
    jenis: row.jenis,
    lokasi: row.lokasi,
    status,
    catatan: row.catatan || '',
  };
}

export function normalizeLaporan(row) {
  if (!row) return row;
  return {
    ...row,
    klienId: row.klien_id ?? row.klienId,
    klienNama: row.klien_nama ?? row.klienNama,
    pkId: row.pk_id ?? row.pkId,
    pkNama: row.pk_nama ?? row.pkNama,
    jenisBimbingan: row.jenis_bimbingan ?? row.jenisBimbingan,
    periodeKe: Number(row.periode_ke ?? row.periodeKe ?? 1),
    tanggalSesi: row.tanggal_sesi ?? row.tanggalSesi,
    tempat: row.tempat,
    materi: row.materi || '',
    perkembangan: row.perkembangan || '',
    kepatuhan: row.kepatuhan || '',
    kendala: row.kendala || '',
    rekomendasi: row.rekomendasi || '',
    status: row.status,
    tanggalDibuat: row.tanggal_dibuat ?? row.tanggalDibuat,
    tanggalDiajukan: row.tanggal_diajukan ?? row.tanggalDiajukan,
    tanggalDisetujui: row.tanggal_disetujui ?? row.tanggalDisetujui,
    catatanKepala: row.catatan_penolakan ?? row.catatanKepala ?? '',
    catatanPenolakan: row.catatan_penolakan ?? '',
    lampiran: row.lampiran || [],
  };
}

export function normalizeNotifikasi(row) {
  if (!row) return row;
  return {
    ...row,
    userId: row.user_id ?? row.userId,
    dibaca: Boolean(Number(row.dibaca)),
  };
}

// --------------------------------------------------------
// 1. AUTH API
// --------------------------------------------------------
export const authApi = {
  login: async (email, password) => {
    const res = await apiRequest('/auth.php', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.success && res.data) {
      res.data = normalizeUser(res.data);
    }
    return res;
  },
  getMe: async () => {
    const res = await apiRequest('/auth.php?action=me');
    if (res.success && res.data) {
      res.data = normalizeUser(res.data);
    }
    return res;
  },
  demoEnabled: async () => (await apiRequest('/auth.php?action=demo_enabled')).enabled === true,
  demoLogin: async (userId) => {
    const res = await apiRequest('/auth.php?action=demo_login', { method: 'POST', body: JSON.stringify({ user_id: userId }) });
    if (res.success && res.data) res.data = normalizeUser(res.data);
    return res;
  },
  logout: async () => apiRequest('/auth.php?action=logout', { method: 'POST', body: '{}' }),
  getUsersList: async () => {
    const res = await apiRequest('/auth.php?action=list');
    if (res.success && Array.isArray(res.data)) {
      res.data = res.data.map(normalizeUser);
    }
    return res;
  },
  requestForgotPassword: async (identifier, alasan = 'Permohonan lupa kata sandi oleh klien') => {
    return await apiRequest('/auth.php?action=forgot_password', {
      method: 'POST',
      body: JSON.stringify({ identifier, alasan }),
    });
  },
  getResetRequests: async () => {
    return await apiRequest('/auth.php?action=reset_requests');
  },
  approveReset: async ({ requestId, userId, newPassword = 'bapas1234', adminId = 'USR-005', catatan = 'Disetujui oleh Administrator Bapas' }) => {
    return await apiRequest('/auth.php?action=approve_reset', {
      method: 'POST',
      body: JSON.stringify({
        request_id: requestId,
        user_id: userId,
        new_password: newPassword,
        admin_id: adminId,
        catatan,
      }),
    });
  },
  rejectReset: async ({ requestId, userId, alasan = 'Data verifikasi tidak sesuai', adminId = 'USR-005' }) => {
    return await apiRequest('/auth.php?action=reject_reset', {
      method: 'POST',
      body: JSON.stringify({
        request_id: requestId,
        user_id: userId,
        alasan,
        admin_id: adminId,
      }),
    });
  },
};

// --------------------------------------------------------
// 2. KLIEN API
// --------------------------------------------------------
export const klienApi = {
  getAll: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await apiRequest(`/klien.php${query ? '?' + query : ''}`);
    if (res.success && Array.isArray(res.data)) {
      res.data = res.data.map(normalizeKlien);
    }
    return res;
  },
  getById: async (id) => {
    const res = await apiRequest(`/klien.php?id=${encodeURIComponent(id)}`);
    if (res.success && res.data) {
      res.data = normalizeKlien(res.data);
    }
    return res;
  },
  create: async (data) => {
    // Map camelCase to snake_case for DB
    const payload = {
      nik: data.nik,
      nama: data.nama,
      tempat_lahir: data.tempatLahir || data.tempat_lahir,
      tanggal_lahir: data.tanggalLahir || data.tanggal_lahir,
      jenis_kelamin: data.jenisKelamin || data.jenis_kelamin,
      agama: data.agama,
      pendidikan: data.pendidikan,
      pekerjaan: data.pekerjaan,
      alamat: data.alamat,
      telepon: data.telepon,
      jenis_kasus: data.jenisKasus || data.jenis_kasus,
      pasal_dasar: data.pasalDasar || data.pasal_dasar,
      nomor_putusan: data.nomorPutusan || data.nomor_putusan,
      pidana_pokok: data.pidanaPokok || data.pidana_pokok,
      jenis_bimbingan: data.jenisBimbingan || data.jenis_bimbingan,
      tanggal_mulai: data.tanggalMulai || data.tanggal_mulai,
      tanggal_selesai: data.tanggalSelesai || data.tanggal_selesai,
      pk_penanggung_jawab: data.pkPenanggungJawab || data.pk_penanggung_jawab,
      status: data.status || 'aktif',
      kepatuhan_wajib_lapor: data.kepatuhanWajibLapor || data.kepatuhan_wajib_lapor || 'lancar',
      catatan_awal: data.catatanAwal || '',
    };
    const res = await apiRequest('/klien.php', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.success && res.data) {
      res.data = normalizeKlien(res.data);
    }
    return res;
  },
  update: async (id, data) => {
    const payload = {
      ...data,
      tempat_lahir: data.tempatLahir ?? data.tempat_lahir,
      tanggal_lahir: data.tanggalLahir ?? data.tanggal_lahir,
      jenis_kelamin: data.jenisKelamin ?? data.jenis_kelamin,
      jenis_kasus: data.jenisKasus ?? data.jenis_kasus,
      pasal_dasar: data.pasalDasar ?? data.pasal_dasar,
      nomor_putusan: data.nomorPutusan ?? data.nomor_putusan,
      pidana_pokok: data.pidanaPokok ?? data.pidana_pokok,
      jenis_bimbingan: data.jenisBimbingan ?? data.jenis_bimbingan,
      tanggal_mulai: data.tanggalMulai ?? data.tanggal_mulai,
      tanggal_selesai: data.tanggalSelesai ?? data.tanggal_selesai,
      pk_penanggung_jawab: data.pkPenanggungJawab ?? data.pk_penanggung_jawab,
      kepatuhan_wajib_lapor: data.kepatuhanWajibLapor ?? data.kepatuhan_wajib_lapor,
      total_sesi_bimbingan: data.totalSesiBimbingan ?? data.total_sesi_bimbingan,
      sesi_terakhir: data.sesiTerakhir ?? data.sesi_terakhir,
      sesi_berikutnya: data.sesiBerikutnya ?? data.sesi_berikutnya,
    };
    const res = await apiRequest(`/klien.php?id=${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (res.success && res.data) {
      res.data = normalizeKlien(res.data);
    }
    return res;
  },
  addRiwayat: async (klienId, riwayatData) => {
    const res = await apiRequest('/klien.php?action=add_riwayat', {
      method: 'POST',
      body: JSON.stringify({
        klien_id: klienId,
        tanggal: riwayatData.tanggal,
        jenis: riwayatData.jenis,
        hadir: riwayatData.hadir ? 1 : 0,
        catatan: riwayatData.catatan,
      }),
    });
    return res;
  },
  delete: async (id) => {
    return await apiRequest(`/klien.php?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

// --------------------------------------------------------
// 3. JADWAL API
// --------------------------------------------------------
export const jadwalApi = {
  getAll: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await apiRequest(`/jadwal.php${query ? '?' + query : ''}`);
    if (res.success && Array.isArray(res.data)) {
      res.data = res.data.map(normalizeJadwal);
    }
    return res;
  },
  create: async (data) => {
    const payload = {
      klien_id: data.klienId || data.klien_id,
      klien_nama: data.klienNama || data.klien_nama,
      pk_id: data.pkId || data.pk_id,
      pk_nama: data.pkNama || data.pk_nama,
      tanggal: data.tanggal,
      jam: data.jam,
      jenis: data.jenis,
      lokasi: data.lokasi,
      status: data.status || 'terjadwal',
      catatan: data.catatan || '',
    };
    const res = await apiRequest('/jadwal.php', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.success && res.data) {
      res.data = normalizeJadwal(res.data);
    }
    return res;
  },
  update: async (id, data) => {
    const payload = {
      ...data,
      klien_id: data.klienId ?? data.klien_id,
      klien_nama: data.klienNama ?? data.klien_nama,
      pk_id: data.pkId ?? data.pk_id,
      pk_nama: data.pkNama ?? data.pk_nama,
    };
    const res = await apiRequest(`/jadwal.php?id=${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (res.success && res.data) {
      res.data = normalizeJadwal(res.data);
    }
    return res;
  },
  delete: async (id) => {
    return await apiRequest(`/jadwal.php?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

// --------------------------------------------------------
// 4. LAPORAN API (BERITA ACARA)
// --------------------------------------------------------
export const laporanApi = {
  getAll: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await apiRequest(`/laporan.php${query ? '?' + query : ''}`);
    if (res.success && Array.isArray(res.data)) {
      res.data = res.data.map(normalizeLaporan);
    }
    return res;
  },
  getById: async (id) => {
    const res = await apiRequest(`/laporan.php?id=${encodeURIComponent(id)}`);
    if (res.success && res.data) {
      res.data = normalizeLaporan(res.data);
    }
    return res;
  },
  create: async (data) => {
    const payload = {
      klien_id: data.klienId || data.klien_id,
      klien_nama: data.klienNama || data.klien_nama,
      pk_id: data.pkId || data.pk_id,
      pk_nama: data.pkNama || data.pk_nama,
      jenis_bimbingan: data.jenisBimbingan || data.jenis_bimbingan,
      periode_ke: data.periodeKe || data.periode_ke || 1,
      tanggal_sesi: data.tanggalSesi || data.tanggal_sesi,
      tempat: data.tempat || 'Kantor Bapas Jakarta Timur/Utara',
      materi: data.materi,
      perkembangan: data.perkembangan,
      kepatuhan: data.kepatuhan,
      kendala: data.kendala,
      rekomendasi: data.rekomendasi,
      status: data.status || 'draft',
    };
    const res = await apiRequest('/laporan.php', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.success && res.data) {
      res.data = normalizeLaporan(res.data);
    }
    return res;
  },
  update: async (id, data) => {
    const payload = {
      ...data,
      klien_id: data.klienId ?? data.klien_id,
      klien_nama: data.klienNama ?? data.klien_nama,
      pk_id: data.pkId ?? data.pk_id,
      pk_nama: data.pkNama ?? data.pk_nama,
      jenis_bimbingan: data.jenisBimbingan ?? data.jenis_bimbingan,
      periode_ke: data.periodeKe ?? data.periode_ke,
      tanggal_sesi: data.tanggalSesi ?? data.tanggal_sesi,
    };
    const res = await apiRequest(`/laporan.php?id=${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (res.success && res.data) {
      res.data = normalizeLaporan(res.data);
    }
    return res;
  },
  ajukan: async (id) => {
    const res = await apiRequest(`/laporan.php?action=ajukan&id=${encodeURIComponent(id)}`, {
      method: 'PUT',
    });
    if (res.success && res.data) {
      res.data = normalizeLaporan(res.data);
    }
    return res;
  },
  setujui: async (id) => {
    const res = await apiRequest(`/laporan.php?action=setujui&id=${encodeURIComponent(id)}`, {
      method: 'PUT',
    });
    if (res.success && res.data) {
      res.data = normalizeLaporan(res.data);
    }
    return res;
  },
  tolak: async (id, catatanPenolakan) => {
    const res = await apiRequest(`/laporan.php?action=tolak&id=${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({ catatan_penolakan: catatanPenolakan }),
    });
    if (res.success && res.data) {
      res.data = normalizeLaporan(res.data);
    }
    return res;
  },
  delete: async (id) => {
    return await apiRequest(`/laporan.php?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

// --------------------------------------------------------
// 5. PENGGUNA API (MANAJEMEN PENGGUNA)
// --------------------------------------------------------
export const penggunaApi = {
  getAll: async () => {
    const res = await apiRequest('/pengguna.php');
    if (res.success && Array.isArray(res.data)) {
      res.data = res.data.map(normalizeUser);
    }
    return res;
  },
  create: async (data) => {
    const isKlien = data.role === 'klien';
    let email = data.email;
    if (isKlien && (!email || !email.includes('@'))) {
      const cleanPhone = (data.noWhatsapp || data.telepon || '').replace(/\D/g, '');
      email = cleanPhone ? `${cleanPhone}@klien.simba.go.id` : data.email;
    }
    const payload = {
      nama: data.nama,
      nip: isKlien ? (data.nik || null) : (data.nip || null),
      nik: data.nik || null,
      telepon: data.telepon || data.noWhatsapp || null,
      email: email,
      password: data.password || 'demo1234',
      role: data.role,
      role_label: data.roleLabel || data.role_label || (isKlien ? 'Klien Pemasyarakatan' : 'Petugas'),
      jabatan: isKlien ? '' : (data.jabatan || ''),
      pk_id: data.pkId || data.pk_id || null,
      klien_id: data.klienId || data.klien_id || null,
      status: data.status || 'aktif',
    };
    const res = await apiRequest('/pengguna.php', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.success && res.data) {
      res.data = normalizeUser(res.data);
    }
    return res;
  },
  update: async (id, data) => {
    const isKlien = data.role === 'klien';
    let email = data.email;
    if (isKlien && (!email || !email.includes('@'))) {
      const cleanPhone = (data.noWhatsapp || data.telepon || '').replace(/\D/g, '');
      if (cleanPhone) email = `${cleanPhone}@klien.simba.go.id`;
    }
    const payload = {
      ...data,
      nip: isKlien ? (data.nik ?? data.nip) : data.nip,
      jabatan: isKlien ? '' : data.jabatan,
      role_label: data.roleLabel ?? data.role_label,
      pk_id: data.pkId ?? data.pk_id,
      klien_id: data.klienId ?? data.klien_id,
    };
    if (email) payload.email = email;
    const res = await apiRequest(`/pengguna.php?id=${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (res.success && res.data) {
      res.data = normalizeUser(res.data);
    }
    return res;
  },
  delete: async (id) => {
    return await apiRequest(`/pengguna.php?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

// --------------------------------------------------------
// 6. NOTIFIKASI API
// --------------------------------------------------------
export const notifikasiApi = {
  getAll: async (userId) => {
    const query = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    const res = await apiRequest(`/notifikasi.php${query}`);
    if (res.success && Array.isArray(res.data)) {
      res.data = res.data.map(normalizeNotifikasi);
    }
    return res;
  },
  markRead: async (id) => {
    return await apiRequest(`/notifikasi.php?id=${encodeURIComponent(id)}`, {
      method: 'PUT',
    });
  },
  markAllRead: async (userId) => {
    const query = userId ? `?action=mark_all_read&user_id=${encodeURIComponent(userId)}` : '?action=mark_all_read';
    return await apiRequest(`/notifikasi.php${query}`, {
      method: 'PUT',
    });
  },
  create: async (data) => {
    return await apiRequest('/notifikasi.php', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  delete: async (id) => {
    return await apiRequest(`/notifikasi.php?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

// --------------------------------------------------------
// 7. STATISTIK API
// --------------------------------------------------------
export const statistikApi = {
  getStats: async (pkId = '') => {
    const query = pkId ? `?pk_id=${encodeURIComponent(pkId)}` : '';
    return await apiRequest(`/statistik.php${query}`);
  },
};

// --------------------------------------------------------
// 8. PENGATURAN API (HAK AKSES FITUR & SISTEM)
// --------------------------------------------------------
export const pengaturanApi = {
  get: async (key = 'role_permissions') => {
    return await apiRequest(`/pengaturan.php?key=${encodeURIComponent(key)}`);
  },
  save: async (key, value) => {
    return await apiRequest('/pengaturan.php', {
      method: 'POST',
      body: JSON.stringify({ key, value }),
    });
  },
};
