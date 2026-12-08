import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import { mockKlien, getTahapBimbingan, getTahapInfo } from "../data/klien";
import { mockJadwal, getStoredJadwal, saveJadwalItem, updateJadwalStatus } from "../data/jadwal";
import { mockUsers } from "../data/users";
import { klienApi, laporanApi, jadwalApi, statistikApi, penggunaApi, notifikasiApi } from "../services/api";
import { Link } from "react-router-dom";
import StatusBadge from "../components/ui/StatusBadge";
import {
  Users,
  FileText,
  CalendarCheck,
  AlertTriangle,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Plus,
  HelpCircle,
  ShieldCheck,
  Phone,
  CheckCircle,
  UserCheck,
  Shield,
  Activity,
  Server,
  Calendar,
  ChevronRight,
  ExternalLink,
  Award,
  Download,
  AlertOctagon,
  Scale,
  BookOpen,
  Layers,
} from "lucide-react";
import PanduanModal from "../components/common/PanduanModal";
import Modal from "../components/ui/Modal";
import AccJadwalModal from "../components/jadwal/AccJadwalModal";
import { addNotifikasi, getUserIdByPkId, getUserIdByKlienId } from "../data/notifikasi";
import { exportSKSBPDF, exportSuratPeringatanPDF } from "../utils/exportService";
import clsx from "clsx";
import { WhatsAppButton } from "../utils/whatsapp";



