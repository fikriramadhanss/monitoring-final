import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

/**
 * Service Helper untuk Export Laporan Resmi (PDF & Excel) dengan Logo Bapas
 */

// Format tanggal Indonesia
const formatTanggalIndo = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
};

// Helper: Convert logo image to base64 and preserve natural aspect ratio
async function loadLogoInfo() {
  try {
    const response = await fetch('/asset/logo-bapas-1x1.png');
    if (!response.ok) return null;
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result;
        const img = new Image();
        img.onload = () => {
          const natW = img.naturalWidth || 512;
          const natH = img.naturalHeight || 512;
          const ratio = natW / natH;
          const renderHeight = 21.5;
          const renderWidth = renderHeight * ratio;
          resolve({ dataUrl, renderWidth, renderHeight, format: 'PNG' });
        };
        img.onerror = () => {
          resolve({ dataUrl, renderWidth: 21.5, renderHeight: 21.5, format: 'PNG' });
        };
        img.src = dataUrl;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    return null;
  }
}

/**
 * Generate PDF Resmi Institusi Kemenkumham / Bapas dengan Logo Proporsional
 */
export async function exportToPDF({
  title = 'LAPORAN BIMBINGAN KLIEN PEMASYARAKATAN',
  subtitle = 'Balai Pemasyarakatan Kelas I Jakarta Timur/Utara',
  headers = [],
  data = [],
  filename = 'Laporan_Bapas.pdf',
  orientation = 'landscape',
  user = null,
}) {
  if (!data || data.length === 0) {
    throw new Error('Tidak ada data yang dapat diexport. Coba sesuaikan filter Anda.');
  }

  const doc = new jsPDF({
    orientation: orientation,
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const logoInfo = await loadLogoInfo();

  // Helper untuk Menggambar Kop Surat + Logo di Setiap Halaman
  const drawKopSurat = (pdfDoc) => {
    // 1. Gambar Logo Instansi dengan Aspect Ratio Alami (Anti-Stretch)
    if (logoInfo) {
      try {
        pdfDoc.addImage(
          logoInfo.dataUrl,
          logoInfo.format || 'PNG',
          14,
          8.5,
          logoInfo.renderWidth,
          logoInfo.renderHeight
        );
      } catch (e) {
        console.warn('Gagal merender logo di PDF:', e);
      }
    }

    const headerCenter = (pageWidth + (logoInfo?.renderWidth || 16)) / 2;

    // 2. Teks Kop Surat Instansi
    pdfDoc.setFont('helvetica', 'bold');
    pdfDoc.setFontSize(9.5);
    pdfDoc.setTextColor(13, 33, 55); // Navy
    pdfDoc.text('KEMENTERIAN HUKUM DAN HAK ASASI MANUSIA REPUBLIK INDONESIA', headerCenter, 13, { align: 'center' });
    pdfDoc.setFontSize(10.5);
    pdfDoc.text('DIREKTORAT JENDERAL PEMASYARAKATAN', headerCenter, 18, { align: 'center' });
    pdfDoc.setFontSize(11.5);
    pdfDoc.text('BALAI PEMASYARAKATAN KELAS I JAKARTA TIMUR/UTARA', headerCenter, 23.5, { align: 'center' });

    pdfDoc.setFont('helvetica', 'normal');
    pdfDoc.setFontSize(7.5);
    pdfDoc.setTextColor(100, 100, 100);
    pdfDoc.text('Jl. Cipinang Muara Raya No. 42, Jatinegara, Jakarta Timur | Telp: (021) 8192345 | Email: bapas.jaktimut@kemenkumham.go.id', headerCenter, 28, { align: 'center' });

    // Garis Pembatas Kop Surat (Double Line)
    pdfDoc.setDrawColor(13, 33, 55);
    pdfDoc.setLineWidth(0.8);
    pdfDoc.line(14, 31.5, pageWidth - 14, 31.5);
    pdfDoc.setLineWidth(0.2);
    pdfDoc.line(14, 32.7, pageWidth - 14, 32.7);
  };

  // Draw Kop on Page 1
  drawKopSurat(doc);

  // 2. JUDUL LAPORAN & METADATA
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 26, 36);
  doc.text(title.toUpperCase(), pageWidth / 2, 40, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 100, 100);
  doc.text(`Dicetak pada: ${formatTanggalIndo(new Date())} | Oleh: ${user?.nama || 'Administrator System'}`, 14, 46);
  if (subtitle) {
    doc.text(`Keterangan: ${subtitle}`, 14, 51);
  }

  // 3. TABEL DATA MENGGUNAKAN AUTOTABLE
  const startY = subtitle ? 55 : 50;

  autoTable(doc, {
    startY: startY,
    head: [headers],
    body: data,
    theme: 'grid',
    headStyles: {
      fillColor: [13, 33, 55], // Navy
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      halign: 'center',
      valign: 'middle',
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 30, 30],
      valign: 'middle',
    },
    alternateRowStyles: {
      fillColor: [248, 249, 251], // Subtle bone/bg
    },
    tableLineColor: [228, 231, 236],
    tableLineWidth: 0.1,
    margin: { left: 14, right: 14, top: 36, bottom: 18 },
    didDrawPage: (dataArg) => {
      // Draw Kop Surat header on multi-page documents (page 2+)
      if (dataArg.pageNumber > 1) {
        drawKopSurat(doc);
      }

      // 4. FOOTER RESMI DENGAN NOMOR HALAMAN
      const pageCount = doc.internal.getNumberOfPages();
      const currentPage = dataArg.pageNumber;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(120, 120, 120);

      // Footer kanan: Nomor Halaman
      doc.text(`Halaman ${currentPage} dari ${pageCount}`, pageWidth - 14, pageHeight - 8, { align: 'right' });
    },
  });

  // Save PDF
  doc.save(filename);
}

