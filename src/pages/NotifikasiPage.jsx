import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getNotifikasiByUser,
  resolveNotificationLink,
  getNotificationDestinationLabel,
  markNotifikasiRead,
  markAllNotifikasiRead,
} from '../data/notifikasi';
import { notifikasiApi } from '../services/api';
import {
  Bell,
  BellOff,
  AlertTriangle,
  CalendarDays,
  FileText,
  Info,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  Check,
  Trash2,
  X,
  KeyRound,
} from 'lucide-react';
import clsx from 'clsx';

const tipeIcon = {
  pelanggaran: AlertTriangle,
  jadwal:      CalendarDays,
  laporan:     FileText,
  system:      Info,
  perhatian:   AlertCircle,
  info:        Info,
  pengajuan_laporan: FileText,
  laporan_disetujui: CheckCircle2,
  peringatan:  AlertTriangle,
  reset_password: KeyRound,
};

const tipeColorClass = {
  pelanggaran: 'text-status-red bg-status-redBg',
  jadwal:      'text-status-blue bg-status-blueBg',
  laporan:     'text-status-yellow bg-status-yellowBg',
  system:      'text-gray-500 bg-gray-100 dark:bg-zinc-800',
  perhatian:   'text-status-yellow bg-status-yellowBg',
  info:        'text-status-blue bg-status-blueBg',
  pengajuan_laporan: 'text-status-yellow bg-status-yellowBg',
  laporan_disetujui: 'text-status-green bg-status-greenBg',
  peringatan:  'text-status-red bg-status-redBg',
  reset_password: 'text-amber-700 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300',
};

