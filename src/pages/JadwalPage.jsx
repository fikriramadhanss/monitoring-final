import { useState, useMemo, useEffect } from 'react';
import { mockJadwal, getStoredJadwal, saveJadwalItem, updateJadwalStatus } from '../data/jadwal';
import { mockPK, mockKlien } from '../data/klien';
import { jadwalApi, klienApi, notifikasiApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import AccJadwalModal from '../components/jadwal/AccJadwalModal';
import { CalendarDays, List, ChevronLeft, ChevronRight, Plus, Clock, MapPin, Info, Check, X } from 'lucide-react';
import clsx from 'clsx';
import { WhatsAppButton } from '../utils/whatsapp';

const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

function CalendarView({ events, year, month, onDayClick }) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  // Monday-start offset
  const startOffset = (firstDay.getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= lastDay.getDate(); d++) cells.push(d);

  const eventsByDate = {};
  events.forEach(e => {
    if (!e.tanggal) return;
    const parts = e.tanggal.split('-');
    if (parts.length === 3) {
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const dayNum = parseInt(parts[2], 10);
      if (y === year && m === month) {
        if (!eventsByDate[dayNum]) eventsByDate[dayNum] = [];
        eventsByDate[dayNum].push(e);
      }
    }
  });

  const today = new Date();
  const isToday = (d) => d && today.getFullYear() === year && today.getMonth() === month && today.getDate() === d;

  return (
    <div>
      {/* Day headers */}
      <div className="grid grid-cols-7 border-b border-zinc-200 dark:border-zinc-800">
        {DAYS.map(d => (
          <div key={d} className="text-center py-3 text-xs font-semibold text-gray-400 dark:text-zinc-400  ">{d}</div>
        ))}
      </div>
      {/* Cells */}
      <div className="grid grid-cols-7">
        {cells.map((d, i) => {
          const evs = d ? (eventsByDate[d] || []) : [];
          return (
            <div
              key={i}
              onClick={() => d && onDayClick(d, evs)}
              className={clsx(
                'min-h-20 p-1.5 border-b border-r border-zinc-200 dark:border-zinc-800 transition-colors',
                d ? 'cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50' : 'bg-zinc-50/50 dark:bg-zinc-900/40',
                isToday(d) && 'bg-amber-50/80 dark:bg-amber-950/30'
              )}
            >
              {d && (
                <>
                  <div className={clsx(
                    'text-xs font-semibold mb-1 w-6 h-6 flex items-center justify-center rounded-full',
                    isToday(d) ? 'bg-navy-700 dark:bg-amber-500 text-white dark:text-zinc-950 font-semibold' : 'text-zinc-600 dark:text-zinc-300'
                  )}>{d}</div>
                  <div className="space-y-1">
                    {evs.slice(0, 2).map((e, idx) => {
                      const isPending = e.status === 'menunggu_persetujuan';
                      return (
                        <div
                          key={idx}
                          className={clsx(
                            'text-[11px] px-1.5 py-0.5 rounded font-medium truncate border',
                            isPending
                              ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300/60 dark:border-amber-700/60'
                              : 'bg-navy-50 dark:bg-zinc-800 text-navy-800 dark:text-amber-300 border-transparent dark:border-zinc-700'
                          )}
                          title={`${e.jam} - ${e.klienNama || e.klien_nama} (${e.jenis})${isPending ? ' [Menunggu ACC PK]' : ''}`}
                        >
                          {isPending && '⏳ '}
                          {e.jam} {e.klienNama || e.klien_nama}
                        </div>
                      );
                    })}
                    {evs.length > 2 && (
                      <div className="text-[11px] text-gray-400 dark:text-zinc-500 font-semibold pl-1">
                        +{evs.length - 2} lainnya
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function JadwalPage() {
  const { currentUser, users: allUsers } = useAuth();
  const [jadwalList, setJadwalList] = useState(() => getStoredJadwal());
  const [klienList, setKlienList] = useState(mockKlien);
  const [view, setView] = useState('kalender');
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth());
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedEvents, setSelectedEvents] = useState([]);
  const [filterPK, setFilterPK] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedAccJadwal, setSelectedAccJadwal] = useState(null);
  const [accModalMode, setAccModalMode] = useState('acc');

  // Dynamically merge PKs
  const availablePKs = useMemo(() => {
    const map = new Map();
    (mockPK || []).forEach(p => map.set(p.id, p));
    if (Array.isArray(allUsers)) {
      allUsers.filter(u => u.role === 'pk' && u.pkId).forEach(u => {
        if (!map.has(u.pkId)) {
          map.set(u.pkId, {
            id: u.pkId,
            nama: u.nama,
            nip: u.nip || '',
            jabatan: u.jabatan || 'Pembimbing Kemasyarakatan',
          });
        } else {
          map.set(u.pkId, { ...map.get(u.pkId), nama: u.nama });
        }
      });
    }
    return Array.from(map.values());
  }, [allUsers]);

  const isKlien = currentUser?.role === 'klien';
  const isPk = currentUser?.role === 'pk';
  const myPkId = currentUser?.pkId || (isPk ? 'PK-001' : '');
  const canApprove = ['pk', 'admin', 'kepala'].includes(currentUser?.role);

  const accessibleKlienList = useMemo(() => {
    if (!isPk) return klienList;
    return klienList.filter(k => {
      const pkPj = k.pkPenanggungJawab || k.pk_penanggung_jawab || '';
      return pkPj === myPkId || pkPj === currentUser?.id;
    });
  }, [klienList, isPk, myPkId, currentUser]);

  const loadJadwalAndKlien = async () => {
    try {
      const [jRes, kRes] = await Promise.all([
        jadwalApi.getAll(),
        klienApi.getAll()
      ]);
      if (jRes && jRes.success && Array.isArray(jRes.data)) {
        setJadwalList(jRes.data);
      } else {
        setJadwalList(getStoredJadwal());
      }
      if (kRes && kRes.success && Array.isArray(kRes.data)) {
        setKlienList(kRes.data);
      }
    } catch (e) {
      console.warn('Gagal memuat jadwal dari MySQL:', e);
      setJadwalList(getStoredJadwal());
    }
  };

  useEffect(() => {
    loadJadwalAndKlien();

    const handleJadwalUpdate = () => {
      loadJadwalAndKlien();
    };
    window.addEventListener('simba:jadwal_updated', handleJadwalUpdate);
    return () => window.removeEventListener('simba:jadwal_updated', handleJadwalUpdate);
  }, []);

  // Modal State for Tambah/Ajukan Jadwal
  const [addOpen, setAddOpen] = useState(false);
  const [newJadwal, setNewJadwal] = useState({
    klienId: '',
    pkId: '',
    tanggal: new Date().toISOString().split('T')[0],
    jam: '09:00',
    jenis: 'Wajib Lapor',
    lokasi: 'Kantor Bapas Jakarta Timur/Utara',
    status: 'terjadwal',
    catatan: '',
  });

  const pks = availablePKs;

  const jadwalPermohonan = useMemo(() => {
    return jadwalList.filter(j => {
      const isPending = j.status === 'menunggu_persetujuan' || j.status === 'pending' || j.status === '' || !j.status;
      if (!isPending) return false;
      if (isKlien) {
        const clientKId = currentUser?.klienId || (currentUser?.id === 'USR-006' ? 'KL-001' : null);
        return !clientKId || j.klienId === clientKId || j.klien_id === clientKId;
      }
      if (isPk) {
        return (
          j.pkId === myPkId ||
          j.pk_id === myPkId ||
          accessibleKlienList.some(k => k.id === j.klienId || k.id === j.klien_id)
        );
      }
      return true;
    });
  }, [jadwalList, isKlien, isPk, myPkId, accessibleKlienList, currentUser]);

  const filtered = useMemo(() =>
    jadwalList.filter(j => {
      // If client, only show their own schedules
      if (isKlien) {
        const clientKId = currentUser?.klienId || (currentUser?.id === 'USR-006' ? 'KL-001' : null);
        if (clientKId && j.klienId !== clientKId && j.klien_id !== clientKId) {
          return false;
        }
      }
      // If PK, strictly isolate to their own clients or assigned PK ID
      if (isPk) {
        const isMyPk = j.pkId === myPkId || j.pk_id === myPkId;
        const isMyClient = accessibleKlienList.some(k => k.id === j.klienId || k.id === j.klien_id);
        if (!isMyPk && !isMyClient) return false;
      }
      if (!isPk && filterPK && (j.pkId !== filterPK && j.pk_id !== filterPK)) return false;
      if (filterStatus) {
        if (filterStatus === 'tidak_hadir' && (j.status === 'tidak_hadir' || j.status === 'mangkir')) {
          // match
        } else if (j.status !== filterStatus) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || '') || (a.jam || '').localeCompare(b.jam || '')),
  [jadwalList, filterPK, filterStatus, isKlien, isPk, myPkId, accessibleKlienList, currentUser]);

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); };

  const handleOpenAdd = (dateStr = null) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const targetDate = dateStr || todayStr;
    const defaultKlien = (isKlien && (currentUser?.klienId || currentUser?.id === 'USR-006')
      ? klienList.find(k => k.id === (currentUser.klienId || 'KL-001'))
      : currentUser?.role === 'pk' && currentUser?.pkId
      ? klienList.find(k => k.pkPenanggungJawab === currentUser.pkId)
      : klienList[0]) || klienList[0];

    const defaultPk = defaultKlien?.pkPenanggungJawab || currentUser?.pkId || mockPK[0]?.id || '';

    setNewJadwal({
      klienId: defaultKlien?.id || '',
      pkId: defaultPk,
      tanggal: targetDate,
      jam: '09:00',
      jenis: 'Wajib Lapor',
      lokasi: 'Kantor Bapas Jakarta Timur/Utara',
      status: isKlien ? 'menunggu_persetujuan' : 'terjadwal',
      catatan: '',
    });
    setAddOpen(true);
  };

  const handleAddJadwal = async (e) => {
    e.preventDefault();
    const selectedK = klienList.find(k => k.id === newJadwal.klienId);
    const selectedP = mockPK.find(p => p.id === newJadwal.pkId);
    
    const initialStatus = isKlien ? 'menunggu_persetujuan' : (newJadwal.status || 'terjadwal');
    const payload = {
      ...newJadwal,
      status: initialStatus,
      klienNama: selectedK?.nama || 'Klien Bapas',
      pkNama: selectedP?.nama || 'PK Bapas',
    };

    let created = null;
    try {
      const res = await jadwalApi.create(payload);
      if (res && res.success && res.data) {
        created = res.data;
      }
    } catch (err) {
      console.warn('Gagal menyimpan jadwal ke MySQL, beralih ke lokal:', err);
    }

    if (!created) {
      const newId = `JDW-${String(jadwalList.length + 1).padStart(3, '0')}`;
      created = {
        ...payload,
        id: newId,
      };
    }

    saveJadwalItem(created);
    await loadJadwalAndKlien();

    if (isKlien) {
      // Lookup PK user from current users list
      const pkUser = (allUsers || []).find(u => u.pkId === payload.pkId || u.pk_id === payload.pkId);
      const pkUserId = pkUser?.id || null;
      if (pkUserId) {
        try {
          await notifikasiApi.create({
            userId: pkUserId,
            tipe: 'jadwal',
            judul: 'Permohonan Jadwal Bimbingan (ACC)',
            pesan: `Klien ${payload.klienNama} mengajukan jadwal ${payload.jenis} pada ${payload.tanggal} pukul ${payload.jam} WIB. Silakan lakukan persetujuan (ACC).`,
            link: '/jadwal',
            klienId: payload.klienId,
          });
          window.dispatchEvent(new CustomEvent('simba:notification_added'));
        } catch (err) { console.warn('Gagal kirim notif ke PK:', err); }
      }
    }

    if (newJadwal.tanggal) {
      const parts = newJadwal.tanggal.split('-');
      if (parts.length === 3) {
        setYear(parseInt(parts[0], 10));
        setMonth(parseInt(parts[1], 10) - 1);
      }
    }

    setAddOpen(false);
  };

  const handleAccJadwal = async (id, catatan = '') => {
    try {
      await jadwalApi.update(id, { status: 'terjadwal', catatan });
    } catch (e) {
      console.warn('Gagal ACC di API:', e);
    }
    updateJadwalStatus(id, 'terjadwal', catatan);
    await loadJadwalAndKlien();
    setSelectedEvents(prev => prev.map(j => (j.id === id ? { ...j, status: 'terjadwal', catatan: catatan || j.catatan } : j)));

    const target = jadwalList.find(j => j.id === id);
    if (target) {
      // Lookup klien user id from their klien_id
      const klienUser = (allUsers || []).find(u => u.klienId === (target.klienId || target.klien_id) || u.klien_id === (target.klienId || target.klien_id));
      const klienUserId = klienUser?.id || null;
      if (klienUserId) {
        try {
          await notifikasiApi.create({
            userId: klienUserId,
            tipe: 'jadwal',
            judul: 'Jadwal Bimbingan Disetujui (ACC)',
            pesan: `Pembimbing Kemasyarakatan telah menyetujui (ACC) jadwal bimbingan Anda pada tanggal ${target.tanggal} pukul ${target.jam} WIB.${catatan ? ' Catatan: ' + catatan : ''}`,
            link: '/dashboard',
            klienId: target.klienId || target.klien_id,
          });
          window.dispatchEvent(new CustomEvent('simba:notification_added'));
        } catch (err) { console.warn('Gagal kirim notif ACC ke klien:', err); }
      }
    }
  };

  const handleTolakJadwal = async (id, catatan = 'Jadwal ditolak oleh PK') => {
    try {
      await jadwalApi.update(id, { status: 'ditolak', catatan });
    } catch (e) {
      console.warn('Gagal tolak di API:', e);
    }
    updateJadwalStatus(id, 'ditolak', catatan);
    await loadJadwalAndKlien();
    setSelectedEvents(prev => prev.map(j => (j.id === id ? { ...j, status: 'ditolak', catatan } : j)));

    const target2 = jadwalList.find(j => j.id === id);
    if (target2) {
      const klienUser2 = (allUsers || []).find(u => u.klienId === (target2.klienId || target2.klien_id) || u.klien_id === (target2.klienId || target2.klien_id));
      const klienUserId2 = klienUser2?.id || null;
      if (klienUserId2) {
        try {
          await notifikasiApi.create({
            userId: klienUserId2,
            tipe: 'jadwal',
            judul: 'Pengajuan Jadwal Belum Disetujui',
            pesan: `Pengajuan jadwal bimbingan Anda pada tanggal ${target2.tanggal} belum disetujui. Catatan PK: ${catatan}`,
            link: '/dashboard',
            klienId: target2.klienId || target2.klien_id,
          });
          window.dispatchEvent(new CustomEvent('simba:notification_added'));
        } catch (err) { console.warn('Gagal kirim notif tolak ke klien:', err); }
      }
    }
  };

  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Jadwal Bimbingan</h1>
          <p className="page-subtitle">
            {isKlien
              ? 'Kalender dan pengajuan jadwal bimbingan Anda dengan Pembimbing Kemasyarakatan'
              : 'Kalender dan daftar sesi bimbingan seluruh klien'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => handleOpenAdd()} className="btn-primary btn">
            <Plus className="w-4 h-4" /> {isKlien ? 'Ajukan Jadwal' : 'Tambah Jadwal'}
          </button>
        </div>
      </div>

      {/* Seksi Permohonan Jadwal Menunggu Persetujuan (ACC) untuk Pembimbing Kemasyarakatan / Admin */}
      {canApprove && jadwalPermohonan.length > 0 && (
        <div className="card p-4 sm:p-5 border-l-4 border-l-amber-500 bg-amber-50/20 dark:bg-amber-950/10 mb-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h2 className="font-semibold text-zinc-900 dark:text-white text-sm">
                Permohonan Jadwal Bimbingan dari Klien ({jadwalPermohonan.length})
              </h2>
            </div>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
              Menunggu Persetujuan (ACC)
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3">
            Berikut adalah permohonan bimbingan yang diajukan oleh klien. Klik <strong>Setujui (ACC)</strong> untuk mengonfirmasi atau <strong>Tolak</strong> untuk meminta jadwal baru.
          </p>
          <div className="space-y-3">
            {jadwalPermohonan.map((j) => (
              <div
                key={j.id}
                className="p-4 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-zinc-900 dark:text-white text-sm">
                      {j.klienNama || j.klien_nama}
                    </span>
                    <span className="text-xs text-zinc-400 font-mono">
                      ({j.klienId || j.klien_id})
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 font-medium">
                      {j.jenis}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">
                    Diajukan: <strong className="text-zinc-900 dark:text-white">{new Date(j.tanggal).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</strong> pukul <strong className="text-zinc-900 dark:text-white">{j.jam} WIB</strong> di {j.lokasi}
                  </p>
                  {j.catatan && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 italic">
                      Catatan Klien: "{j.catatan}"
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 self-end md:self-auto">
                  <button
                    onClick={() => {
                      setSelectedAccJadwal(j);
                      setAccModalMode('acc');
                    }}
                    className="btn btn-sm text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs bg-emerald-600 hover:bg-emerald-700 text-white border-transparent"
                  >
                    <Check className="w-3.5 h-3.5" /> Setujui (ACC)
                  </button>
                  <button
                    onClick={() => {
                      setSelectedAccJadwal(j);
                      setAccModalMode('tolak');
                    }}
                    className="btn btn-secondary btn-sm text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <X className="w-3.5 h-3.5" /> Tolak
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Seksi Permohonan Jadwal untuk Klien yang sedang menunggu ACC */}
      {isKlien && jadwalPermohonan.length > 0 && (
        <div className="card p-4 sm:p-5 border-l-4 border-l-amber-500 bg-amber-50/20 dark:bg-amber-950/10 mb-6">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h2 className="font-semibold text-zinc-900 dark:text-white text-sm">
                Pengajuan Jadwal Anda Sedang Menunggu Persetujuan (ACC) PK ({jadwalPermohonan.length})
              </h2>
            </div>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
              Menunggu ACC
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3">
            Jadwal berikut sedang diproses oleh Pembimbing Kemasyarakatan Anda dan akan resmi terbit setelah di-ACC.
          </p>
          <div className="space-y-2">
            {jadwalPermohonan.map((j) => (
              <div
                key={j.id}
                className="p-3 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <span className="font-semibold text-zinc-900 dark:text-white">{j.jenis}</span>
                  <p className="text-zinc-600 dark:text-zinc-300 mt-0.5">
                    {new Date(j.tanggal).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {j.jam} WIB · {j.lokasi}
                  </p>
                </div>
                <StatusBadge status="menunggu_persetujuan" />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        {/* Toolbar */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center gap-3">
          {/* View toggle */}
          <div className="flex rounded border border-zinc-200 dark:border-zinc-700 overflow-hidden">
            <button
              onClick={() => setView('kalender')}
              className={clsx('flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors', view === 'kalender' ? 'bg-navy-800 dark:bg-amber-500 text-white dark:text-zinc-900 font-semibold' : 'text-gray-600 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800')}
            >
              <CalendarDays className="w-3.5 h-3.5" /> Kalender
            </button>
            <button
              onClick={() => setView('list')}
              className={clsx('flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors border-l border-zinc-200 dark:border-zinc-700', view === 'list' ? 'bg-navy-800 dark:bg-amber-500 text-white dark:text-zinc-900 font-semibold' : 'text-gray-600 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800')}
            >
              <List className="w-3.5 h-3.5" /> Daftar
            </button>
          </div>

          {view === 'kalender' && (
            <div className="flex items-center gap-2">
              <button onClick={prevMonth} className="btn-ghost btn px-2"><ChevronLeft className="w-4 h-4" /></button>
              <span className="text-sm font-semibold text-zinc-900 dark:text-white w-36 text-center">{MONTHS[month]} {year}</span>
              <button onClick={nextMonth} className="btn-ghost btn px-2"><ChevronRight className="w-4 h-4" /></button>
            </div>
          )}

          <div className="flex gap-2 ml-auto">
            {!isKlien && (
              <select className="select w-auto min-w-44 text-sm" value={filterPK} onChange={e => setFilterPK(e.target.value)}>
                <option value="">Semua PK</option>
                {pks.map(pk => <option key={pk.id} value={pk.id}>{pk.nama}</option>)}
              </select>
            )}
            <select className="select w-auto min-w-36 text-sm" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">Semua Status</option>
              <option value="menunggu_persetujuan">Menunggu Persetujuan (ACC)</option>
              <option value="terjadwal">Terjadwal</option>
              <option value="selesai">Selesai</option>
              <option value="tidak_hadir">Tidak Hadir</option>
              <option value="izin">Izin</option>
              <option value="ditolak">Ditolak</option>
            </select>
          </div>
        </div>

        {/* Calendar View */}
        {view === 'kalender' && (
          <CalendarView
            events={filtered}
            year={year}
            month={month}
            onDayClick={(d, evs) => { setSelectedDay(d); setSelectedEvents(evs); }}
          />
        )}

        {/* List View */}
        {view === 'list' && (
          <div>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              {filtered.length === 0 ? (
                <EmptyState icon={CalendarDays} title="Tidak Ada Jadwal" description="Belum ada jadwal bimbingan yang sesuai filter." />
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Tanggal</th>
                      <th>Jam</th>
                      <th>Klien</th>
                      <th>PK</th>
                      <th>Jenis</th>
                      <th>Lokasi</th>
                      <th>Status</th>
                      <th>Catatan</th>
                      {canApprove && <th className="text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(j => (
                      <tr key={j.id}>
                        <td className="whitespace-nowrap font-medium text-navy-800 dark:text-zinc-200">{new Date(j.tanggal).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</td>
                        <td className="font-mono text-sm">{j.jam}</td>
                        <td className="font-semibold">
                          <div className="flex items-center gap-1.5">
                            <span>{j.klienNama}</span>
                            {(() => {
                              const kl = klienList.find(k => k.id === j.klienId || k.id === j.klien_id);
                              const phone = kl?.telepon || kl?.noWhatsapp || j.telepon;
                              return phone ? <WhatsAppButton phone={phone} nama={j.klienNama} /> : null;
                            })()}
                          </div>
                        </td>
                        <td className="text-xs text-gray-500 dark:text-zinc-400">{j.pkNama}</td>
                        <td>{j.jenis}</td>
                        <td className="text-xs text-gray-500 dark:text-zinc-400">{j.lokasi}</td>
                        <td><StatusBadge status={j.status} /></td>
                        <td className="text-xs text-gray-500 dark:text-zinc-400 max-w-xs"><p className="line-clamp-1">{j.catatan || '—'}</p></td>
                        {canApprove && (
                          <td className="text-right whitespace-nowrap">
                            {j.status === 'menunggu_persetujuan' ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => {
                                    setSelectedAccJadwal(j);
                                    setAccModalMode('acc');
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                                  title="Buka Box Persetujuan Jadwal (ACC)"
                                >
                                  <Check className="w-3 h-3" /> ACC
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedAccJadwal(j);
                                    setAccModalMode('tolak');
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                  title="Tolak pengajuan jadwal"
                                >
                                  <X className="w-3 h-3" /> Tolak
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-zinc-400 dark:text-zinc-600">—</span>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Mobile Compact Card View */}
            <div className="block md:hidden divide-y divide-zinc-200 dark:divide-zinc-800">
              {filtered.length === 0 ? (
                <EmptyState icon={CalendarDays} title="Tidak Ada Jadwal" description="Belum ada jadwal bimbingan yang sesuai filter." />
              ) : (
                filtered.map(j => (
                  <div key={j.id} className="p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div>
                        <span className="text-xs font-semibold text-navy-800 dark:text-amber-400">
                          {new Date(j.tanggal).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                          {j.jam} WIB
                        </span>
                      </div>
                      <StatusBadge status={j.status} />
                    </div>

                    <div className="my-2">
                      <p className="font-semibold text-zinc-900 dark:text-white text-sm">{j.klienNama}</p>
                      <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                        PK: {j.pkNama} · {j.jenis} ({j.lokasi})
                      </p>
                      {j.catatan && (
                        <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1 italic line-clamp-2 bg-zinc-50 dark:bg-zinc-800/60 p-1.5 rounded">
                          Catatan: {j.catatan}
                        </p>
                      )}
                    </div>

                    {canApprove && j.status === 'menunggu_persetujuan' && (
                      <div className="flex items-center gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800 mt-2">
                        <button
                          onClick={() => {
                            setSelectedAccJadwal(j);
                            setAccModalMode('acc');
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-3 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" /> ACC Jadwal
                        </button>
                        <button
                          onClick={() => {
                            setSelectedAccJadwal(j);
                            setAccModalMode('tolak');
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-3 text-xs font-semibold rounded border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" /> Tolak
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Day detail modal */}
      <Modal
        open={selectedDay !== null}
        onClose={() => setSelectedDay(null)}
        title={selectedDay ? `Jadwal — ${selectedDay} ${MONTHS[month]} ${year}` : ''}
        size="md"
      >
        {selectedEvents.length === 0 ? (
          <EmptyState icon={CalendarDays} title="Tidak Ada Jadwal" description="Tidak ada jadwal bimbingan pada hari ini." />
        ) : (
          <div className="space-y-3">
            {selectedEvents.map(e => (
              <div key={e.id} className="flex flex-col p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#19191b]/40">
                <div className="flex gap-3">
                  <div className="text-center flex-shrink-0 w-14">
                    <p className="text-lg font-semibold text-zinc-900 dark:text-white">{e.jam}</p>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-white">{e.klienNama}</p>
                      <StatusBadge status={e.status} />
                    </div>
                    <p className="text-xs text-gray-500 dark:text-zinc-400">{e.jenis}</p>
                    <div className="flex items-center gap-1 mt-1 text-xs text-gray-400 dark:text-zinc-400">
                      <MapPin className="w-3 h-3" /> {e.lokasi}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">PK: {e.pkNama}</p>
                    {e.catatan && <p className="text-xs text-gray-600 dark:text-zinc-300 mt-1.5 italic">{e.catatan}</p>}
                  </div>
                </div>

                {canApprove && e.status === 'menunggu_persetujuan' && (
                  <div className="mt-3 pt-3 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                      Membutuhkan persetujuan PK
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedAccJadwal(e);
                          setAccModalMode('acc');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                      >
                        <Check className="w-3 h-3" /> Setujui (ACC)
                      </button>
                      <button
                        onClick={() => {
                          setSelectedAccJadwal(e);
                          setAccModalMode('tolak');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                      >
                        <X className="w-3 h-3" /> Tolak
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {selectedDay !== null && (
          <div className="mt-4 pt-3 border-t border-surface-border flex justify-end">
            <button
              onClick={() => {
                const padM = String(month + 1).padStart(2, '0');
                const padD = String(selectedDay).padStart(2, '0');
                const dateStr = `${year}-${padM}-${padD}`;
                setSelectedDay(null);
                handleOpenAdd(dateStr);
              }}
              className="btn-navy btn btn-sm"
            >
              <Plus className="w-3.5 h-3.5" /> {isKlien ? 'Ajukan Jadwal di Hari Ini' : 'Tambah Jadwal di Hari Ini'}
            </button>
          </div>
        )}
      </Modal>

      {/* Tambah / Ajukan Jadwal Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={isKlien ? 'Ajukan Jadwal Bimbingan' : 'Tambah Jadwal Bimbingan'}
        size="md"
        footer={
          <>
            <button type="button" className="btn-secondary btn" onClick={() => setAddOpen(false)}>
              Batal
            </button>
            <button type="submit" form="form-tambah-jadwal" className="btn-navy btn">
              {isKlien ? 'Kirim Pengajuan Jadwal' : 'Simpan Jadwal'}
            </button>
          </>
        }
      >
        <form id="form-tambah-jadwal" onSubmit={handleAddJadwal} className="space-y-4">
          {isKlien && (
            <div className="p-3 rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/20 text-xs text-amber-900 dark:text-amber-300 flex items-start gap-2">
              <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Konfirmasi Persetujuan:</span> Jadwal yang Anda ajukan akan dikirim ke Pembimbing Kemasyarakatan (PK) untuk disetujui (ACC). Jadwal resmi akan aktif setelah mendapatkan persetujuan.
              </div>
            </div>
          )}

          <div>
            <label className="label">Klien Pemasyarakatan <span className="text-status-red">*</span></label>
            {isKlien ? (
              <input
                type="text"
                className="input bg-zinc-100 dark:bg-zinc-800 cursor-not-allowed text-zinc-600 dark:text-zinc-300"
                value={`${klienList.find(k => k.id === newJadwal.klienId)?.nama || currentUser?.nama || 'Klien'} (${newJadwal.klienId})`}
                disabled
              />
            ) : (
              <select
                className="select"
                value={newJadwal.klienId}
                onChange={(e) => {
                  const kId = e.target.value;
                  const selectedK = accessibleKlienList.find(k => k.id === kId);
                  setNewJadwal(prev => ({
                    ...prev,
                    klienId: kId,
                    pkId: selectedK?.pkPenanggungJawab || prev.pkId,
                  }));
                }}
                required
              >
                {accessibleKlienList.map(k => {
                  const pkPj = k.pkPenanggungJawab || k.pk_penanggung_jawab;
                  const isMine = currentUser?.role === 'pk' && (pkPj === currentUser?.pkId || pkPj === currentUser?.id);
                  return (
                    <option key={k.id} value={k.id}>
                      {isMine ? '⭐ [Binaan Anda] ' : ''}{k.nama} ({k.id}) — {k.jenisBimbingan || k.jenisKasus || k.jenis_kasus}
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          <div>
            <label className="label">PK Penanggung Jawab <span className="text-status-red">*</span></label>
            {isKlien ? (
              <input
                type="text"
                className="input bg-zinc-100 dark:bg-zinc-800 cursor-not-allowed text-zinc-600 dark:text-zinc-300"
                value={availablePKs.find(p => p.id === newJadwal.pkId)?.nama || 'PK Bapas'}
                disabled
              />
            ) : (
              <select
                className="select"
                value={newJadwal.pkId}
                onChange={(e) => setNewJadwal(prev => ({ ...prev, pkId: e.target.value }))}
                required
              >
                {availablePKs.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.nama} ({p.id})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Tanggal Sesi <span className="text-status-red">*</span></label>
              <input
                type="date"
                className="input"
                value={newJadwal.tanggal}
                onChange={(e) => setNewJadwal(prev => ({ ...prev, tanggal: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="label">Jam Sesi <span className="text-status-red">*</span></label>
              <input
                type="time"
                className="input"
                value={newJadwal.jam}
                onChange={(e) => setNewJadwal(prev => ({ ...prev, jam: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className={clsx("grid gap-4", isKlien ? "grid-cols-1" : "grid-cols-2")}>
            <div>
              <label className="label">Jenis Bimbingan <span className="text-status-red">*</span></label>
              <select
                className="select"
                value={newJadwal.jenis}
                onChange={(e) => setNewJadwal(prev => ({ ...prev, jenis: e.target.value }))}
                required
              >
                <option value="Wajib Lapor">Wajib Lapor</option>
                <option value="Bimbingan Individu">Bimbingan Individu</option>
                <option value="Bimbingan Kelompok">Bimbingan Kelompok</option>
                <option value="Bimbingan Kemandirian">Bimbingan Kemandirian</option>
                <option value="Bimbingan Kepribadian">Bimbingan Kepribadian</option>
                <option value="Home Visit">Home Visit</option>
                <option value="Sidang TPP">Sidang TPP</option>
              </select>
            </div>
            {!isKlien && (
              <div>
                <label className="label">Status Awal</label>
                <select
                  className="select"
                  value={newJadwal.status}
                  onChange={(e) => setNewJadwal(prev => ({ ...prev, status: e.target.value }))}
                >
                  <option value="terjadwal">Terjadwal</option>
                  <option value="menunggu_persetujuan">Menunggu Persetujuan</option>
                  <option value="selesai">Selesai</option>
                  <option value="mangkir">Mangkir</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="label">Lokasi <span className="text-status-red">*</span></label>
            <input
              type="text"
              className="input"
              value={newJadwal.lokasi}
              onChange={(e) => setNewJadwal(prev => ({ ...prev, lokasi: e.target.value }))}
              placeholder="Contoh: Kantor Bapas Jakarta Timur/Utara"
              required
            />
          </div>

          <div>
            <label className="label">Catatan / Agenda</label>
            <textarea
              rows={2}
              className="input"
              value={newJadwal.catatan}
              onChange={(e) => setNewJadwal(prev => ({ ...prev, catatan: e.target.value }))}
              placeholder="Catatan atau agenda khusus sesi bimbingan (opsional)"
            />
          </div>
        </form>
      </Modal>

      {/* Box ACC Modal untuk Konfirmasi Persetujuan & Penolakan */}
      <AccJadwalModal
        open={selectedAccJadwal !== null}
        onClose={() => setSelectedAccJadwal(null)}
        jadwalItem={selectedAccJadwal}
        initialMode={accModalMode}
        onConfirmAcc={handleAccJadwal}
        onConfirmTolak={handleTolakJadwal}
      />
    </div>
  );
}

