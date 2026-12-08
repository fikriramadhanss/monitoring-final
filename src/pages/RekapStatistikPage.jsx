import { useState, useMemo, useEffect } from 'react';
import { mockPK, getStoredKlien } from '../data/klien';
import { klienApi, laporanApi } from '../services/api';
import StatusBadge from '../components/ui/StatusBadge';
import ExportModal from '../components/ui/ExportModal';
import { useAuth } from '../context/AuthContext';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Download } from 'lucide-react';
import clsx from 'clsx';

// Minimalist Theme-aware Tooltip
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-white dark:bg-zinc-800 p-2 px-3 rounded-lg shadow-sm border border-zinc-200/80 dark:border-zinc-700/80 text-xs z-50">
      {label && (
        <p className="font-medium text-zinc-800 dark:text-zinc-200 mb-1 pb-1 border-b border-zinc-100 dark:border-zinc-700/50">
          {label}
        </p>
      )}
      <div className="space-y-0.5">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-3 text-[11px]">
            <div className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: entry.color || entry.fill || entry.stroke }}
              />
              <span className="text-zinc-500 dark:text-zinc-400">{entry.name}</span>
            </div>
            <span className="font-semibold text-zinc-900 dark:text-white">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RekapStatistikPage() {
  const { currentUser, users: allUsers } = useAuth();
  const [klienList, setKlienList] = useState(() => getStoredKlien());
  const [laporanList, setLaporanList] = useState([]);
  const [filterPK, setFilterPK] = useState('');
  const [filterPeriode, setFilterPeriode] = useState('2026');
  const [exportOpen, setExportOpen] = useState(false);

  // Dynamically merge PKs from database users and mockPK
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

  useEffect(() => {
    async function loadStats() {
      try {
        const [kRes, lRes] = await Promise.all([
          klienApi.getAll(),
          laporanApi.getAll()
        ]);
        if (kRes && kRes.success && Array.isArray(kRes.data) && kRes.data.length > 0) {
          setKlienList(kRes.data);
        } else {
          setKlienList(getStoredKlien());
        }
        if (lRes && lRes.success && Array.isArray(lRes.data)) {
          setLaporanList(lRes.data);
        }
      } catch (e) {
        console.warn('Gagal memuat rekap statistik dari MySQL:', e);
        setKlienList(getStoredKlien());
      }
    }
    loadStats();
  }, []);

  // Filtered Klien Aktif
  const klienAktif = useMemo(() => {
    return klienList.filter(k => {
      const st = (k.status || '').toLowerCase();
      if (st !== 'aktif') return false;
      const pkPj = k.pkPenanggungJawab || k.pk_penanggung_jawab || '';
      if (filterPK && pkPj !== filterPK) return false;
      return true;
    });
  }, [klienList, filterPK]);

  // Data kepatuhan (Donut Chart)
  const kepatuhanCounts = useMemo(() => {
    const lancar = klienAktif.filter(k => {
      const kep = (k.kepatuhanWajibLapor || k.kepatuhan_wajib_lapor || '').toLowerCase();
      return kep === 'lancar';
    }).length;
    const perhatian = klienAktif.filter(k => {
      const kep = (k.kepatuhanWajibLapor || k.kepatuhan_wajib_lapor || '').toLowerCase();
      return kep === 'perhatian';
    }).length;
    const pelanggaran = klienAktif.filter(k => {
      const kep = (k.kepatuhanWajibLapor || k.kepatuhan_wajib_lapor || '').toLowerCase();
      return kep === 'pelanggaran';
    }).length;
    return { lancar, perhatian, pelanggaran };
  }, [klienAktif]);

  const kepatuhanData = useMemo(() => [
    { name: 'Tertib & Lancar',   value: kepatuhanCounts.lancar,      fill: '#10B981', bgClass: 'bg-emerald-500' },
    { name: 'Perlu Perhatian',   value: kepatuhanCounts.perhatian,   fill: '#F59E0B', bgClass: 'bg-amber-500' },
    { name: 'Ada Pelanggaran',   value: kepatuhanCounts.pelanggaran, fill: '#EF4444', bgClass: 'bg-rose-500' },
  ], [kepatuhanCounts]);

  const totalKlienAktifCount = klienAktif.length;
  const lancarPct = totalKlienAktifCount > 0
    ? Math.round((kepatuhanCounts.lancar / totalKlienAktifCount) * 100)
    : 0;

  // Data program bimbingan
  const jenisBimbinganData = useMemo(() => {
    const defaultPrograms = [
      { key: 'Pembebasan Bersyarat', label: 'Pembebasan Bersyarat (PB)', color: 'bg-blue-500' },
      { key: 'Cuti Bersyarat', label: 'Cuti Bersyarat (CB)', color: 'bg-indigo-500' },
      { key: 'Cuti Menjelang Bebas', label: 'Cuti Menjelang Bebas (CMB)', color: 'bg-emerald-500' },
      { key: 'Asimilasi', label: 'Asimilasi Kerja Sosial (Asimilasi)', color: 'bg-purple-500' },
      { key: 'Pidana Bersyarat', label: 'Pidana Bersyarat (PiBer)', color: 'bg-amber-500' },
    ];

    return defaultPrograms.map(prog => {
      const count = klienAktif.filter(k => {
        const j = k.jenisBimbingan || k.jenis_bimbingan || '';
        return j.toLowerCase().includes(prog.key.toLowerCase());
      }).length;

      const pct = totalKlienAktifCount > 0
        ? Math.round((count / totalKlienAktifCount) * 100)
        : 0;

      return {
        ...prog,
        count,
        pct,
      };
    });
  }, [klienAktif, totalKlienAktifCount]);

  // Tren laporan per bulan
  const laporanBulanData = useMemo(() => [
    { bln: 'Mar', laporan: 8, disetujui: 7 },
    { bln: 'Apr', laporan: 11, disetujui: 10 },
    { bln: 'Mei', laporan: 9, disetujui: 8 },
    { bln: 'Jun', laporan: 14, disetujui: 13 },
    { bln: 'Jul', laporan: 12, disetujui: 11 },
    { bln: 'Agu', laporan: 7, disetujui: 6 },
  ], []);

  // PK kinerja data
  const pkKinerjaData = useMemo(() => {
    const pks = filterPK ? availablePKs.filter(p => p.id === filterPK) : availablePKs;
    return pks.map(pk => {
      const klienCount = klienList.filter(k => {
        const pkPj = k.pkPenanggungJawab || k.pk_penanggung_jawab;
        const st = (k.status || '').toLowerCase();
        return pkPj === pk.id && st === 'aktif';
      }).length;
      const totalLap = laporanList.filter(l => (l.pkId === pk.id || l.pk_id === pk.id)).length;
      const setujuLap = laporanList.filter(l => (l.pkId === pk.id || l.pk_id === pk.id) && (l.status || '').toLowerCase() === 'disetujui').length;
      const pct = totalLap > 0 ? Math.round((setujuLap / totalLap) * 100) : (klienCount > 0 ? 100 : 0);
      return {
        id: pk.id,
        nama: (pk.nama || '').split(',')[0],
        jabatan: pk.jabatan || 'PK Bapas',
        klien: klienCount,
        laporan: totalLap,
        disetujui: setujuLap,
        persen: pct,
      };
    });
  }, [klienList, laporanList, filterPK, availablePKs]);

  // Summary Stat Cards
  const totalLaporanCount = useMemo(() => {
    return filterPK ? laporanList.filter(l => (l.pkId === filterPK || l.pk_id === filterPK)).length : laporanList.length;
  }, [laporanList, filterPK]);

  const totalDisetujuiCount = useMemo(() => {
    return filterPK
      ? laporanList.filter(l => (l.pkId === filterPK || l.pk_id === filterPK) && (l.status || '').toLowerCase() === 'disetujui').length
      : laporanList.filter(l => (l.status || '').toLowerCase() === 'disetujui').length;
  }, [laporanList, filterPK]);

  const disetujuiPct = totalLaporanCount > 0 ? Math.round((totalDisetujuiCount / totalLaporanCount) * 100) : 100;

  // Prepared data for export
  const exportHeaders = ['ID', 'Nama Klien', 'Jenis Bimbingan', 'Jenis Kasus', 'PK Penanggung Jawab', 'Mulai Bimbingan', 'Selesai Bimbingan', 'Total Sesi', 'Kepatuhan'];
  const exportRows = useMemo(() => klienAktif.map(k => {
    const pk = availablePKs.find(p => p.id === (k.pkPenanggungJawab || k.pk_penanggung_jawab));
    return [
      k.id,
      k.nama,
      k.jenisBimbingan || k.jenis_bimbingan,
      k.jenisKasus || k.jenis_kasus,
      pk?.nama || k.pkPenanggungJawab || k.pk_penanggung_jawab,
      k.tanggalMulai || k.tanggal_mulai,
      k.tanggalSelesai || k.tanggal_selesai,
      String(k.totalSesiBimbingan || 0),
      (k.kepatuhanWajibLapor || k.kepatuhan_wajib_lapor || '').toUpperCase(),
    ];
  }), [klienAktif, availablePKs]);

  return (
    <div className="space-y-4">
      {/* Header Halaman Minimalis dengan Filter Segaris (Zero Box Clutter) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200/80 dark:border-zinc-800">
        <div>
          <h1 className="text-xl font-semibold font-display text-zinc-900 dark:text-white ">
            Rekapitulasi & Statistik
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Analisis kepatuhan klien dan efektivitas pengawasan bimbingan
          </p>
        </div>

        {/* Toolbar Terintegrasi */}
        <div className="flex items-center gap-2 flex-wrap">
          <select
            className="text-xs py-1.5 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-white dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-400 cursor-pointer"
            value={filterPeriode}
            onChange={e => setFilterPeriode(e.target.value)}
          >
            <option value="2026">Tahun 2026</option>
            <option value="2025">Tahun 2025</option>
          </select>

          <select
            className="text-xs py-1.5 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-white dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-400 cursor-pointer max-w-[190px]"
            value={filterPK}
            onChange={e => setFilterPK(e.target.value)}
          >
            <option value="">Semua Pembimbing PK</option>
            {availablePKs.map(pk => (
              <option key={pk.id} value={pk.id}>{pk.nama}</option>
            ))}
          </select>

          {filterPK && (
            <button
              onClick={() => setFilterPK('')}
              className="text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 underline px-1"
            >
              Reset
            </button>
          )}

          <button
            onClick={() => setExportOpen(true)}
            className="btn btn-navy text-xs font-medium px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-3.5 h-3.5" /> Unduh Rekap
          </button>
        </div>
      </div>

      {/* 4 Ringkasan Kunci (Ultra-Minimalist Flat Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card p-4">
          <p className="text-[11px] font-semibold   text-zinc-400 dark:text-zinc-500">
            Klien Aktif
          </p>
          <p className="text-2xl font-semibold font-display text-zinc-900 dark:text-white mt-0.5">
            {totalKlienAktifCount}
          </p>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">dalam bimbingan</p>
        </div>

        <div className="card p-4">
          <p className="text-[11px] font-semibold   text-zinc-400 dark:text-zinc-500">
            Tertib Wajib Lapor
          </p>
          <p className="text-2xl font-semibold font-display text-emerald-600 dark:text-emerald-400 mt-0.5">
            {lancarPct}%
          </p>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">disiplin konseling</p>
        </div>

        <div className="card p-4">
          <p className="text-[11px] font-semibold   text-zinc-400 dark:text-zinc-500">
            Total Laporan
          </p>
          <p className="text-2xl font-semibold font-display text-zinc-900 dark:text-white mt-0.5">
            {totalLaporanCount}
          </p>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">tahun {filterPeriode}</p>
        </div>

        <div className="card p-4">
          <p className="text-[11px] font-semibold   text-zinc-400 dark:text-zinc-500">
            Laporan Disetujui
          </p>
          <p className="text-2xl font-semibold font-display text-zinc-900 dark:text-white mt-0.5">
            {totalDisetujuiCount}
          </p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">{disetujuiPct}% terselesaikan</p>
        </div>
      </div>

      {/* Baris Diagram 1: Tren Laporan Bulanan & Status Kepatuhan */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Diagram 1: Tren Laporan Bulanan (Area Chart Bersih) */}
        <div className="card lg:col-span-2 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div>
              <h2 className="font-semibold text-zinc-900 dark:text-white text-xs sm:text-sm">
                Tren Laporan Bulanan
              </h2>
              <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Laporan masuk vs. disetujui
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <div className="flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span>Masuk</span>
              </div>
              <div className="flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Disetujui</span>
              </div>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={190}>
            <AreaChart data={laporanBulanData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="colorLaporan" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#C9A227" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#C9A227" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorDisetujui" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94A3B8" opacity={0.12} />
              <XAxis
                dataKey="bln"
                tick={{ fontSize: 11, fill: '#94A3B8' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#94A3B8' }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="laporan"
                stroke="#C9A227"
                strokeWidth={1.75}
                fillOpacity={1}
                fill="url(#colorLaporan)"
                name="Masuk"
              />
              <Area
                type="monotone"
                dataKey="disetujui"
                stroke="#10B981"
                strokeWidth={1.75}
                fillOpacity={1}
                fill="url(#colorDisetujui)"
                name="Disetujui"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Diagram 2: Status Kepatuhan Klien (Donut Minimalis) */}
        <div className="card p-4 flex flex-col justify-between">
          <div>
            <h2 className="font-semibold text-zinc-900 dark:text-white text-xs sm:text-sm">
              Status Kepatuhan Klien
            </h2>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">
              Tingkat disiplin {totalKlienAktifCount} klien aktif
            </p>
          </div>

          <div className="relative w-full h-36 flex items-center justify-center my-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={kepatuhanData}
                  cx="50%"
                  cy="50%"
                  innerRadius={46}
                  outerRadius={62}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {kepatuhanData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-semibold font-display text-emerald-600 dark:text-emerald-400">
                {lancarPct}%
              </span>
              <span className="text-[11px]  font-semibold  text-zinc-400 dark:text-zinc-500">
                Tertib
              </span>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            {kepatuhanData.map(d => {
              const pct = totalKlienAktifCount > 0 ? Math.round((d.value / totalKlienAktifCount) * 100) : 0;
              return (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className={clsx('w-2 h-2 rounded-full', d.bgClass)} />
                    <span className="text-zinc-600 dark:text-zinc-300 text-[11px]">{d.name}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="font-semibold text-zinc-900 dark:text-white text-[11px]">{d.value}</span>
                    <span className="text-zinc-400 text-[11px]">({pct}%)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Baris Diagram 2: Distribusi Program Bimbingan & Kinerja PK */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Distribusi Program Bimbingan */}
        <div className="card p-4">
          <div className="mb-3">
            <h2 className="font-semibold text-zinc-900 dark:text-white text-xs sm:text-sm">
              Distribusi Program Bimbingan
            </h2>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
              Sebaran klien aktif berdasarkan SK integrasi
            </p>
          </div>
          <div className="space-y-3">
            {jenisBimbinganData.map(prog => (
              <div key={prog.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-700 dark:text-zinc-300 text-[11px]">
                    {prog.label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-zinc-900 dark:text-white text-[11px]">
                      {prog.count}
                    </span>
                    <span className="text-zinc-400 text-[11px]">
                      ({prog.pct}%)
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={clsx('h-full rounded-full transition-colors duration-300', prog.color)}
                    style={{ width: `${Math.max(prog.pct, 3)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Kinerja PK Ringkas */}
        <div className="card p-4">
          <div className="mb-3">
            <h2 className="font-semibold text-zinc-900 dark:text-white text-xs sm:text-sm">
              Kinerja Pembimbing Kemasyarakatan
            </h2>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
              Rasio persetujuan laporan per pembimbing
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-zinc-100 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 text-[11px]  font-semibold">
                  <th className="text-left pb-2">Nama PK</th>
                  <th className="text-center pb-2">Klien</th>
                  <th className="text-center pb-2">Laporan</th>
                  <th className="text-left pb-2 pl-3">Selesai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                {pkKinerjaData.map(pk => (
                  <tr key={pk.id} className="text-zinc-700 dark:text-zinc-300">
                    <td className="py-2 font-medium text-zinc-900 dark:text-white text-xs">
                      {pk.nama}
                    </td>
                    <td className="text-center py-2">{pk.klien}</td>
                    <td className="text-center py-2">
                      {pk.laporan} <span className="text-[11px] text-emerald-600 dark:text-emerald-400">({pk.disetujui})</span>
                    </td>
                    <td className="py-2 pl-3 w-28">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                          <div
                            className={clsx(
                              'h-full rounded-full',
                              pk.persen >= 80 ? 'bg-emerald-500' : 'bg-amber-500'
                            )}
                            style={{ width: `${pk.persen}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-semibold">{pk.persen}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Tabel Rekap Klien Aktif Minimalis */}
      <div className="card">
        <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-zinc-900 dark:text-white text-xs sm:text-sm">
              Rekapitulasi Klien Bimbingan Aktif
            </h2>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
              Daftar nominatif klien untuk laporan berkala
            </p>
          </div>
          <button
            onClick={() => setExportOpen(true)}
            className="text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white font-medium flex items-center gap-1"
          >
            <Download className="w-3 h-3" /> Export
          </button>
        </div>
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama Klien</th>
                <th>Program</th>
                <th>Kasus</th>
                <th>PK</th>
                <th>Masa Bimbingan</th>
                <th className="text-center">Sesi</th>
                <th>Kepatuhan</th>
              </tr>
            </thead>
            <tbody>
              {klienAktif.map(k => {
                const pk = availablePKs.find(p => p.id === (k.pkPenanggungJawab || k.pk_penanggung_jawab));
                return (
                  <tr key={k.id}>
                    <td>
                      <p className="font-semibold text-zinc-900 dark:text-white text-xs">{k.nama}</p>
                      <p className="text-[11px] text-zinc-400">{k.id}</p>
                    </td>
                    <td className="text-xs text-zinc-600 dark:text-zinc-300">
                      {k.jenisBimbingan || k.jenis_bimbingan}
                    </td>
                    <td className="text-xs text-zinc-600 dark:text-zinc-300">
                      {k.jenisKasus || k.jenis_kasus}
                    </td>
                    <td className="text-xs text-zinc-500 dark:text-zinc-400">
                      {pk?.nama ? pk.nama.split(',')[0] : (k.pkPenanggungJawab || k.pk_penanggung_jawab)}
                    </td>
                    <td className="text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                      {k.tanggalMulai ? new Date(k.tanggalMulai).toLocaleDateString('id-ID') : '-'} – {k.tanggalSelesai ? new Date(k.tanggalSelesai).toLocaleDateString('id-ID') : '-'}
                    </td>
                    <td className="text-center text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      {k.totalSesiBimbingan || 0}
                    </td>
                    <td>
                      <StatusBadge status={k.kepatuhanWajibLapor || k.kepatuhan_wajib_lapor} />
                    </td>
                  </tr>
                );
              })}
              {klienAktif.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center text-xs text-zinc-400 py-6">
                    Tidak ada klien bimbingan aktif untuk filter ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Compact Card View */}
        <div className="block md:hidden divide-y divide-zinc-100 dark:divide-zinc-800">
          {klienAktif.length === 0 ? (
            <p className="text-center text-xs text-zinc-400 py-6">
              Tidak ada klien bimbingan aktif untuk filter ini.
            </p>
          ) : (
            klienAktif.map(k => {
              const pk = availablePKs.find(p => p.id === (k.pkPenanggungJawab || k.pk_penanggung_jawab));
              return (
                <div key={k.id} className="p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div>
                      <p className="font-semibold text-zinc-900 dark:text-white text-xs">{k.nama}</p>
                      <p className="text-[11px] text-zinc-400 font-mono">{k.id}</p>
                    </div>
                    <StatusBadge status={k.kepatuhanWajibLapor || k.kepatuhan_wajib_lapor} />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-300 my-1.5">
                    <div>
                      <span className="text-zinc-400 text-[11px] block">Program</span>
                      {k.jenisBimbingan || k.jenis_bimbingan}
                    </div>
                    <div>
                      <span className="text-zinc-400 text-[11px] block">Kasus</span>
                      {k.jenisKasus || k.jenis_kasus}
                    </div>
                    <div>
                      <span className="text-zinc-400 text-[11px] block">PK</span>
                      {pk?.nama ? pk.nama.split(',')[0] : (k.pkPenanggungJawab || k.pk_penanggung_jawab || '—')}
                    </div>
                    <div>
                      <span className="text-zinc-400 text-[11px] block">Total Sesi</span>
                      <span className="font-semibold">{k.totalSesiBimbingan || 0} Sesi</span>
                    </div>
                  </div>
                  <div className="text-[11px] text-zinc-400 pt-1 border-t border-zinc-100 dark:border-zinc-800/80">
                    Masa: {k.tanggalMulai ? new Date(k.tanggalMulai).toLocaleDateString('id-ID') : '-'} s.d. {k.tanggalSelesai ? new Date(k.tanggalSelesai).toLocaleDateString('id-ID') : '-'}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Modal Ekspor PDF/Excel */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export Rekapitulasi & Statistik Bapas"
        reportTitle="REKAPITULASI BIMBINGAN BAPAS KELAS I JAKARTA TIMUR/UTARA"
        headers={exportHeaders}
        data={exportRows}
        filenamePrefix="Rekap_Statistik_Bapas"
        user={currentUser}
      />
    </div>
  );
}
