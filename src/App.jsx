import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AccessControlProvider } from './context/AccessControlContext';
import { ThemeProvider } from './context/ThemeContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import RoleGuard from './components/common/RoleGuard';
import AppLayout from './components/layout/AppLayout';

// Pages
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import DaftarKlienPage from './pages/DaftarKlienPage';
import DetailKlienPage from './pages/DetailKlienPage';
import JadwalPage from './pages/JadwalPage';
import FormLaporanPage from './pages/FormLaporanPage';
import DaftarLaporanPage from './pages/DaftarLaporanPage';
import RekapStatistikPage from './pages/RekapStatistikPage';
import ManajemenPenggunaPage from './pages/ManajemenPenggunaPage';
import NotifikasiPage from './pages/NotifikasiPage';
import ProfilPage from './pages/ProfilPage';

function ProtectedRoutes() {
  const { currentUser } = useAuth();
  if (!currentUser) return <Navigate to="/login" replace />;

  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        
        <Route path="/klien" element={
          <RoleGuard allowedRoles={['kepala', 'pk', 'admin']}>
            <DaftarKlienPage />
          </RoleGuard>
        } />
        
        <Route path="/klien/:id" element={
          <RoleGuard allowedRoles={['kepala', 'pk', 'admin', 'klien']}>
            <DetailKlienPage />
          </RoleGuard>
        } />
        
        <Route path="/jadwal" element={<JadwalPage />} />
        
        <Route path="/laporan/baru" element={
          <RoleGuard allowedRoles={['pk', 'admin']}>
            <FormLaporanPage />
          </RoleGuard>
        } />
        
        <Route path="/laporan/:id" element={
          <RoleGuard allowedRoles={['kepala', 'pk', 'admin']}>
            <FormLaporanPage />
          </RoleGuard>
        } />
        
        <Route path="/laporan" element={
          <RoleGuard allowedRoles={['kepala', 'pk', 'admin']}>
            <DaftarLaporanPage />
          </RoleGuard>
        } />
        
        <Route path="/statistik" element={
          <RoleGuard allowedRoles={['kepala', 'pk', 'admin']}>
            <RekapStatistikPage />
          </RoleGuard>
        } />
        
        <Route path="/pengguna" element={
          <RoleGuard allowedRoles={['kepala', 'admin']}>
            <ManajemenPenggunaPage />
          </RoleGuard>
        } />
        
        <Route path="/notifikasi" element={<NotifikasiPage />} />
        <Route path="/profil" element={<ProfilPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AppLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <BrowserRouter>
          <AuthProvider>
            <AccessControlProvider>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/*" element={<ProtectedRoutes />} />
              </Routes>
            </AccessControlProvider>
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
