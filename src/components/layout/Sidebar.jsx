import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useAccessControl } from '../../context/AccessControlContext';
import clsx from 'clsx';
import {
  LayoutDashboard, Users, CalendarDays, FileText,
  BarChart3, ShieldCheck, Bell, Settings, ChevronRight,
  BookOpen, X
} from 'lucide-react';
import Logo from '../common/Logo';

const navGroups = [
  {
    label: 'Utama',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    ],
  },
  {
    label: 'Pengelolaan Klien',
    items: [
      { to: '/klien', icon: Users, label: 'Klien Pemasyarakatan' },
      { to: '/jadwal', icon: CalendarDays, label: 'Jadwal Bimbingan' },
      { to: '/laporan', icon: FileText, label: 'Laporan Bimbingan' },
    ],
  },
  {
    label: 'Monitoring',
    items: [
      { to: '/statistik', icon: BarChart3, label: 'Rekap & Statistik' },
      { to: '/notifikasi', icon: Bell, label: 'Notifikasi' },
    ],
  },
  {
    label: 'Administrasi',
    roles: ['admin', 'kepala'],
    items: [
      { to: '/pengguna', icon: ShieldCheck, label: 'Manajemen Pengguna', roles: ['admin', 'kepala'] },
    ],
  },
];

export default function Sidebar({ mobileOpen = false, onCloseMobile }) {
  const { currentUser } = useAuth();
  const { isDark } = useTheme();
  const { canAccess } = useAccessControl();
  const role = currentUser?.role || 'pk';

  const isItemPermitted = (item) => {
    // If role has static role constraint (e.g. role 'admin' for /pengguna)
    if (item.roles && !item.roles.includes(role)) {
      return false;
    }
    // Dynamic permission configured by Administrator in Database
    return canAccess(role, item.to);
  };

  const sidebarContent = (
    <aside className="w-60 flex-shrink-0 bg-white dark:bg-[#0f0f10] border-r border-zinc-200 dark:border-zinc-800 flex flex-col h-full shadow-sidebar transition-colors duration-200">
      {/* Brand & Mobile Close Button */}
      <div className="px-5 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
        <Logo variant="full" theme={isDark ? "dark" : "light"} size="md" />

        {/* Mobile close button */}
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded text-zinc-500 hover:text-zinc-900 dark:text-navy-300 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-navy-700 transition-colors"
            aria-label="Tutup Menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-5">
        {navGroups.map((group) => {
          if (group.roles && !group.roles.includes(role)) return null;

          const visibleItems = group.items.filter(isItemPermitted);
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.label}>
              <p className="text-[11px] font-semibold   text-zinc-400 dark:text-navy-500 px-3 mb-1.5">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {visibleItems.map(({ to, icon: Icon, label }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      onClick={() => onCloseMobile && onCloseMobile()}
                      className={({ isActive }) =>
                        clsx(
                          'flex items-center gap-3 px-3 py-2 rounded text-sm font-medium transition-colors duration-150',
                          isActive
                            ? 'bg-amber-500/10 text-amber-900 dark:bg-navy-700 dark:text-white font-semibold'
                            : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-navy-300 dark:hover:bg-navy-700/60 dark:hover:text-white'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon className={clsx('w-4 h-4 flex-shrink-0', isActive ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400 dark:text-navy-400')} />
                          <span className="flex-1">{label}</span>
                          {isActive && <ChevronRight className="w-3 h-3 text-amber-600 dark:text-navy-400" />}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* User Footer */}
      <div className="px-3 pb-4 border-t border-zinc-200 dark:border-zinc-800/80 pt-3">
        <NavLink
          to="/profil"
          onClick={() => onCloseMobile && onCloseMobile()}
          className={({ isActive }) =>
            clsx(
              'flex items-center gap-3 px-3 py-2 rounded transition-colors duration-150',
              isActive ? 'bg-zinc-100 dark:bg-navy-700' : 'hover:bg-zinc-100 dark:hover:bg-navy-700/60'
            )
          }
        >
          <div className="w-7 h-7 rounded-full bg-amber-500 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-semibold">
              {currentUser?.nama?.charAt(0) || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-zinc-800 dark:text-white text-xs font-medium truncate">{currentUser?.nama}</p>
            <p className="text-zinc-500 dark:text-navy-400 text-[11px] truncate">{currentUser?.roleLabel}</p>
          </div>
          <Settings className="w-3.5 h-3.5 text-zinc-400 dark:text-navy-400 flex-shrink-0" />
        </NavLink>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex h-full">
        {sidebarContent}
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50  transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
