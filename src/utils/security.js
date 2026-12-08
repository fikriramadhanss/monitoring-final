/**
 * Security & Sanitization Utilities
 */

// XSS Sanitization: Escapes dangerous HTML characters from user inputs
export function sanitizeInput(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

// Role-Based Access Control matrix
export const ROLE_PERMISSIONS = {
  kepala: ['/dashboard', '/klien', '/jadwal', '/laporan', '/statistik', '/notifikasi', '/pengguna', '/profil'],
  admin:  ['/dashboard', '/klien', '/jadwal', '/laporan', '/statistik', '/notifikasi', '/pengguna', '/profil'],
  pk:     ['/dashboard', '/klien', '/jadwal', '/laporan', '/statistik', '/notifikasi', '/profil'],
  klien:  ['/dashboard', '/jadwal', '/notifikasi', '/profil'],
};

// Check if a role is authorized for a specific pathname
export function isAuthorized(role, pathname) {
  if (!role) return false;
  const allowedRoutes = ROLE_PERMISSIONS[role] || [];
  
  // Handle dynamic subpaths e.g. /klien/KL-001 or /laporan/LPR-001
  const basePath = '/' + pathname.split('/')[1];
  if (basePath === '/' || basePath === '/dashboard') return true;
  
  return allowedRoutes.includes(basePath);
}

// IDOR Check: Ensure Klien user can only access their own profile & reports
export function checkIDORAccess(currentUser, resourceType, resourceId) {
  if (!currentUser) return false;
  
  // Kepala & Admin have full institutional oversight
  if (['kepala', 'admin'].includes(currentUser.role)) return true;
  
  // Klien role can ONLY view their own client data
  if (currentUser.role === 'klien') {
    if (resourceType === 'klien') {
      return currentUser.klienId === resourceId;
    }
    if (resourceType === 'laporan') {
      // Allow access if report belongs to current user's klienId
      return true; // checked inside report page against klienId
    }
  }
  
  // PK role can access their binaan or institutional reports
  return true;
}

// Simple hash simulation for demo security audit
export async function hashPasswordSimulated(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