/**
 * Generate Excel (.xlsx) Resmi Institusi
 */
export async function exportToExcel({
  title = 'Laporan SIMBA',
  headers = [],
  data = [],
  filename = 'Laporan_Bapas.xlsx',
}) {
  if (!data || data.length === 0) {
    throw new Error('Tidak ada data yang dapat diexport. Coba sesuaikan filter Anda.');
  }

  // Build Sheet Structure
  const sheetData = [
    ['BALAI PEMASYARAKATAN KELAS I JAKARTA TIMUR/UTARA'],
    ['KEMENTERIAN HUKUM DAN HAK ASASI MANUSIA REPUBLIK INDONESIA'],
    [title.toUpperCase()],
    [`Tanggal Cetak: ${new Date().toLocaleDateString('id-ID')}`],
    [], // Blank line
    headers,
    ...data,
  ];

  const ws = XLSX.utils.aoa_to_sheet(sheetData);

  // Auto column width calculation
  const colWidths = headers.map((h, colIndex) => {
    let maxLen = h.length;
    data.forEach(row => {
      const cellVal = String(row[colIndex] || '');
      if (cellVal.length > maxLen) maxLen = cellVal.length;
    });
    return { wch: Math.min(45, Math.max(12, maxLen + 3)) };
  });

  ws['!cols'] = colWidths;

  // Create workbook and append sheet
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Laporan');

  // Trigger download
  XLSX.writeFile(wb, filename);
}

/**
 * Generate PDF Berita Acara Laporan Sesi Tunggal
 */
