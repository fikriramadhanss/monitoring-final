import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { mockKlien, mockPK, getTahapBimbingan, getTahapInfo, getStoredKlien, saveKlienItem } from '../data/klien';
import { klienApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/ui/StatusBadge';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import { Users, Search, Filter, ChevronUp, ChevronDown, ChevronRight, Plus, Info, RefreshCw, Building2, ShieldCheck, CheckCircle2 } from 'lucide-react';
import clsx from 'clsx';
import { WhatsAppButton } from '../utils/whatsapp';

function SortIcon({ col, sortCol, sortDir }) {
  if (col !== sortCol) return <span className="opacity-0 group-hover:opacity-30 ml-1"><ChevronUp className="w-3 h-3 inline" /></span>;
  return sortDir === 'asc'
    ? <ChevronUp className="w-3 h-3 inline ml-1 text-navy-600" />
    : <ChevronDown className="w-3 h-3 inline ml-1 text-navy-600" />;
}

export default function DaftarKlienPage() {
  const { currentUser, users: allUsers } = useAuth();
  const isPk = currentUser?.role === 'pk';
  const myPkId = currentUser?.pkId || (isPk ? 'PK-001' : '');

  // Tab State for PK: 'binaan_saya' | 'semua'
  const [activeTab, setActiveTab] = useState(() => (isPk ? 'binaan_saya' : 'semua'));

  const [klienList, setKlienList] = useState(() => getStoredKlien());
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterKepatuhan, setFilterKepatuhan] = useState('');
  const [filterPK, setFilterPK] = useState('');
  const [filterJenis, setFilterJenis] = useState('');
  const [filterTahap, setFilterTahap] = useState('');
  const [sortCol, setSortCol] = useState('nama');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;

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
          // Update name if available
          map.set(u.pkId, { ...map.get(u.pkId), nama: u.nama });
        }
      });
    }
    return Array.from(map.values());
  }, [allUsers]);

  const fetchKlien = async () => {
    setLoading(true);
    try {
      const res = await klienApi.getAll();
      if (res && res.success && Array.isArray(res.data)) {
        setKlienList(res.data);
      } else {
        setKlienList(getStoredKlien());
      }
    } catch (err) {
      console.warn('Gagal memuat data klien dari MySQL:', err);
      setKlienList(getStoredKlien());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKlien();
    const handleUpdate = () => fetchKlien();
    window.addEventListener('simba:klien_updated', handleUpdate);
    return () => window.removeEventListener('simba:klien_updated', handleUpdate);
  }, []);

  // Modal Registrasi Klien Baru
  const [addOpen, setAddOpen] = useState(false);
  const [jenisKasusLainnya, setJenisKasusLainnya] = useState('');
  const initialClientForm = {
    nik: '',
    nama: '',
    jenisKelamin: 'L',
    tempatLahir: 'Jakarta',
    tanggalLahir: '1990-01-01',
    alamat: '',
    telepon: '',
    asalLapas: 'Lapas Kelas I Cipinang',
    nomorSK: '',
    tanggalSK: new Date().toISOString().split('T')[0],
    penjaminNama: '',
    penjaminHubungan: 'Keluarga',
    penjaminTelepon: '',
    jenisKasus: 'Narkotika',
    pasalDasar: 'Pasal 114 ayat (1) UU No. 35 Tahun 2009',
    nomorPutusan: '',
    pidanaPokok: '4 tahun',
    jenisBimbingan: 'Pembebasan Bersyarat',
    pkPenanggungJawab: isPk ? myPkId : (mockPK[0]?.id || 'PK-001'),
    tanggalMulai: new Date().toISOString().split('T')[0],
    tanggalSelesai: new Date(Date.now() + 365*24*3600*1000).toISOString().split('T')[0],
  };
  const [newClient, setNewClient] = useState(initialClientForm);

  const handleSort = (col) => {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortCol(col); setSortDir('asc'); }
    setPage(1);
  };

  const handleAddClient = async (e) => {
    e.preventDefault();
    // Jika kasus "Lainnya", gunakan teks manual sebagai jenisKasus
    const finalKasus = newClient.jenisKasus === 'Lainnya'
      ? (jenisKasusLainnya.trim() || 'Lainnya')
      : newClient.jenisKasus;
    const clientData = { ...newClient, jenisKasus: finalKasus };
    let created = null;
    try {
      const res = await klienApi.create(clientData);
      if (res && res.success && res.data) {
        created = res.data;
      }
    } catch (err) {
      console.warn('Gagal menyimpan ke MySQL, beralih ke lokal:', err);
    }

    const newId = `KL-${String(klienList.length + 1).padStart(3, '0')}`;
    const item = {
      ...clientData,
      ...(created || {}),
      id: created?.id || newId,
      status: 'aktif',
      kepatuhanWajibLapor: 'lancar',
      totalSesiBimbingan: 0,
      sesiTerakhir: null,
      sesiBerikutnya: newClient.tanggalMulai,
      daftarPeringatan: [],
      programBimbingan: {
        kepribadian: 'Pembinaan Kesadaran Hukum & Mental (Tahap Awal)',
        kemandirian: 'Pelatihan Kemandirian Pokmas Lipas (Tahap Awal)',
      },
      riwayat: [],
      dokumen: [
        { nama: `SK ${newClient.jenisBimbingan}`, tanggal: newClient.tanggalSK || newClient.tanggalMulai, jenis: 'SK' },
        { nama: 'Litmas Awal Pembinaan', tanggal: newClient.tanggalMulai, jenis: 'Litmas' },
      ],
    };

    saveKlienItem(item);
    await fetchKlien();
    setAddOpen(false);
    setNewClient(initialClientForm);
    setJenisKasusLainnya('');
  };

  // For PK, strictly restrict to only their assigned clients
  const accessibleKlien = useMemo(() => {
    if (!isPk) return klienList;
    return klienList.filter(k => {
      const pkPj = k.pkPenanggungJawab || k.pk_penanggung_jawab || '';
      return pkPj === myPkId || pkPj === currentUser?.id;
    });
  }, [klienList, isPk, myPkId, currentUser]);

  const filtered = useMemo(() => {
    return accessibleKlien
      .filter(k => {
        const pkPj = k.pkPenanggungJawab || k.pk_penanggung_jawab || '';
        const q = search.toLowerCase();
        const nama = (k.nama || '').toLowerCase();
        const id = (k.id || '').toLowerCase();
        const jenisKasus = (k.jenisKasus || k.jenis_kasus || '').toLowerCase();
        if (q && !nama.includes(q) && !id.includes(q) && !jenisKasus.includes(q)) return false;
        if (filterStatus && k.status !== filterStatus) return false;
        if (filterKepatuhan && (k.kepatuhanWajibLapor !== filterKepatuhan && k.kepatuhan_wajib_lapor !== filterKepatuhan)) return false;
        if (!isPk && filterPK && (pkPj !== filterPK)) return false;
        if (filterJenis && (k.jenisBimbingan !== filterJenis && k.jenis_bimbingan !== filterJenis)) return false;
        if (filterTahap && getTahapBimbingan(k) !== filterTahap) return false;
        return true;
      })
      .sort((a, b) => {
        let av = a[sortCol] || a[sortCol.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)] || '';
        let bv = b[sortCol] || b[sortCol.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)] || '';
        if (typeof av === 'string') av = av.toLowerCase();
        if (typeof bv === 'string') bv = bv.toLowerCase();
        if (av < bv) return sortDir === 'asc' ? -1 : 1;
        if (av > bv) return sortDir === 'asc' ? 1 : -1;
        return 0;
      });
  }, [accessibleKlien, search, filterStatus, filterKepatuhan, filterPK, filterJenis, filterTahap, sortCol, sortDir, isPk]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const pageData = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const ThCol = ({ col, label }) => (
    <th className="group cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort(col)}>
      {label}<SortIcon col={col} sortCol={sortCol} sortDir={sortDir} />
    </th>
  );

  const jenisOptions = [...new Set(accessibleKlien.map(k => k.jenisBimbingan || k.jenis_bimbingan).filter(Boolean))];

  return (
    <div>
      <div className="page-header flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div>
          <h1 className="page-title">{isPk ? 'Daftar Klien Binaan Saya' : 'Klien Pemasyarakatan'}</h1>
          <p className="page-subtitle">
            {isPk
              ? `${accessibleKlien.length} klien pemasyarakatan dalam bimbingan dan pengawasan Anda`
              : `${klienList.filter(k=>k.status==='aktif').length} klien aktif dari total ${klienList.length} klien terdaftar di Buku Register Bapas`}
          </p>
        </div>
        <button onClick={() => setAddOpen(true)} className="btn-primary btn self-start sm:self-auto">
          <Plus className="w-4 h-4" /> Registrasi Klien Baru
        </button>
      </div>

      <div className="card">
        {/* Filters */}
        <div className="px-4 sm:px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-3">
          <div className="relative flex-1 min-w-full sm:min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              className="input pl-9"
              placeholder="Cari nama, ID, jenis kasus…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              id="klien-search"
            />
          </div>
          <select className="select w-full sm:w-auto sm:min-w-36" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            <option value="aktif">Aktif</option>
            <option value="selesai">Selesai</option>
          </select>
          <select className="select w-full sm:w-auto sm:min-w-44" value={filterTahap} onChange={e => { setFilterTahap(e.target.value); setPage(1); }}>
            <option value="">Semua Tahap Bapas</option>
            <option value="awal">Tahap Awal (0-33%)</option>
            <option value="lanjutan">Tahap Lanjutan (33-66%)</option>
            <option value="akhir">Tahap Akhir (66-100%)</option>
            <option value="selesai">Selesai (Bebas Murni)</option>
          </select>
          <select className="select w-full sm:w-auto sm:min-w-44" value={filterKepatuhan} onChange={e => { setFilterKepatuhan(e.target.value); setPage(1); }}>
            <option value="">Semua Kepatuhan</option>
            <option value="lancar">Lancar</option>
            <option value="perhatian">Perlu Perhatian</option>
            <option value="pelanggaran">Pelanggaran</option>
          </select>
          {!isPk && (
            <select className="select w-full sm:w-auto sm:min-w-44" value={filterPK} onChange={e => { setFilterPK(e.target.value); setPage(1); }}>
              <option value="">Semua PK</option>
              {availablePKs.map(pk => <option key={pk.id} value={pk.id}>{pk.nama}</option>)}
            </select>
          )}
          <select className="select w-full sm:w-auto sm:min-w-52" value={filterJenis} onChange={e => { setFilterJenis(e.target.value); setPage(1); }}>
            <option value="">Semua Jenis Bimbingan</option>
            {jenisOptions.map(j => <option key={j} value={j}>{j}</option>)}
          </select>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          {pageData.length === 0 ? (
            <EmptyState icon={Users} title="Tidak Ada Klien Ditemukan" description="Coba ubah filter atau kata kunci pencarian Anda." />
          ) : (
            <table className="data-table w-full">
              <thead>
                <tr>
                  <ThCol col="id" label="No. Reg" className="w-24" />
                  <ThCol col="nama" label="Nama Klien" className="min-w-[200px]" />
                  <ThCol col="jenisKasus" label="Jenis Kasus" className="min-w-[130px]" />
                  <ThCol col="jenisBimbingan" label="Jenis Bimbingan" className="min-w-[150px]" />
                  {!isPk && <th className="whitespace-nowrap min-w-[160px]">PK Penanggung Jawab</th>}
                  <th className="text-center whitespace-nowrap w-32">Tahap Bapas</th>
                  <th className="text-center whitespace-nowrap w-32">Kepatuhan</th>
                  <ThCol col="tanggalSelesai" label="Masa Bimbingan s.d." className="whitespace-nowrap min-w-[140px]" />
                  <th className="text-center whitespace-nowrap w-24">Status</th>
                  <th className="text-right whitespace-nowrap min-w-[180px]">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {pageData.map(k => {
                  const pkPj = k.pkPenanggungJawab || k.pk_penanggung_jawab;
                  const pk = availablePKs.find(p => p.id === pkPj);
                  const t = getTahapBimbingan(k);
                  const info = getTahapInfo(t);
                  return (
                    <tr key={k.id} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors">
                      {/* ID / Register */}
                      <td className="text-xs text-gray-500 dark:text-zinc-400 font-mono whitespace-nowrap align-middle">
                        {k.id}
                      </td>

                      {/* Nama & Data Identitas */}
                      <td className="align-middle">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-semibold text-xs bg-navy-100 dark:bg-zinc-800 text-navy-700 dark:text-amber-400 border border-zinc-200 dark:border-zinc-700">
                            <span>{(k.nama || '?').charAt(0)}</span>
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-zinc-900 dark:text-white text-sm whitespace-nowrap leading-snug">
                              {k.nama}
                            </p>
                            <p className="text-[11px] text-gray-400 dark:text-zinc-400 whitespace-nowrap mt-0.5">
                              {(k.jenisKelamin || k.jenis_kelamin) === 'L' ? 'Laki-laki' : 'Perempuan'}
                              {k.tanggalLahir || k.tanggal_lahir ? ` · ${new Date().getFullYear() - new Date(k.tanggalLahir || k.tanggal_lahir).getFullYear()} th` : ''}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Kasus */}
                      <td className="text-sm font-medium text-zinc-800 dark:text-zinc-200 whitespace-nowrap align-middle">
                        {k.jenisKasus || k.jenis_kasus}
                      </td>

                      {/* Bimbingan */}
                      <td className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-nowrap align-middle">
                        {k.jenisBimbingan || k.jenis_bimbingan}
                      </td>

                      {/* PK (Hanya ditampilkan jika bukan akun PK) */}
                      {!isPk && (
                        <td className="text-xs text-gray-600 dark:text-zinc-400 whitespace-nowrap align-middle">
                          {pk?.nama || pkPj || '—'}
                        </td>
                      )}

                      {/* Tahap Bapas */}
                      <td className="text-center whitespace-nowrap align-middle">
                        <span className={clsx('text-[11px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap inline-block', info.cls)}>
                          {info.badge}
                        </span>
                      </td>

                      {/* Kepatuhan */}
                      <td className="text-center whitespace-nowrap align-middle">
                        <StatusBadge status={k.kepatuhanWajibLapor || k.kepatuhan_wajib_lapor} />
                      </td>

                      {/* Masa Bimbingan */}
                      <td className="text-sm text-gray-600 dark:text-zinc-300 whitespace-nowrap align-middle">
                        {k.tanggalSelesai || k.tanggal_selesai
                          ? new Date(k.tanggalSelesai || k.tanggal_selesai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
                          : '—'}
                      </td>

                      {/* Status */}
                      <td className="text-center whitespace-nowrap align-middle">
                        <StatusBadge status={k.status} />
                      </td>

                      {/* Tombol Aksi */}
                      <td className="whitespace-nowrap text-right align-middle">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {(k.telepon || k.noWhatsapp) && (
                            <WhatsAppButton phone={k.telepon || k.noWhatsapp} nama={k.nama} />
                          )}
                          <Link
                            to={`/klien/${k.id}`}
                            className="btn-secondary btn text-xs py-1 px-3 whitespace-nowrap inline-flex items-center gap-1 font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-700"
                          >
                            <span>Detail</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Mobile Compact Card View */}
        <div className="block md:hidden divide-y divide-zinc-200 dark:divide-zinc-800">
          {pageData.length === 0 ? (
            <EmptyState icon={Users} title="Tidak Ada Klien Ditemukan" description="Coba ubah filter atau kata kunci pencarian Anda." />
          ) : (
            pageData.map(k => {
              const pkPj = k.pkPenanggungJawab || k.pk_penanggung_jawab;
              const pk = availablePKs.find(p => p.id === pkPj);
              const isMyClient = isPk && (pkPj === myPkId || pkPj === currentUser?.id);
              const t = getTahapBimbingan(k);
              const info = getTahapInfo(t);
              return (
                <div key={k.id} className={clsx("p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors", isMyClient && "bg-emerald-50/20 dark:bg-emerald-950/10")}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={clsx(
                        "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-semibold text-xs",
                        isMyClient ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 ring-1 ring-emerald-400" : "bg-navy-100 dark:bg-zinc-800 text-navy-700 dark:text-amber-400"
                      )}>
                        <span>{(k.nama || '?').charAt(0)}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-semibold text-zinc-900 dark:text-white text-sm truncate">{k.nama}</p>
                          {isMyClient && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                              <CheckCircle2 className="w-2.5 h-2.5" /> Binaan Anda
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-400 font-mono">{k.id}</p>
                      </div>
                    </div>
                    <StatusBadge status={k.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs py-2 border-y border-zinc-100 dark:border-zinc-800/80 my-2">
                    <div>
                      <span className="text-gray-400 text-[11px] block">Kasus / Bimbingan</span>
                      <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate block">{k.jenisKasus || k.jenis_kasus} · {k.jenisBimbingan || k.jenis_bimbingan}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 text-[11px] block">PK Pembimbing</span>
                      <span className={clsx("font-medium truncate block", isMyClient ? "text-emerald-700 dark:text-emerald-300 font-semibold" : "text-zinc-800 dark:text-zinc-200")}>
                        {pk?.nama?.split(',')[0] || pkPj || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 text-[11px] block">Tahap Bapas</span>
                      <span className={clsx('inline-block text-[11px] font-semibold px-1.5 py-0.5 rounded border mt-0.5', info.cls)}>
                        {info.badge}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 text-[11px] block">Kepatuhan Wajib Lapor</span>
                      <div className="mt-0.5"><StatusBadge status={k.kepatuhanWajibLapor || k.kepatuhan_wajib_lapor} /></div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-gray-400">
                      Masa s.d. {k.tanggalSelesai || k.tanggal_selesai ? new Date(k.tanggalSelesai || k.tanggal_selesai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                    </span>
                    <div className="flex items-center gap-2">
                      {(k.telepon || k.noWhatsapp) && (
                        <WhatsAppButton phone={k.telepon || k.noWhatsapp} nama={k.nama} />
                      )}
                      <Link
                        to={`/klien/${k.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-navy-600 dark:text-amber-400 hover:underline"
                      >
                        Lihat Detail <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {filtered.length > PER_PAGE && (
          <div className="px-5 py-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-sm">
            <p className="text-gray-500 dark:text-zinc-400 text-xs">
              Menampilkan {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filtered.length)} dari {filtered.length} klien
            </p>
            <div className="flex gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={clsx(
                    'w-8 h-8 rounded text-xs font-medium transition-colors',
                    p === page
                      ? 'bg-navy-800 dark:bg-amber-500 text-white dark:text-zinc-900 font-semibold'
                      : 'text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800'
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal Registrasi Klien Baru */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Registrasi Klien Pemasyarakatan Baru"
        size="lg"
        footer={
          <>
            <button type="button" className="btn-secondary btn" onClick={() => setAddOpen(false)}>
              Batal
            </button>
            <button type="submit" form="form-registrasi-klien" className="btn-navy btn">
              Simpan & Daftarkan ke Buku Register
            </button>
          </>
        }
      >
        <form id="form-registrasi-klien" onSubmit={handleAddClient} className="space-y-4 text-left">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Nomor Induk Kependudukan (NIK) <span className="text-status-red">*</span></label>
              <input
                type="text"
                className="input font-mono"
                maxLength={16}
                value={newClient.nik}
                onChange={e => setNewClient(prev => ({ ...prev, nik: e.target.value.replace(/\D/g, '') }))}
                placeholder="16 Digit NIK KTP"
                required
              />
            </div>
            <div>
              <label className="label">Nama Lengkap Klien <span className="text-status-red">*</span></label>
              <input
                type="text"
                className="input font-medium"
                value={newClient.nama}
                onChange={e => setNewClient(prev => ({ ...prev, nama: e.target.value }))}
                placeholder="Nama lengkap sesuai putusan pengadilan"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="label">Jenis Kelamin</label>
              <select
                className="select"
                value={newClient.jenisKelamin}
                onChange={e => setNewClient(prev => ({ ...prev, jenisKelamin: e.target.value }))}
              >
                <option value="L">Laki-Laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
            <div>
              <label className="label">Tempat Lahir</label>
              <input
                type="text"
                className="input"
                value={newClient.tempatLahir}
                onChange={e => setNewClient(prev => ({ ...prev, tempatLahir: e.target.value }))}
                placeholder="Kota Kelahiran"
              />
            </div>
            <div>
              <label className="label">Tanggal Lahir</label>
              <input
                type="date"
                className="input"
                value={newClient.tanggalLahir}
                onChange={e => setNewClient(prev => ({ ...prev, tanggalLahir: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Jenis Tindak Pidana / Kasus <span className="text-status-red">*</span></label>
              <select
                className="select"
                value={newClient.jenisKasus}
                onChange={e => {
                  setNewClient(prev => ({ ...prev, jenisKasus: e.target.value }));
                  if (e.target.value !== 'Lainnya') setJenisKasusLainnya('');
                }}
                required
              >
                <option value="Narkotika">Narkotika</option>
                <option value="Pencurian">Pencurian (Pasal 362/363 KUHP)</option>
                <option value="Penipuan / Penggelapan">Penipuan / Penggelapan</option>
                <option value="Penganiayaan">Penganiayaan (Pasal 351 KUHP)</option>
                <option value="Perlindungan Anak">Perlindungan Anak</option>
                <option value="Korupsi">Tindak Pidana Korupsi</option>
                <option value="Lainnya">Tindak Pidana Lainnya</option>
              </select>
              {newClient.jenisKasus === 'Lainnya' && (
                <input
                  type="text"
                  className="input mt-2 text-sm"
                  placeholder="Tuliskan jenis tindak pidana secara manual…"
                  value={jenisKasusLainnya}
                  onChange={e => setJenisKasusLainnya(e.target.value)}
                  required
                  autoFocus
                />
              )}
            </div>
            <div>
              <label className="label">Pasal Pelanggaran & UU</label>
              <input
                type="text"
                className="input"
                value={newClient.pasalDasar}
                onChange={e => setNewClient(prev => ({ ...prev, pasalDasar: e.target.value }))}
                placeholder="Contoh: Pasal 114 ayat (1) UU No. 35/2009"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Jenis Bimbingan Integrasi <span className="text-status-red">*</span></label>
              <select
                className="select"
                value={newClient.jenisBimbingan}
                onChange={e => setNewClient(prev => ({ ...prev, jenisBimbingan: e.target.value }))}
                required
              >
                <option value="Pembebasan Bersyarat">Pembebasan Bersyarat (PB)</option>
                <option value="Cuti Bersyarat">Cuti Bersyarat (CB)</option>
                <option value="Cuti Menjelang Bebas">Cuti Menjelang Bebas (CMB)</option>
                <option value="Asimilasi di Rumah">Asimilasi di Rumah</option>
                <option value="Pidana Bersyarat">Pidana Bersyarat</option>
              </select>
            </div>
            <div>
              <label className="label">PK Pembimbing Penanggung Jawab <span className="text-status-red">*</span></label>
              {isPk ? (
                <div className="input flex items-center gap-2 bg-zinc-50 dark:bg-zinc-800/60 cursor-not-allowed opacity-80">
                  <ShieldCheck className="w-4 h-4 text-navy-600 dark:text-amber-400 flex-shrink-0" />
                  <span className="text-sm font-medium truncate">
                    {currentUser?.nama || 'PK Aktif'}
                    <span className="text-xs text-gray-400 ml-1">({myPkId})</span>
                  </span>
                  <input type="hidden" name="pkPenanggungJawab" value={myPkId} />
                </div>
              ) : (
                <select
                  className="select"
                  value={newClient.pkPenanggungJawab}
                  onChange={e => setNewClient(prev => ({ ...prev, pkPenanggungJawab: e.target.value }))}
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Tanggal Awal Bimbingan (Mulai) <span className="text-status-red">*</span></label>
              <input
                type="date"
                className="input"
                value={newClient.tanggalMulai}
                onChange={e => setNewClient(prev => ({ ...prev, tanggalMulai: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="label">Tanggal Akhir Bimbingan (Selesai) <span className="text-status-red">*</span></label>
              <input
                type="date"
                className="input"
                value={newClient.tanggalSelesai}
                onChange={e => setNewClient(prev => ({ ...prev, tanggalSelesai: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Alamat Domisili Klien</label>
              <input
                type="text"
                className="input"
                value={newClient.alamat}
                onChange={e => setNewClient(prev => ({ ...prev, alamat: e.target.value }))}
                placeholder="Jl. / RT / RW, Kelurahan, Kecamatan, Kota"
              />
            </div>
            <div>
              <label className="label">Nomor Telepon / WhatsApp</label>
              <input
                type="text"
                className="input"
                value={newClient.telepon}
                onChange={e => setNewClient(prev => ({ ...prev, telepon: e.target.value }))}
                placeholder="08xxxxxxxxxx"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <h4 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-2 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-navy-600 dark:text-amber-400" />
              Asal Lembaga & Data Penjamin Bapas
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
              <div>
                <label className="label">Asal Lapas / Rutan Pelimpahan <span className="text-status-red">*</span></label>
                <input
                  type="text"
                  className="input text-xs"
                  value={newClient.asalLapas}
                  onChange={e => setNewClient(prev => ({ ...prev, asalLapas: e.target.value }))}
                  placeholder="Contoh: Lapas Kelas I Cipinang"
                  required
                />
              </div>
              <div>
                <label className="label">Nomor Surat Keputusan (SK) Integrasi</label>
                <input
                  type="text"
                  className="input text-xs font-mono"
                  value={newClient.nomorSK}
                  onChange={e => setNewClient(prev => ({ ...prev, nomorSK: e.target.value }))}
                  placeholder="Contoh: PAS-1284.PK.05.09 TAHUN 2024"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="label">Nama Penjamin</label>
                <input
                  type="text"
                  className="input text-xs"
                  value={newClient.penjaminNama}
                  onChange={e => setNewClient(prev => ({ ...prev, penjaminNama: e.target.value }))}
                  placeholder="Nama Penjamin / Keluarga"
                />
              </div>
              <div>
                <label className="label">Hubungan Penjamin</label>
                <input
                  type="text"
                  className="input text-xs"
                  value={newClient.penjaminHubungan}
                  onChange={e => setNewClient(prev => ({ ...prev, penjaminHubungan: e.target.value }))}
                  placeholder="Istri / Orang Tua / Paman"
                />
              </div>
              <div>
                <label className="label">No. Telepon Penjamin</label>
                <input
                  type="text"
                  className="input text-xs"
                  value={newClient.penjaminTelepon}
                  onChange={e => setNewClient(prev => ({ ...prev, penjaminTelepon: e.target.value }))}
                  placeholder="08xxxxxxxxxx"
                />
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
