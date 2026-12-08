import clsx from 'clsx';

const configs = {
  lancar:     { label: 'Lancar',          cls: 'badge-green' },
  perhatian:  { label: 'Perlu Perhatian', cls: 'badge-yellow' },
  pelanggaran:{ label: 'Pelanggaran',     cls: 'badge-red' },
  aktif:      { label: 'Aktif',           cls: 'badge-green' },
  selesai:    { label: 'Selesai',         cls: 'badge-gray' },
  nonaktif:   { label: 'Non-Aktif',       cls: 'badge-red' },
  // Laporan status
  draft:      { label: 'Draft',           cls: 'badge-gray' },
  diajukan:   { label: 'Diajukan',        cls: 'badge-blue' },
  disetujui:  { label: 'Disetujui',       cls: 'badge-green' },
  ditolak:    { label: 'Ditolak',         cls: 'badge-red' },
  // Jadwal status
  terjadwal:            { label: 'Terjadwal',               cls: 'badge-blue' },
  menunggu_persetujuan: { label: 'Menunggu Persetujuan PK', cls: 'badge-yellow' },
  pending:              { label: 'Menunggu Persetujuan PK', cls: 'badge-yellow' },
  disetujui_pk:         { label: 'Disetujui PK',            cls: 'badge-green' },
  mangkir:              { label: 'Mangkir',                 cls: 'badge-red' },
  tidak_hadir:          { label: 'Tidak Hadir',             cls: 'badge-red' },
  izin:                 { label: 'Izin',                    cls: 'badge-yellow' },
  // Notif type
  pelanggaran_ntf: { label: 'Pelanggaran', cls: 'badge-red' },
  jadwal_ntf:      { label: 'Jadwal',      cls: 'badge-blue' },
  laporan_ntf:     { label: 'Laporan',     cls: 'badge-yellow' },
  // Tahapan Bapas
  tahap_awal:      { label: 'Tahap Awal',     cls: 'badge-blue' },
  tahap_lanjutan:  { label: 'Tahap Lanjutan', cls: 'badge-yellow' },
  tahap_akhir:     { label: 'Tahap Akhir',    cls: 'badge-blue' },
  tahap_selesai:   { label: 'Bebas Murni',    cls: 'badge-green' },
  // Surat Peringatan Bapas
  'SP-1':          { label: 'Surat Peringatan I',   cls: 'badge-yellow' },
  'SP-2':          { label: 'Surat Peringatan II',  cls: 'badge-red' },
  'SP-3':          { label: 'Surat Peringatan III (TPP)', cls: 'badge-red' },
};

export default function StatusBadge({ status, label: labelOverride, className }) {
  const cfg = configs[status] || { label: status, cls: 'badge-gray' };
  return (
    <span className={clsx(cfg.cls, className)}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70 inline-block" />
      {labelOverride || cfg.label}
    </span>
  );
}