export default function NotifikasiPage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('semua');
  const [notifications, setNotifications] = useState(() => getNotifikasiByUser(currentUser?.id || ''));

  const fetchNotif = async () => {
    if (!currentUser?.id) return;
    try {
      const res = await notifikasiApi.getAll(currentUser.id);
      if (res && res.success && Array.isArray(res.data)) {
        setNotifications(res.data);
        return;
      }
    } catch (e) {
      console.warn('Gagal memuat notifikasi dari MySQL:', e);
    }
    setNotifications(getNotifikasiByUser(currentUser.id));
  };

  useEffect(() => {
    fetchNotif();

    const handleNotifAdded = () => {
      fetchNotif();
    };
    window.addEventListener('simba:notification_added', handleNotifAdded);
    return () => window.removeEventListener('simba:notification_added', handleNotifAdded);
  }, [currentUser?.id]);

  const filtered = notifications.filter(n => {
    if (filter === 'belum_dibaca') return !n.dibaca;
    if (filter === 'dibaca') return n.dibaca;
    return true;
  });

  const markRead = async (id) => {
    markNotifikasiRead(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, dibaca: true } : n));
    try {
      await notifikasiApi.markRead(id);
    } catch (e) {
      console.warn('Gagal update mark read di MySQL:', e);
    }
  };

  const markAllRead = async () => {
    if (currentUser?.id) {
      markAllNotifikasiRead(currentUser.id);
    }
    setNotifications(prev => prev.map(n => ({ ...n, dibaca: true })));
    try {
      await notifikasiApi.markAllRead(currentUser?.id);
    } catch (e) {
      console.warn('Gagal update mark all read di MySQL:', e);
    }
  };

  // Navigasi saat konten notifikasi diklik, sesuai perilaku sistem standar
  const handleNotificationClick = async (n) => {
    if (!n.dibaca) {
      await markRead(n.id);
    }
    const dest = resolveNotificationLink(n, currentUser);
    if (dest) {
      navigate(dest);
    }
  };

  // Toggle tandai baca tanpa meninggalkan halaman
  const handleToggleRead = async (e, n) => {
    e.stopPropagation();
    if (!n.dibaca) {
      await markRead(n.id);
    } else {
      setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, dibaca: false } : item));
    }
  };

  const deleteNotif = async (e, id) => {
    e.stopPropagation();
    setNotifications(prev => prev.filter(n => n.id !== id));
    try {
      await notifikasiApi.delete(id);
    } catch (err) {
      console.warn('Gagal hapus notifikasi di MySQL:', err);
    }
  };

  const deleteAllNotif = async () => {
    const ids = filtered.map(n => n.id);
    setNotifications(prev => prev.filter(n => !ids.includes(n.id)));
    try {
      await Promise.all(ids.map(id => notifikasiApi.delete(id)));
    } catch (err) {
      console.warn('Gagal hapus semua notifikasi di MySQL:', err);
    }
  };

  const unreadCount = notifications.filter(n => !n.dibaca).length;

  const formatWaktu = (waktu) => {
    const d = new Date(waktu);
    const now = new Date();
    const diffMs = now - d;
    const diffMnt = Math.floor(diffMs / 60000);
    const diffJam = Math.floor(diffMs / 3600000);
    const diffHari = Math.floor(diffMs / 86400000);
    if (diffMnt < 60) return `${diffMnt} menit lalu`;
    if (diffJam < 24) return `${diffJam} jam lalu`;
    if (diffHari < 7) return `${diffHari} hari lalu`;
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Notifikasi</h1>
          <p className="page-subtitle">
            {unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca` : 'Semua notifikasi telah dibaca'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="btn-secondary btn btn-sm">
            <BellOff className="w-4 h-4" /> Tandai Semua Dibaca
          </button>
        )}
        {filtered.length > 0 && (
          <button
            onClick={deleteAllNotif}
            className="btn-secondary btn btn-sm text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            title={`Hapus ${filtered.length} notifikasi yang ditampilkan`}
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Hapus {filter === 'semua' ? 'Semua' : filter === 'belum_dibaca' ? 'Belum Dibaca' : 'Sudah Dibaca'}</span>
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-0 mb-5 border-b border-surface-border">
        {[
          { key: 'semua', label: 'Semua', count: notifications.length },
          { key: 'belum_dibaca', label: 'Belum Dibaca', count: unreadCount },
          { key: 'dibaca', label: 'Sudah Dibaca', count: notifications.length - unreadCount },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={clsx(
              'flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
              filter === t.key
                ? 'border-navy-800 text-navy-800 dark:border-amber-400 dark:text-amber-400 font-semibold'
                : 'border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-200'
            )}
          >
            {t.label}
            <span className={clsx('px-1.5 py-0.5 rounded-md text-xs', filter === t.key ? 'bg-navy-800 dark:bg-amber-400 text-white dark:text-zinc-900 font-semibold' : 'bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400')}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Notifications list */}
      <div className="card divide-y divide-zinc-200 dark:divide-zinc-800">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-14 h-14 bg-gray-100 dark:bg-zinc-800 rounded-full flex items-center justify-center mb-4">
              <BellOff className="w-7 h-7 text-gray-300 dark:text-zinc-500" />
            </div>
            <h3 className="font-display font-semibold text-gray-600 dark:text-zinc-300 text-base">Tidak Ada Notifikasi</h3>
            <p className="text-sm text-gray-400 dark:text-zinc-500 mt-1">
              {filter === 'belum_dibaca' ? 'Semua notifikasi sudah dibaca.' : 'Belum ada notifikasi untuk ditampilkan.'}
            </p>
          </div>
        ) : filtered.map(n => {
          const Icon = tipeIcon[n.tipe] || Bell;
          const read = Boolean(n.dibaca);
          const destinationLabel = getNotificationDestinationLabel(n, currentUser);
          return (
            <div
              key={n.id}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleNotificationClick(n);
                }
              }}
              onClick={() => handleNotificationClick(n)}
              className={clsx(
                'group px-6 py-4 flex items-start gap-4 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors cursor-pointer select-none',
                !read && 'bg-blue-50/40 dark:bg-blue-950/20'
              )}
            >
              {/* Icon */}
              <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform ', tipeColorClass[n.tipe] || 'bg-gray-100 dark:bg-zinc-800 text-gray-400 dark:text-zinc-400')}>
                <Icon className="w-5 h-5" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <p className={clsx('text-sm leading-tight transition-colors group-hover:text-navy-700 dark:group-hover:text-amber-400', !read ? 'font-semibold text-zinc-900 dark:text-white' : 'font-medium text-gray-700 dark:text-zinc-300')}>
                    {n.judul}
                  </p>
                  <span className="text-xs text-gray-400 dark:text-zinc-500 flex-shrink-0">{formatWaktu(n.waktu)}</span>
                </div>
                <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1 leading-relaxed">{n.pesan}</p>
                
                {/* Destination hint button */}
                <div className="mt-3 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-navy-600 dark:text-amber-400 group-hover:underline">
                    Buka {destinationLabel}
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>

              {/* Action: toggle read + delete + chevron */}
              <div className="flex items-center gap-1 flex-shrink-0 mt-1">
                <button
                  type="button"
                  onClick={(e) => handleToggleRead(e, n)}
                  title={read ? 'Tandai belum dibaca' : 'Tandai sudah dibaca'}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-navy-700 dark:hover:text-amber-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60 transition-colors"
                >
                  {read ? (
                    <Check className="w-4 h-4 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200" />
                  ) : (
                    <div className="w-2.5 h-2.5 rounded-full bg-status-blue ring-4 ring-blue-100 dark:ring-blue-900/40" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={(e) => deleteNotif(e, n.id)}
                  title="Hapus notifikasi ini"
                  className="p-1.5 rounded-lg text-zinc-300 dark:text-zinc-600 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <X className="w-4 h-4" />
                </button>
                <ChevronRight className="w-4 h-4 text-zinc-300 dark:text-zinc-600 group-hover:text-navy-700 dark:group-hover:text-amber-400 group-hover:translate-x-0.5 transition-colors" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