export async function exportSingleReportPDF({ report, user = null }) {
  if (!report) throw new Error('Data laporan tidak ditemukan.');

  const headers = ['Parameter / Komponen Laporan', 'Uraian Hasil Pembimbingan'];
  const data = [
    ['Nomor Registrasi Laporan', report.id || '—'],
    ['Nama Klien Pemasyarakatan', report.klienNama || '—'],
    ['Nomor Register Klien', report.klienId || '—'],
    ['Jenis Bimbingan', report.jenisBimbingan || '—'],
    ['Sesi Bimbingan Ke', `Periode Ke-${report.periodeKe || 1}`],
    ['Tanggal Pelaksanaan Sesi', formatTanggalIndo(report.tanggalSesi)],
    ['Tanggal Pengajuan Laporan', formatTanggalIndo(report.tanggalDiajukan || report.tanggalDibuat)],
    ['Pembimbing Kemasyarakatan (PK)', report.pkNama || '—'],
    ['Status Pengesahan Laporan', (report.status || 'DRAFT').toUpperCase()],
    ['Perkembangan Klien', report.perkembangan || '—'],
    ['Kendala / Masalah yang Dihadapi', report.kendala || '—'],
    ['Rekomendasi Tindak Lanjut PK', report.rekomendasi || '—'],
    ['Catatan / Arahan Kepala Bapas', report.catatanKepala || (report.status === 'disetujui' ? 'Telah diverifikasi dan disetujui Kepala Bapas.' : 'Menunggu telaah Kepala Bapas.')],
  ];

  return exportToPDF({
    title: 'BERITA ACARA LAPORAN BIMBINGAN KLIEN',
    subtitle: `Klien: ${report.klienNama} (${report.klienId}) · Periode Ke-${report.periodeKe}`,
    headers,
    data,
    filename: `Laporan_Bapas_${report.id}_${(report.klienNama || 'Klien').replace(/\s+/g, '_')}.pdf`,
    orientation: 'portrait',
    user,
  });
}

/**
 * Generate PDF Surat Peringatan (SP 1, SP 2, SP 3) Resmi Bapas
 */
export async function exportSuratPeringatanPDF({ klien, sp, pk = null, kepala = null }) {
  if (!klien || !sp) throw new Error('Data klien atau surat peringatan tidak lengkap.');

  const headers = ['Butir Penetapan Peringatan', 'Uraian Keterangan Resmi Bapas'];
  const data = [
    ['Nomor Surat Peringatan', sp.nomorSurat || '—'],
    ['Tingkat Peringatan Kedisiplinan', `${sp.jenis === 'SP-1' ? 'SURAT PERINGATAN PERTAMA (SP I)' : sp.jenis === 'SP-2' ? 'SURAT PERINGATAN KEDUA (SP II)' : 'SURAT PERINGATAN KETIGA (SP III)'}`],
    ['Nama Klien Pemasyarakatan', klien.nama || '—'],
    ['Nomor Register Klien Bapas', klien.id || '—'],
    ['Nomor Induk Kependudukan (NIK)', klien.nik || '—'],
    ['Asal Lapas / Rutan / Lembaga', klien.asalLapas || 'Lapas Asal Bapas'],
    ['Dasar Surat Keputusan Integrasi', `${klien.nomorSK || 'SK Menkumham'} (${klien.jenisBimbingan})`],
    ['Tanggal Penetapan Pelanggaran', formatTanggalIndo(sp.tanggal)],
    ['Fakta & Alasan Penerbitan Peringatan', sp.alasan || 'Tidak hadir pada jadwal wajib lapor tanpa alasan yang sah.'],
    ['Nama & Kontak Penjamin', `${klien.penjaminNama || '—'} (${klien.penjaminHubungan || 'Penjamin'}) · Telp: ${klien.penjaminTelepon || '—'}`],
    ['Instruksi Wajib Tindak Lanjut', 'Klien DIWAJIBKAN segera menghadap Pembimbing Kemasyarakatan di Balai Pemasyarakatan Kelas I Jakarta Timur/Utara dalam waktu selambat-lambatnya 3 (tiga) hari kerja sejak surat ini diterbitkan.'],
    ['Konsekuensi Yudisial / Sanksi', sp.jenis === 'SP-3'
      ? 'PERINGATAN TERAKHIR: Berkas pelanggaran akan langsung dibawa ke Sidang Tim Pengamat Pemasyarakatan (TPP) untuk USULAN PENCABUTAN SK PEMBEBASAN BERSYARAT ke Kanwil/Ditjenpas dan eksekusi penarikan kembali ke Lapas oleh Kejaksaan Negeri.'
      : 'Apabila peringatan ini tidak diindahkan, Bapas akan meningkatkan ke Surat Peringatan berikutnya dan melakukan Kunjungan Rumah (Home Visit) paksa bersama aparat penegak hukum.'],
    ['Pembimbing Kemasyarakatan (PK)', pk?.nama || klien.pkPenanggungJawab || 'PK Bapas'],
    ['Pengesahan Pejabat', kepala?.nama || 'Dr. H. Soetarno, S.H., M.H. (Kepala Bapas)'],
  ];

  return exportToPDF({
    title: `SURAT TEGURAN DISIPLIN — ${sp.jenis}`,
    subtitle: `Nomor: ${sp.nomorSurat} · Balai Pemasyarakatan Kelas I Jakarta Timur/Utara`,
    headers,
    data,
    filename: `Surat_Peringatan_${sp.jenis}_${klien.id}_${(klien.nama || 'Klien').replace(/\s+/g, '_')}.pdf`,
    orientation: 'portrait',
    user: pk || kepala,
  });
}

