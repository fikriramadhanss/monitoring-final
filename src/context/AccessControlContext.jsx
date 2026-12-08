import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { pengaturanApi } from '../services/api';

const AccessControlContext = createContext(null);

const STORAGE_KEY = 'simba_role_permissions';

export const DEFAULT_PERMISSIONS = {
  kepala: ['/dashboard', '/klien', '/jadwal', '/laporan', '/statistik', '/notifikasi', '/pengguna'],
  pk:     ['/dashboard', '/klien', '/jadwal', '/laporan', '/statistik', '/notifikasi'],
  klien:  ['/dashboard', '/jadwal', '/notifikasi'],
  admin:  ['/dashboard', '/klien', '/jadwal', '/laporan', '/statistik', '/notifikasi', '/pengguna'],
};

export const ALL_FEATURES = [
  { id: 'dashboard', path: '/dashboard', label: 'Dashboard Utama', desc: 'Ringkasan data pembinaan, aktivitas, dan jadwal hari ini' },
  { id: 'klien', path: '/klien', label: 'Klien Pemasyarakatan', desc: 'Data induk klien, riwayat pembinaan, dan detail berkas' },
  { id: 'jadwal', path: '/jadwal', label: 'Jadwal Bimbingan', desc: 'Kalender sesi bimbingan, permohonan jadwal, dan persetujuan (ACC)' },
  { id: 'laporan', path: '/laporan', label: 'Laporan Bimbingan', desc: 'Penyusunan laporan pembimbingan, verifikasi, dan persetujuan' },
  { id: 'statistik', path: '/statistik', label: 'Rekap & Statistik', desc: 'Grafik monitoring kasus, kepatuhan wajib lapor, dan analisis data' },
  { id: 'notifikasi', path: '/notifikasi', label: 'Notifikasi Sistem', desc: 'Pemberitahuan real-time permohonan jadwal dan status laporan' },
  { id: 'pengguna', path: '/pengguna', label: 'Manajemen Pengguna', desc: 'Pengelolaan akun pengguna dan matriks hak akses' },
];

function loadStoredPermissions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          ...DEFAULT_PERMISSIONS,
          ...parsed,
          admin: DEFAULT_PERMISSIONS.admin, // Administrator always retains full access
        };
      }
    }
  } catch (err) {
    console.error('Failed to parse permissions from localStorage:', err);
  }
  return DEFAULT_PERMISSIONS;
}

export function AccessControlProvider({ children }) {
  const [permissions, setPermissions] = useState(loadStoredPermissions);
  const [loading, setLoading] = useState(false);

  // Sync from MySQL database on mount
  const refreshPermissions = useCallback(async () => {
    try {
      const res = await pengaturanApi.get('role_permissions');
      if (res && res.success && res.data) {
        const merged = {
          ...DEFAULT_PERMISSIONS,
          ...res.data,
          admin: DEFAULT_PERMISSIONS.admin,
        };
        setPermissions(merged);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        return merged;
      }
    } catch (e) {
      console.warn('Gagal memuat hak akses fitur dari MySQL, menggunakan cache:', e);
    }
    return null;
  }, []);

  useEffect(() => {
    refreshPermissions();
  }, [refreshPermissions]);

  // Check if role can access a given route
  const canAccess = useCallback((role, path) => {
    if (!role) return false;
    // Administrator always has access
    if (role === 'admin') return true;

    // Public / generic profile routes always accessible to logged in users
    if (!path || path === '/profil' || path === '/login') return true;

    // Extract base path (e.g. /klien/KL-001 -> /klien)
    const segments = path.split('/').filter(Boolean);
    const basePath = '/' + (segments[0] || 'dashboard');

    if (basePath === '/' || basePath === '/dashboard') {
      const allowed = permissions[role] || DEFAULT_PERMISSIONS[role] || [];
      return allowed.includes('/dashboard');
    }

    const roleAllowed = permissions[role] || DEFAULT_PERMISSIONS[role] || [];
    return roleAllowed.includes(basePath);
  }, [permissions]);

  // Save updated permissions to MySQL and local cache
  const updatePermissions = async (newPermissions) => {
    setLoading(true);
    const sanitized = {
      ...newPermissions,
      admin: DEFAULT_PERMISSIONS.admin, // Admin always stays full access
    };

    setPermissions(sanitized);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    } catch (e) {}

    try {
      const res = await pengaturanApi.save('role_permissions', sanitized);
      setLoading(false);
      if (res && res.success) {
        return { success: true };
      } else {
        return { success: false, error: res?.error || 'Gagal menyimpan ke database' };
      }
    } catch (err) {
      setLoading(false);
      console.error('Error saving permissions to backend:', err);
      return { success: false, error: err.message || 'Koneksi ke database XAMPP gagal' };
    }
  };

  // Reset to default institutional permissions
  const resetToDefault = async () => {
    return await updatePermissions(DEFAULT_PERMISSIONS);
  };

  return (
    <AccessControlContext.Provider
      value={{
        permissions,
        loading,
        canAccess,
        updatePermissions,
        resetToDefault,
        refreshPermissions,
      }}
    >
      {children}
    </AccessControlContext.Provider>
  );
}

export function useAccessControl() {
  const ctx = useContext(AccessControlContext);
  if (!ctx) throw new Error('useAccessControl must be used within AccessControlProvider');
  return ctx;
}
