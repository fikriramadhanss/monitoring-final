import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getNotifikasiByUser, getUnreadCount, resolveNotificationLink, getNotificationDestinationLabel } from '../../data/notifikasi';
import { notifikasiApi } from '../../services/api';
import { Bell, ChevronRight, LogOut, User, ChevronDown, Menu, HelpCircle } from 'lucide-react';
import PanduanModal from '../common/PanduanModal';
import ThemeToggle from '../common/ThemeToggle';
import clsx from 'clsx';

// Breadcrumb mapping
const breadcrumbMap = {
  '/dashboard':  [{ label: 'Dashboard' }],
  '/klien':      [{ label: 'Klien Pemasyarakatan' }],
  '/jadwal':     [{ label: 'Jadwal Bimbingan' }],
  '/laporan':    [{ label: 'Laporan Bimbingan' }],
  '/laporan/baru': [{ label: 'Laporan Bimbingan', to: '/laporan' }, { label: 'Buat Laporan Baru' }],
  '/statistik':  [{ label: 'Rekap & Statistik' }],
  '/notifikasi': [{ label: 'Notifikasi' }],
  '/pengguna':   [{ label: 'Manajemen Pengguna' }],
  '/profil':     [{ label: 'Pengaturan Profil' }],
};

function getBreadcrumbs(pathname) {
  if (breadcrumbMap[pathname]) return breadcrumbMap[pathname];
  if (pathname.startsWith('/klien/'))
    return [{ label: 'Klien Pemasyarakatan', to: '/klien' }, { label: 'Detail Klien' }];
  if (pathname.startsWith('/laporan/'))
    return [{ label: 'Laporan Bimbingan', to: '/laporan' }, { label: 'Detail Laporan' }];
  return [{ label: 'SIMBA' }];
}

