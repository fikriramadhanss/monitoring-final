import { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  getKlienById,
  getPKById,
  getTahapBimbingan,
  getTahapInfo,
  terbitkanSuratPeringatan,
  selesaikanBimbingan,
} from '../data/klien';
import { klienApi, laporanApi } from '../services/api';
import StatusBadge from '../components/ui/StatusBadge';
import Modal, { ConfirmModal } from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import {
  ArrowLeft, User, FileText, CalendarDays, Paperclip,
  Phone, MapPin, BookOpen, Hash, AlertTriangle, Plus,
  ShieldAlert, Award, AlertCircle, CheckCircle2, Download,
  Send, FileWarning, Clock, ArrowRight, Building2, UserCheck,
  Scale, ShieldCheck, Check, X
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../context/AuthContext';
import { exportSuratPeringatanPDF, exportSKSBPDF } from '../utils/exportService';
import { WhatsAppButton } from '../utils/whatsapp';

const TABS = [
  'Profil & Legalitas',
  'Alur & Tahapan Bapas',
  'Pengawasan & Peringatan (SP)',
  'Riwayat Bimbingan',
  'Laporan',
  'Dokumen',
];

function InfoRow({ label, value, mono }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 py-3 border-b border-zinc-200 dark:border-zinc-800 last:border-b-0 min-w-0">
      <span className="text-xs text-gray-400 dark:text-zinc-400 sm:w-44 flex-shrink-0">{label}</span>
      <span className={clsx('text-sm text-gray-800 dark:text-zinc-200 font-medium flex-1 break-words', mono && 'font-mono break-all')}>{value || '—'}</span>
    </div>
  );
}

