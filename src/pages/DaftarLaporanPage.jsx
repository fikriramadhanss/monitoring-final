import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { mockPK } from '../data/klien';
import { laporanApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/ui/StatusBadge';
import EmptyState from '../components/ui/EmptyState';
import ExportModal from '../components/ui/ExportModal';
import { FileText, Search, Plus, ChevronRight, Download, Info } from 'lucide-react';
import { exportSingleReportPDF } from '../utils/exportService';
import clsx from 'clsx';

const STATUS_TABS = [
  { key: '',          label: 'Semua' },
  { key: 'draft',     label: 'Draft' },
  { key: 'diajukan',  label: 'Diajukan' },
  { key: 'disetujui', label: 'Disetujui' },
];

export default function DaftarLaporanPage() {
  const { currentUser } = useAuth();
  const [laporanList, setLaporanList] = useState([]);
  const [activeTab, setActiveTab] = useState('');
  const [search, setSearch] = useState('');
  const [filterPK, setFilterPK] = useState('');
  const [exportOpen, setExportOpen] = useState(false);

  const fetchLaporan = async () => {
    try {
      const res = await laporanApi.getAll();
      if (res && res.success && Array.isArray(res.data)) {
        setLaporanList(res.data);
      }
    } catch (e) {
      console.warn('Gagal memuat laporan dari MySQL:', e);
    }
  };

  useEffect(() => {
    fetchLaporan();
  }, []);

  const pks = mockPK;

  const filtered = useMemo(() => {
    return laporanList.filter(l => {
      if (activeTab && l.status !== activeTab) return false;
      if (filterPK && (l.pkId !== filterPK && l.pk_id !== filterPK)) return false;
      if (currentUser?.role === 'pk' && (l.pkId !== currentUser?.pkId && l.pk_id !== currentUser?.pkId)) return false;
      const q = search.toLowerCase();
      const klienNama = (l.klienNama || l.klien_nama || '').toLowerCase();
      const lId = (l.id || '').toLowerCase();
      if (q && !klienNama.includes(q) && !lId.includes(q)) return false;
      return true;
    }).sort((a, b) => {
      const d = { draft: 0, diajukan: 1, disetujui: 2 };
      if (activeTab) return (b.tanggalDibuat || b.tanggal_dibuat || '').localeCompare(a.tanggalDibuat || a.tanggal_dibuat || '');
      return (d[b.status] || 0) - (d[a.status] || 0) || (b.tanggalDibuat || b.tanggal_dibuat || '').localeCompare(a.tanggalDibuat || a.tanggal_dibuat || '');
    });
  }, [laporanList, activeTab, search, filterPK, currentUser]);

  const exportHeaders = ['ID Laporan', 'Klien Pemasyarakatan', 'PK Pembimbing', 'Jenis Bimbingan', 'Tanggal Sesi', 'Tanggal Diajukan', 'Status'];
  const exportRows = filtered.map(l => [
    l.id,
    l.klienNama,
    l.pkNama,
    l.jenisBimbingan,
    l.tanggalSesi,
    l.tanggalDiajukan || '—',
    l.status.toUpperCase(),
  ]);

  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Laporan Bimbingan</h1>
          <p className="page-subtitle">Daftar laporan hasil sesi bimbingan seluruh klien</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setExportOpen(true)} id="btn-export-laporan-pdf" className="btn-navy btn">
            <Download className="w-4 h-4" /> Unduh Laporan (PDF / Excel)
          </button>
          {(currentUser?.role === 'pk' || currentUser?.role === 'admin') && (
            <Link to="/laporan/baru" className="btn-primary btn">
              <Plus className="w-4 h-4" /> Buat Laporan Baru
            </Link>
          )}
        </div>
      </div>

      {/* Status tab filter */}
      <div className="flex gap-0 mb-5 border-b border-zinc-200 dark:border-zinc-800">
        {STATUS_TABS.map(t => {
          const count = laporanList.filter(l => !t.key || l.status === t.key).length;
          return (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={clsx(
                'flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
                activeTab === t.key
                  ? 'border-navy-800 text-navy-800 dark:border-amber-400 dark:text-amber-400'
                  : 'border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-200'
              )}
            >
              {t.label}
              <span className={clsx('px-1.5 py-0.5 rounded-md text-xs', activeTab === t.key ? 'bg-navy-800 dark:bg-amber-400 text-white dark:text-zinc-900 font-semibold' : 'bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400')}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="card">
        {/* Filters */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input className="input pl-9" placeholder="Cari nama klien atau ID laporan…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {(currentUser?.role === 'kepala' || currentUser?.role === 'admin') && (
            <select className="select w-auto min-w-52" value={filterPK} onChange={e => setFilterPK(e.target.value)}>
              <option value="">Semua PK</option>
              {pks.map(pk => <option key={pk.id} value={pk.id}>{pk.nama}</option>)}
            </select>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          {filtered.length === 0 ? (
            <EmptyState icon={FileText} title="Tidak Ada Laporan" description="Belum ada laporan yang sesuai dengan filter yang dipilih." />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID Laporan</th>
                  <th>Klien</th>
                  <th>Pembimbing</th>
                  <th>Jenis Bimbingan</th>
                  <th>Tgl Sesi</th>
                  <th>Tgl Diajukan</th>
                  <th>Status</th>
                  <th>Perkembangan (Ringkasan)</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(l => (
                  <tr key={l.id}>
                    <td className="font-mono text-xs text-gray-400">{l.id}</td>
                    <td>
                      <p className="font-semibold text-zinc-900 dark:text-white text-sm">{l.klienNama}</p>
                      <p className="text-[11px] text-gray-400">Periode ke-{l.periodeKe}</p>
                    </td>
                    <td className="text-xs text-gray-500 dark:text-zinc-400">{l.pkNama}</td>
                    <td className="text-sm">{l.jenisBimbingan}</td>
                    <td className="text-sm whitespace-nowrap">{new Date(l.tanggalSesi).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td className="text-sm text-gray-500 dark:text-zinc-400 whitespace-nowrap">{l.tanggalDiajukan ? new Date(l.tanggalDiajukan).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                    <td><StatusBadge status={l.status} /></td>
                    <td className="max-w-xs"><p className="text-xs text-gray-500 dark:text-zinc-400 line-clamp-2">{l.perkembangan}</p></td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Link to={`/laporan/${l.id}`} className="flex items-center gap-0.5 text-xs font-semibold text-navy-600 dark:text-amber-400 hover:text-navy-800 dark:hover:text-amber-300 hover:underline whitespace-nowrap">
                          Buka <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => exportSingleReportPDF({ report: l, user: currentUser })}
                          title="Unduh PDF Berita Acara Laporan ini"
                          className="p-1 rounded text-gray-400 hover:text-navy-800 dark:hover:text-amber-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Mobile Compact Card View */}
        <div className="block md:hidden divide-y divide-zinc-200 dark:divide-zinc-800">
          {filtered.length === 0 ? (
            <EmptyState icon={FileText} title="Tidak Ada Laporan" description="Belum ada laporan yang sesuai dengan filter yang dipilih." />
          ) : (
            filtered.map(l => (
              <div key={l.id} className="p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div>
                    <span className="font-mono text-xs text-gray-400">{l.id}</span>
                    <p className="font-semibold text-zinc-900 dark:text-white text-sm">{l.klienNama}</p>
                    <p className="text-[11px] text-gray-400">Periode ke-{l.periodeKe} · {l.jenisBimbingan}</p>
                  </div>
                  <StatusBadge status={l.status} />
                </div>

                <div className="text-xs text-gray-500 dark:text-zinc-400 my-2">
                  <p>
                    Tgl Sesi: <span className="font-medium text-zinc-700 dark:text-zinc-300">{new Date(l.tanggalSesi).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span> · PK: {l.pkNama}
                  </p>
                  {l.perkembangan && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800/60 p-2 rounded">
                      {l.perkembangan}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <span className="text-[11px] text-gray-400">
                    Diajukan: {l.tanggalDiajukan ? new Date(l.tanggalDiajukan).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => exportSingleReportPDF({ report: l, user: currentUser })}
                      className="p-1.5 rounded text-gray-500 hover:text-navy-800 dark:hover:text-amber-400 border border-zinc-200 dark:border-zinc-700"
                      title="Unduh PDF"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <Link
                      to={`/laporan/${l.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-navy-600 dark:text-amber-400 hover:underline px-3 py-1 rounded bg-zinc-100 dark:bg-zinc-800"
                    >
                      Buka <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export Laporan Bimbingan Klien"
        reportTitle="DAFTAR LAPORAN BIMBINGAN KLIEN PEMASYARAKATAN"
        headers={exportHeaders}
        data={exportRows}
        filenamePrefix="Daftar_Laporan_Bapas"
        user={currentUser}
      />
    </div>
  );
}