export default function TopBar({ onToggleMobileMenu }) {
  const { currentUser, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const breadcrumbs = getBreadcrumbs(location.pathname);

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [panduanOpen, setPanduanOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const [notifications, setNotifications] = useState(() => currentUser ? getNotifikasiByUser(currentUser.id) : []);
  const [unreadCount, setUnreadCount] = useState(() => currentUser ? getUnreadCount(currentUser.id) : 0);

  useEffect(() => {
    async function loadNotif() {
      if (!currentUser?.id) return;
      try {
        const res = await notifikasiApi.getAll(currentUser.id);
        if (res && res.success && Array.isArray(res.data)) {
          setNotifications(res.data);
          setUnreadCount(res.unread_count ?? res.data.filter(n => !n.dibaca).length);
          return;
        }
      } catch (e) {
        console.warn('Gagal memuat notifikasi dari MySQL:', e);
      }
      setNotifications(getNotifikasiByUser(currentUser.id));
      setUnreadCount(getUnreadCount(currentUser.id));
    }
    loadNotif();

    const handleNotifAdded = () => {
      loadNotif();
    };
    window.addEventListener('simba:notification_added', handleNotifAdded);
    return () => window.removeEventListener('simba:notification_added', handleNotifAdded);
  }, [currentUser?.id]);

  useEffect(() => {
    const handleClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="h-14 bg-white dark:bg-[#19191b] border-b border-zinc-200 dark:border-zinc-800 flex items-center px-4 sm:px-6 gap-3 sm:gap-3 flex-shrink-0 transition-colors duration-200 shadow-xs">
      {/* Mobile Hamburger Button */}
      <button
        onClick={onToggleMobileMenu}
        className="lg:hidden p-2 rounded text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors flex-shrink-0"
        aria-label="Buka Navigasi"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Breadcrumb */}
      <nav className="flex-1 flex items-center gap-1.5 text-sm min-w-0">
        {breadcrumbs.map((crumb, i) => (
          <span key={i} className="flex items-center gap-1.5 min-w-0">
            {i > 0 && <ChevronRight className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-600 flex-shrink-0" />}
            {crumb.to ? (
              <Link to={crumb.to} className="text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white font-medium truncate transition-colors">
                {crumb.label}
              </Link>
            ) : (
              <span className={clsx('truncate', i === 0 && breadcrumbs.length === 1
                ? 'text-zinc-900 dark:text-zinc-100 font-semibold font-display text-base'
                : i === breadcrumbs.length - 1
                  ? 'text-zinc-500 dark:text-zinc-400'
                  : 'text-zinc-600 dark:text-zinc-300 font-medium'
              )}>
                {crumb.label}
              </span>
            )}
          </span>
        ))}
      </nav>

      {/* Live Institutional Info */}
      <div className="hidden lg:flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 border-r border-zinc-200 dark:border-zinc-800 pr-3">
        <span className="flex h-2 w-2 relative">
          <span className="relative inline-flex rounded-full h-2 w-2 bg-status-green"></span>
        </span>
        <span className="font-semibold text-zinc-800 dark:text-zinc-200">Bapas I Jakarta Timur-Utara</span>
        <span className="text-zinc-300 dark:text-zinc-700">|</span>
        <span className="text-zinc-500 dark:text-zinc-400 font-mono">Kanwil DKI Jakarta</span>
      </div>

      {/* Bantuan & Alur Kerja Button */}
      <button
        id="topbar-panduan-btn"
        onClick={() => setPanduanOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100/80 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800/60 transition-colors"
        title="Buka Pusat Panduan & Alur Kerja SIMBA"
      >
        <HelpCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
        <span className="hidden sm:inline">Panduan & Bantuan</span>
      </button>

      {/* Theme Toggle Button (Dark / Light Mode) */}
      <ThemeToggle />

      {/* Notif */}
      <div className="relative" ref={notifRef}>
        <button
          id="topbar-notif-btn"
          onClick={() => { setNotifOpen(o => !o); setProfileOpen(false); }}
          className="relative w-9 h-9 flex items-center justify-center rounded hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-600 dark:text-zinc-300 transition-colors"
          aria-label="Notifikasi"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-status-red rounded-full border border-white dark:border-zinc-900" />
          )}
        </button>

        {notifOpen && (
          <div className="absolute right-0 top-11 w-80 bg-white dark:bg-[#19191b] rounded-lg shadow-card-hover border border-surface-border dark:border-zinc-800 z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-border dark:border-zinc-800 flex items-center justify-between">
              <span className="font-display font-semibold text-sm text-navy-800 dark:text-zinc-100">Notifikasi</span>
              {unreadCount > 0 && (
                <span className="badge badge-red">{unreadCount} baru</span>
              )}
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-surface-border dark:divide-zinc-800">
              {notifications.slice(0, 6).map(n => {
                const destinationLabel = getNotificationDestinationLabel(n, currentUser);
                return (
                  <div
                    key={n.id}
                    onClick={async () => {
                      try {
                        await notifikasiApi.markRead(n.id);
                        setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, dibaca: true } : item));
                        setUnreadCount(c => Math.max(0, c - 1));
                      } catch (e) {
                        console.warn('Gagal update notifikasi:', e);
                      }
                      setNotifOpen(false);
                      const target = resolveNotificationLink(n, currentUser);
                      if (target) navigate(target);
                    }}
                    className={clsx(
                      'group px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 cursor-pointer transition-colors',
                      !n.dibaca && 'bg-blue-50/40 dark:bg-blue-950/30'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className={clsx('w-2 h-2 rounded-full mt-1.5 flex-shrink-0',
                        !n.dibaca ? 'bg-status-blue ring-2 ring-blue-100 dark:ring-blue-900/40' : 'bg-gray-300 dark:bg-zinc-600'
                      )} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-xs font-semibold text-navy-800 dark:text-zinc-200 group-hover:text-navy-700 dark:group-hover:text-amber-400 transition-colors truncate">
                            {n.judul}
                          </p>
                          <ChevronRight className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 group-hover:text-navy-700 dark:group-hover:text-amber-400 group-hover:translate-x-0.5 transition-colors flex-shrink-0" />
                        </div>
                        <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5 line-clamp-2">{n.pesan}</p>
                        <div className="flex items-center justify-between mt-1.5 text-[11px] text-gray-400 dark:text-zinc-500">
                          <span>
                            {new Date(n.waktu).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <span className="text-navy-600 dark:text-amber-400 font-medium group-hover:underline flex items-center gap-0.5">
                            Buka {destinationLabel} &rarr;
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              {notifications.length === 0 && (
                <div className="px-4 py-8 text-center text-sm text-gray-400 dark:text-zinc-500">Tidak ada notifikasi</div>
              )}
            </div>
            <div className="px-4 py-3 border-t border-surface-border dark:border-zinc-800">
              <Link
                to="/notifikasi"
                onClick={() => setNotifOpen(false)}
                className="text-xs text-navy-600 dark:text-amber-400 hover:text-navy-800 dark:hover:text-amber-300 font-medium"
              >
                Lihat semua notifikasi →
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Profile Dropdown */}
      <div className="relative" ref={profileRef}>
        <button
          id="topbar-profile-btn"
          onClick={() => { setProfileOpen(o => !o); setNotifOpen(false); }}
          className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <div className="w-7 h-7 rounded-full bg-navy-700 dark:bg-amber-600 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-semibold">{currentUser?.nama?.charAt(0)}</span>
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-semibold text-navy-800 dark:text-zinc-200 leading-tight">{currentUser?.nama?.split(',')[0]}</p>
            <p className="text-[11px] text-gray-500 dark:text-zinc-400 leading-tight">{currentUser?.roleLabel}</p>
          </div>
          <ChevronDown className={clsx('w-3.5 h-3.5 text-gray-400 dark:text-zinc-500 transition-transform', profileOpen && 'rotate-180')} />
        </button>

        {profileOpen && (
          <div className="absolute right-0 top-11 w-52 bg-white dark:bg-[#19191b] rounded-lg shadow-card-hover border border-surface-border dark:border-zinc-800 z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-border dark:border-zinc-800">
              <p className="text-xs font-semibold text-navy-800 dark:text-zinc-200 truncate">{currentUser?.nama}</p>
              <p className="text-[11px] text-gray-500 dark:text-zinc-400 truncate">{currentUser?.email}</p>
            </div>
            <div className="py-1">
              <Link
                to="/profil"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors"
              >
                <User className="w-4 h-4 text-gray-400 dark:text-zinc-500" />
                Pengaturan Profil
              </Link>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-status-red dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Keluar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Pusat Panduan Modal */}
      <PanduanModal open={panduanOpen} onClose={() => setPanduanOpen(false)} />
    </header>
  );
}
