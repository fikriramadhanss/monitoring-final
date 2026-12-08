import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAccessControl } from '../../context/AccessControlContext';
import { isAuthorized } from '../../utils/security';
import { ShieldAlert, Lock } from 'lucide-react';

export default function RoleGuard({ children, allowedRoles }) {
  const { currentUser } = useAuth();
  const { canAccess } = useAccessControl();
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // Administrator always has unrestricted system access
  if (currentUser.role === 'admin') {
    return children;
  }

  // 1. Dynamic permission check configured by Administrator in Database
  const isFeatureAllowedByAdmin = canAccess(currentUser.role, location.pathname);

  // 2. Static role guard fallback check
  const hasBaseRoleAccess = allowedRoles
    ? allowedRoles.includes(currentUser.role)
    : isAuthorized(currentUser.role, location.pathname);

  if (!isFeatureAllowedByAdmin || !hasBaseRoleAccess) {
    const isExplicitlyDisabled = !isFeatureAllowedByAdmin;

    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center animate-fadeIn">
        <div className="w-16 h-16 bg-red-50 dark:bg-red-950/40 rounded-2xl flex items-center justify-center mb-4 text-status-red border border-red-200 dark:border-red-900/60 shadow-sm">
          {isExplicitlyDisabled ? <Lock className="w-8 h-8" /> : <ShieldAlert className="w-8 h-8" />}
        </div>
        <h2 className="font-display font-semibold text-navy-800 dark:text-white text-xl mb-1.5">
          {isExplicitlyDisabled ? 'Akses Fitur Dinonaktifkan oleh Administrator' : 'Otorisasi Tidak Mencukupi'}
        </h2>
        <p className="text-sm text-gray-600 dark:text-zinc-400 max-w-lg leading-relaxed mb-6">
          {isExplicitlyDisabled ? (
            <>
              Administrator Balai Pemasyarakatan telah membatasi kewenangan akses ke modul{' '}
              <strong className="text-navy-900 dark:text-white font-mono">{location.pathname}</strong>{' '}
              untuk peran <strong>{currentUser.roleLabel || currentUser.role}</strong>. Fitur ini tidak dapat dibuka hingga diaktifkan kembali oleh Administrator.
            </>
          ) : (
            <>
              Akun Anda tidak memiliki kewenangan kedinasan untuk mengakses modul{' '}
              <strong className="text-navy-900 dark:text-white font-mono">{location.pathname}</strong>.
            </>
          )}
        </p>
        <button
          onClick={() => window.location.href = '/dashboard'}
          className="btn-navy btn px-6 py-3 shadow-sm"
        >
          Kembali ke Dashboard Utama
        </button>
      </div>
    );
  }

  return children;
}
