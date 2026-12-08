import { useState } from 'react';
import Modal from '../ui/Modal';
import {
  HelpCircle, CheckCircle2, Calendar, FileText, ShieldCheck, Download,
  UserCheck, AlertCircle, Phone, Clock, ChevronRight, BookOpen, Layers,
  Scale, AlertOctagon, Award
} from 'lucide-react';
import clsx from 'clsx';

export default function PanduanModal({ open, onClose, defaultTab = 'alur' }) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [selectedRole, setSelectedRole] = useState('pk');

  const steps = [
    {
      num: '1',
      title: 'Pelimpahan & Registrasi Klien (Penerimaan)',
      desc: 'Pelimpahan resmi warga binaan dari Lapas/Rutan/Kejaksaan. Petugas Bapas memverifikasi SK Integrasi (PB/CB/CMB/Asimilasi), putusan pengadilan, identitas penjamin keluarga, serta penerbitan SPT Penunjukan Pembimbing Kemasyarakatan (PK).',
      icon: UserCheck,
      color: 'bg-blue-50 text-status-blue border-blue-200',
      action: 'Buka Menu Klien → Klik "+ Registrasi Klien Baru"',
    },
    {
      num: '2',
      title: 'Tahap Awal Bapas (0% - 33% Masa Pidana)',
      desc: 'PK melaksanakan asesmen risiko residivisme & kebutuhan kriminogenik (Instrumen RRI/RNA). Klien menandatangani Pakta Integritas Kepatuhan dan menjalani wajib lapor intensif (1 hingga 2 minggu sekali).',
      icon: Calendar,
      color: 'bg-amber-50 text-amber-700 border-amber-200',
      action: 'Menu Jadwal → Susun Wajib Lapor Intensif & Asesmen',
    },
    {
      num: '3',
      title: 'Tahap Lanjutan & Pokmas Lipas (33% - 66%)',
      desc: 'Fokus pada 2 pilar utama: Bimbingan Kepribadian (kesadaran hukum, konseling, mental spiritual) dan Bimbingan Kemandirian (pelatihan wirausaha/keterampilan kerja bermitra dengan Pokmas Lipas), serta Kunjungan Rumah (Home Visit).',
      icon: FileText,
      color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      action: 'Menu Laporan → Berita Acara Bimbingan Kepribadian & Kemandirian',
    },
    {
      num: '4',
      title: 'Tahap Akhir & Evaluasi Sidang TPP (66% - 100%)',
      desc: 'Pemantapan integrasi sosial di tengah masyarakat. Tim Pengamat Pemasyarakatan (TPP) Bapas menggelar sidang evaluasi kepatuhan dan menyusun rekomendasi pengakhiran masa pembimbingan.',
      icon: ShieldCheck,
      color: 'bg-purple-50 text-purple-700 border-purple-200',
      action: 'Kepala Bapas & PK meninjau evaluasi akhir di Dashboard',
    },
    {
      num: '5',
      title: 'Pengakhiran & Penerbitan SKSB Bebas Murni (100%)',
      desc: 'Setelah masa pidana integrasi tuntas dengan predikat baik, Kepala Bapas menerbitkan Surat Keterangan Selesai Bimbingan (SKSB) resmi ber-barcode Kemenkumham RI. Hak sipil klien dipulihkan penuh sebagai warga merdeka.',
      icon: Award,
      color: 'bg-emerald-50 text-status-green border-emerald-200',
      action: 'Detail Klien / Dashboard → Unduh SKSB Bebas Murni (PDF)',
    },
  ];

  const disciplinarySteps = [
    {
      level: 'SP-1',
      title: 'Surat Peringatan Pertama (SP I)',
      syarat: 'Mangkir atau tidak hadir wajib lapor sebanyak 1 (satu) kali tanpa izin/keterangan yang sah.',
      tindakan: 'PK menerbitkan SP-1 resmi. Klien DIWAJIBKAN segera menghadap PK dalam waktu selambat-lambatnya 3 (tiga) hari kerja sejak surat diterbitkan untuk pemeriksaan kepatuhan.',
      color: 'border-amber-400 bg-amber-50/40 text-amber-900',
    },
    {
      level: 'SP-2',
      title: 'Surat Peringatan Kedua (SP II) + Home Visit Paksa',
      syarat: 'Tidak mengindahkan SP-1 atau kembali mangkir wajib lapor sebanyak 2 (dua) kali.',
      tindakan: 'PK menerbitkan SP-2 resmi, memanggil penjamin keluarga, dan melaksanakan Kunjungan Rumah (Home Visit) paksa berkoordinasi dengan RT/RW dan kepolisian setempat.',
      color: 'border-orange-500 bg-orange-50/40 text-orange-900',
    },
    {
      level: 'SP-3',
      title: 'Surat Peringatan Ketiga (SP III) & Sidang TPP Pencabutan',
      syarat: 'Tetap mangkir setelah SP-2, melanggar syarat khusus, atau mengulangi tindak pidana baru.',
      tindakan: 'Penerbitan SP-3 sebagai peringatan terakhir. Berkas langsung diajukan ke Sidang Tim Pengamat Pemasyarakatan (TPP) Bapas untuk USULAN PENCABUTAN SK PEMBEBASAN BERSYARAT ke Ditjenpas, dan penarikan kembali ke Lapas oleh Kejaksaan Negeri.',
      color: 'border-rose-600 bg-rose-50/50 text-rose-950',
    },
  ];

  const roleGuides = {
    pk: {
      title: 'Pembimbing Kemasyarakatan (PK)',
      points: [
        'Menerima pelimpahan dan SPT penunjukan pengampu klien dari Lapas/Rutan.',
        'Menyusun program bimbingan 4 tahap (Awal, Lanjutan, Akhir, Pengakhiran) sesuai UU No. 22/2022.',
        'Menyelenggarakan Bimbingan Kepribadian dan Bimbingan Kemandirian bermitra dengan Pokmas Lipas.',
        'Menerima dan memberikan persetujuan (ACC) permohonan jadwal bimbingan klien.',
        'Menegakkan disiplin: menerbitkan SP-1, SP-2, SP-3 serta home visit jika klien mangkir.',
        'Menyiapkan berkas pengakhiran dan penerbitan Surat Keterangan Selesai Bimbingan (SKSB).',
      ],
    },
    kepala: {
      title: 'Kepala Bapas (Pejabat Berwenang)',
      points: [
        'Memantau kepatuhan makro, sebaran 4 tahap bapas, dan atensi kedisiplinan (SP).',
        'Memeriksa, menelaah, dan mengesahkan Berita Acara Bimbingan yang diajukan oleh PK.',
        'Memimpin Sidang Tim Pengamat Pemasyarakatan (TPP) evaluasi berkala dan usulan pencabutan PB bagi klien berstatus SP-3.',
        'Menandatangani dan mengesahkan Surat Keterangan Selesai Bimbingan (SKSB Bebas Murni).',
      ],
    },
    admin: {
      title: 'Administrator SIMBA',
      points: [
        'Mengelola hak akses pengguna sistem (akun Pejabat, PK, dan Klien).',
        'Memelihara Buku Register Induk Klien Bapas dan sinkronisasi basis data MySQL.',
        'Melakukan rekapitulasi data dan ekspor laporan berkala ke format PDF / Excel.',
      ],
    },
    klien: {
      title: 'Klien Pemasyarakatan',
      points: [
        'Mematuhi Pakta Integritas Kepatuhan dan ketentuan wajib lapor Bapas.',
        'Melihat agenda bimbingan terbit atau mengajukan jadwal baru untuk di-ACC oleh PK pengampu.',
        'Wajib hadir dengan pakaian sopan, kemeja berkerah, bersepatu, serta membawa KTP & SK Pembebasan.',
        'Mengikuti kegiatan Bimbingan Kepribadian dan Bimbingan Kemandirian (Pokmas Lipas).',
        'Menghindari pelanggaran kedisiplinan agar terhindar dari SP 1/2/3 dan pencabutan integrasi.',
        'Mengunduh Surat Keterangan Selesai Bimbingan (SKSB Bebas Murni) resmi saat masa bimbingan tuntas 100%.',
      ],
    },
  };

  const faqs = [
    {
      q: 'Bagaimana pembagian tahapan bimbingan di Balai Pemasyarakatan?',
      a: 'Berdasarkan UU No. 22 Tahun 2022 tentang Pemasyarakatan, bimbingan dibagi menjadi: Tahap Awal (0-33% masa pidana untuk orientasi & asesmen), Tahap Lanjutan (33-66% untuk kemandirian Pokmas Lipas & kepribadian), Tahap Akhir (66-100% untuk pemantapan integrasi), dan Selesai (100% penerbitan SKSB Bebas Murni).',
    },
    {
      q: 'Apa yang terjadi jika klien tidak hadir (mangkir) wajib lapor?',
      a: 'Ketidakhadiran tanpa izin memicu peringatan bertingkat: SP-1 (panggilan 3 hari), SP-2 (kunjungan rumah paksa & pemanggilan penjamin), dan SP-3 (Sidang TPP untuk rekomendasi Pencabutan SK Pembebasan Bersyarat kembali ke Lapas).',
    },
    {
      q: 'Apa itu Surat Keterangan Selesai Bimbingan (SKSB)?',
      a: 'SKSB adalah dokumen resmi yang diterbitkan oleh Kepala Bapas setelah klien menuntaskan seluruh masa bimbingan tanpa catatan pelanggaran. Dokumen ini menjadi bukti autentik pemulihan penuh hak sipil klien sebagai warga negara bebas murni.',
    },
    {
      q: 'Bagaimana cara mengajukan dan menyetujui (ACC) jadwal bimbingan?',
      a: 'Klien dapat mengajukan permohonan tanggal dan jam sesi melalui Dashboard Klien. Pengajuan tersebut akan masuk ke antrean ACC pada Dashboard PK pengampu untuk ditelaah dan disetujui. Setelah di-ACC, jadwal resmi terbit dan aktif.',
    },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pusat Panduan & Alur Kerja SIMBA"
      size="xl"
      footer={
        <button className="btn-navy btn px-5" onClick={onClose}>
          Mengerti, Tutup Panduan
        </button>
      }
    >
      <div className="space-y-5">
        {/* Banner Penjelasan Singkat */}
        <div className="bg-navy-900 text-white rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-400/30 flex items-center justify-center flex-shrink-0 text-amber-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white font-display">
                Sistem Informasi Monitoring Bimbingan Pemasyarakatan (SIMBA)
              </h3>
              <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                Panduan resmi penggunaan aplikasi bagi seluruh pegawai Bapas Kelas I Jakarta Timur-Utara dan Klien Pemasyarakatan. Ikuti tahapan alur kerja di bawah ini agar proses pengawasan berjalan tertib, transparan, dan akuntabel sesuai UU No. 22 Tahun 2022.
              </p>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-surface-border gap-2 sm:gap-4 overflow-x-auto pb-0.5">
          <button
            onClick={() => setActiveTab('alur')}
            className={clsx(
              'flex items-center gap-2 pb-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap',
              activeTab === 'alur'
                ? 'border-navy-800 text-navy-800'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            <Layers className="w-4 h-4" />
            Siklus 5 Tahap Bapas
          </button>
          <button
            onClick={() => setActiveTab('disiplin')}
            className={clsx(
              'flex items-center gap-2 pb-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap',
              activeTab === 'disiplin'
                ? 'border-navy-800 text-navy-800 font-semibold'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            <AlertOctagon className="w-4 h-4 text-rose-600" />
            Penegakan Disiplin (SP 1-3)
          </button>
          <button
            onClick={() => setActiveTab('peran')}
            className={clsx(
              'flex items-center gap-2 pb-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap',
              activeTab === 'peran'
                ? 'border-navy-800 text-navy-800'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            <UserCheck className="w-4 h-4" />
            Panduan Per Peran
          </button>
          <button
            onClick={() => setActiveTab('faq')}
            className={clsx(
              'flex items-center gap-2 pb-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap',
              activeTab === 'faq'
                ? 'border-navy-800 text-navy-800'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            <HelpCircle className="w-4 h-4" />
            Tanya Jawab (FAQ)
          </button>
          <button
            onClick={() => setActiveTab('kontak')}
            className={clsx(
              'flex items-center gap-2 pb-3 px-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap',
              activeTab === 'kontak'
                ? 'border-navy-800 text-navy-800'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            <Phone className="w-4 h-4" />
            Bantuan & Kontak Bapas
          </button>
        </div>

        {/* Tab Content: Alur Kerja */}
        {activeTab === 'alur' && (
          <div className="space-y-4">
            <p className="text-xs text-gray-500">
              Siklus lengkap tata kelola bimbingan kemasyarakatan dari registrasi awal hingga penerbitan dokumen resmi sesuai UU No. 22/2022:
            </p>
            <div className="grid grid-cols-1 gap-3">
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.num}
                    className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 sm:p-4 rounded-lg border border-surface-border bg-white hover:border-navy-300 transition-colors"
                  >
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <div className="w-7 h-7 rounded-full bg-navy-800 text-white flex items-center justify-center font-semibold text-xs">
                        {step.num}
                      </div>
                      <div className={clsx('w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0', step.color)}>
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-navy-900 leading-snug">{step.title}</h4>
                      <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">{step.desc}</p>
                      <div className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-navy-700 bg-gray-100 px-2 py-0.5 rounded">
                        <ChevronRight className="w-3 h-3 text-amber-500" />
                        <span>{step.action}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab Content: Penegakan Disiplin (SP) */}
        {activeTab === 'disiplin' && (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 text-xs text-rose-900 dark:text-rose-200">
              <div className="flex items-center gap-2 font-semibold mb-1">
                <Scale className="w-4 h-4 text-rose-600" />
                <span>SOP Penegakan Disiplin & Konsekuensi Yudisial (UU No. 22/2022)</span>
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Klien Pemasyarakatan yang menjalani Pembebasan Bersyarat (PB), Cuti Bersyarat (CB), atau Asimilasi wajib menaati syarat umum dan khusus. Ketidakhadiran tanpa keterangan sah akan diproses melalui 3 tingkat Surat Peringatan (SP) hingga usulan pencabutan status integrasi.
              </p>
            </div>

            <div className="space-y-3">
              {disciplinarySteps.map((dsp) => (
                <div
                  key={dsp.level}
                  className={clsx('p-4 rounded-xl border-l-4 border shadow-xs bg-white dark:bg-zinc-800', dsp.color)}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-semibold   px-2 py-0.5 rounded bg-zinc-900 text-white dark:bg-white dark:text-zinc-900">
                      {dsp.level}
                    </span>
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-white">{dsp.title}</h4>
                  </div>
                  <div className="text-xs space-y-1.5 mt-2">
                    <p className="text-zinc-700 dark:text-zinc-200">
                      <strong>Kriteria Pelanggaran:</strong> {dsp.syarat}
                    </p>
                    <p className="text-zinc-700 dark:text-zinc-200">
                      <strong>Tindakan Resmi Bapas:</strong> {dsp.tindakan}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 text-[11px] text-zinc-500 flex items-center gap-2">
              <Download className="w-4 h-4 text-zinc-400 flex-shrink-0" />
              <span>
                Setiap Surat Peringatan (SP) yang diterbitkan oleh Pembimbing Kemasyarakatan dapat diunduh langsung dalam format <strong>PDF resmi berkop Kementerian Hukum dan HAM RI</strong> melalui halaman Detail Klien.
              </span>
            </div>
          </div>
        )}

        {/* Tab Content: Peran */}
        {activeTab === 'peran' && (
          <div className="space-y-4">
            <div className="flex gap-2 flex-wrap">
              {[
                { id: 'pk', label: 'Pembimbing Kemasyarakatan (PK)' },
                { id: 'kepala', label: 'Kepala Bapas' },
                { id: 'admin', label: 'Administrator' },
                { id: 'klien', label: 'Klien Pemasyarakatan' },
              ].map((role) => (
                <button
                  key={role.id}
                  onClick={() => setSelectedRole(role.id)}
                  className={clsx(
                    'px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                    selectedRole === role.id
                      ? 'bg-navy-800 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  )}
                >
                  {role.label}
                </button>
              ))}
            </div>

            <div className="p-4 sm:p-5 rounded-xl border border-navy-200 bg-navy-50/40">
              <h4 className="font-display font-semibold text-sm sm:text-base text-navy-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-status-green" />
                Tugas & Tanggung Jawab: {roleGuides[selectedRole].title}
              </h4>
              <ul className="mt-3 space-y-3">
                {roleGuides[selectedRole].points.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-xs sm:text-sm text-gray-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-navy-600 mt-2 flex-shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Tab Content: FAQ */}
        {activeTab === 'faq' && (
          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div key={idx} className="p-4 rounded-lg border border-surface-border bg-white space-y-1.5">
                <div className="flex items-start gap-2">
                  <HelpCircle className="w-4 h-4 text-status-blue flex-shrink-0 mt-0.5" />
                  <h4 className="text-xs sm:text-sm font-semibold text-navy-900">{faq.q}</h4>
                </div>
                <p className="text-xs text-gray-600 pl-6 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        )}

        {/* Tab Content: Kontak */}
        {activeTab === 'kontak' && (
          <div className="p-4 sm:p-5 rounded-xl border border-surface-border bg-white space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-50 border border-green-200 flex items-center justify-center text-status-green">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-sm text-navy-900">Layanan Helpdesk & Pengaduan Bapas</h4>
                <p className="text-xs text-gray-500">Balai Pemasyarakatan Kelas I Jakarta Timur-Utara</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-[11px] font-semibold text-gray-500  ">Alamat Kantor</p>
                <p className="text-xs text-gray-800 font-medium mt-1">
                  Jl. Pahlawan Revolusi No. 1, Pondok Bambu, Duren Sawit, Jakarta Timur
                </p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-[11px] font-semibold text-gray-500  ">Jam Pelayanan Tatap Muka</p>
                <p className="text-xs text-gray-800 font-medium mt-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-gray-400" />
                  Senin – Jumat: 08.00 – 16.00 WIB
                </p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-[11px] font-semibold text-gray-500  ">WhatsApp Pelayanan Klien</p>
                <p className="text-xs text-status-green font-semibold mt-1">
                  +62 812-3456-7890 (Layanan Cepat Bapas)
                </p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-[11px] font-semibold text-gray-500  ">Email Resmi</p>
                <p className="text-xs text-navy-700 font-medium mt-1">
                  bapas.jaktimut@kemenkumham.go.id
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
