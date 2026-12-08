import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Bell, Save, LogOut, CheckCircle, Clock, KeyRound, ShieldAlert, CheckCircle2, X } from 'lucide-react';
import clsx from 'clsx';

const TABS = ['Profil', 'Keamanan', 'Notifikasi'];

export default function ProfilPage() {
  const { currentUser, logout, updateCurrentUser, requestForgotPassword } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('Profil');
  const [saved, setSaved] = useState(false);
  const [clientForgotDialog, setClientForgotDialog] = useState(false);
  const [clientForgotLoading, setClientForgotLoading] = useState(false);
  const [clientForgotResult, setClientForgotResult] = useState(null);

  const [form, setForm] = useState({
    nama: currentUser?.nama || '',
    email: currentUser?.email || '',
    jabatan: currentUser?.jabatan || '',
    nip: currentUser?.nip || '',
    telepon: '',
  });

  const [pwForm, setPwForm] = useState({ current: '', new: '', confirm: '' });
  const [notifSettings, setNotifSettings] = useState({
    jadwal: true, laporan: true, pelanggaran: true, email: false,
  });

  const handleSave = () => {
    if (updateCurrentUser) {
      updateCurrentUser({
        nama: form.nama,
        email: form.email,
        jabatan: form.jabatan,
        nip: form.nip,
      });
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleLogout = () => { logout(); navigate('/login'); };

  const setF = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const setPw = k => e => setPwForm(f => ({ ...f, [k]: e.target.value }));
  const toggleNotif = k => setNotifSettings(s => ({ ...s, [k]: !s[k] }));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pengaturan Profil</h1>
        <p className="page-subtitle">Kelola informasi akun dan preferensi Anda</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Profile card */}
        <div className="xl:col-span-1">
          <div className="card p-6 flex flex-col items-center text-center">
            <div className="w-20 h-20 rounded-full bg-navy-800 dark:bg-zinc-700 text-white flex items-center justify-center mb-4 shadow-sm">
              <span className="text-white text-3xl font-semibold">{currentUser?.nama?.charAt(0)}</span>
            </div>
            <h2 className="font-display font-semibold text-zinc-900 dark:text-white text-base leading-tight">{currentUser?.nama}</h2>
            <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">{currentUser?.roleLabel}</p>
            {currentUser?.jabatan && <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">{currentUser.jabatan}</p>}
            {currentUser?.nip && (
              <p className="text-xs font-mono text-gray-500 dark:text-zinc-400 mt-2 bg-zinc-100 dark:bg-zinc-800 px-3 py-1 rounded">
                NIP: {currentUser.nip}
              </p>
            )}
            <div className="mt-4 w-full border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400">Status Akun</span>
                <span className="font-semibold text-status-green">Aktif</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400">Terakhir Login</span>
                <span className="font-medium text-gray-600">
                  {currentUser?.terakhirLogin
                    ? new Date(currentUser.terakhirLogin).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
                    : '—'}
                </span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="btn-danger btn btn-sm w-full justify-center mt-4"
            >
              <LogOut className="w-4 h-4" /> Keluar dari Sistem
            </button>
          </div>
        </div>

        {/* Main settings */}
        <div className="xl:col-span-3">
          <div className="card">
            {/* Tabs */}
            <div className="border-b border-zinc-200 dark:border-zinc-800 px-5 flex gap-0">
              {TABS.map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={clsx(
                    'flex items-center gap-2 px-4 py-4 text-sm font-medium border-b-2 -mb-px transition-colors',
                    tab === t
                      ? 'border-navy-800 text-navy-800 dark:border-amber-400 dark:text-amber-400 font-semibold'
                      : 'border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-200'
                  )}
                >
                  {t === 'Profil' && <User className="w-3.5 h-3.5" />}
                  {t === 'Keamanan' && <Lock className="w-3.5 h-3.5" />}
                  {t === 'Notifikasi' && <Bell className="w-3.5 h-3.5" />}
                  {t}
                </button>
              ))}
            </div>

            <div className="p-6">
              {tab === 'Profil' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="label">Nama Lengkap</label>
                      <input className="input" value={form.nama} onChange={setF('nama')} />
                    </div>
                    <div>
                      <label className="label">Email</label>
                      <input type="email" className="input" value={form.email} onChange={setF('email')} />
                    </div>
                    <div>
                      <label className="label">NIP</label>
                      <input className="input font-mono" value={form.nip} onChange={setF('nip')} placeholder="18 digit NIP" />
                    </div>
                    <div>
                      <label className="label">Jabatan</label>
                      <input className="input" value={form.jabatan} onChange={setF('jabatan')} />
                    </div>
                    <div>
                      <label className="label">Telepon</label>
                      <input type="tel" className="input" value={form.telepon} onChange={setF('telepon')} placeholder="08xx-xxxx-xxxx" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label">Unit / Instansi</label>
                      <input className="input" defaultValue="Balai Pemasyarakatan Kelas I Jakarta Timur/Utara" disabled />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={handleSave}
                      className={clsx('btn', saved ? 'bg-green-50 text-status-green border border-green-200' : 'btn-navy')}
                    >
                      {saved ? <><CheckCircle className="w-4 h-4" /> Tersimpan</> : <><Save className="w-4 h-4" /> Simpan Perubahan</>}
                    </button>
                  </div>
                </div>
              )}

              {tab === 'Keamanan' && (
                currentUser?.role === 'klien' ? (
                  <div className="space-y-4 max-w-lg">
                    <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl p-5 space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 flex items-center justify-center flex-shrink-0 border border-amber-300 dark:border-amber-800 shadow-inner">
                          <ShieldAlert className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-display font-semibold text-sm text-zinc-900 dark:text-white">
                            Otorisasi Keamanan Akun Klien Bapas
                          </h3>
                          <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1 leading-relaxed">
                            Sesuai ketentuan dan regulasi pengawasan pembimbingan klien pemasyarakatan, permohonan reset atau penggantian kata sandi wajib mendapatkan persetujuan dari <strong>Administrator Balai Pemasyarakatan</strong>.
                          </p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-amber-200/70 dark:border-amber-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <p className="text-xs text-amber-900 dark:text-amber-300 font-semibold">
                            Lupa kata sandi atau ingin mengubah password?
                          </p>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            Admin akan menerima notifikasi dari akun Anda.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            setClientForgotLoading(true);
                            try {
                              const res = await requestForgotPassword(currentUser?.nama || currentUser?.email || currentUser?.id);
                              setClientForgotLoading(false);
                              if (res && res.success) {
                                setClientForgotResult(res.data || { nama: currentUser?.nama });
                                setClientForgotDialog(true);
                              }
                            } catch (e) {
                              setClientForgotLoading(false);
                            }
                          }}
                          disabled={clientForgotLoading}
                          className="btn bg-[#C9A227] hover:bg-[#B59120] text-[#141415] font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer py-2 px-4"
                          id="btn-klien-ajukan-lupa-password"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          {clientForgotLoading ? "Mengirimkan Permohonan..." : "Ajukan Lupa Password ke Admin"}
                        </button>
                      </div>
                    </div>

                    <div className="p-4 bg-zinc-50 dark:bg-[#232325] border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-500 dark:text-zinc-400">
                      <p className="font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Catatan Akses Klien:</p>
                      Setelah Administrator menyetujui permohonan Anda, Anda akan menerima notifikasi sistem dan kata sandi akan direset ke kata sandi standar bapas.
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5 max-w-md">
                    <div>
                      <label className="label">Kata Sandi Saat Ini</label>
                      <input type="password" className="input" value={pwForm.current} onChange={setPw('current')} placeholder="••••••••" />
                    </div>
                    <div>
                      <label className="label">Kata Sandi Baru</label>
                      <input type="password" className="input" value={pwForm.new} onChange={setPw('new')} placeholder="Min. 8 karakter" />
                    </div>
                    <div>
                      <label className="label">Konfirmasi Kata Sandi Baru</label>
                      <input type="password" className="input" value={pwForm.confirm} onChange={setPw('confirm')} placeholder="••••••••" />
                      {pwForm.confirm && pwForm.new !== pwForm.confirm && (
                        <p className="text-xs text-status-red mt-1">Kata sandi tidak cocok</p>
                      )}
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded px-4 py-3 text-xs text-blue-700">
                      Kata sandi harus minimal 8 karakter dan mengandung kombinasi huruf, angka, dan simbol.
                    </div>
                    <button
                      className="btn-navy btn"
                      disabled={!pwForm.current || !pwForm.new || pwForm.new !== pwForm.confirm}
                    >
                      <Lock className="w-4 h-4" /> Ganti Kata Sandi
                    </button>
                  </div>
                )
              )}

              {tab === 'Notifikasi' && (
                <div className="space-y-4 max-w-md">
                  <p className="text-sm text-gray-500 mb-5">Pilih jenis notifikasi yang ingin Anda terima di dalam sistem.</p>
                  {[
                    { key: 'jadwal',      label: 'Pengingat Jadwal Bimbingan', desc: 'Notifikasi H-1 dan hari-H jadwal sesi' },
                    { key: 'laporan',     label: 'Update Status Laporan',       desc: 'Laporan diajukan, disetujui, atau ditolak' },
                    { key: 'pelanggaran', label: 'Alert Pelanggaran Klien',     desc: 'Klien tidak hadir atau melanggar ketentuan' },
                    { key: 'email',       label: 'Notifikasi via Email',        desc: 'Kirim ringkasan harian ke email terdaftar' },
                  ].map(n => (
                    <div
                      key={n.key}
                      onClick={() => toggleNotif(n.key)}
                      className="flex items-center justify-between gap-4 py-4 border-b border-zinc-200 dark:border-zinc-800 last:border-b-0 cursor-pointer select-none"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-zinc-900 dark:text-white">{n.label}</p>
                        <p className="text-xs text-gray-400 dark:text-zinc-400 mt-0.5">{n.desc}</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(notifSettings[n.key])}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleNotif(n.key);
                        }}
                        className={clsx(
                          'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 ease-in-out',
                          'outline-none focus:outline-none ring-0 focus:ring-0 focus:ring-offset-0 focus-visible:outline-none active:outline-none border-0',
                          notifSettings[n.key] ? 'bg-navy-800 dark:bg-amber-500' : 'bg-gray-200 dark:bg-zinc-700'
                        )}
                        style={{ outline: 'none', boxShadow: 'none' }}
                      >
                        <span className="sr-only">{n.label}</span>
                        <span
                          aria-hidden="true"
                          className={clsx(
                            'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out',
                            notifSettings[n.key] ? 'translate-x-5' : 'translate-x-0'
                          )}
                        />
                      </button>
                    </div>
                  ))}
                  <button onClick={handleSave} className="btn-navy btn mt-2">
                    <Save className="w-4 h-4" /> Simpan Preferensi
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dialog Box "Tunggu persetujuan admin untuk mengubah password" */}
      {clientForgotDialog && (
        <div className="fixed inset-0 z-50 bg-black/70  flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-[460px] bg-white dark:bg-[#19191b] border border-zinc-200 dark:border-[#2a2a2d] rounded-xl shadow-lg p-6 sm:p-7 relative transition-colors text-center">
            <button
              type="button"
              onClick={() => {
                setClientForgotDialog(false);
                setClientForgotResult(null);
              }}
              className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600 dark:text-zinc-400 dark:hover:text-white p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-[#2a2a2d]"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mx-auto w-14 h-14 rounded-full bg-amber-100 dark:bg-amber-950/70 border-2 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400 flex items-center justify-center mb-4 shadow-inner relative">
              <Clock className="w-7 h-7" />
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 rounded-full border-2 border-white dark:border-[#19191b]" />
            </div>

            <h3 className="font-display font-semibold text-base sm:text-lg text-zinc-900 dark:text-white leading-snug">
              Tunggu persetujuan admin untuk mengubah password
            </h3>
            <p className="text-[11px] sm:text-xs text-amber-700 dark:text-amber-400 font-semibold  mt-1 ">
              Tunggu persetujuan adminuntuk mengubah password
            </p>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-full text-xs font-semibold text-amber-800 dark:text-amber-300 mt-3 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>Status: Menunggu Persetujuan Admin TI</span>
            </div>

            <div className="mt-4 p-4 bg-zinc-50 dark:bg-[#232325] border border-zinc-200 dark:border-[#2a2a2d] rounded-lg text-left text-xs space-y-2">
              <div className="flex justify-between items-center pb-1.5 border-b border-zinc-200 dark:border-[#2a2a2d]">
                <span className="text-zinc-500 dark:text-zinc-400 text-[11px]">Klien Pemohon:</span>
                <span className="font-semibold text-zinc-900 dark:text-white">{currentUser?.nama}</span>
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
                  Notifikasi Terkirim ke Admin
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs text-zinc-500 dark:text-[#8B93A7] leading-relaxed px-1">
              Notifikasi permohonan telah dikirimkan ke akun Administrator SIMBA Bapas. Silakan tunggu persetujuan dan verifikasi dari admin.
            </p>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => {
                  setClientForgotDialog(false);
                  setClientForgotResult(null);
                }}
                className="w-full py-3 px-4 bg-[#C9A227] hover:bg-[#B59120] text-[#141415] font-semibold text-xs sm:text-sm rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Mengerti & Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
