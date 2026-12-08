// Mock data untuk Notifikasi
export const mockNotifikasi = [
  {
    id: 'NTF-001',
    userId: 'USR-002',
    tipe: 'pelanggaran',
    judul: 'Pelanggaran Wajib Lapor — Eko Prasetyo',
    pesan: 'Klien Eko Prasetyo (KL-004) tidak hadir pada jadwal wajib lapor tanggal 20 Agustus 2026 tanpa keterangan. Ini merupakan pelanggaran ke-2.',
    waktu: '2026-08-20T11:30:00',
    dibaca: false,
    link: '/klien/KL-004',
    klienId: 'KL-004',
  },
  {
    id: 'NTF-002',
    userId: 'USR-002',
    tipe: 'jadwal',
    judul: 'Jadwal Besok: 2 Sesi Bimbingan',
    pesan: 'Anda memiliki 2 jadwal bimbingan besok (22 Agustus 2026): Ahmad Suryadi jam 09:00 dan Fitri Handayani jam 10:00.',
    waktu: '2026-08-21T17:00:00',
    dibaca: false,
    link: '/jadwal',
    klienId: null,
  },
  {
    id: 'NTF-003',
    userId: 'USR-001',
    tipe: 'laporan',
    judul: 'Laporan Baru Menunggu Persetujuan',
    pesan: 'Laporan bimbingan untuk klien Budi Hartono (LPR-002) dari PK Sari Dewi telah diajukan dan menunggu persetujuan Anda.',
    waktu: '2026-08-21T10:00:00',
    dibaca: false,
    link: '/laporan/LPR-002',
    klienId: 'KL-002',
  },
  {
    id: 'NTF-004',
    userId: 'USR-001',
    tipe: 'laporan',
    judul: 'Laporan Baru Menunggu Persetujuan',
    pesan: 'Laporan bimbingan untuk klien Fitri Handayani (LPR-005) dari PK Sari Dewi telah diajukan.',
    waktu: '2026-08-21T09:30:00',
    dibaca: true,
    link: '/laporan/LPR-005',
    klienId: 'KL-005',
  },
  {
    id: 'NTF-005',
    userId: 'USR-002',
    tipe: 'system',
    judul: 'Laporan LPR-001 Disetujui',
    pesan: 'Laporan bimbingan Ahmad Suryadi periode ke-18 telah disetujui oleh Kepala Bapas pada 17 Agustus 2026.',
    waktu: '2026-08-17T14:30:00',
    dibaca: true,
    link: '/laporan/LPR-001',
    klienId: 'KL-001',
  },
  {
    id: 'NTF-006',
    userId: 'USR-003',
    tipe: 'jadwal',
    judul: 'Jadwal Hari Ini: Wajib Lapor Dewi Rahayu',
    pesan: 'Dewi Rahayu (KL-003) dijadwalkan wajib lapor hari ini jam 13:00 di Kantor Bapas.',
    waktu: '2026-08-22T08:00:00',
    dibaca: false,
    link: '/jadwal',
    klienId: 'KL-003',
  },
  {
    id: 'NTF-007',
    userId: 'USR-002',
    tipe: 'perhatian',
    judul: 'Perhatian: Budi Hartono Terlambat 3 Hari',
    pesan: 'Klien Budi Hartono (KL-002) telah melewati jadwal wajib lapor selama 3 hari. Segera lakukan tindak lanjut.',
    waktu: '2026-08-16T09:00:00',
    dibaca: true,
    link: '/klien/KL-002',
    klienId: 'KL-002',
  },
  {
    id: 'NTF-008',
    userId: 'USR-005',
    tipe: 'system',
    judul: 'Pencadangan Sistem Berhasil',
    pesan: 'Pencadangan database dan arsip dokumen SIMBA berhasil dijalankan pada 21 Agustus 2026.',
    waktu: '2026-08-21T03:00:00',
    dibaca: false,
    link: '/pengguna',
    klienId: null,
  },
  {
    id: 'NTF-009',
    userId: 'USR-005',
    tipe: 'laporan',
    judul: 'Permintaan Akun PK Baru',
    pesan: 'Terdapat 1 pendaftaran akun Pembimbing Kemasyarakatan baru yang menunggu aktivasi oleh Administrator.',
    waktu: '2026-08-20T14:15:00',
    dibaca: false,
    link: '/pengguna',
    klienId: null,
  },
  {
    id: 'NTF-010',
    userId: 'USR-006',
    tipe: 'jadwal',
    judul: 'Pengingat Wajib Lapor',
    pesan: 'Halo Ahmad Suryadi, jadwal wajib lapor Anda berikutnya adalah Sabtu, 22 Agustus 2026 pukul 09:00 WIB di Kantor Bapas.',
    waktu: '2026-08-21T16:00:00',
    dibaca: false,
    link: '/jadwal',
    klienId: 'KL-001',
  },
  {
    id: 'NTF-011',
    userId: 'USR-006',
    tipe: 'system',
    judul: 'Laporan Bimbingan Disetujui',
    pesan: 'Laporan sesi bimbingan periode ke-18 Anda telah diverifikasi oleh Pembimbing Kemasyarakatan dan disetujui Kepala Bapas.',
    waktu: '2026-08-18T10:00:00',
    dibaca: true,
    link: '/dashboard',
    klienId: 'KL-001',
  },
];

