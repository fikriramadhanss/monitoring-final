import { useState } from 'react';
import Modal from './Modal';
import { exportToPDF, exportToExcel } from '../../utils/exportService';
import { FileText, FileSpreadsheet, Download, AlertCircle, CheckCircle } from 'lucide-react';
import clsx from 'clsx';

export default function ExportModal({
  open,
  onClose,
  title = 'Export Laporan',
  reportTitle = 'Laporan Bimbingan Klien Pemasyarakatan',
  headers = [],
  data = [],
  filenamePrefix = 'Laporan_Bapas',
  user = null,
}) {
  const [format, setFormat] = useState('pdf'); // 'pdf' | 'excel'
  const [orientation, setOrientation] = useState('landscape'); // 'landscape' | 'portrait'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleExport = async () => {
    setError('');
    setSuccess(false);

    if (!data || data.length === 0) {
      setError('Data laporan kosong atau filter tidak menghasilkan data. Export dibatalkan.');
      return;
    }

    setLoading(true);

    try {
      // Simulate non-blocking async generator for smooth UI feedback
      await new Promise(r => setTimeout(r, 400));

      const dateStamp = new Date().toISOString().split('T')[0];

      if (format === 'pdf') {
        await exportToPDF({
          title: reportTitle,
          subtitle: `Total Data: ${data.length} baris`,
          headers,
          data,
          filename: `${filenamePrefix}_${dateStamp}.pdf`,
          orientation,
          user,
        });
      } else {
        await exportToExcel({
          title: reportTitle,
          headers,
          data,
          filename: `${filenamePrefix}_${dateStamp}.xlsx`,
        });
      }

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1500);
    } catch (err) {
      setError(err.message || 'Gagal meng-export laporan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="md"
      footer={
        <>
          <button className="btn-secondary btn" onClick={onClose} disabled={loading}>
            Batal
          </button>
          <button
            onClick={handleExport}
            className="btn-navy btn"
            disabled={loading || data.length === 0}
            id="btn-modal-unduh-dokumen"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Menyiapkan {format === 'pdf' ? 'PDF' : 'Excel'}…
              </span>
            ) : success ? (
              <span className="flex items-center gap-1 text-green-300">
                <CheckCircle className="w-4 h-4" /> Berhasil Diunduh!
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Download className="w-4 h-4" /> {format === 'pdf' ? 'Unduh Dokumen (PDF)' : 'Unduh Dokumen (Excel)'}
              </span>
            )}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Info summary */}
        <div className="bg-zinc-50 dark:bg-[#19191b] border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 flex items-center justify-between text-xs">
          <span className="text-gray-500 dark:text-zinc-400">Jumlah Data Siap Export:</span>
          <span className="font-semibold text-zinc-900 dark:text-white bg-white dark:bg-[#19191b] px-3 py-1 rounded border border-zinc-200 dark:border-zinc-700">
            {data.length} Baris Data
          </span>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/50 text-status-red dark:text-red-300 text-xs rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Format Selection Toggle */}
        <div>
          <label className="label">Pilih Format Dokumen</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFormat('pdf')}
              className={clsx(
                'flex items-center gap-3 p-4 rounded-lg border text-left transition-colors cursor-pointer',
                format === 'pdf'
                  ? 'border-navy-800 dark:border-amber-400 bg-navy-50 dark:bg-amber-500/10 text-navy-800 dark:text-amber-400 font-semibold ring-1 ring-navy-800 dark:ring-amber-400'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#232325] text-gray-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60'
              )}
            >
              <FileText className={clsx('w-6 h-6', format === 'pdf' ? 'text-status-red' : 'text-gray-400')} />
              <div>
                <p className="text-sm">Dokumen PDF (.pdf)</p>
                <p className="text-[11px] text-gray-400 dark:text-zinc-400 font-normal">Format cetak resmi instansi</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFormat('excel')}
              className={clsx(
                'flex items-center gap-3 p-4 rounded-lg border text-left transition-colors cursor-pointer',
                format === 'excel'
                  ? 'border-navy-800 dark:border-amber-400 bg-navy-50 dark:bg-amber-500/10 text-navy-800 dark:text-amber-400 font-semibold ring-1 ring-navy-800 dark:ring-amber-400'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#232325] text-gray-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60'
              )}
            >
              <FileSpreadsheet className={clsx('w-6 h-6', format === 'excel' ? 'text-status-green' : 'text-gray-400')} />
              <div>
                <p className="text-sm">Excel Spreadsheet (.xlsx)</p>
                <p className="text-[11px] text-gray-400 dark:text-zinc-400 font-normal">Format rekapitulasi data</p>
              </div>
            </button>
          </div>
        </div>

        {/* PDF Specific Option */}
        {format === 'pdf' && (
          <div className="space-y-3">
            <div>
              <label className="label">Orientasi Halaman PDF</label>
              <select
                className="select"
                value={orientation}
                onChange={e => setOrientation(e.target.value)}
              >
                <option value="landscape">Landscape (Horizontal — Disarankan untuk Tabel Lebar)</option>
                <option value="portrait">Portrait (Vertikal)</option>
              </select>
            </div>

            <div className="p-3 bg-navy-50/70 dark:bg-zinc-800/60 border border-navy-200 dark:border-zinc-700 rounded-lg flex items-center justify-between gap-3">
              <div className="text-xs text-navy-800 dark:text-zinc-200">
                <p className="font-semibold">Siap Cetak / Unduh Dokumen PDF</p>
                <p className="text-[11px] text-gray-500 dark:text-zinc-400">Dilengkapi Kop Surat, Lambang Resmi, dan Nomor Halaman</p>
              </div>
              <button
                type="button"
                onClick={handleExport}
                disabled={loading || data.length === 0}
                className="btn-navy btn btn-sm whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" /> Unduh PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
