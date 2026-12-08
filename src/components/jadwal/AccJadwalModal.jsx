import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import StatusBadge from '../ui/StatusBadge';
import { CheckCircle2, XCircle, Calendar, Clock, MapPin, Tag, MessageSquare, AlertCircle, Check } from 'lucide-react';
import clsx from 'clsx';

export default function AccJadwalModal({
  open,
  onClose,
  jadwalItem,
  onConfirmAcc,
  onConfirmTolak,
  initialMode = 'acc',
}) {
  const [mode, setMode] = useState(initialMode);
  const [catatan, setCatatan] = useState('');
  const [alasan, setAlasan] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setCatatan('');
      setAlasan('');
      setLoading(false);
    }
  }, [open, initialMode, jadwalItem]);

  if (!open || !jadwalItem) return null;

  const klienNama = jadwalItem.klienNama || jadwalItem.klien_nama || 'Klien Bapas';
  const klienId = jadwalItem.klienId || jadwalItem.klien_id || 'KL-001';
  const formattedDate = jadwalItem.tanggal
    ? new Date(jadwalItem.tanggal).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '—';

  const handleAcc = async () => {
    setLoading(true);
    try {
      if (onConfirmAcc) {
        await onConfirmAcc(jadwalItem.id, catatan.trim());
      }
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleTolak = async () => {
    if (!alasan.trim()) return;
    setLoading(true);
    try {
      if (onConfirmTolak) {
        await onConfirmTolak(jadwalItem.id, alasan.trim());
      }
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-3">
          {mode === 'acc' ? (
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <XCircle className="w-5 h-5" />
            </div>
          )}
          <div>
            <span className="font-semibold text-zinc-900 dark:text-white text-base">
              {mode === 'acc' ? 'Konfirmasi Persetujuan Jadwal (ACC)' : 'Tolak Permohonan Jadwal Bimbingan'}
            </span>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-normal">
              {mode === 'acc'
                ? 'Verifikasi dan setujui jadwal bimbingan yang diajukan oleh klien'
                : 'Berikan alasan penolakan jadwal bimbingan yang diajukan klien'}
            </p>
          </div>
        </div>
      }
      size="md"
      footer={
        <div className="w-full flex items-center justify-between gap-3">
          <div>
            {mode === 'acc' ? (
              <button
                type="button"
                onClick={() => setMode('tolak')}
                className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
              >
                Beralih ke Tolak Permohonan
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMode('acc')}
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                ← Kembali ke Persetujuan (ACC)
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn-secondary btn btn-sm text-xs"
              onClick={onClose}
              disabled={loading}
            >
              Batal
            </button>
            {mode === 'acc' ? (
              <button
                type="button"
                onClick={handleAcc}
                disabled={loading}
                className="btn btn-sm text-xs font-semibold inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
              >
                <Check className="w-3.5 h-3.5" />
                {loading ? 'Memproses...' : 'Setujui (ACC) Jadwal'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleTolak}
                disabled={loading || !alasan.trim()}
                className="btn btn-sm text-xs font-semibold inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white shadow-xs disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                {loading ? 'Memproses...' : 'Konfirmasi Tolak Jadwal'}
              </button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Box Rincian Permohonan (Overview Card) */}
        <div className="p-4 sm:p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#19191b]/50 space-y-3">
          <div className="flex items-start justify-between gap-2 border-b border-zinc-200/80 dark:border-zinc-700/60 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-navy-700 text-white dark:bg-amber-500 dark:text-zinc-950 font-semibold flex items-center justify-center text-sm shadow-xs">
                {klienNama.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-900 dark:text-white leading-tight">
                  {klienNama}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                  ID: {klienId}
                </p>
              </div>
            </div>
            <StatusBadge status={jadwalItem.status || 'menunggu_persetujuan'} />
          </div>

          {/* Grid Informasi Detail Sesi */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="flex items-start gap-2 text-zinc-600 dark:text-zinc-300">
              <Calendar className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] text-zinc-400 block   font-medium">Tanggal Sesi</span>
                <strong className="text-zinc-900 dark:text-white">{formattedDate}</strong>
              </div>
            </div>

            <div className="flex items-start gap-2 text-zinc-600 dark:text-zinc-300">
              <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] text-zinc-400 block   font-medium">Jam Pelaksanaan</span>
                <strong className="text-zinc-900 dark:text-white">{jadwalItem.jam} WIB</strong>
              </div>
            </div>

            <div className="flex items-start gap-2 text-zinc-600 dark:text-zinc-300">
              <Tag className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] text-zinc-400 block   font-medium">Jenis Bimbingan</span>
                <strong className="text-zinc-900 dark:text-white">{jadwalItem.jenis}</strong>
              </div>
            </div>

            <div className="flex items-start gap-2 text-zinc-600 dark:text-zinc-300">
              <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] text-zinc-400 block   font-medium">Lokasi</span>
                <strong className="text-zinc-900 dark:text-white line-clamp-1" title={jadwalItem.lokasi}>
                  {jadwalItem.lokasi}
                </strong>
              </div>
            </div>
          </div>

          {/* Catatan Klien (jika ada) */}
          {jadwalItem.catatan && (
            <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-800 text-xs">
              <span className="text-[11px] text-zinc-400 block   font-medium mb-0.5">
                Catatan Pengajuan dari Klien:
              </span>
              <p className="italic text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-800/80 p-2 rounded-md border border-zinc-200/60 dark:border-zinc-700/60">
                "{jadwalItem.catatan}"
              </p>
            </div>
          )}
        </div>

        {/* Input Form Berdasarkan Mode */}
        {mode === 'acc' ? (
          <div className="space-y-3">
            <div>
              <label className="label text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                Catatan / Arahan PK untuk Klien <span className="font-normal text-zinc-400">(Opsional)</span>
              </label>
              <textarea
                rows={2}
                className="input text-xs"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Disetujui. Harap hadir 10 menit lebih awal dan membawa kartu bimbingan."
              />
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1 block">
                Catatan ini akan dikirimkan langsung ke pemberitahuan dan agenda klien.
              </span>
            </div>

            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-900 dark:text-emerald-300 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong>Konfirmasi Efek ACC:</strong> Jadwal akan resmi berstatus <strong>Terjadwal</strong> dan otomatis muncul di Agenda Wajib Lapor Terdekat Klien. Sistem juga akan mengirimkan notifikasi persetujuan ke akun klien.
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="label text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                Alasan Penolakan / Jadwal Alternatif <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                className="input text-xs border-rose-300 dark:border-rose-800 focus:border-rose-500"
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
                placeholder="Contoh: Pada jam tersebut sedang berlangsung sidang TPP. Silakan ajukan jadwal di hari Selasa pukul 10:00 WIB."
                required
              />
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1 block">
                Klien akan menerima notifikasi alasan penolakan ini agar dapat mengajukan jadwal pengganti.
              </span>
            </div>

            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-900 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <strong>Perhatian:</strong> Permohonan jadwal ini akan ditandai <strong>Ditolak</strong> dan tidak akan masuk ke agenda aktif klien.
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
