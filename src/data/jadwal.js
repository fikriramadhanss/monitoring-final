// Mock data untuk Jadwal Bimbingan
export const mockJadwal = [
  {
    id: 'JDW-010',
    klienId: 'KL-001',
    klienNama: 'Ahmad Suryadi',
    pkId: 'PK-001',
    pkNama: 'Sari Dewi, S.H.',
    tanggal: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    jam: '09:30',
    jenis: 'Wajib Lapor',
    lokasi: 'Kantor Bapas Jakarta Timur/Utara',
    status: 'menunggu_persetujuan',
    catatan: 'Permohonan bimbingan mandiri dari klien, mohon persetujuan (ACC).',
  },
  {
    id: 'JDW-001',
    klienId: 'KL-001',
    klienNama: 'Ahmad Suryadi',
    pkId: 'PK-001',
    pkNama: 'Sari Dewi, S.H.',
    tanggal: '2026-08-22',
    jam: '09:00',
    jenis: 'Wajib Lapor',
    lokasi: 'Kantor Bapas Jakarta Timur/Utara',
    status: 'terjadwal',
    catatan: '',
  },
  {
    id: 'JDW-002',
    klienId: 'KL-005',
    klienNama: 'Fitri Handayani',
    pkId: 'PK-001',
    pkNama: 'Sari Dewi, S.H.',
    tanggal: '2026-08-22',
    jam: '10:00',
    jenis: 'Bimbingan Individu',
    lokasi: 'Kantor Bapas Jakarta Timur/Utara',
    status: 'terjadwal',
    catatan: 'Sesi konseling rehabilitasi',
  },
  {
    id: 'JDW-003',
    klienId: 'KL-003',
    klienNama: 'Dewi Rahayu',
    pkId: 'PK-002',
    pkNama: 'Rahmat Hidayat, S.Sos.',
    tanggal: '2026-08-22',
    jam: '13:00',
    jenis: 'Wajib Lapor',
    lokasi: 'Kantor Bapas Jakarta Timur/Utara',
    status: 'terjadwal',
    catatan: '',
  },
  {
    id: 'JDW-004',
    klienId: 'KL-002',
    klienNama: 'Budi Hartono',
    pkId: 'PK-001',
    pkNama: 'Sari Dewi, S.H.',
    tanggal: '2026-08-21',
    jam: '09:30',
    jenis: 'Wajib Lapor',
    lokasi: 'Kantor Bapas Jakarta Timur/Utara',
    status: 'selesai',
    catatan: 'Klien hadir tepat waktu',
  },
  {
    id: 'JDW-005',
    klienId: 'KL-004',
    klienNama: 'Eko Prasetyo',
    pkId: 'PK-002',
    pkNama: 'Rahmat Hidayat, S.Sos.',
    tanggal: '2026-08-20',
    jam: '10:00',
    jenis: 'Wajib Lapor',
    lokasi: 'Kantor Bapas Jakarta Timur/Utara',
    status: 'mangkir',
    catatan: 'Klien tidak hadir tanpa keterangan — pelanggaran',
  },
  {
    id: 'JDW-006',
    klienId: 'KL-001',
    klienNama: 'Ahmad Suryadi',
    pkId: 'PK-001',
    pkNama: 'Sari Dewi, S.H.',
    tanggal: '2026-08-15',
    jam: '09:00',
    jenis: 'Wajib Lapor',
    lokasi: 'Kantor Bapas Jakarta Timur/Utara',
    status: 'selesai',
    catatan: 'Hadir, perkembangan positif',
  },
  {
    id: 'JDW-007',
    klienId: 'KL-005',
    klienNama: 'Fitri Handayani',
    pkId: 'PK-001',
    pkNama: 'Sari Dewi, S.H.',
    tanggal: '2026-08-26',
    jam: '09:00',
    jenis: 'Wajib Lapor',
    lokasi: 'Kantor Bapas Jakarta Timur/Utara',
    status: 'terjadwal',
    catatan: '',
  },
  {
    id: 'JDW-008',
    klienId: 'KL-003',
    klienNama: 'Dewi Rahayu',
    pkId: 'PK-002',
    pkNama: 'Rahmat Hidayat, S.Sos.',
    tanggal: '2026-09-07',
    jam: '13:00',
    jenis: 'Bimbingan Individu',
    lokasi: 'Rumah Klien',
    status: 'terjadwal',
    catatan: 'Kunjungan rumah rutin',
  },
];

export const getJadwalByPK = (pkId) => getStoredJadwal().filter(j => j.pkId === pkId);
export const getJadwalHariIni = (pkId = null) => {
  const today = new Date().toISOString().split('T')[0];
  return getStoredJadwal().filter(j => j.tanggal === today && (pkId ? j.pkId === pkId : true));
};
export const getJadwalMingguIni = (pkId = null) => {
  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay() + 1);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  return getStoredJadwal().filter(j => {
    const d = new Date(j.tanggal);
    return d >= startOfWeek && d <= endOfWeek && (pkId ? j.pkId === pkId : true);
  });
};

export const getStoredJadwal = () => {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('simba_jadwal');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Gagal membaca jadwal dari localStorage:', e);
    }
  }
  return mockJadwal;
};

export const saveJadwalItem = (item) => {
  const list = getStoredJadwal();
  const existingIdx = list.findIndex(j => j.id === item.id);
  let updatedList;
  if (existingIdx >= 0) {
    updatedList = [...list];
    updatedList[existingIdx] = { ...updatedList[existingIdx], ...item };
  } else {
    updatedList = [item, ...list];
  }

  // Also update in-memory mockJadwal array
  const mockIdx = mockJadwal.findIndex(j => j.id === item.id);
  if (mockIdx >= 0) {
    mockJadwal[mockIdx] = { ...mockJadwal[mockIdx], ...item };
  } else {
    mockJadwal.unshift(item);
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('simba_jadwal', JSON.stringify(updatedList));
      window.dispatchEvent(new CustomEvent('simba:jadwal_updated', { detail: item }));
    } catch (e) {}
  }
  return updatedList;
};

export const updateJadwalStatus = (id, newStatus, catatan = '') => {
  const list = getStoredJadwal();
  const target = list.find(j => j.id === id);
  if (!target) return list;
  const updatedItem = {
    ...target,
    status: newStatus,
    catatan: catatan !== undefined ? (catatan || target.catatan) : target.catatan,
  };
  return saveJadwalItem(updatedItem);
};

