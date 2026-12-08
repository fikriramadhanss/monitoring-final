import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Eye, EyeOff, KeyRound, Clock, CheckCircle2, ShieldAlert, X, AlertCircle } from "lucide-react";
import Logo from "../components/common/Logo";
import { authApi } from "../services/api";
import ThemeToggle from "../components/common/ThemeToggle";

export default function LoginPage() {
  const { login, loginDemo, requestForgotPassword } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Lupa Password Modal & Dialog Box state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotResult, setForgotResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await login(email, password);
      setLoading(false);
      if (result && result.success) {
        navigate("/dashboard");
      } else {
        setError(result?.error || "Kombinasi email dan kata sandi salah.");
      }
    } catch (err) {
      setLoading(false);
      setError("Gagal terhubung ke sistem. Silakan coba lagi.");
    }
  };

  const handleDemoLogin = async (userId) => {
    setLoading(true);
    try {
      const res = await loginDemo(userId);
      if (res.success) navigate("/dashboard");
      else setError(res.error);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e?.preventDefault();
    if (!forgotIdentifier.trim()) {
      setForgotError("Harap masukkan Nomor WhatsApp, NIK, atau Nama Anda.");
      return;
    }
    setForgotError("");
    setForgotLoading(true);
    try {
      const res = await requestForgotPassword(forgotIdentifier.trim());
      setForgotLoading(false);
      if (res && res.success) {
        setForgotResult(res.data || { nama: forgotIdentifier, status: 'menunggu_persetujuan' });
      } else {
        setForgotError(res?.error || "Gagal mengirim permohonan. Pastikan data Anda terdaftar di Bapas.");
      }
    } catch (err) {
      setForgotLoading(false);
      setForgotError("Terjadi kendala saat menghubungi server. Silakan coba lagi.");
    }
  };


  const officialRoles = [
    {
      userId: "USR-001",
      label: "Kepala Balai Pemasyarakatan",
      desc: "Dr. H. Soetarno, S.H., M.H. · NIP. 196805121990031001",
      badge: "Eselon III",
    },
    {
      userId: "USR-002",
      label: "Pembimbing Kemasyarakatan Madya",
      desc: "Sari Dewi, S.H. · NIP. 197805201998032001",
      badge: "JFT PK",
    },
    {
      userId: "USR-003",
      label: "Pembimbing Kemasyarakatan Muda",
      desc: "Rahmat Hidayat, S.Sos. · NIP. 198203102005011002",
      badge: "JFT PK",
    },
    {
      userId: "USR-005",
      label: "Administrator Sistem Informasi",
      desc: "Budi Santoso, A.Md. · NIP. 199001052015031001",
      badge: "Admin TI",
    },
    {
      userId: "USR-006",
      label: "Klien Pemasyarakatan (PB)",
      desc: "Ahmad Suryadi · No. Reg: KL-001",
      badge: "Klien Aktif",
    },
  ];

  const [demoOpen, setDemoOpen] = useState(false);
  const [demoOn, setDemoOn] = useState(false);
  useEffect(() => { authApi.demoEnabled().then(setDemoOn).catch(() => {}); }, []);

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-[#141415] text-zinc-800 dark:text-zinc-100 flex flex-col justify-between items-center px-4 py-8 sm:py-12 font-body select-none relative transition-colors duration-200">
      {/* Theme Toggle Button Top-Right */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
        <ThemeToggle className="shadow-md" />
      </div>

      {/* Institutional Top Header */}
      <header className="flex flex-col items-center pt-2 pb-4 text-center max-w-lg">
        <div className="flex items-center gap-3 mb-2">
          <img
            src="/asset/logo-bapas-1x1.png"
            alt="Lambang Pemasyarakatan"
            className="w-12 h-12 aspect-square object-contain drop-shadow-md"
          />
          <div className="text-left">
            <p className="text-[11px]  font-semibold  text-[#B59120] dark:text-[#C9A227] leading-tight">
              Kementerian Hukum & HAM RI
            </p>
            <p className="text-xs font-semibold text-zinc-900 dark:text-white leading-tight">
              Direktorat Jenderal Pemasyarakatan
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-[#8B93A7] leading-tight">
              Bapas Kelas I Jakarta Timur-Utara
            </p>
          </div>
        </div>
        <h1 className="text-lg sm:text-xl font-display font-semibold text-zinc-900 dark:text-white  mt-2">
          Sistem Monitoring Bimbingan
        </h1>
        <p className="text-zinc-500 dark:text-[#8B93A7] text-xs font-normal mt-0.5">
          Portal Pelayanan Terpadu & Pengawasan Klien Pemasyarakatan
        </p>
      </header>

      {/* Main Centered Form Card */}
      <main className="w-full max-w-[420px] my-auto">
        <div className="bg-white dark:bg-[#19191b] border border-zinc-200 dark:border-[#2a2a2d] rounded-xl p-7 sm:p-8 shadow-lg dark:shadow-[0_8px_30px_rgba(0,0,0,0.45)] transition-colors duration-200">
          <div className="mb-5 pb-3 border-b border-zinc-100 dark:border-[#2a2a2d] flex items-center justify-between">
            <div>
              <h2 className="font-display font-semibold text-zinc-900 dark:text-[#F3F1EA] text-base">
                Autentikasi Pengguna
              </h2>
              <p className="text-zinc-500 dark:text-[#8B93A7] text-xs mt-0.5">
                Akses resmi pegawai & klien bapas
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 rounded-lg text-xs text-status-red dark:text-red-400 leading-relaxed flex items-center gap-2">
              <span className="font-semibold">Error:</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-zinc-700 dark:text-[#F3F1EA] mb-1.5"
              >
                Email Kedinasan / NIP / WhatsApp Klien / NIK
              </label>
              <input
                id="email"
                type="text"
                className="w-full px-4 py-3 bg-zinc-50 dark:bg-[#232325] border border-zinc-200 dark:border-[#2a2a2d] text-zinc-900 dark:text-white text-sm rounded-lg placeholder-zinc-400 dark:placeholder-[#64748B] focus:outline-none focus:border-[#C9A227] focus:ring-1 focus:ring-[#C9A227] transition-colors"
                placeholder="nip@kemenkumham.go.id / 081234567890"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-zinc-700 dark:text-[#F3F1EA]"
                >
                  Kata Sandi
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-zinc-400 dark:text-[#64748B]">
                    Min. 8 karakter
                  </span>
                  <span className="text-zinc-300 dark:text-zinc-700">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotIdentifier(email || "");
                      setForgotError("");
                      setForgotResult(null);
                      setForgotOpen(true);
                    }}
                    className="text-[11px] text-[#C9A227] hover:underline font-semibold cursor-pointer focus:outline-none"
                    id="btn-lupa-password"
                  >
                    Lupa Password?
                  </button>
                </div>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPass ? "text" : "password"}
                  className="w-full px-4 py-3 pr-10 bg-zinc-50 dark:bg-[#232325] border border-zinc-200 dark:border-[#2a2a2d] text-zinc-900 dark:text-white text-sm rounded-lg placeholder-zinc-400 dark:placeholder-[#64748B] focus:outline-none focus:border-[#C9A227] focus:ring-1 focus:ring-[#C9A227] transition-colors"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:text-[#8B93A7] dark:hover:text-[#F3F1EA] transition-colors p-1"
                  aria-label="Toggle password visibility"
                >
                  {showPass ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              id="login-submit-btn"
              className="w-full mt-2 py-3 px-4 bg-[#C9A227] hover:bg-[#B59120] active:bg-[#A3811B] text-[#141415] font-semibold text-sm rounded-lg shadow-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#C9A227]/40 flex items-center justify-center cursor-pointer disabled:opacity-60"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-[#141415]/30 border-t-[#141415] rounded-full animate-spin" />
                  Mengotentikasi ke Server Ditjenpas…
                </span>
              ) : (
                "Masuk ke Aplikasi"
              )}
            </button>
          </form>

          {/* Akses cepat demo: tampil hanya jika server mengaktifkan DEMO_MODE */}
          {demoOn && (
          <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-[#2a2a2d] text-center">
            <button
              type="button"
              onClick={() => setDemoOpen((o) => !o)}
              className="text-xs text-zinc-500 hover:text-zinc-800 dark:text-[#8B93A7] dark:hover:text-white transition-colors font-medium cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>
                {demoOpen
                  ? "▲ Sembunyikan Pilihan Otorisasi"
                  : "▼ Akses Cepat Otorisasi Akun Terdaftar"}
              </span>
            </button>

            {demoOpen && (
              <div className="mt-3 space-y-2 text-left animate-in fade-in duration-200">
                <p className="text-[11px] text-zinc-400 dark:text-gray-400 font-semibold px-1  ">
                  Pilih Akun Terverifikasi:
                </p>
                {officialRoles.map((r) => (
                  <button
                    key={r.userId}
                    id={`login-role-${r.userId.toLowerCase()}`}
                    onClick={() => handleDemoLogin(r.userId)}
                    className="w-full px-3 py-3 bg-zinc-50 dark:bg-[#232325] hover:bg-zinc-100 dark:hover:bg-[#2a2a2d] border border-zinc-200 dark:border-[#2a2a2d] hover:border-[#C9A227]/60 rounded-lg transition-colors text-left flex justify-between items-center group cursor-pointer shadow-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-semibold text-zinc-800 dark:text-[#F3F1EA] group-hover:text-navy-900 dark:group-hover:text-amber-400 transition-colors truncate">
                          {r.label}
                        </p>
                        <span className="text-[11px] px-1.5 py-0.2 bg-navy-100 dark:bg-navy-900/80 text-navy-800 dark:text-navy-200 rounded font-semibold flex-shrink-0">
                          {r.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-[#8B93A7] truncate mt-0.5">
                        {r.desc}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#C9A227] group-hover:translate-x-0.5 transition-transform flex-shrink-0">
                      Masuk →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          )}
        </div>

        {/* Security / Compliance Notice */}
        <div className="mt-3 px-2 text-center text-[11px] text-zinc-500 dark:text-[#64748B] leading-tight">
          Sistem terdaftar pada Pusat Data Pemasyarakatan. Akses diawasi sesuai
          UU No. 22 Tahun 2022 tentang Pemasyarakatan.
        </div>
      </main>

      {/* Institutional Footer */}
      <footer className="text-center text-[11px] text-zinc-500 dark:text-[#8B93A7] space-y-1 pt-6 pb-2 leading-relaxed">
        <p className="font-semibold text-zinc-600 dark:text-[#94A3B8]">
          Balai Pemasyarakatan Kelas I Jakarta Timur-Utara
        </p>
        <p className="text-[11px] text-zinc-400 dark:text-[#64748B]">
          Jl. Cipinang Muara Raya No. 42, Jatinegara, Jakarta Timur · Telp:
          (021) 8192345 · simba@kemenkumham.go.id
        </p>
      </footer>

      {/* Modal & Dialog Box Lupa Password (Sistem Bapas) */}
      {forgotOpen && (
        <div className="fixed inset-0 z-50 bg-black/70  flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-[460px] bg-white dark:bg-[#19191b] border border-zinc-200 dark:border-[#2a2a2d] rounded-xl shadow-lg p-6 sm:p-7 relative transition-colors">
            {/* Close button */}
            <button
              type="button"
              onClick={() => {
                setForgotOpen(false);
                setForgotResult(null);
                setForgotError("");
              }}
              className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600 dark:text-zinc-400 dark:hover:text-white transition-colors p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-[#2a2a2d]"
              aria-label="Tutup Modal"
            >
              <X className="w-4 h-4" />
            </button>

            {!forgotResult ? (
              /* State 1: Form Pengajuan Lupa Password Klien */
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center flex-shrink-0 border border-amber-300 dark:border-amber-800 shadow-inner">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-semibold text-base text-zinc-900 dark:text-[#F3F1EA]">
                      Lupa Kata Sandi Akun
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-[#8B93A7]">
                      Portal Pengajuan Reset Password Klien Bapas
                    </p>
                  </div>
                </div>

                <div className="mb-4 px-4 py-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-lg text-xs text-amber-900 dark:text-amber-300 leading-relaxed">
                  <p className="font-semibold mb-1 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                    Prosedur Resmi Bapas:
                  </p>
                  Sesuai ketentuan, permohonan reset password klien akan dikirimkan kepada <strong>Administrator SIMBA Bapas</strong> untuk diverifikasi dan disetujui.
                </div>

                {forgotError && (
                  <div className="mb-4 px-3 py-2 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 rounded-lg text-xs text-status-red dark:text-red-400 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{forgotError}</span>
                  </div>
                )}

                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-[#F3F1EA] mb-1.5">
                      Nomor WhatsApp / NIK / Nama Lengkap Klien
                    </label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-[#232325] border border-zinc-200 dark:border-[#2a2a2d] text-zinc-900 dark:text-white text-sm rounded-lg placeholder-zinc-400 dark:placeholder-[#64748B] focus:outline-none focus:border-[#C9A227] focus:ring-1 focus:ring-[#C9A227] transition-colors"
                      placeholder="Contoh: 081234567890 atau Ahmad Suryadi"
                      value={forgotIdentifier}
                      onChange={(e) => setForgotIdentifier(e.target.value)}
                      required
                      autoFocus
                    />
                    <p className="text-[11px] text-zinc-400 dark:text-[#64748B] mt-1">
                      Masukkan data yang terdaftar pada SK Bapas / berkas registrasi bimbingan.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setForgotOpen(false)}
                      className="w-1/3 py-3 px-3 bg-zinc-100 hover:bg-zinc-200 dark:bg-[#232325] dark:hover:bg-[#2a2a2d] text-zinc-700 dark:text-zinc-300 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="w-2/3 py-3 px-4 bg-[#C9A227] hover:bg-[#B59120] active:bg-[#A3811B] text-[#141415] font-semibold text-xs sm:text-sm rounded-lg shadow-sm transition-colors duration-150 flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                      id="btn-kirim-lupa-password"
                    >
                      {forgotLoading ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-[#141415]/30 border-t-[#141415] rounded-full animate-spin" />
                          <span>Mengirimkan ke Admin…</span>
                        </>
                      ) : (
                        "Kirim Permohonan ke Admin"
                      )}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* State 2: Dialog Box "Tunggu persetujuan admin untuk mengubah password" */
              <div className="text-center py-2 animate-in zoom-in-95 duration-200" id="dialog-box-tunggu-persetujuan">
                <div className="mx-auto w-14 h-14 rounded-full bg-amber-100 dark:bg-amber-950/70 border-2 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400 flex items-center justify-center mb-4 shadow-inner relative">
                  <Clock className="w-7 h-7" />
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 rounded-full border-2 border-white dark:border-[#19191b]" />
                </div>

                {/* Exact Requirement Text Header */}
                <h3 className="font-display font-semibold text-base sm:text-lg text-zinc-900 dark:text-white leading-snug">
                  Tunggu persetujuan admin untuk mengubah password
                </h3>
                <p className="text-[11px] sm:text-xs text-amber-700 dark:text-amber-400 font-semibold  mt-1 ">
                  Tunggu persetujuan adminuntuk mengubah password
                </p>

                {/* Status Badge */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-full text-xs font-semibold text-amber-800 dark:text-amber-300 mt-3 shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span>Status: Menunggu Persetujuan Admin</span>
                </div>

                {/* Information Metadata Card */}
                <div className="mt-4 p-4 bg-zinc-50 dark:bg-[#232325] border border-zinc-200 dark:border-[#2a2a2d] rounded-lg text-left text-xs space-y-2">
                  <div className="flex justify-between items-center pb-1.5 border-b border-zinc-200 dark:border-[#2a2a2d]">
                    <span className="text-zinc-500 dark:text-zinc-400 text-[11px]">Klien Pemohon:</span>
                    <span className="font-semibold text-zinc-900 dark:text-white">{forgotResult.nama}</span>
                  </div>
                  <div className="flex justify-between items-center pb-1.5 border-b border-zinc-200 dark:border-[#2a2a2d]">
                    <span className="text-zinc-500 dark:text-zinc-400 text-[11px]">Penerima Notifikasi:</span>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">Administrator Bapas (Budi Santoso)</span>
                  </div>
                  <div className="flex justify-between items-center pb-1.5 border-b border-zinc-200 dark:border-[#2a2a2d]">
                    <span className="text-zinc-500 dark:text-zinc-400 text-[11px]">Waktu Pengajuan:</span>
                    <span className="text-zinc-700 dark:text-zinc-300 font-mono text-[11px]">
                      {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} WIB
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-500 dark:text-zinc-400 text-[11px]">Notifikasi Sistem:</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Terkirim ke Admin
                    </span>
                  </div>
                </div>

                <p className="mt-3 text-xs text-zinc-500 dark:text-[#8B93A7] leading-relaxed px-1">
                  Permohonan Anda telah masuk ke dashboard notifikasi administrator. Demi keamanan akun Anda sesuai sistem Bapas, admin akan memeriksa data dan menyetujui permohonan Anda.
                </p>

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen(false);
                      setForgotResult(null);
                    }}
                    className="w-full py-3 px-4 bg-[#C9A227] hover:bg-[#B59120] text-[#141415] font-semibold text-xs sm:text-sm rounded-lg shadow-sm transition-colors cursor-pointer"
                    id="btn-tutup-dialog-box"
                  >
                    Mengerti & Kembali ke Halaman Masuk
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
