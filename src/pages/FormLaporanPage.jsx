import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { laporanApi, klienApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ConfirmModal } from '../components/ui/Modal';
import StatusBadge from '../components/ui/StatusBadge';
import { Save, Send, ArrowLeft, Paperclip, CheckCircle, Download } from 'lucide-react';
import { exportSingleReportPDF } from '../utils/exportService';
import clsx from 'clsx';

const JENIS_BIMBINGAN = ['Wajib Lapor', 'Bimbingan Individu', 'Bimbingan Kelompok', 'Kunjungan Rumah', 'Konseling'];

export default function FormLaporanPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const isEdit = !!id && id !== 'baru';
  const preselectedKlien = searchParams.get('klien') || '';

  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [existingReport, setExistingReport] = useState(null);
  const existing = existingReport;
  const [klienList, setKlienList] = useState([]);

  const [form, setForm] = useState({
    klienId: existingReport?.klienId || preselectedKlien,
    tanggalSesi: existingReport?.tanggalSesi || new Date().toISOString().split('T')[0],
    jenisBimbingan: existingReport?.jenisBimbingan || 'Wajib Lapor',
    periodeKe: existingReport?.periodeKe || 1,
    perkembangan: existingReport?.perkembangan || '',
    kendala: existingReport?.kendala || '',
    rekomendasi: existingReport?.rekomendasi || '',
  });
  const [errors, setErrors] = useState({});
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [saved, setSaved] = useState(false);

  const [approvalStatus, setApprovalStatus] = useState(existingReport?.status || 'draft');
  const [kepalaNote, setKepalaNote] = useState('');
  const [approvalFeedback, setApprovalFeedback] = useState('');

  // Load from DB
  useEffect(() => {
    async function loadData() {
      try {
        const kRes = await klienApi.getAll();
        if (kRes && kRes.success && Array.isArray(kRes.data)) {
          setKlienList(kRes.data);
        }
      } catch (e) {
        console.warn('Gagal memuat klien di form laporan:', e);
      }

      if (isEdit) {
        try {
          const lRes = await laporanApi.getById(id);
          if (lRes && lRes.success && lRes.data) {
            const data = lRes.data;
            setExistingReport(data);
            setApprovalStatus(data.status);
            setKepalaNote(data.catatanKepala || data.catatan_penolakan || '');
            setForm({
              klienId: data.klienId || data.klien_id,
              tanggalSesi: data.tanggalSesi || data.tanggal_sesi,
              jenisBimbingan: data.jenisBimbingan || data.jenis_bimbingan || 'Wajib Lapor',
              periodeKe: data.periodeKe || data.periode_ke || 1,
              perkembangan: data.perkembangan || '',
              kendala: data.kendala || '',
              rekomendasi: data.rekomendasi || '',
            });
          }
        } catch (e) {
          console.warn('Gagal memuat detail laporan dari MySQL:', e);
        }
      }
    }
    loadData();
  }, [id, isEdit]);

  const selectedKlien = klienList.find(k => k.id === form.klienId);
  const klienAktif = (klienList || []).filter(k => {
    if (k.status && k.status !== 'aktif') return false;
    if (currentUser?.role === 'pk') {
      const myId = currentUser?.pkId;
      const pkPj = k.pkPenanggungJawab || k.pk_penanggung_jawab || '';
      return pkPj === myId || pkPj === currentUser?.id;
    }
    return true;
  }).sort((a, b) => (a.nama || '').localeCompare(b.nama || ''));

  const isReadOnly = existingReport && approvalStatus !== 'draft';
  const isPKView = currentUser?.role === 'pk';
  const isKepalaView = currentUser?.role === 'kepala' || currentUser?.role === 'admin';

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e = {};
    if (!form.klienId) e.klienId = 'Pilih klien';
    if (!form.tanggalSesi) e.tanggalSesi = 'Tanggal sesi wajib diisi';
    if (!form.perkembangan.trim()) e.perkembangan = 'Uraian perkembangan wajib diisi (min. 50 karakter)';
    else if (form.perkembangan.trim().length < 50) e.perkembangan = 'Minimal 50 karakter';
    if (!form.kendala.trim()) e.kendala = 'Uraian kendala wajib diisi';
    if (!form.rekomendasi.trim()) e.rekomendasi = 'Rekomendasi wajib diisi';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSaveDraft = async () => {
    try {
      const payload = {
        ...form,
        klienNama: selectedKlien?.nama || 'Klien Bapas',
        pkId: selectedKlien?.pkPenanggungJawab || currentUser?.pkId || 'PK-001',
        pkNama: currentUser?.nama || 'PK Pembimbing',
        status: 'draft',
      };
      if (isEdit) {
        await laporanApi.update(id, payload);
      } else {
        await laporanApi.create(payload);
      }
    } catch (e) {
      console.warn('Gagal simpan draft ke MySQL:', e);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleSubmit = () => {
    if (!validate()) return;
    setConfirmSubmit(true);
  };

  const handleConfirmSubmit = async () => {
    setConfirmSubmit(false);
    const payload = {
      klienId: form.klienId,
      klienNama: selectedKlien?.nama || 'Klien Binaan',
      pkId: selectedKlien?.pkPenanggungJawab || currentUser?.pkId || 'PK-001',
      pkNama: currentUser?.nama || 'PK Pembimbing',
      jenisBimbingan: form.jenisBimbingan,
      periodeKe: Number(form.periodeKe),
      tanggalSesi: form.tanggalSesi,
      perkembangan: form.perkembangan,
      kendala: form.kendala,
      rekomendasi: form.rekomendasi,
      status: 'diajukan',
    };

    try {
      if (isEdit) {
        await laporanApi.update(id, payload);
        await laporanApi.ajukan(id);
      } else {
        await laporanApi.create(payload);
      }
    } catch (e) {
      console.warn('Gagal submit laporan ke MySQL:', e);
    }

    navigate('/laporan');
  };

  const handleApprove = async () => {
    try {
      if (isEdit) {
        await laporanApi.setujui(id);
      }
    } catch (e) {
      console.warn('Gagal approve di MySQL:', e);
    }
    setApprovalStatus('disetujui');
    setApprovalFeedback('Laporan berhasil disetujui & disahkan oleh Kepala Bapas.');
    setTimeout(() => setApprovalFeedback(''), 4000);
  };

  const handleReject = async () => {
    try {
      if (isEdit) {
        await laporanApi.tolak(id, kepalaNote || 'Perlu revisi');
      }
    } catch (e) {
      console.warn('Gagal tolak di MySQL:', e);
    }
    setApprovalStatus('ditolak');
    setApprovalFeedback('Laporan dikembalikan ke PK Pembimbing untuk direvisi.');
    setTimeout(() => setApprovalFeedback(''), 4000);
  };

  const handleDownloadPDF = async () => {
    if (!existingReport) return;
    try {
      setDownloadingPdf(true);
      await exportSingleReportPDF({ report: { ...existingReport, status: approvalStatus }, user: currentUser });
    } catch (e) {
      alert('Gagal mengunduh PDF: ' + e.message);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div>
      <div className="page-header flex items-start gap-4">
        <button onClick={() => navigate(-1)} className="btn-ghost btn mt-1 px-2">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <h1 className="page-title">{isEdit ? `Laporan ${id}` : 'Buat Laporan Bimbingan Baru'}</h1>
          <p className="page-subtitle">
            {isEdit
              ? `${existing?.klienNama} · Periode ke-${existing?.periodeKe}`
              : 'Isi formulir hasil sesi bimbingan dengan lengkap dan akurat'}
          </p>
        </div>
        {existing && (
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <button
              onClick={handleDownloadPDF}
              disabled={downloadingPdf}
              id="btn-download-pdf-report"
              className="btn-navy btn"
              title="Unduh Berita Acara Laporan Sesi ini dalam format PDF resmi"
            >
              <Download className="w-4 h-4" />
              {downloadingPdf ? 'Menyiapkan PDF…' : 'Unduh Berita Acara (PDF)'}
            </button>
            <StatusBadge status={approvalStatus} />
          </div>
        )}
      </div>

      {/* Alur status */}
      {existing && (
        <div className="card p-5 mb-5">
          <p className="text-xs font-semibold text-gray-400   mb-3">Alur Persetujuan</p>
          <div className="flex items-center gap-0">
            {[
              { label: 'Draft', done: true },
              { label: 'Diajukan ke Kepala', done: ['diajukan','disetujui'].includes(approvalStatus) },
              { label: 'Disetujui', done: approvalStatus === 'disetujui' },
            ].map((step, i, arr) => (
              <div key={step.label} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-shrink-0">
                  <div className={clsx('w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold', step.done ? 'bg-navy-800 dark:bg-amber-500 text-white dark:text-zinc-950 font-semibold' : 'bg-gray-100 dark:bg-zinc-800 text-gray-400 dark:text-zinc-500')}>
                    {step.done ? <CheckCircle className="w-4 h-4" /> : i + 1}
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-zinc-400 mt-1 text-center leading-tight w-20">{step.label}</p>
                </div>
                {i < arr.length - 1 && <div className={clsx('flex-1 h-0.5 mb-4', step.done && arr[i+1].done ? 'bg-navy-800 dark:bg-amber-500' : 'bg-gray-200 dark:bg-zinc-800')} />}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Main form */}
        <div className="xl:col-span-2 space-y-5">
          {/* Identitas sesi */}
          <div className="card">
            <div className="card-header">
              <h2 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">Informasi Sesi</h2>
            </div>
            <div className="card-body grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label">Klien Pemasyarakatan <span className="text-status-red">*</span></label>
                <select
                  className={clsx('select', errors.klienId && 'input-error')}
                  value={form.klienId}
                  onChange={set('klienId')}
                  disabled={isReadOnly}
                >
                  <option value="">— Pilih Klien —</option>
                  {klienAktif.map(k => {
                    const pkPj = k.pkPenanggungJawab || k.pk_penanggung_jawab;
                    const isMine = currentUser?.role === 'pk' && (pkPj === currentUser?.pkId || pkPj === currentUser?.id);
                    return (
                      <option key={k.id} value={k.id}>
                        {isMine ? '⭐ [Binaan Anda] ' : ''}{k.nama} ({k.id}) — {k.jenisBimbingan || k.jenisKasus || k.jenis_kasus}
                      </option>
                    );
                  })}
                </select>
                {errors.klienId && <p className="text-xs text-status-red mt-1">{errors.klienId}</p>}
              </div>
              <div>
                <label className="label">Tanggal Sesi <span className="text-status-red">*</span></label>
                <input type="date" className={clsx('input', errors.tanggalSesi && 'input-error')} value={form.tanggalSesi} onChange={set('tanggalSesi')} disabled={isReadOnly} />
                {errors.tanggalSesi && <p className="text-xs text-status-red mt-1">{errors.tanggalSesi}</p>}
              </div>
              <div>
                <label className="label">Jenis Bimbingan</label>
                <select className="select" value={form.jenisBimbingan} onChange={set('jenisBimbingan')} disabled={isReadOnly}>
                  {JENIS_BIMBINGAN.map(j => <option key={j} value={j}>{j}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Periode Ke-</label>
                <input type="number" className="input" value={form.periodeKe} onChange={set('periodeKe')} min={1} disabled={isReadOnly} />
              </div>
            </div>
          </div>

          {/* Isi laporan */}
          <div className="card">
            <div className="card-header">
              <h2 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">Isi Laporan Bimbingan</h2>
            </div>
            <div className="card-body space-y-5">
              <div>
                <label className="label">Uraian Perkembangan Klien <span className="text-status-red">*</span></label>
                <p className="text-xs text-gray-400 mb-1.5">Deskripsikan kondisi, aktivitas, dan perkembangan klien selama periode ini.</p>
                <textarea
                  className={clsx('textarea min-h-28', errors.perkembangan && 'input-error')}
                  value={form.perkembangan}
                  onChange={set('perkembangan')}
                  disabled={isReadOnly}
                  placeholder="Contoh: Klien menunjukkan perkembangan positif dalam hal… Relasi dengan keluarga… Kondisi pekerjaan/usaha…"
                />
                <div className="flex items-center justify-between mt-1">
                  {errors.perkembangan
                    ? <p className="text-xs text-status-red">{errors.perkembangan}</p>
                    : <span />}
                  <p className="text-xs text-gray-400">{form.perkembangan.length} karakter</p>
                </div>
              </div>

              <div>
                <label className="label">Kendala yang Dihadapi <span className="text-status-red">*</span></label>
                <textarea
                  className={clsx('textarea min-h-20', errors.kendala && 'input-error')}
                  value={form.kendala}
                  onChange={set('kendala')}
                  disabled={isReadOnly}
                  placeholder="Tuliskan kendala yang dihadapi klien, atau 'Tidak ada kendala signifikan' jika kondisi baik."
                />
                {errors.kendala && <p className="text-xs text-status-red mt-1">{errors.kendala}</p>}
              </div>

              <div>
                <label className="label">Rekomendasi Tindak Lanjut <span className="text-status-red">*</span></label>
                <textarea
                  className={clsx('textarea min-h-20', errors.rekomendasi && 'input-error')}
                  value={form.rekomendasi}
                  onChange={set('rekomendasi')}
                  disabled={isReadOnly}
                  placeholder="Rekomendasi kepada Kepala Bapas terkait klien ini ke depannya."
                />
                {errors.rekomendasi && <p className="text-xs text-status-red mt-1">{errors.rekomendasi}</p>}
              </div>
            </div>
          </div>

          {/* Catatan Kepala (jika sudah ada) */}
          {existing?.catatanKepala && (
            <div className="card border-l-4 border-navy-800 dark:border-amber-500">
              <div className="card-header"><h2 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">Catatan Kepala Bapas</h2></div>
              <div className="card-body">
                <p className="text-sm text-gray-700 dark:text-zinc-300 leading-relaxed">{existing.catatanKepala}</p>
              </div>
            </div>
          )}

          {/* Approval Feedback Toast */}
          {approvalFeedback && (
            <div className="p-4 bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800/50 rounded-lg text-xs text-status-green dark:text-green-300 flex items-center gap-2 font-medium">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{approvalFeedback}</span>
            </div>
          )}

          {/* Catatan form untuk Kepala */}
          {isKepalaView && approvalStatus === 'diajukan' && (
            <div className="card border-l-4 border-amber-500">
              <div className="card-header"><h2 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">Telaah & Pengesahan Kepala Bapas</h2></div>
              <div className="card-body space-y-4">
                <div>
                  <label className="label">Catatan / Arahan Kepala Bapas (opsional)</label>
                  <textarea
                    className="textarea min-h-20"
                    value={kepalaNote}
                    onChange={e => setKepalaNote(e.target.value)}
                    placeholder="Tambahkan catatan tindak lanjut bimbingan jika diperlukan…"
                  />
                </div>
                <div className="flex gap-3">
                  <button onClick={handleApprove} className="btn-navy btn flex-1 justify-center">
                    <CheckCircle className="w-4 h-4" /> Setujui & Sahkan Laporan
                  </button>
                  <button onClick={handleReject} className="btn-danger btn">
                    Kembalikan ke PK
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar info */}
        <div className="space-y-4">
          {/* Klien info */}
          {selectedKlien && (
            <div className="card">
              <div className="card-header"><h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">Info Klien</h3></div>
              <div className="card-body space-y-2 text-sm">
                <p className="font-semibold text-zinc-900 dark:text-white">{selectedKlien.nama}</p>
                <p className="text-gray-500 dark:text-zinc-400">{selectedKlien.jenisBimbingan}</p>
                <p className="text-gray-500 dark:text-zinc-400">{selectedKlien.jenisKasus}</p>
                <div className="pt-1"><StatusBadge status={selectedKlien.kepatuhanWajibLapor} /></div>
                <p className="text-xs text-gray-400 dark:text-zinc-500">Sesi terakhir: {selectedKlien.sesiTerakhir ? new Date(selectedKlien.sesiTerakhir).toLocaleDateString('id-ID') : '—'}</p>
              </div>
            </div>
          )}

          {/* Lampiran */}
          <div className="card">
            <div className="card-header"><h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">Lampiran</h3></div>
            <div className="card-body">
              {existing?.lampiran?.length > 0 ? (
                <div className="space-y-2">
                  {existing.lampiran.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-gray-600">
                      <Paperclip className="w-3.5 h-3.5 text-gray-400" />
                      {f}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400 mb-3">Belum ada lampiran</p>
              )}
              {!isReadOnly && (
                <button className="btn-secondary btn btn-sm w-full justify-center mt-2">
                  <Paperclip className="w-3.5 h-3.5" /> Upload Lampiran
                </button>
              )}
            </div>
          </div>

          {/* Actions */}
          {!isReadOnly && (
            <div className="space-y-2">
              <button
                onClick={handleSaveDraft}
                className={clsx('btn w-full justify-center transition-colors', saved ? 'bg-green-50 text-status-green border border-green-200' : 'btn-secondary')}
              >
                {saved ? <><CheckCircle className="w-4 h-4" /> Tersimpan</> : <><Save className="w-4 h-4" /> Simpan Draft</>}
              </button>
              <button onClick={handleSubmit} className="btn-primary btn w-full justify-center">
                <Send className="w-4 h-4" /> Ajukan ke Kepala Bapas
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmSubmit}
        onClose={() => setConfirmSubmit(false)}
        onConfirm={handleConfirmSubmit}
        title="Ajukan Laporan"
        message="Laporan akan diajukan ke Kepala Bapas untuk ditinjau dan disetujui. Pastikan semua isian sudah benar sebelum mengajukan."
        confirmLabel="Ya, Ajukan"
      />
    </div>
  );
}