export const getNotifikasiByUser = (userId) => {
  if (!userId) return mockNotifikasi;
  const userNotifs = mockNotifikasi.filter(n => n.userId === userId);
  return (userNotifs.length > 0 ? userNotifs : mockNotifikasi)
    .sort((a, b) => new Date(b.waktu) - new Date(a.waktu));
};

export const getUnreadCount = (userId) => {
  if (!userId) return mockNotifikasi.filter(n => !n.dibaca).length;
  const userNotifs = mockNotifikasi.filter(n => n.userId === userId);
  const target = userNotifs.length > 0 ? userNotifs : mockNotifikasi;
  return target.filter(n => !n.dibaca).length;
};

export const addNotifikasi = (notif) => {
  const newNotif = {
    id: notif.id || `NTF-${Date.now()}`,
    userId: notif.userId || 'USR-002',
    tipe: notif.tipe || 'jadwal',
    judul: notif.judul || 'Notifikasi Baru',
    pesan: notif.pesan || '',
    waktu: notif.waktu || new Date().toISOString(),
    dibaca: false,
    link: notif.link || '/jadwal',
    klienId: notif.klienId || null,
  };
  mockNotifikasi.unshift(newNotif);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('simba:notification_added', { detail: newNotif }));
  }
  return newNotif;
};

export const getUserIdByPkId = (pkId) => {
  const map = {
    'PK-001': 'USR-002',
    'PK-002': 'USR-003',
    'PK-003': 'USR-004',
  };
  return map[pkId] || 'USR-002';
};

export const getUserIdByKlienId = (klienId) => {
  const map = {
    'KL-001': 'USR-006',
    'KLN-001': 'USR-006',
  };
  return map[klienId] || 'USR-006';
};

export const tipeNotifikasiConfig = {
  pelanggaran: { color: 'red',    label: 'Pelanggaran' },
  jadwal:      { color: 'blue',   label: 'Jadwal' },
  laporan:     { color: 'yellow', label: 'Laporan' },
  system:      { color: 'gray',   label: 'Sistem' },
  perhatian:   { color: 'yellow', label: 'Perhatian' },
  info:        { color: 'blue',   label: 'Informasi' },
  pengajuan_laporan: { color: 'yellow', label: 'Pengajuan Laporan' },
  laporan_disetujui: { color: 'green',  label: 'Laporan Disetujui' },
  peringatan:  { color: 'red',    label: 'Peringatan' },
};

export const markNotifikasiRead = (id) => {
  const notif = mockNotifikasi.find(n => n.id === id);
  if (notif) notif.dibaca = true;
};

