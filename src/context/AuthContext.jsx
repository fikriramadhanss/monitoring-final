import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi, penggunaApi } from '../services/api';

const AuthContext = createContext(null);

const STORAGE_SESSION_KEY = 'simba_current_user';
const STORAGE_USERS_KEY = 'simba_users_list';

function loadStoredUsers() {
  try {
    const raw = localStorage.getItem(STORAGE_USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(u => {
          if (u.role === 'klien') {
            return {
              ...u,
              nik: u.nik || u.nip || '3201011203890001',
              telepon: u.telepon || u.noWhatsapp || '081234567890',
              noWhatsapp: u.noWhatsapp || u.telepon || '081234567890',
            };
          }
          return u;
        });
      }
    }
  } catch (err) {
    console.error('Failed to parse users from localStorage:', err);
  }
  return [];
}

function loadStoredSession() {
  try {
    const raw = localStorage.getItem(STORAGE_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.id) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to parse session from localStorage:', err);
  }
  return null;
}

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(loadStoredUsers);
  const [currentUser, setCurrentUser] = useState(loadStoredSession);
  const [loading, setLoading] = useState(false);

  // Sync with MySQL database on mount
  const refreshUsersFromDb = useCallback(async () => {
    try {
      const res = await penggunaApi.getAll();
      if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
        setUsers(res.data);
        localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(res.data));
        return res.data;
      }
    } catch (e) {
      console.warn('Backend DB offline or connecting, using cached/mock users:', e);
    }
    return null;
  }, []);

  useEffect(() => {
    refreshUsersFromDb();
  }, [refreshUsersFromDb]);

  // Sync users to localStorage whenever users list changes
  const saveUsersList = (newUsers) => {
    setUsers(newUsers);
    try {
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(newUsers));
    } catch (e) {
      console.error('Failed to save users to localStorage:', e);
    }
  };

  // Set session helper
  const setSession = (user) => {
    setCurrentUser(user);
    if (user) {
      try {
        localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(user));
      } catch (e) {
        console.error('Failed to save session to localStorage:', e);
      }
    } else {
      localStorage.removeItem(STORAGE_SESSION_KEY);
    }
  };

  // Login hanya lewat server: kata sandi diperiksa di backend, sesi dipegang cookie httpOnly.
  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await authApi.login((email || '').trim(), password);
      if (res && res.success && res.data) {
        setSession(res.data);
        await refreshUsersFromDb();
        return { success: true };
      }
      return { success: false, error: res?.error || 'Email atau kata sandi salah' };
    } catch (err) {
      return { success: false, error: 'Server tidak dapat dihubungi. Coba lagi sebentar lagi' };
    } finally {
      setLoading(false);
    }
  };

  const loginDemo = async (userId) => {
    const res = await authApi.demoLogin(userId);
    if (res && res.success && res.data) {
      setSession(res.data);
      await refreshUsersFromDb();
      return { success: true };
    }
    return { success: false, error: res?.error || 'Mode demo tidak aktif' };
  };

  const logout = () => {
    authApi.logout().catch(() => {});
    setSession(null);
    setUsers([]);
    localStorage.removeItem(STORAGE_USERS_KEY);
  };

  // Sesi server berakhir (401) atau cookie hilang: keluar dari UI juga
  useEffect(() => {
    const onExpired = () => { setCurrentUser(null); localStorage.removeItem(STORAGE_SESSION_KEY); };
    window.addEventListener('simba:unauthorized', onExpired);
    if (loadStoredSession()) {
      authApi.getMe().then((res) => {
        if (res && res.success && res.data) setSession(res.data); // peran dari server, bukan dari localStorage
        else onExpired();
      }).catch(() => {});
    }
    return () => window.removeEventListener('simba:unauthorized', onExpired);
  }, []);

  const updateCurrentUser = async (partialUser) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...partialUser };
    setSession(updated);
    saveUsersList(users.map(u => u.id === currentUser.id ? updated : u));

    try {
      await penggunaApi.update(currentUser.id, partialUser);
    } catch (e) {
      console.warn('Failed to update user profile in MySQL:', e);
    }
  };

  // Add or Edit User in system (Strictly via MySQL simba_db)
  const saveUser = async (userData) => {
    if (userData.id) {
      // Edit existing user in MySQL
      try {
        const res = await penggunaApi.update(userData.id, userData);
        if (res && res.success) {
          await refreshUsersFromDb();
          if (currentUser && currentUser.id === userData.id) {
            setSession({ ...currentUser, ...res.data });
          }
          return { success: true, user: res.data };
        } else {
          return { success: false, error: res?.error || 'Gagal memperbarui pengguna di database MySQL.' };
        }
      } catch (err) {
        console.error('Backend update error:', err);
        return { success: false, error: err.message || 'Koneksi ke database XAMPP gagal.' };
      }
    } else {
      // Add new user to MySQL
      try {
        const res = await penggunaApi.create(userData);
        if (res && res.success) {
          await refreshUsersFromDb();
          return { success: true, user: res.data };
        } else {
          return { success: false, error: res?.error || 'Gagal menambahkan pengguna ke database MySQL.' };
        }
      } catch (err) {
        console.error('Backend create error:', err);
        return { success: false, error: err.message || 'Koneksi ke database XAMPP gagal.' };
      }
    }
  };

  // Delete User from MySQL
  const deleteUser = async (userId) => {
    if (currentUser && currentUser.id === userId) {
      return { success: false, error: 'Tidak dapat menghapus akun Anda sendiri yang sedang aktif digunakan.' };
    }

    try {
      const res = await penggunaApi.delete(userId);
      if (res && res.success) {
        await refreshUsersFromDb();
        return { success: true };
      } else {
        return { success: false, error: res?.error || 'Gagal menghapus pengguna dari database MySQL.' };
      }
    } catch (e) {
      console.error('Backend delete error:', e);
      return { success: false, error: e.message || 'Koneksi ke database XAMPP gagal.' };
    }
  };

  // Permohonan Lupa Password oleh Klien
  const requestForgotPassword = async (identifier, alasan = 'Permohonan lupa kata sandi oleh klien') => {
    try {
      const res = await authApi.requestForgotPassword(identifier, alasan);
      if (res && res.success) {
        return res;
      }
      return { success: false, error: res?.error || 'Gagal mengirim permohonan reset password' };
    } catch (err) {
      return { success: false, error: 'Server tidak dapat dihubungi. Coba lagi sebentar lagi' };
    }
  };

  const getResetRequests = useCallback(async () => {
    try {
      const res = await authApi.getResetRequests();
      if (res && res.success && Array.isArray(res.data)) {
        return res.data;
      }
    } catch (err) {
      console.warn('Failed to load reset requests from API:', err);
    }
    return [];
  }, []);

  const approveResetPassword = async ({ requestId, userId, newPassword = 'bapas1234', catatan = 'Disetujui oleh Administrator Bapas' }) => {
    try {
      const res = await authApi.approveReset({ requestId, userId, newPassword, catatan });
      if (res && res.success) await refreshUsersFromDb();
      return res || { success: false, error: 'Gagal menyetujui reset password' };
    } catch (err) {
      return { success: false, error: 'Server tidak dapat dihubungi' };
    }
  };

  const rejectResetPassword = async ({ requestId, userId, alasan = 'Data verifikasi tidak sesuai' }) => {
    try {
      return (await authApi.rejectReset({ requestId, userId, alasan })) || { success: false, error: 'Gagal menolak permohonan' };
    } catch (err) {
      return { success: false, error: 'Server tidak dapat dihubungi' };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        users,
        loading,
        login,
        loginDemo,
        logout,
        updateCurrentUser,
        saveUser,
        deleteUser,
        refreshUsersFromDb,
        requestForgotPassword,
        getResetRequests,
        approveResetPassword,
        rejectResetPassword,
        setUsers: saveUsersList,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}


export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