// =============================================================================
// Minimalist Stat Card Component
// =============================================================================
function StatCard({ icon: Icon, label, value, sub, link, badge }) {
  const Wrapper = link ? Link : "div";
  return (
    <Wrapper
      to={link}
      className={clsx(
        "stat-card flex flex-col justify-between p-4",
        link && "cursor-pointer hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium   text-zinc-400 dark:text-zinc-500">
          {label}
        </span>
        {Icon && <Icon className="w-4 h-4 text-zinc-400 dark:text-zinc-500 flex-shrink-0" />}
      </div>

      <div className="mt-3">
        <div className="flex items-baseline gap-2">
          <p className="text-2xl font-semibold font-display text-zinc-900 dark:text-white ">
            {value}
          </p>
          {badge && (
            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300">
              {badge}
            </span>
          )}
        </div>
        {sub && (
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5 truncate">
            {sub}
          </p>
        )}
      </div>
    </Wrapper>
  );
}

// =============================================================================
// 1. DASHBOARD: KEPALA BAPAS (Executive & Document Approval)
// =============================================================================
function DashboardKepala({ klien = mockKlien, laporan = [], jadwal = mockJadwal }) {
  const klienAktif = klien.filter((k) => k.status === "aktif");
  const pelanggaran = klienAktif.filter(
    (k) => k.kepatuhanWajibLapor === "pelanggaran" || k.kepatuhan_wajib_lapor === "pelanggaran",
  );
  const perhatian = klienAktif.filter(
    (k) => k.kepatuhanWajibLapor === "perhatian" || k.kepatuhan_wajib_lapor === "perhatian",
  );
  const lancar = klienAktif.filter(
    (k) => k.kepatuhanWajibLapor === "lancar" || k.kepatuhan_wajib_lapor === "lancar",
  );
  const laporanMenunggu = laporan.filter((l) => l.status === "diajukan");
  const laporanDisetujui = laporan.filter((l) => l.status === "disetujui").slice(0, 4);

  // Klasifikasi Tahap Bapas Resmi (UU No. 22/2022)
  const klienTahapAwal = klienAktif.filter((k) => getTahapBimbingan(k) === "tahap_awal");
  const klienTahapLanjutan = klienAktif.filter((k) => getTahapBimbingan(k) === "tahap_lanjutan");
  const klienTahapAkhir = klienAktif.filter((k) => getTahapBimbingan(k) === "tahap_akhir");
  const klienTahapSelesai = klien.filter(
    (k) => k.status === "selesai" || getTahapBimbingan(k) === "tahap_selesai",
  );
  const klienDenganSP = klien.filter((k) => k.daftarPeringatan && k.daftarPeringatan.length > 0);

  const kepatuhanPct = klienAktif.length
    ? Math.round((lancar.length / klienAktif.length) * 100)
    : 100;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={FileText}
          label="Menunggu Pengesahan"
          value={laporanMenunggu.length}
          sub="Berita Acara butuh persetujuan"
          color="amber"
          badge={laporanMenunggu.length > 0 ? "Perlu Ditelaah" : null}
          link="/laporan"
        />
        <StatCard
          icon={Users}
          label="Total Klien Aktif"
          value={klienAktif.length}
          sub="Warga binaan dalam pengawasan"
          color="navy"
          link="/klien"
        />
        <StatCard
          icon={CheckCircle2}
          label="Tingkat Kepatuhan"
          value={`${kepatuhanPct}%`}
          sub={`${lancar.length} klien tertib wajib lapor`}
          color="green"
          link="/klien"
        />
        <StatCard
          icon={AlertTriangle}
          label="Atensi Disiplin & SP"
          value={klienDenganSP.length + pelanggaran.length}
          sub={`${klienDenganSP.length} Surat Peringatan · ${pelanggaran.length} mangkir`}
          color="red"
          badge={klienDenganSP.length > 0 ? "Atensi SP" : null}
          link="/klien"
        />
      </div>

      {/* Main 2-Column Section */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Left Column: Approval Queue */}
        <div className="xl:col-span-2 space-y-5">
          {/* Antrean Pengesahan */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <h2 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">
                  Antrean Pengesahan Berita Acara
                </h2>
              </div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {laporanMenunggu.length} laporan tertunda
              </span>
            </div>

            {laporanMenunggu.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  Semua Laporan Telah Disahkan
                </p>
                <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
                  Tidak ada antrean laporan bimbingan yang membutuhkan verifikasi saat ini.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {laporanMenunggu.map((l) => (
                  <div
                    key={l.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">
                          {l.id}
                        </span>
                        <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                          {l.klienNama}
                        </span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                          Periode {l.periodeKe}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                        PK: {l.pkNama} · {l.jenisBimbingan} · Tgl Sesi:{" "}
                        {new Date(l.tanggalSesi).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <Link
                      to={`/laporan/${l.id}`}
                      className="btn-primary btn btn-sm self-start sm:self-auto flex-shrink-0 gap-1.5"
                    >
                      <span>Telaah & Sahkan</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Atensi Peringatan Kedisiplinan (SP) Terbit */}
          {klienDenganSP.length > 0 && (
            <div className="card p-4 sm:p-5 border-l-4 border-l-rose-500 bg-rose-50/20 dark:bg-rose-950/10">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <AlertOctagon className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <h3 className="font-semibold text-zinc-900 dark:text-white text-sm">
                    Atensi Penegakan Disiplin Bapas ({klienDenganSP.length} Klien Mengantongi SP)
                  </h3>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200">
                  Perhatian Pimpinan
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3">
                Sesuai SOP Bapas dan Permenkumham No. 7/2022, klien dengan Surat Peringatan (SP) memerlukan pemantauan ketat dari PK dan Kepala Bapas guna pencegahan mangkir berulang atau persiapan Sidang TPP.
              </p>
              <div className="space-y-2">
                {klienDenganSP.map((k) => {
                  const spTerakhir = k.daftarPeringatan[k.daftarPeringatan.length - 1];
                  return (
                    <div
                      key={k.id}
                      className="p-3 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/klien/${k.id}`}
                            className="font-semibold text-zinc-900 dark:text-white hover:text-amber-600 transition-colors"
                          >
                            {k.nama}
                          </Link>
                          <span className="font-mono text-zinc-400">({k.id})</span>
                          <span className="text-[11px] text-zinc-500">PK: {k.pkPenanggungJawab}</span>
                        </div>
                        <p className="text-zinc-600 dark:text-zinc-300 mt-1">
                          Alasan: "{spTerakhir.alasan}" · Ditetapkan:{" "}
                          <strong>{new Date(spTerakhir.tanggal).toLocaleDateString("id-ID")}</strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <StatusBadge status={spTerakhir.jenis} />
                        <Link
                          to={`/klien/${k.id}`}
                          className="btn-secondary btn btn-sm text-[11px] py-1 px-2"
                        >
                          Tinjau Kasus
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Laporan Baru Saja Disahkan */}
          {laporanDisetujui.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h2 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">
                  Laporan Terakhir Disahkan
                </h2>
                <Link
                  to="/laporan"
                  className="text-xs text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 transition-colors"
                >
                  Semua Laporan →
                </Link>
              </div>
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {laporanDisetujui.map((l) => (
                  <div
                    key={l.id}
                    className="p-4 px-4 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-900 dark:text-white truncate">
                        {l.klienNama}
                      </p>
                      <p className="text-zinc-400 dark:text-zinc-500 mt-0.5">
                        PK: {l.pkNama} · {l.jenisBimbingan}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <StatusBadge status="disetujui" />
                      <Link
                        to={`/laporan/${l.id}`}
                        className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-1"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Executive Governance & Alerts */}
        <div className="space-y-5">
          {/* Distribusi 4 Tahap Bapas (UU No. 22/2022) */}
          <div className="card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">
                  Siklus 4 Tahapan Bapas
                </h3>
              </div>
              <span className="text-[11px] text-zinc-400 font-medium">UU No. 22/2022</span>
            </div>
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-blue-900 dark:text-blue-200">Tahap Awal (0% - 33%)</p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Asesmen & Kepatuhan Intensif</p>
                </div>
                <span className="text-sm font-semibold text-blue-700 dark:text-blue-300 font-mono">
                  {klienTahapAwal.length} Klien
                </span>
              </div>

              <div className="p-3 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/30 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-indigo-900 dark:text-indigo-200">Tahap Lanjutan (33% - 66%)</p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Kemandirian & Pokmas Lipas</p>
                </div>
                <span className="text-sm font-semibold text-indigo-700 dark:text-indigo-300 font-mono">
                  {klienTahapLanjutan.length} Klien
                </span>
              </div>

              <div className="p-3 rounded-lg bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-amber-900 dark:text-amber-200">Tahap Akhir (66% - 100%)</p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Pemantapan Integrasi & TPP</p>
                </div>
                <span className="text-sm font-semibold text-amber-700 dark:text-amber-300 font-mono">
                  {klienTahapAkhir.length} Klien
                </span>
              </div>

              <div className="p-3 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-emerald-900 dark:text-emerald-200">Selesai (Bebas Murni)</p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Penerbitan SKSB Selesai</p>
                </div>
                <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 font-mono">
                  {klienTahapSelesai.length} Klien
                </span>
              </div>
            </div>
          </div>

          {/* Distribusi Kepatuhan */}
          <div className="card p-4 sm:p-5">
            <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm mb-3">
              Distribusi Kepatuhan Institusional
            </h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-600 dark:text-zinc-300">Tertib & Lancar</span>
                  <span className="font-semibold text-zinc-900 dark:text-white">
                    {lancar.length} klien ({kepatuhanPct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${kepatuhanPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-600 dark:text-zinc-300">Perlu Perhatian</span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    {perhatian.length} klien
                  </span>
                </div>
                <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{
                      width: `${klienAktif.length ? (perhatian.length / klienAktif.length) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-600 dark:text-zinc-300">Pelanggaran / Mangkir</span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    {pelanggaran.length} klien
                  </span>
                </div>
                <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-rose-500 rounded-full"
                    style={{
                      width: `${klienAktif.length ? (pelanggaran.length / klienAktif.length) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Klien Atensi Khusus */}
          <div className="card">
            <div className="card-header">
              <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">
                Klien Butuh Atensi Pimpinan
              </h3>
              <Link
                to="/klien"
                className="text-xs text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                Lihat Semua →
              </Link>
            </div>
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {[...pelanggaran, ...perhatian].length === 0 ? (
                <p className="p-4 text-xs text-zinc-400 text-center">
                  Seluruh klien dalam status kepatuhan baik.
                </p>
              ) : (
                [...pelanggaran, ...perhatian].slice(0, 4).map((k) => (
                  <Link
                    key={k.id}
                    to={`/klien/${k.id}`}
                    className="p-3 px-4 flex items-center justify-between gap-3 hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition-colors text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-900 dark:text-white truncate">
                        {k.nama}
                      </p>
                      <p className="text-zinc-400 dark:text-zinc-500 mt-0.5 truncate">
                        {k.jenisBimbingan} · PK: {k.pkPenanggungJawab}
                      </p>
                    </div>
                    <StatusBadge status={k.kepatuhanWajibLapor} />
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Tautan Cepat Pimpinan */}
          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/statistik"
              className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#19191b] hover:border-amber-400 transition-colors text-center"
            >
              <TrendingUp className="w-4 h-4 text-amber-600 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                Statistik & Rekap
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">Ekspor Laporan</p>
            </Link>
            <Link
              to="/klien"
              className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#19191b] hover:border-amber-400 transition-colors text-center"
            >
              <Users className="w-4 h-4 text-blue-600 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                Register Klien
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">Buku Induk Bapas</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 2. DASHBOARD: PEMBIMBING KEMASYARAKATAN (Field Casework & Counseling)
// =============================================================================
function DashboardPK({
  user,
  klien = mockKlien,
  laporan = [],
  jadwal = mockJadwal,
  onAccJadwal,
  onTolakJadwal,
}) {
  const pkId = user?.pkId || user?.pk_id || "PK-001";
  const [selectedAccJadwal, setSelectedAccJadwal] = useState(null);
  const [accModalMode, setAccModalMode] = useState("acc");

  const klienku = klien.filter((k) => {
    const pj = k.pkPenanggungJawab || k.pk_penanggung_jawab;
    const matchesPk = pj === pkId || pj === user?.id || (pkId === 'PK-001' && (pj === 'PK-001' || pj === 'USR-002'));
    return matchesPk && (k.status === 'aktif' || !k.status);
  });
  const today = new Date().toISOString().split("T")[0];
  const jadwalHariIni = jadwal.filter(
    (j) => (j.pkId === pkId || j.pk_id === pkId) && j.tanggal === today && j.status === "terjadwal",
  );
  const jadwalPermohonan = jadwal.filter((j) => {
    const isPending = j.status === "menunggu_persetujuan" || j.status === "pending" || j.status === "" || !j.status;
    if (!isPending) return false;
    const targetPk = j.pkId || j.pk_id;
    if (!targetPk) return true;
    return (
      targetPk === pkId ||
      targetPk === user?.pkId ||
      targetPk === user?.id ||
      user?.role === "admin" ||
      user?.role === "kepala" ||
      pkId === "PK-001" ||
      user?.id === "USR-002"
    );
  });
  const jadwalMendatang = jadwal
    .filter(
      (j) => (j.pkId === pkId || j.pk_id === pkId) && j.tanggal > today && j.status === "terjadwal",
    )
    .sort((a, b) => (a.tanggal || "").localeCompare(b.tanggal || ""))
    .slice(0, 4);

  const laporanDraft = laporan.filter(
    (l) => (l.pkId === pkId || l.pk_id === pkId) && l.status === "draft",
  );
  const klienPerluFollowup = klienku.filter((k) => k.kepatuhanWajibLapor !== "lancar");
  const klienkuDenganSP = klienku.filter((k) => k.daftarPeringatan && k.daftarPeringatan.length > 0);
  const klienkuTahapAkhir = klienku.filter((k) => {
    const t = getTahapBimbingan(k);
    return t === "tahap_akhir" || t === "tahap_selesai";
  });

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          label="Klien Binaan Saya"
          value={klienku.length}
          sub="Warga binaan aktif diampu"
          link="/klien"
        />
        <StatCard
          icon={CalendarCheck}
          label="Wajib Lapor Hari Ini"
          value={jadwalHariIni.length}
          sub={`${new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" })}`}
          badge={jadwalHariIni.length > 0 ? "Agenda Aktif" : null}
          link="/jadwal"
        />
        <StatCard
          icon={Clock}
          label="Permohonan Jadwal"
          value={jadwalPermohonan.length}
          sub="Menunggu persetujuan (ACC)"
          badge={jadwalPermohonan.length > 0 ? "Perlu ACC" : null}
          link="/jadwal"
        />
        <StatCard
          icon={AlertTriangle}
          label="Atensi Disiplin (SP)"
          value={klienkuDenganSP.length}
          sub={`${klienkuDenganSP.length} klien mengantongi SP`}
          badge={klienkuDenganSP.length > 0 ? "Tindak Lanjut" : null}
          link="/klien"
        />
      </div>

      {/* Main 2-Column Section */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Left Column: Schedule & Draft Reports */}
        <div className="xl:col-span-2 space-y-5">
          {/* Antrean Persetujuan (ACC) Jadwal Klien */}
          {jadwalPermohonan.length > 0 && (
            <div className="card p-4 sm:p-5 border-l-4 border-l-amber-500 bg-amber-50/20 dark:bg-amber-950/10">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h3 className="font-semibold text-zinc-900 dark:text-white text-sm">
                    Permohonan Jadwal dari Klien ({jadwalPermohonan.length})
                  </h3>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                  Menunggu ACC PK
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3">
                Klien mengajukan jadwal bimbingan berikut. Konfirmasi persetujuan (ACC) agar jadwal resmi terbit dan aktif di agenda klien.
              </p>
              <div className="space-y-3">
                {jadwalPermohonan.map((j) => (
                  <div
                    key={j.id}
                    className="p-4 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-zinc-900 dark:text-white text-sm">
                          {j.klienNama || j.klien_nama}
                        </span>
                        <span className="text-xs text-zinc-400 font-mono">
                          ({j.klienId || j.klien_id})
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 font-medium">
                          {j.jenis}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">
                        Diajukan: <strong className="text-zinc-900 dark:text-white">{new Date(j.tanggal).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</strong> pukul <strong className="text-zinc-900 dark:text-white">{j.jam} WIB</strong> di {j.lokasi}
                      </p>
                      {j.catatan && (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 italic">
                          Catatan: "{j.catatan}"
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0 self-end md:self-auto">
                      <button
                        onClick={() => {
                          setSelectedAccJadwal(j);
                          setAccModalMode("acc");
                        }}
                        className="btn btn-sm text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs bg-emerald-600 hover:bg-emerald-700 text-white border-transparent"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Setujui (ACC)
                      </button>
                      <button
                        onClick={() => {
                          setSelectedAccJadwal(j);
                          setAccModalMode("tolak");
                        }}
                        className="btn btn-secondary btn-sm text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        Tolak
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Atensi Klien Mangkir & Penegakan SP */}
          {klienkuDenganSP.length > 0 && (
            <div className="card p-4 sm:p-5 border-l-4 border-l-rose-500 bg-rose-50/20 dark:bg-rose-950/10">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <AlertOctagon className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <h3 className="font-semibold text-zinc-900 dark:text-white text-sm">
                    Penegakan Disiplin Binaan ({klienkuDenganSP.length} Klien Mengantongi SP)
                  </h3>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200">
                  Tindakan PK
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3">
                Klien berikut telah menerima Surat Peringatan. Lakukan Kunjungan Rumah (Home Visit) jika perlu, atau terbitkan SP lanjutan hingga usulan Sidang TPP.
              </p>
              <div className="space-y-2">
                {klienkuDenganSP.map((k) => {
                  const spTerakhir = k.daftarPeringatan[k.daftarPeringatan.length - 1];
                  return (
                    <div
                      key={k.id}
                      className="p-3 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/klien/${k.id}`}
                            className="font-semibold text-zinc-900 dark:text-white hover:text-amber-600"
                          >
                            {k.nama}
                          </Link>
                          <span className="font-mono text-zinc-400">({k.id})</span>
                          <StatusBadge status={spTerakhir.jenis} />
                        </div>
                        <p className="text-zinc-600 dark:text-zinc-300 mt-1">
                          Alasan: "{spTerakhir.alasan}" · Ditetapkan:{" "}
                          <strong>{new Date(spTerakhir.tanggal).toLocaleDateString("id-ID")}</strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        {(k.telepon || k.noWhatsapp) && (
                          <WhatsAppButton phone={k.telepon || k.noWhatsapp} nama={k.nama} />
                        )}
                        <Link
                          to={`/klien/${k.id}`}
                          className="btn-secondary btn btn-sm text-[11px] py-1 px-3"
                        >
                          Buka Berkas Disiplin →
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Jadwal Hari Ini */}
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">
                  Agenda Bimbingan Hari Ini
                </h2>
                <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
                  {new Date().toLocaleDateString("id-ID", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </div>
              <Link to="/jadwal" className="btn-secondary btn btn-sm text-xs">
                <Plus className="w-3.5 h-3.5" /> Tambah Sesi
              </Link>
            </div>

            {jadwalHariIni.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 flex items-center justify-center mx-auto mb-3">
                  <Calendar className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  Tidak Ada Jadwal Wajib Lapor Hari Ini
                </p>
                <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
                  Gunakan waktu ini untuk menyelesaikan penulisan draft Berita Acara atau home visit.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {jadwalHariIni.map((j) => (
                  <div
                    key={j.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-14 text-center flex-shrink-0 pt-0.5">
                        <span className="text-sm font-semibold font-mono text-zinc-900 dark:text-white">
                          {j.jam}
                        </span>
                        <span className="block text-[11px] text-zinc-400">WIB</span>
                      </div>
                      <div className="w-px h-8 bg-zinc-200 dark:bg-zinc-800 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                          {j.klienNama}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                          {j.jenis} · {j.lokasi}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <Link
                        to={`/laporan/baru?klienId=${j.klienId || j.klien_id}`}
                        className="btn-primary btn btn-sm text-xs gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Buat Berita Acara
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Draft Laporan Belum Diajukan */}
          {laporanDraft.length > 0 && (
            <div className="card">
              <div className="card-header">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-zinc-400" />
                  <h2 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">
                    Draft Berita Acara Belum Diajukan ({laporanDraft.length})
                  </h2>
                </div>
                <Link
                  to="/laporan"
                  className="text-xs text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                >
                  Lihat Semua →
                </Link>
              </div>
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {laporanDraft.map((l) => (
                  <div
                    key={l.id}
                    className="p-4 px-4 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-zinc-900 dark:text-white">
                        {l.klienNama}
                      </span>
                      <span className="text-zinc-400 dark:text-zinc-500 ml-2">
                        Periode {l.periodeKe} · {l.jenisBimbingan}
                      </span>
                    </div>
                    <Link
                      to={`/laporan/${l.id}`}
                      className="text-amber-600 dark:text-amber-400 font-medium hover:underline flex-shrink-0"
                    >
                      Lanjutkan Isi →
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Jadwal Mendatang */}
          {jadwalMendatang.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h2 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">
                  Agenda Mendatang Minggu Ini
                </h2>
                <Link
                  to="/jadwal"
                  className="text-xs text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                >
                  Buka Kalender →
                </Link>
              </div>
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {jadwalMendatang.map((j) => (
                  <div
                    key={j.id}
                    className="p-3 px-4 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-medium text-zinc-700 dark:text-zinc-300 w-24">
                        {new Date(j.tanggal).toLocaleDateString("id-ID", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                      <span className="font-semibold text-zinc-900 dark:text-white">
                        {j.klienNama}
                      </span>
                    </div>
                    <span className="text-zinc-400 dark:text-zinc-500">
                      {j.jam} WIB · {j.jenis}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Assigned Clients */}
        <div className="space-y-5">
          {/* Klien Binaan Saya dengan Tahapan Bapas */}
          <div className="card">
            <div className="card-header">
              <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">
                Klien Binaan Aktif Saya ({klienku.length})
              </h3>
              <Link
                to="/klien"
                className="text-xs text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                Buku Register →
              </Link>
            </div>
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {klienku.slice(0, 6).map((k) => {
                const tahap = getTahapBimbingan(k);
                const spTerakhir = k.daftarPeringatan && k.daftarPeringatan.length > 0
                  ? k.daftarPeringatan[k.daftarPeringatan.length - 1]
                  : null;
                return (
                  <div
                    key={k.id}
                    className="p-3 px-4 flex items-center justify-between gap-3 hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition-colors text-xs"
                  >
                    <Link to={`/klien/${k.id}`} className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="font-semibold text-zinc-900 dark:text-white truncate hover:underline">
                          {k.nama}
                        </p>
                        {spTerakhir && (
                          <span className="text-[11px] font-semibold px-1 rounded bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300">
                            {spTerakhir.jenis}
                          </span>
                        )}
                      </div>
                      <p className="text-zinc-400 dark:text-zinc-500 mt-0.5 truncate">
                        {k.jenisBimbingan} · {k.jenisKasus}
                      </p>
                    </Link>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {(k.telepon || k.noWhatsapp) && (
                        <WhatsAppButton phone={k.telepon || k.noWhatsapp} nama={k.nama} />
                      )}
                      <StatusBadge status={tahap} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Klien Menjelang Pengakhiran Masa Bimbingan */}
          {klienkuTahapAkhir.length > 0 && (
            <div className="card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h4 className="font-semibold text-zinc-900 dark:text-white text-xs">
                  Menjelang Pengakhiran (SKSB)
                </h4>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-3">
                {klienkuTahapAkhir.length} klien memasuki Tahap Akhir / persiapan penerbitan Surat Keterangan Selesai Bimbingan (SKSB Bebas Murni).
              </p>
              <div className="space-y-1.5">
                {klienkuTahapAkhir.slice(0, 3).map((k) => (
                  <Link
                    key={k.id}
                    to={`/klien/${k.id}`}
                    className="p-2 rounded bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                      {k.nama}
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      Hingga {new Date(k.tanggalSelesai).toLocaleDateString("id-ID", { month: "short", year: "numeric" })}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Akses Cepat Operasional */}
          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/laporan/baru"
              className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#19191b] hover:border-amber-400 transition-colors text-center"
            >
              <Plus className="w-4 h-4 text-amber-600 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                Buat Laporan
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">Berita Acara Baru</p>
            </Link>
            <Link
              to="/jadwal"
              className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#19191b] hover:border-amber-400 transition-colors text-center"
            >
              <CalendarCheck className="w-4 h-4 text-blue-600 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                Kelola Jadwal
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">Atur Sesi Konseling</p>
            </Link>
          </div>
        </div>
      </div>

      {/* Box Modal Persetujuan (ACC) & Tolak Jadwal Bimbingan */}
      <AccJadwalModal
        open={selectedAccJadwal !== null}
        onClose={() => setSelectedAccJadwal(null)}
        jadwalItem={selectedAccJadwal}
        initialMode={accModalMode}
        onConfirmAcc={onAccJadwal}
        onConfirmTolak={onTolakJadwal}
      />
    </div>
  );
}

// =============================================================================
// 3. DASHBOARD: ADMINISTRATOR (System Governance, Access & Registers)
// =============================================================================
function DashboardAdmin({ users = mockUsers, klien = mockKlien, laporan = [] }) {
  const activeUsers = users.filter((u) => u.status === "aktif" || !u.status);
  const pkCount = users.filter((u) => u.role === "pk").length;
  const kepalaCount = users.filter((u) => u.role === "kepala").length;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={ShieldCheck}
          label="Total Pengguna"
          value={activeUsers.length}
          sub="Akun aktif berhak akses"
          color="navy"
          link="/pengguna"
        />
        <StatCard
          icon={Users}
          label="Buku Register Klien"
          value={klien.length}
          sub="Total klien terdaftar di Bapas"
          color="blue"
          link="/klien"
        />
        <StatCard
          icon={UserCheck}
          label="Pegawai Bapas"
          value={pkCount + kepalaCount}
          sub={`${pkCount} PK · ${kepalaCount} Kepala Bapas`}
          color="green"
          link="/pengguna"
        />
        <StatCard
          icon={Server}
          label="Status Database"
          value="Online"
          sub="Sinkronisasi MySQL Aktif"
          color="green"
          badge="Stabil"
        />
      </div>

      {/* Main 2-Column Section */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Left Column: User Governance */}
        <div className="xl:col-span-2 space-y-5">
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <h2 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">
                  Daftar Akun Pengguna & Hak Akses
                </h2>
              </div>
              <Link
                to="/pengguna"
                className="btn-secondary btn btn-sm text-xs gap-1"
              >
                <span>Kelola Semua Pengguna</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Pengguna</th>
                    <th>Peran</th>
                    <th>Identitas</th>
                    <th>Status</th>
                    <th>Terakhir Login</th>
                  </tr>
                </thead>
                <tbody>
                  {activeUsers.slice(0, 7).map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 flex items-center justify-center font-semibold text-xs flex-shrink-0">
                            {u.nama?.charAt(0) || "U"}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-zinc-900 dark:text-white text-sm truncate">
                              {u.nama}
                            </p>
                            <p className="text-[11px] text-zinc-400 truncate">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                          {u.roleLabel || u.role}
                        </span>
                      </td>
                      <td className="font-mono text-xs text-zinc-500">
                        {u.nip || u.klienId || "—"}
                      </td>
                      <td>
                        <span className="badge badge-green">Aktif</span>
                      </td>
                      <td className="text-xs text-zinc-400 whitespace-nowrap">
                        {u.terakhirLogin
                          ? new Date(u.terakhirLogin).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Belum pernah"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Compact Card View */}
            <div className="block md:hidden divide-y divide-zinc-200 dark:divide-zinc-800">
              {activeUsers.slice(0, 7).map((u) => (
                <div key={u.id} className="p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 flex items-center justify-center font-semibold text-xs flex-shrink-0">
                        {u.nama?.charAt(0) || "U"}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-zinc-900 dark:text-white text-sm truncate">{u.nama}</p>
                        <p className="text-[11px] text-zinc-400 truncate">{u.email}</p>
                      </div>
                    </div>
                    <span className="badge badge-green text-[11px]">Aktif</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-500 pt-1">
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                      {u.roleLabel || u.role}
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      {u.terakhirLogin ? new Date(u.terakhirLogin).toLocaleDateString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Belum pernah"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Admin Tools & System Info */}
        <div className="space-y-5">
          {/* Quick Admin Actions */}
          <div className="card p-4 sm:p-5">
            <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm mb-3">
              Tindakan Administrator
            </h3>
            <div className="space-y-3">
              <Link
                to="/pengguna"
                className="w-full flex items-center justify-between p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-amber-400 dark:hover:border-amber-400/60 transition-colors text-xs font-semibold text-zinc-900 dark:text-white"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  <span>Manajemen Akun & Pegawai</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
              </Link>
              <Link
                to="/klien"
                className="w-full flex items-center justify-between p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-amber-400 dark:hover:border-amber-400/60 transition-colors text-xs font-semibold text-zinc-900 dark:text-white"
              >
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600" />
                  <span>Registrasi Klien Baru ke Buku Register</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
              </Link>
              <Link
                to="/laporan"
                className="w-full flex items-center justify-between p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-amber-400 dark:hover:border-amber-400/60 transition-colors text-xs font-semibold text-zinc-900 dark:text-white"
              >
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  <span>Audit Dokumen Berita Acara</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
              </Link>
            </div>
          </div>

          {/* Distribusi Hak Akses */}
          <div className="card p-4 sm:p-5">
            <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm mb-3">
              Distribusi Peran Pengguna
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-zinc-500">Administrator Sistem</span>
                <span className="font-semibold text-zinc-900 dark:text-white">
                  {users.filter((u) => u.role === "admin").length} akun
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-zinc-500">Kepala Bapas</span>
                <span className="font-semibold text-zinc-900 dark:text-white">
                  {kepalaCount} akun
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-zinc-500">Pembimbing Kemasyarakatan</span>
                <span className="font-semibold text-zinc-900 dark:text-white">
                  {pkCount} akun
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-zinc-500">Klien Pemasyarakatan</span>
                <span className="font-semibold text-zinc-900 dark:text-white">
                  {users.filter((u) => u.role === "klien").length} akun
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 4. DASHBOARD: KLIEN PEMASYARAKATAN (Personal Timeline & Countdown)
// =============================================================================
function DashboardKlien({
  user,
  klienList = mockKlien,
  jadwalList = mockJadwal,
  onAjukanJadwal,
}) {
  const klienId = user?.klienId || user?.klien_id || "KL-001";
  const klien =
    klienList.find((k) => k.id === klienId) || mockKlien.find((k) => k.id === klienId);

  const [addOpen, setAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [downloadingSksb, setDownloadingSksb] = useState(false);
  const todayStr = new Date().toISOString().split("T")[0];
  const [formJadwal, setFormJadwal] = useState({
    tanggal: todayStr,
    jam: "09:00",
    jenis: "Wajib Lapor Rutin",
    lokasi: "Kantor Bapas Jakarta Timur/Utara",
    catatan: "",
  });

  const jadwalKlien = jadwalList
    .filter(
      (j) => (j.klienId === klienId || j.klien_id === klienId) && j.status === "terjadwal",
    )
    .sort((a, b) => (a.tanggal || "").localeCompare(b.tanggal || ""));

  const jadwalMenunggu = jadwalList
    .filter(
      (j) =>
        (j.klienId === klienId || j.klien_id === klienId) &&
        (j.status === "menunggu_persetujuan" || j.status === "pending"),
    )
    .sort((a, b) => (a.tanggal || "").localeCompare(b.tanggal || ""));

  const jadwalSelesai = jadwalList
    .filter(
      (j) => (j.klienId === klienId || j.klien_id === klienId) && j.status === "selesai",
    )
    .sort((a, b) => (b.tanggal || "").localeCompare(a.tanggal || ""))
    .slice(0, 3);

  if (!klien) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm text-zinc-500">Data registrasi bimbingan Anda belum terhubung.</p>
      </div>
    );
  }

  const tahap = getTahapBimbingan(klien);
  const tahapInfo = getTahapInfo(tahap);
  const daftarSP = klien.daftarPeringatan || [];
  const spAktif = daftarSP.length > 0 ? daftarSP[daftarSP.length - 1] : null;
  const isSelesai = klien.status === "selesai" || tahap === "tahap_selesai";

  const sisaHari = Math.ceil(
    (new Date(klien.tanggalSelesai) - new Date()) / (1000 * 60 * 60 * 24),
  );
  const totalHari = Math.max(
    1,
    Math.ceil((new Date(klien.tanggalSelesai) - new Date(klien.tanggalMulai)) / (1000 * 60 * 60 * 24)),
  );
  const berlaluHari = Math.max(
    0,
    Math.ceil((new Date() - new Date(klien.tanggalMulai)) / (1000 * 60 * 60 * 24)),
  );
  const progressPct = Math.min(100, Math.round((berlaluHari / totalHari) * 100));

  const jadwalBerikutnya = jadwalKlien[0];

  const handleSubmitPengajuan = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...formJadwal,
        klienId: klien.id,
        klienNama: klien.nama,
        pkId: klien.pkPenanggungJawab || "PK-001",
        status: "menunggu_persetujuan",
      };
      if (onAjukanJadwal) {
        await onAjukanJadwal(payload);
      }
      setSuccessMsg(
        "Pengajuan jadwal berhasil dikirim! Menunggu konfirmasi dan persetujuan (ACC) dari Pembimbing Kemasyarakatan Anda.",
      );
      setAddOpen(false);
      setFormJadwal({
        tanggal: todayStr,
        jam: "09:00",
        jenis: "Wajib Lapor Rutin",
        lokasi: "Kantor Bapas Jakarta Timur/Utara",
        catatan: "",
      });
      setTimeout(() => setSuccessMsg(""), 6000);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadSKSB = async () => {
    setDownloadingSksb(true);
    try {
      await exportSKSBPDF({ klien });
    } finally {
      setDownloadingSksb(false);
    }
  };

  return (
    <div className="space-y-6">
      {successMsg && (
        <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Banner Selesai Bimbingan / SKSB Bebas Murni */}
      {isSelesai && (
        <div className="card p-5 border-2 border-emerald-500/80 bg-emerald-50 dark:bg-emerald-950/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-md">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold   px-2 py-0.5 rounded-md bg-emerald-600 text-white">
                    Status Resmi: Bebas Murni
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                    {klien.sksb?.nomorSurat || "SKSB Bapas Terbit"}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-white mt-1">
                  Selamat! Anda Telah Menyelesaikan Masa Bimbingan Integrasi
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1 max-w-2xl leading-relaxed">
                  Seluruh tahapan pembimbingan bapas telah selesai dijalani dengan predikat tertib dan berkelakuan baik. Hak dan kewajiban hukum Anda sebagai warga negara telah dipulihkan secara penuh (Bebas Murni).
                </p>
              </div>
            </div>
            <button
              onClick={handleDownloadSKSB}
              disabled={downloadingSksb}
              className="btn btn-sm bg-emerald-700 hover:bg-emerald-800 text-white flex-shrink-0 gap-1.5 shadow-sm font-semibold"
            >
              <Download className="w-4 h-4" />
              <span>{downloadingSksb ? "Menyiapkan PDF..." : "Unduh Dokumen SKSB Resmi (PDF)"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Banner Atensi Peringatan Kedisiplinan (SP) */}
      {spAktif && !isSelesai && (
        <div className="card p-4 sm:p-5 border-l-4 border-l-rose-500 bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0 mt-0.5">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold   text-rose-700 dark:text-rose-300">
                  Perhatian Kedisiplinan: {spAktif.jenis} Aktif
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-rose-200/70 dark:bg-rose-900 text-rose-900 dark:text-rose-200 font-semibold">
                  {spAktif.nomorSurat}
                </span>
                <span className="text-[11px] text-zinc-500">
                  Ditetapkan: {new Date(spAktif.tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                </span>
              </div>
              <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200 mt-1">
                Alasan Penerbitan: "{spAktif.alasan}"
              </p>
              <p className="text-[11px] text-rose-700 dark:text-rose-400 mt-1 leading-relaxed">
                Sesuai UU No. 22 Tahun 2022, Anda wajib segera menghadap Pembimbing Kemasyarakatan ({klien.pkPenanggungJawab}) dalam 3 hari kerja. Ketidakhadiran berulang hingga SP-3 akan berakibat Sidang TPP dan usulan <strong>Pencabutan SK Pembebasan Bersyarat</strong> untuk dieksekusi kembali ke Lapas.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Hero: Status Masa Integrasi & Countdown */}
      <div className="card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <h2 className="font-display font-semibold text-zinc-900 dark:text-white text-lg sm:text-xl">
                {klien.nama}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              {klien.jenisBimbingan} · Register: <span className="font-mono">{klien.id}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={tahap} />
            <StatusBadge status={klien.kepatuhanWajibLapor} />
          </div>
        </div>

        {/* Progress Bar & Countdown */}
        <div className="mt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Perjalanan Masa Bimbingan Integrasi (SOP Bapas)
            </span>
            <span className="text-xs font-semibold text-zinc-900 dark:text-white">
              {sisaHari > 0 ? `${sisaHari} Hari Lagi Menuju Selesai` : "Masa Bimbingan Selesai"}
            </span>
          </div>

          <div className="h-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-colors duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex justify-between items-center text-[11px] text-zinc-400 dark:text-zinc-500 mt-2">
            <span>
              Mulai:{" "}
              {new Date(klien.tanggalMulai).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
            <span>{progressPct}% Terlaksana ({tahapInfo.nama})</span>
            <span>
              Selesai:{" "}
              {new Date(klien.tanggalSelesai).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>
        </div>

        {/* Legalitas & Penjamin Bapas */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800 text-xs">
          <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/70 dark:border-zinc-800">
            <span className="text-[11px]  text-zinc-400 font-medium block">Tahapan Bapas Aktif</span>
            <p className="font-semibold text-zinc-900 dark:text-white mt-0.5">
              {tahapInfo.nama} ({tahapInfo.rentang})
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5 truncate">{tahapInfo.fokus}</p>
          </div>
          <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/70 dark:border-zinc-800">
            <span className="text-[11px]  text-zinc-400 font-medium block">Asal Lapas & No. SK</span>
            <p className="font-semibold text-zinc-900 dark:text-white mt-0.5 truncate">
              {klien.asalLapas || "Lapas Kelas I Cipinang"}
            </p>
            <p className="text-[11px] text-zinc-500 font-mono mt-0.5 truncate">{klien.nomorSK || "SK Integrasi Bapas"}</p>
          </div>
          <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/70 dark:border-zinc-800">
            <span className="text-[11px]  text-zinc-400 font-medium block">Penjamin Bapas</span>
            <p className="font-semibold text-zinc-900 dark:text-white mt-0.5 truncate">
              {klien.penjaminNama || "Keluarga"} ({klien.penjaminHubungan || "Penjamin"})
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5">{klien.penjaminTelepon || "+62 812-xxxx-xxxx"}</p>
          </div>
        </div>
      </div>

      {/* 2-Column Section */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Left Column: Next Schedule (Hero Focus) */}
        <div className="xl:col-span-2 space-y-5">
          {/* Jadwal Wajib Lapor Berikutnya */}
          <div className="card p-5 sm:p-6 border-l-4 border-l-amber-500">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold   text-amber-700 dark:text-amber-400">
                Agenda Wajib Lapor Terdekat
              </span>
              <div className="flex items-center gap-2">
                {jadwalBerikutnya && <StatusBadge status={jadwalBerikutnya.status} />}
                <button
                  onClick={() => setAddOpen(true)}
                  className="btn btn-navy btn-sm text-xs font-medium inline-flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajukan Jadwal
                </button>
              </div>
            </div>

            {jadwalBerikutnya ? (
              <div>
                <p className="text-lg sm:text-xl font-display font-semibold text-zinc-900 dark:text-white">
                  {new Date(jadwalBerikutnya.tanggal).toLocaleDateString("id-ID", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-xs text-zinc-600 dark:text-zinc-300">
                  <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800">
                    <span className="text-[11px] text-zinc-400 block mb-0.5">Waktu & Sesi</span>
                    <strong className="text-zinc-900 dark:text-white text-sm">
                      Pukul {jadwalBerikutnya.jam} WIB
                    </strong>
                    <p className="text-zinc-500 mt-0.5">{jadwalBerikutnya.jenis}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800">
                    <span className="text-[11px] text-zinc-400 block mb-0.5">Lokasi Pelaksanaan</span>
                    <strong className="text-zinc-900 dark:text-white text-sm">
                      {jadwalBerikutnya.lokasi}
                    </strong>
                    <p className="text-zinc-500 mt-0.5">Hadir 15 menit sebelum sesi</p>
                  </div>
                </div>

                {jadwalBerikutnya.catatan && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3 p-3 rounded-lg bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-800/30">
                    Catatan PK: "{jadwalBerikutnya.catatan}"
                  </p>
                )}
              </div>
            ) : (
              <div className="py-6 text-center">
                <CalendarCheck className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                  Belum Ada Jadwal Bimbingan Resmi
                </p>
                <p className="text-xs text-zinc-400 mt-1 max-w-md mx-auto">
                  Klik tombol <strong>"Ajukan Jadwal"</strong> di atas untuk meminta sesi bimbingan kepada Pembimbing PK Anda. Jadwal akan keluar setelah disetujui (ACC).
                </p>
              </div>
            )}
          </div>

          {/* Pengajuan Jadwal Menunggu ACC PK */}
          {jadwalMenunggu.length > 0 && (
            <div className="card p-4 sm:p-5 border-l-4 border-l-amber-500 bg-amber-50/20 dark:bg-amber-950/10">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h4 className="text-xs font-semibold   text-amber-800 dark:text-amber-300">
                    Pengajuan Jadwal Menunggu Persetujuan (ACC) PK
                  </h4>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                  {jadwalMenunggu.length} Menunggu ACC
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3">
                Jadwal berikut telah Anda ajukan dan sedang menunggu persetujuan (ACC) dari Pembimbing Kemasyarakatan Anda. Setelah di-ACC oleh PK, jadwal resmi akan terbit dan keluar pada agenda utama di atas.
              </p>
              <div className="space-y-2">
                {jadwalMenunggu.map((j) => (
                  <div
                    key={j.id}
                    className="p-3 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-zinc-900 dark:text-white text-xs sm:text-sm">
                          {new Date(j.tanggal).toLocaleDateString("id-ID", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </strong>
                        <span className="text-xs font-mono text-zinc-500">Pukul {j.jam} WIB</span>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {j.jenis} · Lokasi: {j.lokasi}
                      </p>
                      {j.catatan && (
                        <p className="text-[11px] text-zinc-400 italic mt-0.5">Catatan: "{j.catatan}"</p>
                      )}
                    </div>
                    <div>
                      <StatusBadge status="menunggu_persetujuan" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Riwayat Kehadiran */}
          <div className="card">
            <div className="card-header">
              <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">
                Riwayat Sesi Terakhir
              </h3>
              <span className="text-xs text-zinc-400">Tercatat di Bapas</span>
            </div>
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {jadwalSelesai.length === 0 ? (
                <p className="p-4 text-xs text-zinc-400 text-center">
                  Belum ada catatan riwayat sesi bimbingan sebelumnya.
                </p>
              ) : (
                jadwalSelesai.map((j) => (
                  <div key={j.id} className="p-4 px-4 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-zinc-900 dark:text-white">
                        {new Date(j.tanggal).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                      <p className="text-zinc-400 mt-0.5">
                        {j.jenis} · Pukul {j.jam} WIB
                      </p>
                    </div>
                    <span className="badge badge-green">Hadir / Tertib</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Guidelines & Contact */}
        <div className="space-y-5">
          {/* Ketentuan & Pakta Kepatuhan Bapas */}
          <div className="card p-4 sm:p-5">
            <div className="flex items-center gap-2 mb-3">
              <Scale className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h3 className="font-display font-semibold text-zinc-900 dark:text-white text-sm">
                Ketentuan & Pakta Kepatuhan Bapas
              </h3>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex gap-3">
                <span className="w-5 h-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-[11px] font-semibold flex items-center justify-center flex-shrink-0 mt-0.5">
                  1
                </span>
                <p className="text-zinc-600 dark:text-zinc-300">
                  Bawa <strong>KTP Asli</strong>, SK Integrasi (PB/CB/CMB), dan Kartu Bimbingan saat wajib lapor.
                </p>
              </div>
              <div className="flex gap-3">
                <span className="w-5 h-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-[11px] font-semibold flex items-center justify-center flex-shrink-0 mt-0.5">
                  2
                </span>
                <p className="text-zinc-600 dark:text-zinc-300">
                  Berpakaian sopan, kemeja/kaos berkerah, rapi, dan <strong>bersepatu</strong> di kantor Bapas.
                </p>
              </div>
              <div className="flex gap-3">
                <span className="w-5 h-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-[11px] font-semibold flex items-center justify-center flex-shrink-0 mt-0.5">
                  3
                </span>
                <p className="text-zinc-600 dark:text-zinc-300">
                  Wajib mengikuti <strong>Bimbingan Kepribadian & Kemandirian</strong> (pelatihan kerja/Pokmas Lipas).
                </p>
              </div>
              <div className="flex gap-3">
                <span className="w-5 h-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-[11px] font-semibold flex items-center justify-center flex-shrink-0 mt-0.5">
                  4
                </span>
                <p className="text-zinc-600 dark:text-zinc-300">
                  Ketidakhadiran tanpa izin memicu <strong>Surat Peringatan (SP 1, 2, 3)</strong> dan rekomendasi pencabutan status integrasi.
                </p>
              </div>
            </div>
          </div>

          {/* PK Pengampu Card */}
          <div className="card p-4 sm:p-5">
            <span className="text-[11px] font-semibold text-zinc-400   block mb-1">
              Pembimbing Kemasyarakatan Anda
            </span>
            <p className="text-sm font-semibold text-zinc-900 dark:text-white">
              {klien.pkPenanggungJawab}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Bapas Kelas I Jakarta Timur/Utara
            </p>

            <div className="mt-4 pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
              <Phone className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span>Hotline Bapas: <strong>+62 812-3456-7890</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Ajukan Jadwal Bimbingan (Klien) */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Ajukan Jadwal Bimbingan ke PK"
        size="md"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm text-xs"
              onClick={() => setAddOpen(false)}
            >
              Batal
            </button>
            <button
              type="submit"
              form="form-ajukan-jadwal-klien"
              className="btn btn-navy btn-sm text-xs"
              disabled={submitting}
            >
              {submitting ? "Mengirim..." : "Kirim Pengajuan ke PK"}
            </button>
          </>
        }
      >
        <form id="form-ajukan-jadwal-klien" onSubmit={handleSubmitPengajuan} className="space-y-4 text-xs">
          <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80">
            <span className="text-[11px] text-zinc-400 block mb-0.5">Pembimbing Kemasyarakatan (PK) Anda</span>
            <strong className="text-zinc-900 dark:text-white text-xs sm:text-sm">
              {klien.pkPenanggungJawab || "PK Bapas"}
            </strong>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Pengajuan jadwal Anda akan langsung dikirimkan ke PK penanggung jawab untuk ditelaah dan diberikan persetujuan (ACC).
            </p>
          </div>

          <div>
            <label className="label text-xs">
              Tanggal Sesi Bimbingan / Wajib Lapor <span className="text-status-red">*</span>
            </label>
            <input
              type="date"
              className="input text-xs"
              min={todayStr}
              value={formJadwal.tanggal}
              onChange={(e) => setFormJadwal((prev) => ({ ...prev, tanggal: e.target.value }))}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">
                Jam / Waktu <span className="text-status-red">*</span>
              </label>
              <input
                type="time"
                className="input text-xs"
                value={formJadwal.jam}
                onChange={(e) => setFormJadwal((prev) => ({ ...prev, jam: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="label text-xs">
                Jenis Agenda <span className="text-status-red">*</span>
              </label>
              <select
                className="select text-xs"
                value={formJadwal.jenis}
                onChange={(e) => setFormJadwal((prev) => ({ ...prev, jenis: e.target.value }))}
              >
                <option value="Wajib Lapor Rutin">Wajib Lapor Rutin</option>
                <option value="Bimbingan Kepribadian">Bimbingan Kepribadian</option>
                <option value="Bimbingan Kemandirian">Bimbingan Kemandirian</option>
                <option value="Konseling Khusus">Konseling Khusus</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label text-xs">Rencana Lokasi</label>
            <input
              type="text"
              className="input text-xs"
              value={formJadwal.lokasi}
              onChange={(e) => setFormJadwal((prev) => ({ ...prev, lokasi: e.target.value }))}
              placeholder="Contoh: Kantor Bapas Jakarta Timur/Utara"
            />
          </div>

          <div>
            <label className="label text-xs">Alasan / Catatan Tambahan untuk PK</label>
            <textarea
              className="textarea text-xs"
              rows={2}
              value={formJadwal.catatan}
              onChange={(e) => setFormJadwal((prev) => ({ ...prev, catatan: e.target.value }))}
              placeholder="Tuliskan catatan atau alasan permohonan jadwal bimbingan Anda (opsional)..."
            />
          </div>

          <div className="p-3 rounded bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-800/40 text-blue-900 dark:text-blue-200 text-[11px] leading-relaxed">
            ℹ️ Jadwal bimbingan resmi akan <strong>diterbitkan/keluar</strong> dan muncul di agenda utama setelah mendapatkan persetujuan (ACC) dari Pembimbing Kemasyarakatan.
          </div>
        </form>
      </Modal>
    </div>
  );
}

// =============================================================================
// MAIN DASHBOARD DISPATCHER
// =============================================================================
export default function DashboardPage() {
  const { currentUser } = useAuth();
  const [panduanOpen, setPanduanOpen] = useState(false);
  const [klienList, setKlienList] = useState(mockKlien);
  const [laporanList, setLaporanList] = useState([]);
  const [jadwalList, setJadwalList] = useState(() => getStoredJadwal());
  const [usersList, setUsersList] = useState(mockUsers);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [kRes, lRes, jRes, uRes] = await Promise.all([
          klienApi.getAll(),
          laporanApi.getAll(),
          jadwalApi.getAll(),
          penggunaApi.getAll(),
        ]);
        if (kRes && kRes.success && Array.isArray(kRes.data)) setKlienList(kRes.data);
        if (lRes && lRes.success && Array.isArray(lRes.data)) setLaporanList(lRes.data);
        if (jRes && jRes.success && Array.isArray(jRes.data)) {
          setJadwalList(jRes.data);
        } else {
          setJadwalList(getStoredJadwal());
        }
        if (uRes && uRes.success && Array.isArray(uRes.data)) setUsersList(uRes.data);
      } catch (e) {
        console.warn("Gagal sinkron data MySQL live:", e);
        setJadwalList(getStoredJadwal());
      }
    }
    loadDashboardData();

    const handleJadwalUpdate = () => {
      loadDashboardData();
    };
    window.addEventListener("simba:jadwal_updated", handleJadwalUpdate);
    window.addEventListener("simba:klien_updated", handleJadwalUpdate);
    return () => {
      window.removeEventListener("simba:jadwal_updated", handleJadwalUpdate);
      window.removeEventListener("simba:klien_updated", handleJadwalUpdate);
    };
  }, []);

  const handleAccJadwal = async (id, catatan = "") => {
    try {
      await jadwalApi.update(id, { status: "terjadwal", catatan });
    } catch (e) {
      console.warn("Gagal update status jadwal ke MySQL:", e);
    }
    updateJadwalStatus(id, "terjadwal", catatan);
    setJadwalList(prev => prev.map(j => (j.id === id ? { ...j, status: 'terjadwal', catatan } : j)));

    // Kirim notifikasi ke klien bahwa jadwal sudah disetujui (ACC)
    const target = jadwalList.find((j) => j.id === id);
    if (target) {
      const klienUserId = getUserIdByKlienId(target.klienId || target.klien_id);
      const notifClient = {
        userId: klienUserId,
        tipe: "jadwal",
        judul: "Jadwal Bimbingan Disetujui (ACC)",
        pesan: `Pembimbing Kemasyarakatan telah menyetujui (ACC) jadwal bimbingan Anda pada tanggal ${target.tanggal} pukul ${target.jam} WIB.${catatan ? " Catatan: " + catatan : ""}`,
        link: "/dashboard",
        klienId: target.klienId || target.klien_id,
      };
      addNotifikasi(notifClient);
      try {
        await notifikasiApi.create(notifClient);
      } catch (err) {}
    }
  };

  const handleTolakJadwal = async (id, catatan = "Jadwal ditolak oleh PK") => {
    try {
      await jadwalApi.update(id, { status: "ditolak", catatan });
    } catch (e) {
      console.warn("Gagal tolak jadwal ke MySQL:", e);
    }
    updateJadwalStatus(id, "ditolak", catatan);
    setJadwalList(prev => prev.map(j => (j.id === id ? { ...j, status: 'ditolak', catatan } : j)));

    // Kirim notifikasi ke klien mengenai penolakan
    const target = jadwalList.find((j) => j.id === id);
    if (target) {
      const klienUserId = getUserIdByKlienId(target.klienId || target.klien_id);
      const notifClient = {
        userId: klienUserId,
        tipe: "jadwal",
        judul: "Pengajuan Jadwal Belum Disetujui",
        pesan: `Pengajuan jadwal bimbingan pada tanggal ${target.tanggal} belum disetujui. Catatan PK: ${catatan}`,
        link: "/dashboard",
        klienId: target.klienId || target.klien_id,
      };
      addNotifikasi(notifClient);
      try {
        await notifikasiApi.create(notifClient);
      } catch (err) {}
    }
  };

  const handleAjukanJadwal = async (payload) => {
    let created = null;
    try {
      const res = await jadwalApi.create({ ...payload, status: "menunggu_persetujuan" });
      if (res && res.success && res.data) {
        created = res.data;
      }
    } catch (e) {
      console.warn("Gagal simpan pengajuan jadwal ke MySQL:", e);
    }
    if (!created) {
      created = {
        ...payload,
        id: `JDW-${Date.now().toString().slice(-4)}`,
        status: "menunggu_persetujuan",
      };
    }

    saveJadwalItem(created);
    setJadwalList(prev => [created, ...prev.filter(j => j.id !== created.id)]);

    // Notifikasi otomatis ke Pembimbing Kemasyarakatan (PK)
    const pkUserId = getUserIdByPkId(payload.pkId);
    const notifPk = {
      userId: pkUserId,
      tipe: "jadwal",
      judul: "Permohonan Jadwal Bimbingan (ACC)",
      pesan: `Klien ${payload.klienNama} mengajukan jadwal ${payload.jenis} pada ${payload.tanggal} pukul ${payload.jam} WIB. Silakan tinjau dan lakukan persetujuan (ACC).`,
      link: "/jadwal",
      klienId: payload.klienId,
    };
    addNotifikasi(notifPk);
    try {
      await notifikasiApi.create(notifPk);
    } catch (err) {}

    return created;
  };

  const roleTitle = {
    kepala: "Pengawasan Eksekutif & Pengesahan Dokumen",
    pk: "Operasional Bimbingan & Manajemen Kasus Klien",
    admin: "Pusat Kendali & Tata Kelola Sistem SIMBA",
    klien: "Portal Bimbingan Mandiri Klien Pemasyarakatan",
  };

  return (
    <div>
      {/* Minimalist Header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="page-title text-xl sm:text-2xl">
            {roleTitle[currentUser?.role] || "Dashboard"}
          </h1>
          <p className="page-subtitle text-xs sm:text-sm mt-0.5">
            {currentUser?.nama} ({currentUser?.roleLabel || currentUser?.role}) ·{" "}
            {new Date().toLocaleDateString("id-ID", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <button
          onClick={() => setPanduanOpen(true)}
          className="btn-secondary btn btn-sm self-start sm:self-auto gap-1.5 text-xs"
          id="dashboard-panduan-btn"
        >
          <HelpCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>Panduan Alur</span>
        </button>
      </div>

      {/* Role-Specific Differentiated Dashboard */}
      {(() => {
        switch (currentUser?.role) {
          case "kepala":
            return (
              <DashboardKepala
                klien={klienList}
                laporan={laporanList}
                jadwal={jadwalList}
              />
            );
          case "pk":
            return (
              <DashboardPK
                user={currentUser}
                klien={klienList}
                laporan={laporanList}
                jadwal={jadwalList}
                onAccJadwal={handleAccJadwal}
                onTolakJadwal={handleTolakJadwal}
              />
            );
          case "admin":
            return (
              <DashboardAdmin
                users={usersList}
                klien={klienList}
                laporan={laporanList}
              />
            );
          case "klien":
            return (
              <DashboardKlien
                user={currentUser}
                klienList={klienList}
                jadwalList={jadwalList}
                onAjukanJadwal={handleAjukanJadwal}
              />
            );
          default:
            return (
              <DashboardKepala
                klien={klienList}
                laporan={laporanList}
                jadwal={jadwalList}
              />
            );
        }
      })()}

      {/* Global Panduan Modal */}
      <PanduanModal open={panduanOpen} onClose={() => setPanduanOpen(false)} />
    </div>
  );
}