export const markAllNotifikasiRead = (userId) => {
  mockNotifikasi.forEach(n => {
    if (!userId || n.userId === userId) {
      n.dibaca = true;
    }
  });
};

/**
 * Menentukan link target yang tepat dan aman sesuai role pengguna.
 * Menjamin saat konten notifikasi diklik, pengguna selalu diarahkan ke halaman yang dituju.
 */
export const resolveNotificationLink = (notif, currentUser) => {
  if (!notif) return '/dashboard';

  const role = currentUser?.role || 'klien';
  let target = notif.link ? String(notif.link).trim() : '';

  // Pastikan link memiliki prefix slash jika bukan empty
  if (target && !target.startsWith('/')) {
    target = `/${target}`;
  }

  // Jika belum ada link spesifik, tentukan berdasarkan tipe dan konteks pesan
  if (!target) {
    const tipe = notif.tipe || '';
    if (tipe === 'jadwal') {
      target = '/jadwal';
    } else if (tipe === 'laporan' || tipe === 'pengajuan_laporan' || tipe === 'laporan_disetujui') {
      const match = notif.pesan?.match(/LPR-\d+/i) || notif.judul?.match(/LPR-\d+/i);
      if (match && role !== 'klien') {
        target = `/laporan/${match[0].toUpperCase()}`;
      } else {
        target = role === 'klien' ? '/dashboard' : '/laporan';
      }
    } else if (tipe === 'pelanggaran' || tipe === 'perhatian' || tipe === 'peringatan') {
      const klienId = notif.klienId || notif.klien_id;
      if (klienId) {
        target = `/klien/${klienId}`;
      } else {
        target = role === 'klien' ? '/dashboard' : '/klien';
      }
    } else if (tipe === 'info' && (notif.klienId || notif.klien_id)) {
      target = `/klien/${notif.klienId || notif.klien_id}`;
    } else if (tipe === 'reset_password') {
      target = role === 'admin' || role === 'kepala' ? '/pengguna' : '/dashboard';
    } else if (tipe === 'system') {
      if (
        (notif.pesan?.toLowerCase().includes('pengguna') ||
          notif.pesan?.toLowerCase().includes('akun') ||
          notif.judul?.toLowerCase().includes('akun')) &&
        (role === 'admin' || role === 'kepala')
      ) {
        target = '/pengguna';
      } else {
        target = '/dashboard';
      }
    } else {
      target = '/dashboard';
    }
  }

  // Proteksi hak akses role (Role Guards) agar tidak redirect ke halaman forbidden/404
  if (role === 'klien') {
    // Klien tidak diizinkan akses /laporan, /laporan/:id, /klien (list), /statistik, /pengguna
    if (
      target.startsWith('/laporan') ||
      target.startsWith('/statistik') ||
      target === '/pengguna' ||
      target === '/klien'
    ) {
      const clientId = currentUser?.klienId || notif.klienId || notif.klien_id;
      target = clientId ? `/klien/${clientId}` : '/dashboard';
    }
  } else if (role === 'pk') {
    // PK tidak memiliki akses ke Manajemen Pengguna
    if (target === '/pengguna') {
      target = '/dashboard';
    }
  }

  return target || '/dashboard';
};

/**
 * Mendapatkan label tujuan yang human-readable untuk notifikasi
 */
export const getNotificationDestinationLabel = (notif, currentUser) => {
  const link = resolveNotificationLink(notif, currentUser);
  if (link.startsWith('/jadwal')) return 'Jadwal';
  if (link.startsWith('/klien/')) return 'Detail Klien';
  if (link.startsWith('/klien')) return 'Daftar Klien';
  if (link.startsWith('/laporan/baru')) return 'Form Laporan';
  if (link.startsWith('/laporan/')) return 'Detail Laporan';
  if (link.startsWith('/laporan')) return 'Daftar Laporan';
  if (link.startsWith('/pengguna')) return 'Pengguna';
  if (link.startsWith('/statistik')) return 'Statistik';
  return 'Dashboard';
};