export default function DetailKlienPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [klien, setKlien] = useState(() => getKlienById(id));
  const [laporanList, setLaporanList] = useState([]);
  const [tab, setTab] = useState('Profil & Legalitas');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // State untuk Modal Terbitkan Surat Peringatan (SP)
  const [spModalOpen, setSpModalOpen] = useState(false);
  const [spForm, setSpForm] = useState({
    jenis: 'SP-1',
    nomorSurat: '',
    tanggal: new Date().toISOString().split('T')[0],
    alasan: 'Tidak hadir pada jadwal wajib lapor yang telah ditentukan tanpa alasan yang sah.',
  });
  const [downloadingSpId, setDownloadingSpId] = useState(null);
  const [downloadingSksb, setDownloadingSksb] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');

  const canManage = ['pk', 'admin', 'kepala'].includes(currentUser?.role);

  const loadData = async () => {
    try {
      const kRes = await klienApi.getById(id);
      if (kRes && kRes.success && kRes.data) {
        setKlien(prev => ({ ...prev, ...kRes.data }));
      } else {
        setKlien(getKlienById(id));
      }
    } catch (e) {
      setKlien(getKlienById(id));
    }

    try {
      const lRes = await laporanApi.getAll({ klien_id: id });
      if (lRes && lRes.success && Array.isArray(lRes.data)) {
        setLaporanList(lRes.data);
      }
    } catch (e) {
      console.warn('Gagal memuat laporan klien dari MySQL:', e);
    }
  };

  useEffect(() => {
    loadData();
    const handleUpdate = () => loadData();
    window.addEventListener('simba:klien_updated', handleUpdate);
    return () => window.removeEventListener('simba:klien_updated', handleUpdate);
  }, [id]);

  // IDOR Protection: Klien role can only access their own profile
  if (currentUser?.role === 'klien' && currentUser?.klienId !== id) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
        <div className="w-14 h-14 bg-red-50 dark:bg-red-950/40 rounded-full flex items-center justify-center mb-4 text-status-red">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="font-display font-semibold text-navy-800 dark:text-white text-lg mb-1">
          Hak Akses Terbatas
        </h2>
        <p className="text-sm text-gray-500 dark:text-zinc-400 max-w-md leading-relaxed mb-6">
          Sesuai ketentuan kerahasiaan berkas pembinaan pemasyarakatan, Anda hanya memiliki izin untuk mengakses data bimbingan atas nama Anda sendiri.
        </p>
        <button
          onClick={() => navigate('/dashboard')}
          className="btn-navy btn"
        >
          Kembali ke Dashboard
        </button>
      </div>
    );
  }

  if (!klien) return (
    <div className="flex flex-col items-center justify-center py-24">
      <AlertTriangle className="w-12 h-12 text-gray-300 mb-4" />
      <h2 className="font-display font-semibold text-gray-600 dark:text-zinc-300 text-lg">Klien Tidak Ditemukan</h2>
      <p className="text-sm text-gray-400 mt-1">ID klien "{id}" tidak ada dalam sistem.</p>
      <Link to="/klien" className="btn-navy btn mt-5"><ArrowLeft className="w-4 h-4" /> Kembali ke Daftar</Link>
    </div>
  );

  // Strict isolation for PK: can only view their own assigned clients
  const clientPkPj = klien?.pkPenanggungJawab || klien?.pk_penanggung_jawab || '';
  const myPkId = currentUser?.pkId || '';
  if (currentUser?.role === 'pk' && clientPkPj !== myPkId && clientPkPj !== currentUser?.id) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
        <div className="w-14 h-14 bg-red-50 dark:bg-red-950/40 rounded-full flex items-center justify-center mb-4 text-status-red">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="font-display font-semibold text-navy-800 dark:text-white text-lg mb-1">
          Bukan Klien Binaan Anda
        </h2>
        <p className="text-sm text-gray-500 dark:text-zinc-400 max-w-md leading-relaxed mb-6">
          Klien ini terdaftar di bawah bimbingan Pembimbing Kemasyarakatan (PK) lain. Anda hanya berwenang mengakses data klien binaan yang ditugaskan kepada Anda.
        </p>
        <button
          onClick={() => navigate('/klien')}
          className="btn-navy btn"
        >
          Kembali ke Daftar Klien Saya
        </button>
      </div>
    );
  }

  const uploadedDocs = useMemo(() => {
    if (!klien?.dokumen) return [];
    if (Array.isArray(klien.dokumen)) return klien.dokumen;
    try {
      const parsed = JSON.parse(klien.dokumen);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [klien?.dokumen]);

  const pk = getPKById(klien.pkPenanggungJawab || klien.pk_penanggung_jawab);
  const laporan = laporanList || [];
  const sisaHari = klien.tanggalSelesai ? Math.ceil((new Date(klien.tanggalSelesai) - new Date()) / (1000 * 60 * 60 * 24)) : 0;
  const tahap = getTahapBimbingan(klien);
  const tahapInfo = getTahapInfo(tahap);

  // Perhitungan persentase bimbingan
  const totalWaktu = new Date(klien.tanggalSelesai) - new Date(klien.tanggalMulai);
  const waktuBerlalu = Math.max(0, new Date() - new Date(klien.tanggalMulai));
  const progressPct = klien.status === 'selesai' ? 100 : Math.min(100, Math.round((waktuBerlalu / totalWaktu) * 100));

  const daftarSP = Array.isArray(klien.daftarPeringatan) ? klien.daftarPeringatan : [];
  const activeSP = daftarSP.find(sp => sp.status === 'aktif') || (daftarSP.length > 0 ? daftarSP[0] : null);

  const handleOpenSpModal = () => {
    const nextJenis = daftarSP.length === 0 ? 'SP-1' : daftarSP.length === 1 ? 'SP-2' : 'SP-3';
    setSpForm({
      jenis: nextJenis,
      nomorSurat: `W10.PAS.PAS.5-PK.01.04-${Math.floor(100 + Math.random() * 900)}`,
      tanggal: new Date().toISOString().split('T')[0],
      alasan: nextJenis === 'SP-1'
        ? 'Tidak hadir pada jadwal wajib lapor yang telah ditentukan tanpa alasan yang sah.'
        : nextJenis === 'SP-2'
        ? 'Tidak mengindahkan Surat Peringatan I (SP 1) dan kembali tidak hadir wajib lapor. PK melakukan kunjungan rumah.'
        : 'Tidak mengindahkan teguran SP 1 dan SP 2. Berkas pelanggaran akan diajukan ke Sidang TPP untuk Rekomendasi Pencabutan PB.',
    });
    setSpModalOpen(true);
  };

  const handleSimpanSP = (e) => {
    e.preventDefault();
    const spBaru = terbitkanSuratPeringatan(klien.id, {
      ...spForm,
      diterbitkanOleh: `${pk?.nama || 'PK Pengampu'} (${klien.pkPenanggungJawab || 'Bapas'})`,
    });

    if (spBaru) {
      setKlien(getKlienById(klien.id));
      setSpModalOpen(false);
      setActionSuccess(`Surat Peringatan ${spBaru.jenis} berhasil diterbitkan dan dicatat dalam rekam jejak bimbingan.`);
      setTimeout(() => setActionSuccess(''), 6000);
    }
  };

  const handleUnduhSP = async (sp) => {
    setDownloadingSpId(sp.id);
    try {
      await exportSuratPeringatanPDF({
        klien,
        sp,
        pk,
        kepala: { nama: 'Dr. H. Soetarno, S.H., M.H.' },
      });
    } catch (err) {
      alert('Gagal membuat dokumen PDF Surat Peringatan: ' + err.message);
    } finally {
      setDownloadingSpId(null);
    }
  };

  const handleUnduhSKSB = async () => {
    setDownloadingSksb(true);
    try {
      await exportSKSBPDF({
        klien,
        pk,
        kepala: { nama: 'Dr. H. Soetarno, S.H., M.H.' },
      });
    } catch (err) {
      alert('Gagal membuat dokumen PDF SKSB: ' + err.message);
    } finally {
      setDownloadingSksb(false);
    }
  };

  const handleSelesaikanBimbinganKlien = () => {
    if (window.confirm(`Konfirmasi pengesahan selesai bimbingan untuk klien "${klien.nama}"? Surat Keterangan Selesai Bimbingan (SKSB) Bebas Murni akan resmi diterbitkan.`)) {
      const updated = selesaikanBimbingan(klien.id);
      if (updated) {
        setKlien(updated);
        setActionSuccess('Selamat! Masa bimbingan klien resmi ditutup. Surat Keterangan Selesai Bimbingan (SKSB) Bebas Murni telah terbit.');
        setTimeout(() => setActionSuccess(''), 6000);
      }
    }
  };

  const kepatuhanColor = {
    lancar:      'border-l-4 border-status-green bg-status-greenBg dark:bg-green-950/40 border border-zinc-200 dark:border-zinc-800',
    perhatian:   'border-l-4 border-status-yellow bg-status-yellowBg dark:bg-yellow-950/40 border border-zinc-200 dark:border-zinc-800',
    pelanggaran: 'border-l-4 border-status-red bg-status-redBg dark:bg-red-950/40 border border-zinc-200 dark:border-zinc-800',
  };

  return (
    <div className="space-y-5">
      {actionSuccess && (
        <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess('')} className="text-emerald-600 hover:text-emerald-900 font-semibold ml-2"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Header Info */}
      <div className="page-header flex flex-col md:flex-row items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <button onClick={() => navigate(-1)} className="btn-ghost btn mt-1 px-2">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-navy-800 dark:bg-amber-500/20 dark:border dark:border-amber-500/40 flex items-center justify-center flex-shrink-0 text-white dark:text-amber-400 font-semibold text-lg">
              {klien.nama.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="page-title">{klien.nama}</h1>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold">
                  {klien.id}
                </span>
                <span className={clsx('text-[11px] font-semibold px-2 py-0.5 rounded border', tahapInfo.cls)}>
                  {tahapInfo.badge}
                </span>
              </div>
              <p className="page-subtitle mt-0.5">
                {klien.jenisBimbingan} · {klien.jenisKasus} · Asal: <strong>{klien.asalLapas || 'Lapas Asal Bapas'}</strong>
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-end md:self-auto">
          {(klien.telepon || klien.noWhatsapp) && (
            <WhatsAppButton phone={klien.telepon || klien.noWhatsapp} nama={klien.nama} />
          )}
          <StatusBadge status={klien.status} />
          <StatusBadge status={klien.kepatuhanWajibLapor} />
          {canManage && klien.status !== 'selesai' && (
            <button
              onClick={handleOpenSpModal}
              className="btn btn-sm text-xs font-semibold inline-flex items-center gap-1.5 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100"
              title="Terbitkan Surat Peringatan (SP) resmi jika klien mangkir"
            >
              <FileWarning className="w-3.5 h-3.5 text-rose-600" /> Terbitkan SP
            </button>
          )}
          {canManage && (
            <Link to={`/laporan/baru?klien=${id}`} className="btn-primary btn btn-sm">
              <Plus className="w-3.5 h-3.5" /> Buat Laporan
            </Link>
          )}
        </div>
      </div>

      {/* BANNER 1: Surat Keterangan Selesai Bimbingan (SKSB) Bebas Murni */}
      {klien.status === 'selesai' ? (
        <div className="card p-5 border-l-4 border-l-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-zinc-900 dark:text-white text-sm">
                  Klien Telah Selesai Menjalani Bimbingan (Bebas Murni)
                </h3>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-200 text-emerald-800 dark:bg-emerald-900/80 dark:text-emerald-200">
                  Resmi Purna
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">
                Surat Keterangan Selesai Bimbingan (SKSB) Nomor: <strong className="font-mono">{klien.sksb?.nomorSurat || 'W10.PAS.PAS.5-PK.01.04-188'}</strong> telah disahkan Kepala Balai Pemasyarakatan. Hak sipil klien telah dipulihkan penuh.
              </p>
            </div>
          </div>
          <button
            onClick={handleUnduhSKSB}
            disabled={downloadingSksb}
            className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex-shrink-0 inline-flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" /> {downloadingSksb ? 'Membuat PDF...' : 'Unduh SKSB Resmi (PDF)'}
          </button>
        </div>
      ) : progressPct >= 100 && canManage ? (
        <div className="card p-4 border-l-4 border-l-amber-500 bg-amber-50/40 dark:bg-amber-950/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
            <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>Masa pembimbingan integrasi telah mencapai 100% ({new Date(klien.tanggalSelesai).toLocaleDateString('id-ID')}). Bapas dapat menerbitkan Surat Keterangan Selesai Bimbingan (SKSB).</span>
          </div>
          <button
            onClick={handleSelesaikanBimbinganKlien}
            className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex-shrink-0 inline-flex items-center gap-1.5"
          >
            <Award className="w-3.5 h-3.5" /> Terbitkan SKSB & Selesaikan
          </button>
        </div>
      ) : null}

      {/* BANNER 2: Peringatan Kedisiplinan / SP Aktif (Jika Ada) */}
      {activeSP && klien.status !== 'selesai' && (
        <div className="card p-4 border-l-4 border-l-rose-600 bg-rose-50/40 dark:bg-rose-950/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 flex items-center justify-center flex-shrink-0 mt-0.5">
              <FileWarning className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-rose-900 dark:text-rose-200">
                  PERINGATAN KEDISIPLINAN AKTIF: {activeSP.jenis} ({activeSP.nomorSurat})
                </span>
                <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-rose-200 text-rose-800 dark:bg-rose-900/80 dark:text-rose-200">
                  Perlu Tindak Lanjut
                </span>
              </div>
              <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">
                {activeSP.alasan} Diterbitkan pada {new Date(activeSP.tanggal).toLocaleDateString('id-ID')}.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-auto">
            <button
              onClick={() => handleUnduhSP(activeSP)}
              disabled={downloadingSpId === activeSP.id}
              className="btn btn-xs bg-rose-700 hover:bg-rose-800 text-white font-semibold inline-flex items-center gap-1"
            >
              <Download className="w-3 h-3" /> {downloadingSpId === activeSP.id ? 'Mengunduh...' : 'Unduh Dokumen SP (PDF)'}
            </button>
            <button
              onClick={() => setTab('Pengawasan & Peringatan (SP)')}
              className="btn btn-xs border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200"
            >
              Lihat Detail SP →
            </button>
          </div>
        </div>
      )}

      {/* STEPPER VISUAL TAHAPAN RESMI BAPAS (UU No. 22 Tahun 2022) */}
      <div className="card p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <span className="text-[11px]  font-semibold  text-zinc-400 block mb-0.5">
              Alur Bimbingan Pemasyarakatan Ditjenpas
            </span>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
              <span>Posisi Klien: <span className="text-amber-600 dark:text-amber-400">{tahapInfo.label}</span></span>
              <span className="text-xs font-normal text-zinc-400">({progressPct}% terlaksana)</span>
            </h3>
          </div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400">
            Fokus: <strong className="text-zinc-900 dark:text-white">{tahapInfo.fokus}</strong> · Wajib Lapor: <strong className="text-zinc-900 dark:text-white">{tahapInfo.frekuensi}</strong>
          </div>
        </div>

        {/* 4-Step Stepper Line */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          {/* Step 1: Penerimaan */}
          <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 relative">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-5 h-5 rounded-full bg-emerald-500 text-white text-[11px] font-semibold flex items-center justify-center"><Check className="w-3 h-3" /></span>
              <span className="text-xs font-semibold text-zinc-900 dark:text-white">1. Registrasi & Asesmen</span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Pelimpahan dari Lapas, verifikasi SK, penunjukan PK & Litmas awal.
            </p>
          </div>

          {/* Step 2: Tahap Awal */}
          <div className={clsx(
            'p-3 rounded-lg border relative transition-colors',
            tahap === 'awal'
              ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20 shadow-xs'
              : progressPct > 33
              ? 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40'
              : 'border-zinc-200/60 dark:border-zinc-800/60 opacity-60'
          )}>
            <div className="flex items-center gap-2 mb-1">
              <span className={clsx(
                'w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center',
                progressPct > 33 ? 'bg-emerald-500 text-white' : tahap === 'awal' ? 'bg-blue-600 text-white' : 'bg-zinc-200 text-zinc-600'
              )}>
                {progressPct > 33 ? <Check className="w-3.5 h-3.5" /> : '2'}
              </span>
              <span className="text-xs font-semibold text-zinc-900 dark:text-white">2. Tahap Awal (0-33%)</span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Orientasi kepatuhan, penandatanganan pakta, lapor intensif (1-2 minggu).
            </p>
          </div>

          {/* Step 3: Tahap Lanjutan */}
          <div className={clsx(
            'p-3 rounded-lg border relative transition-colors',
            tahap === 'lanjutan'
              ? 'border-amber-500 bg-amber-50/40 dark:bg-amber-950/20 shadow-xs'
              : progressPct > 66
              ? 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40'
              : 'border-zinc-200/60 dark:border-zinc-800/60 opacity-60'
          )}>
            <div className="flex items-center gap-2 mb-1">
              <span className={clsx(
                'w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center',
                progressPct > 66 ? 'bg-emerald-500 text-white' : tahap === 'lanjutan' ? 'bg-amber-600 text-white' : 'bg-zinc-200 text-zinc-600'
              )}>
                {progressPct > 66 ? <Check className="w-3.5 h-3.5" /> : '3'}
              </span>
              <span className="text-xs font-semibold text-zinc-900 dark:text-white">3. Tahap Lanjutan (33-66%)</span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Bimbingan kepribadian & kemandirian Pokmas Lipas, kunjungan rumah.
            </p>
          </div>

          {/* Step 4: Tahap Akhir & Pengakhiran */}
          <div className={clsx(
            'p-3 rounded-lg border relative transition-colors',
            tahap === 'akhir' || tahap === 'selesai'
              ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-xs'
              : 'border-zinc-200/60 dark:border-zinc-800/60 opacity-60'
          )}>
            <div className="flex items-center gap-2 mb-1">
              <span className={clsx(
                'w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center',
                klien.status === 'selesai' ? 'bg-emerald-500 text-white' : tahap === 'akhir' ? 'bg-indigo-600 text-white' : 'bg-zinc-200 text-zinc-600'
              )}>
                {klien.status === 'selesai' ? <Check className="w-3.5 h-3.5" /> : '4'}
              </span>
              <span className="text-xs font-semibold text-zinc-900 dark:text-white">4. Pengakhiran & SKSB</span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Evaluasi Sidang TPP & penerbitan SKSB resmi Bebas Murni.
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 gap-4">
          <div className="flex-1">
            <div className="h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-colors duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
          <span className="font-semibold text-zinc-700 dark:text-zinc-300 flex-shrink-0">
            {klien.status === 'selesai' ? 'Masa Integrasi Telah Selesai' : `${sisaHari > 0 ? `${sisaHari} hari lagi` : 'Ekspirasi tercapai'}`}
          </span>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="card">
        <div className="border-b border-zinc-200 dark:border-zinc-800 px-4 sm:px-5 flex gap-1 overflow-x-auto scrollbar-none">
          {TABS.map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={clsx(
                'px-4 py-3 text-xs sm:text-sm font-medium border-b-2 transition-colors -mb-px whitespace-nowrap',
                tab === t
                  ? 'border-navy-800 text-navy-800 dark:border-amber-400 dark:text-amber-400 font-semibold'
                  : 'border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-200'
              )}
            >
              {t}
              {t.includes('Peringatan') && daftarSP.length > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[11px] font-semibold bg-rose-500 text-white">
                  {daftarSP.length}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="p-5 sm:p-6">
          {/* TAB 1: PROFIL & LEGALITAS */}
          {tab === 'Profil & Legalitas' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {/* Identitas Klien */}
              <div>
                <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm mb-4 flex items-center gap-2">
                  <User className="w-4 h-4 text-navy-400 dark:text-amber-400" /> Data Identitas Klien
                </h3>
                <InfoRow label="Nomor Register Bapas" value={klien.id} mono />
                <InfoRow label="NIK" value={klien.nik} mono />
                <InfoRow label="Nama Lengkap" value={klien.nama} />
                <InfoRow label="Tempat / Tgl Lahir" value={`${klien.tempatLahir || '—'}, ${klien.tanggalLahir ? new Date(klien.tanggalLahir).toLocaleDateString('id-ID') : '—'}`} />
                <InfoRow label="Jenis Kelamin" value={(klien.jenisKelamin || klien.jenis_kelamin) === 'L' ? 'Laki-laki' : 'Perempuan'} />
                <InfoRow label="Agama" value={klien.agama} />
                <InfoRow label="Pendidikan Terakhir" value={klien.pendidikan} />
                <InfoRow label="Pekerjaan" value={klien.pekerjaan} />
                <InfoRow label="Alamat Domisili" value={klien.alamat} />
                <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 py-3 border-b border-zinc-200 dark:border-zinc-800 last:border-b-0 min-w-0">
                  <span className="text-xs text-gray-400 dark:text-zinc-400 sm:w-44 flex-shrink-0">Nomor Telepon / WhatsApp</span>
                  <div className="flex items-center gap-2 flex-wrap flex-1">
                    <span className="text-sm text-gray-800 dark:text-zinc-200 font-medium">{klien.telepon || klien.noWhatsapp || '—'}</span>
                    {(klien.telepon || klien.noWhatsapp) && (
                      <WhatsAppButton phone={klien.telepon || klien.noWhatsapp} nama={klien.nama} />
                    )}
                  </div>
                </div>
              </div>

              {/* Data Hukum, Lapas Asal & Penjamin */}
              <div className="space-y-6">
                <div>
                  <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm mb-4 flex items-center gap-2">
                    <Scale className="w-4 h-4 text-navy-400 dark:text-amber-400" /> Data Hukum & Putusan
                  </h3>
                  <InfoRow label="Asal Lapas / Rutan" value={klien.asalLapas || 'Lapas Asal Bapas'} />
                  <InfoRow label="Nomor SK Integrasi" value={klien.nomorSK || '—'} mono />
                  <InfoRow label="Tanggal SK Integrasi" value={klien.tanggalSK ? new Date(klien.tanggalSK).toLocaleDateString('id-ID') : '—'} />
                  <InfoRow label="Jenis Bimbingan" value={klien.jenisBimbingan} />
                  <InfoRow label="Kasus / Tindak Pidana" value={klien.jenisKasus} />
                  <InfoRow label="Pasal Dasar" value={klien.pasalDasar} />
                  <InfoRow label="Nomor Putusan PN" value={klien.nomorPutusan} mono />
                  <InfoRow label="Masa Pidana Pokok" value={klien.pidanaPokok} />
                  <InfoRow label="Periode Pembimbingan" value={`${new Date(klien.tanggalMulai).toLocaleDateString('id-ID')} s.d. ${new Date(klien.tanggalSelesai).toLocaleDateString('id-ID')}`} />
                  <InfoRow label="PK Penanggung Jawab" value={pk?.nama || klien.pkPenanggungJawab} />
                </div>

                {/* Penjamin Bapas */}
                <div>
                  <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm mb-3 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-navy-400 dark:text-amber-400" /> Data Penjamin Klien Bapas
                  </h3>
                  <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 space-y-2 text-xs">
                    <p><strong className="text-zinc-900 dark:text-white">{klien.penjaminNama || 'Belum terdata'}</strong> ({klien.penjaminHubungan || 'Penjamin'})</p>
                    <p className="text-zinc-600 dark:text-zinc-300">No. Telepon: <strong>{klien.penjaminTelepon || '—'}</strong></p>
                    <p className="text-zinc-500 dark:text-zinc-400">Alamat: {klien.penjaminAlamat || klien.alamat || '—'}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ALUR & TAHAPAN BAPAS */}
          {tab === 'Alur & Tahapan Bapas' && (
            <div className="space-y-6">
              <div className="p-4 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                <h4 className="font-semibold text-sm text-blue-900 dark:text-blue-200 mb-1">
                  Karakteristik & Regulasi Tahapan Saat Ini: {tahapInfo.label}
                </h4>
                <p className="text-xs text-blue-800 dark:text-blue-300 leading-relaxed">
                  {tahapInfo.desc} Berdasarkan UU No. 22 Tahun 2022, PK bertugas memantau agar seluruh target pembinaan tercapai sebelum pengakhiran bimbingan integrasi.
                </p>
              </div>

              {/* Dua Pilar Program Pembimbingan Bapas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* 1. Bimbingan Kepribadian */}
                <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-semibold   text-amber-600 dark:text-amber-400">
                      Pilar 1 (Pasal 60 UU No. 22/2022)
                    </span>
                    <span className="badge badge-green">Aktif Terlaksana</span>
                  </div>
                  <h4 className="font-semibold text-zinc-900 dark:text-white text-sm mb-1.5">
                    Program Bimbingan Kepribadian
                  </h4>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 mb-3">
                    {klien.programBimbingan?.kepribadian || 'Pembinaan kesadaran hukum, mental spiritual/keagamaan, dan pencegahan residivisme.'}
                  </p>
                  <ul className="text-xs space-y-1.5 text-zinc-500 dark:text-zinc-400">
                    <li>• Pembinaan Kesadaran Berbangsa dan Bernegara</li>
                    <li>• Konseling Psikologis & Kerohanian Keagamaan</li>
                    <li>• Pendampingan Kesadaran Hukum & Anti-Residivisme</li>
                  </ul>
                </div>

                {/* 2. Bimbingan Kemandirian */}
                <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-semibold   text-indigo-600 dark:text-indigo-400">
                      Pilar 2 (Pasal 61 UU No. 22/2022)
                    </span>
                    <span className="badge badge-blue">Mitra Pokmas Lipas</span>
                  </div>
                  <h4 className="font-semibold text-zinc-900 dark:text-white text-sm mb-1.5">
                    Program Bimbingan Kemandirian
                  </h4>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 mb-3">
                    {klien.programBimbingan?.kemandirian || 'Pelatihan vokasional kerja sama dengan Kelompok Masyarakat Peduli Pemasyarakatan (Pokmas Lipas).'}
                  </p>
                  <ul className="text-xs space-y-1.5 text-zinc-500 dark:text-zinc-400">
                    <li>• Pelatihan Keterampilan Kerja / Vokasional Mandiri</li>
                    <li>• Kemitraan Pokmas Lipas & Akses Lapangan Kerja</li>
                    <li>• Pendampingan Usaha Mikro dan Koperasi</li>
                  </ul>
                </div>
              </div>

              {/* Ketentuan Lapor Diri Resmi Bapas */}
              <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30">
                <h4 className="font-semibold text-sm text-zinc-900 dark:text-white mb-2 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" /> Komitmen & Ketentuan Wajib Lapor Klien Bapas
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-zinc-600 dark:text-zinc-300 mt-3">
                  <div className="p-3 rounded bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700">
                    <strong>1. Kehadiran Tertib</strong>
                    <p className="mt-0.5 text-zinc-500">Wajib hadir sesuai jadwal yang disetujui PK dan membawa kartu bimbingan.</p>
                  </div>
                  <div className="p-3 rounded bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700">
                    <strong>2. Izin Luar Kota/Negeri</strong>
                    <p className="mt-0.5 text-zinc-500">Dilarang bepergian ke luar negeri atau pindah domisili tanpa izin tertulis dari Menteri/Kepala Bapas.</p>
                  </div>
                  <div className="p-3 rounded bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700">
                    <strong>3. Sanksi Ketidakhadiran</strong>
                    <p className="mt-0.5 text-zinc-500">Mangkir tanpa alasan berakibat diterbitkannya SP 1, SP 2, hingga Sidang TPP Pencabutan SK PB.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PENGAWASAN & SURAT PERINGATAN (SP) */}
          {tab === 'Pengawasan & Peringatan (SP)' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <div>
                  <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">
                    Rekam Jejak Surat Peringatan & Kedisiplinan
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Mekanisme resmi penegakan kedisiplinan integrasi Bapas (SP 1, SP 2, SP 3 & Rekomendasi TPP).
                  </p>
                </div>
                {canManage && (
                  <button
                    onClick={handleOpenSpModal}
                    className="btn btn-sm bg-rose-600 hover:bg-rose-700 text-white font-semibold inline-flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" /> Terbitkan Surat Peringatan
                  </button>
                )}
              </div>

              {daftarSP.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="Tidak Ada Catatan Pelanggaran"
                  description="Klien mematuhi seluruh ketentuan wajib lapor dengan tertib. Tidak ada Surat Peringatan yang diterbitkan."
                />
              ) : (
                <div className="space-y-3">
                  {daftarSP.map((sp, idx) => (
                    <div
                      key={sp.id || idx}
                      className={clsx(
                        'p-4 rounded-lg border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-colors',
                        sp.jenis === 'SP-3'
                          ? 'border-rose-500 bg-rose-50/40 dark:bg-rose-950/20'
                          : sp.jenis === 'SP-2'
                          ? 'border-amber-400 bg-amber-50/30 dark:bg-amber-950/20'
                          : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800'
                      )}
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={clsx(
                            'text-xs font-semibold px-2 py-0.5 rounded',
                            sp.jenis === 'SP-3' ? 'bg-rose-600 text-white' : sp.jenis === 'SP-2' ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                          )}>
                            {sp.jenis === 'SP-1' ? 'SURAT PERINGATAN I' : sp.jenis === 'SP-2' ? 'SURAT PERINGATAN II' : 'SURAT PERINGATAN III (TERAKHIR)'}
                          </span>
                          <span className="font-mono text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                            {sp.nomorSurat}
                          </span>
                          <span className="text-[11px] text-zinc-400">
                            · Tanggal: {new Date(sp.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-800 dark:text-zinc-200 font-medium mt-1.5">
                          Alasan: "{sp.alasan}"
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                          Diterbitkan oleh: {sp.diterbitkanOleh || 'PK Bapas'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0 self-end md:self-auto">
                        <button
                          onClick={() => handleUnduhSP(sp)}
                          disabled={downloadingSpId === sp.id}
                          className="btn btn-sm bg-navy-800 hover:bg-navy-900 dark:bg-amber-600 dark:hover:bg-amber-700 text-white font-semibold inline-flex items-center gap-1.5 shadow-xs text-xs"
                        >
                          <Download className="w-3.5 h-3.5" />
                          {downloadingSpId === sp.id ? 'Membuat PDF...' : 'Unduh Surat (PDF)'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Peringatan Sidang TPP Jika SP-2/SP-3 Ada */}
              {daftarSP.some(sp => sp.jenis === 'SP-2' || sp.jenis === 'SP-3') && (
                <div className="p-4 rounded-lg border border-rose-300 dark:border-rose-900 bg-rose-50/30 dark:bg-rose-950/20">
                  <h4 className="font-semibold text-xs text-rose-900 dark:text-rose-200 flex items-center gap-1.5 mb-1">
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    Prosedur Yudisial Tindak Lanjut Pelanggaran Bapas
                  </h4>
                  <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
                    Klien telah menerima Surat Peringatan tingkat lanjut. Sesuai SOP Ditjenpas, Pembimbing Kemasyarakatan wajib menjadwalkan agenda <strong>Sidang Tim Pengamat Pemasyarakatan (TPP)</strong> guna merumuskan rekomendasi penarikan kembali / pencabutan SK Pembebasan Bersyarat ke Lapas asal dan Kejaksaan Negeri.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: RIWAYAT SESI BIMBINGAN */}
          {tab === 'Riwayat Bimbingan' && (
            <div>
              <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm mb-4">Riwayat Sesi Bimbingan & Absensi</h3>
              {(!klien.riwayat || klien.riwayat.length === 0) ? (
                <EmptyState icon={CalendarDays} title="Belum Ada Riwayat" description="Riwayat sesi bimbingan akan tercatat di sini setelah sesi bimbingan pertama dilaksanakan." />
              ) : (
                <div className="space-y-3">
                  {(klien.riwayat || []).map((r, i) => (
                    <div key={i} className="flex gap-4">
                      <div className="flex flex-col items-center flex-shrink-0">
                        <div className={clsx('w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0', r.hadir ? 'bg-status-greenBg dark:bg-green-950/60' : 'bg-status-redBg dark:bg-red-950/60')}>
                          {r.hadir
                            ? <Check className="w-4 h-4 text-status-green" />
                            : <X className="w-4 h-4 text-status-red" />}
                        </div>
                        {i < (klien.riwayat || []).length - 1 && <div className="w-px flex-1 bg-zinc-200 dark:bg-zinc-800 mt-1" />}
                      </div>
                      <div className="pb-4 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-zinc-900 dark:text-white">{r.jenis}</p>
                            <p className="text-xs text-gray-400 dark:text-zinc-400">{r.tanggal ? new Date(r.tanggal).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '—'}</p>
                          </div>
                          <StatusBadge status={r.hadir ? 'lancar' : 'pelanggaran'} label={r.hadir ? 'Hadir / Tertib' : 'Tidak Hadir'} />
                        </div>
                        {r.catatan && <p className="text-sm text-gray-600 dark:text-zinc-300 mt-1.5 leading-relaxed">{r.catatan}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: LAPORAN BERITA ACARA */}
          {tab === 'Laporan' && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">Laporan Berita Acara Bimbingan</h3>
                {canManage && (
                  <Link to={`/laporan/baru?klien=${id}`} className="btn-primary btn btn-sm">
                    <Plus className="w-3.5 h-3.5" /> Buat Laporan Baru
                  </Link>
                )}
              </div>
              {laporan.length === 0 ? (
                <EmptyState icon={FileText} title="Belum Ada Laporan" description="Laporan Berita Acara hasil sesi bimbingan klien ini akan muncul di sini." />
              ) : (
                <>
                  {/* Desktop Table View */}
                  <div className="hidden md:block overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                    <table className="data-table">
                      <thead>
                        <tr><th>Nomor Laporan</th><th>Tanggal Sesi</th><th>Jenis</th><th>Perkembangan (Ringkasan)</th><th>Status Pengesahan</th><th></th></tr>
                      </thead>
                      <tbody>
                        {laporan.map(l => (
                          <tr key={l.id}>
                            <td className="font-mono text-xs text-gray-400">{l.id}</td>
                            <td className="whitespace-nowrap">{l.tanggalSesi ? new Date(l.tanggalSesi).toLocaleDateString('id-ID') : '—'}</td>
                            <td>{l.jenisBimbingan || l.jenis_bimbingan}</td>
                            <td className="max-w-xs"><p className="line-clamp-2 text-sm text-gray-600 dark:text-zinc-300">{l.perkembangan}</p></td>
                            <td><StatusBadge status={l.status} /></td>
                            <td><Link to={`/laporan/${l.id}`} className="text-xs font-semibold text-navy-600 dark:text-amber-400 hover:underline">Buka →</Link></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Compact Card View */}
                  <div className="block md:hidden divide-y divide-zinc-200 dark:divide-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-800">
                    {laporan.map(l => (
                      <div key={l.id} className="p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div>
                            <span className="font-mono text-xs text-gray-400">{l.id}</span>
                            <p className="text-xs font-semibold text-zinc-900 dark:text-white mt-0.5">{l.jenisBimbingan || l.jenis_bimbingan}</p>
                          </div>
                          <StatusBadge status={l.status} />
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 my-1">
                          Tgl Sesi: {l.tanggalSesi ? new Date(l.tanggalSesi).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                        </p>
                        {l.perkembangan && (
                          <p className="text-xs text-gray-600 dark:text-zinc-300 line-clamp-2 bg-zinc-50 dark:bg-zinc-800/40 p-2 rounded mt-1.5">
                            {l.perkembangan}
                          </p>
                        )}
                        <div className="pt-2 mt-2 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
                          <Link to={`/laporan/${l.id}`} className="text-xs font-semibold text-navy-600 dark:text-amber-400 hover:underline inline-flex items-center gap-0.5">
                            Buka Laporan <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 6: DOKUMEN BERKAS BAPAS */}
          {tab === 'Dokumen' && (
            <div>
              <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm mb-4">Berkas & Dokumen Yudisial Klien Bapas</h3>
              <div className="space-y-3">
                {/* Dokumen SKSB Jika Selesai */}
                {klien.status === 'selesai' && (
                  <div className="flex items-center justify-between p-4 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20">
                    <div className="flex items-center gap-3">
                      <Award className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-zinc-900 dark:text-white">Surat Keterangan Selesai Bimbingan (SKSB) Bebas Murni</p>
                        <p className="text-xs text-zinc-500">Nomor: {klien.sksb?.nomorSurat} · Tanggal Terbit: {klien.sksb?.tanggalTerbit}</p>
                      </div>
                    </div>
                    <button onClick={handleUnduhSKSB} className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs">
                      Unduh PDF
                    </button>
                  </div>
                )}

                {/* Dokumen SK Bapas */}
                <div className="flex items-center justify-between p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-800/50">
                  <div className="flex items-center gap-3">
                    <Paperclip className="w-4 h-4 text-navy-400 dark:text-amber-400 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-zinc-900 dark:text-white">Surat Keputusan Integrasi ({klien.jenisBimbingan})</p>
                      <p className="text-xs text-gray-400">Nomor: {klien.nomorSK || 'SK Menkumham RI'} · Asal: {klien.asalLapas || 'Lapas Cipinang'}</p>
                    </div>
                  </div>
                  <span className="badge badge-blue">SK Asli Bapas</span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-800/50">
                  <div className="flex items-center gap-3">
                    <Paperclip className="w-4 h-4 text-navy-400 dark:text-amber-400 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-zinc-900 dark:text-white">Litmas Awal Pembinaan Kemasyarakatan</p>
                      <p className="text-xs text-gray-400">Asesmen Kriminogenik RNR & Rekomendasi Integrasi</p>
                    </div>
                  </div>
                  <span className="badge badge-green">Terarsip</span>
                </div>

                {/* Surat Peringatan dalam Dokumen */}
                {daftarSP.map((sp, idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/20 dark:bg-rose-950/10">
                    <div className="flex items-center gap-3">
                      <FileWarning className="w-4 h-4 text-rose-600 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-zinc-900 dark:text-white">Dokumen Surat Peringatan ({sp.jenis})</p>
                        <p className="text-xs text-gray-400">{sp.nomorSurat} · Tanggal {sp.tanggal}</p>
                      </div>
                    </div>
                    <button onClick={() => handleUnduhSP(sp)} className="btn btn-xs btn-secondary">
                      Unduh PDF
                    </button>
                  </div>
                ))}

                {/* Dokumen Tambahan yang Diimpor dari Komputer */}
                {uploadedDocs.length > 0 && (
                  <div className="mt-5 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                    <h4 className="font-semibold text-xs text-zinc-700 dark:text-zinc-300   mb-3 flex items-center gap-2">
                      <Paperclip className="w-3.5 h-3.5 text-blue-600" />
                      <span>Dokumen Tambahan Hasil Impor ({uploadedDocs.length})</span>
                    </h4>
                    <div className="space-y-3">
                      {uploadedDocs.map((doc, idx) => (
                        <div
                          key={doc.id || idx}
                          className="flex items-center justify-between p-4 rounded-lg border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/20 dark:bg-blue-950/10 hover:bg-blue-50/40 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                                {doc.nama}
                              </p>
                              <p className="text-xs text-zinc-400">
                                Kategori: <strong className="text-zinc-700 dark:text-zinc-300">{doc.kategori || 'Dokumen Tambahan'}</strong> &bull; {doc.ukuran ? `${(doc.ukuran / 1024).toFixed(0)} KB` : ''} &bull; Tanggal: {doc.tanggal || '—'}
                              </p>
                            </div>
                          </div>
                          {doc.fileUrl ? (
                            <a
                              href={doc.fileUrl}
                              download={doc.nama}
                              className="btn btn-xs btn-primary gap-1.5 shrink-0 ml-3"
                              target="_blank"
                              rel="noreferrer"
                            >
                              <Download className="w-3.5 h-3.5" /> Unduh Berkas
                            </a>
                          ) : (
                            <span className="badge badge-blue">Terlampir</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MODAL PENERBITAN SURAT PERINGATAN (SP) RESMI BAPAS */}
      <Modal
        open={spModalOpen}
        onClose={() => setSpModalOpen(false)}
        title="Terbitkan Surat Peringatan (SP) Kedisiplinan Bapas"
        size="md"
      >
        <form onSubmit={handleSimpanSP} className="space-y-4">
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-900 dark:text-rose-200">
            <strong>Perhatian Resmi Bapas:</strong> Surat Peringatan ini akan resmi dicatat dalam rekam jejak bimbingan klien <strong>{klien.nama} ({klien.id})</strong>, mengubah status kepatuhan, dan dapat diunduh dalam format PDF resmi Ditjenpas.
          </div>

          <div>
            <label className="label">Tingkat Peringatan Kedisiplinan <span className="text-status-red">*</span></label>
            <select
              className="select"
              value={spForm.jenis}
              onChange={(e) => {
                const j = e.target.value;
                setSpForm(prev => ({
                  ...prev,
                  jenis: j,
                  alasan: j === 'SP-1'
                    ? 'Tidak hadir pada jadwal wajib lapor yang telah ditentukan tanpa alasan yang sah.'
                    : j === 'SP-2'
                    ? 'Tidak mengindahkan Surat Peringatan I (SP 1) dan kembali tidak hadir wajib lapor. PK melakukan kunjungan rumah.'
                    : 'Tidak mengindahkan teguran SP 1 dan SP 2. Berkas pelanggaran akan diajukan ke Sidang TPP untuk Rekomendasi Pencabutan PB.',
                }));
              }}
              required
            >
              <option value="SP-1">Surat Peringatan Pertama (SP 1) — Peringatan Awal Mangkir</option>
              <option value="SP-2">Surat Peringatan Kedua (SP 2) — Mangkir Berulang & Kunjungan Rumah</option>
              <option value="SP-3">Surat Peringatan Ketiga (SP 3) — Peringatan Terakhir & Usul Sidang TPP</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Nomor Surat Resmi <span className="text-status-red">*</span></label>
              <input
                type="text"
                className="input font-mono text-xs"
                value={spForm.nomorSurat}
                onChange={(e) => setSpForm(prev => ({ ...prev, nomorSurat: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="label">Tanggal Penetapan <span className="text-status-red">*</span></label>
              <input
                type="date"
                className="input text-xs"
                value={spForm.tanggal}
                onChange={(e) => setSpForm(prev => ({ ...prev, tanggal: e.target.value }))}
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Fakta & Uraian Alasan Pelanggaran <span className="text-status-red">*</span></label>
            <textarea
              className="input text-xs min-h-[90px]"
              value={spForm.alasan}
              onChange={(e) => setSpForm(prev => ({ ...prev, alasan: e.target.value }))}
              placeholder="Jelaskan fakta ketidakhadiran klien, tanggal pemanggilan yang diabaikan, atau pelanggaran syarat bimbingan..."
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setSpModalOpen(false)}
              className="btn-secondary btn text-xs"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs inline-flex items-center gap-1.5"
            >
              <FileWarning className="w-3.5 h-3.5" /> Terbitkan Surat Peringatan
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          try {
            await klienApi.delete(id);
          } catch (e) {
            console.warn('Gagal menghapus dari MySQL:', e);
          }
          setConfirmDelete(false);
          navigate('/klien');
        }}
        title="Hapus Data Klien"
        message={`Apakah Anda yakin ingin menghapus data klien "${klien.nama}"? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Ya, Hapus"
        danger
      />
    </div>
  );
}