/**
 * Generate PDF Surat Keterangan Selesai Bimbingan (SKSB) Bebas Murni Resmi Bapas
 */
export async function exportSKSBPDF({ klien, pk = null, kepala = null }) {
  if (!klien) throw new Error('Data klien tidak ditemukan.');

  const headers = ['Klausul Penetapan Kelulusan', 'Keterangan Pemulihan Hak Sipil'];
  const data = [
    ['Nomor Surat Keterangan (SKSB)', klien.sksb?.nomorSurat || `W10.PAS.PAS.5-PK.01.04-${Math.floor(100 + Math.random() * 900)}`],
    ['Dasar Hukum Pengakhiran', 'UU No. 22 Tahun 2022 tentang Pemasyarakatan & Permenkumham RI No. 7 Tahun 2022'],
    ['Nama Lengkap Klien', klien.nama || '—'],
    ['Nomor Register Bapas', klien.id || '—'],
    ['Nomor Induk Kependudukan (NIK)', klien.nik || '—'],
    ['Tempat / Tanggal Lahir', `${klien.tempatLahir || '—'}, ${formatTanggalIndo(klien.tanggalLahir)}`],
    ['Perkara / Pasal Tindak Pidana', `${klien.jenisKasus} (${klien.pasalDasar || '—'})`],
    ['Asal Lapas / Rutan Pelimpahan', klien.asalLapas || 'Lapas Kelas I Cipinang'],
    ['Rujukan Surat Keputusan Integrasi', `${klien.nomorSK || 'SK Menkumham'} (${klien.jenisBimbingan})`],
    ['Periode Masa Pembimbingan', `${formatTanggalIndo(klien.tanggalMulai)} s.d. ${formatTanggalIndo(klien.tanggalSelesai)}`],
    ['Total Sesi Bimbingan Terlaksana', `${klien.totalSesiBimbingan || 24} Sesi Wajib Lapor & Pembinaan`],
    ['Predikat Kepatuhan & Perilaku', 'TERTIB, TERTANGGUNG JAWAB & BERKELAKUAN BAIK (LANCAR)'],
    ['Pernyataan Status Yudisial', 'Yang bersangkutan dinyatakan TELAH SELESAI menjalani seluruh masa pembimbingan dan pengawasan integrasi di Balai Pemasyarakatan dengan hasil BAIK.'],
    ['Pemulihan Status Hukum', 'DIPULIHKAN PENUH HAK DAN KEWAJIBANNYA SEBAGAI WARGA NEGARA BEBAS MURNI.'],
    ['Pejabat Yang Mengesahkan', kepala?.nama || 'Dr. H. Soetarno, S.H., M.H. (Kepala Balai Pemasyarakatan)'],
  ];

  return exportToPDF({
    title: 'SURAT KETERANGAN SELESAI BIMBINGAN (SKSB)',
    subtitle: `Nomor: ${klien.sksb?.nomorSurat || 'W10.PAS.PAS.5-PK.01.04-188'} · Balai Pemasyarakatan Kelas I Jakarta Timur/Utara`,
    headers,
    data,
    filename: `SKSB_Bebas_Murni_${klien.id}_${(klien.nama || 'Klien').replace(/\s+/g, '_')}.pdf`,
    orientation: 'portrait',
    user: kepala || pk,
  });
}

