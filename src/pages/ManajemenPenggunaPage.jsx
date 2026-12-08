import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useAccessControl, ALL_FEATURES, DEFAULT_PERMISSIONS } from '../context/AccessControlContext';
import StatusBadge from '../components/ui/StatusBadge';
import { ConfirmModal } from '../components/ui/Modal';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import {
  ShieldCheck, Plus, Search, Edit2, Trash2, UserCheck,
  CheckCircle2, AlertCircle, Info, KeyRound, UserX, RefreshCw,
  Lock, Unlock, ShieldAlert, Check, X, RotateCcw, Save, Users,
  Sliders, Sparkles, Paperclip, FileText, UploadCloud, Download
} from 'lucide-react';
import clsx from 'clsx';

const ROLES = [
  { value: 'kepala', label: 'Kepala Bapas' },
  { value: 'pk', label: 'Pembimbing Kemasyarakatan' },
  { value: 'admin', label: 'Administrator' },
  { value: 'klien', label: 'Klien Pemasyarakatan' },
];

export const PILIHAN_KASUS = [
  'Narkotika (UU No. 35/2009)',
  'Pencurian / Curanmor (Pasal 362/363 KUHP)',
  'Penipuan & Penggelapan (Pasal 378/372 KUHP)',
  'Penganiayaan & Kekerasan (Pasal 351 KUHP)',
  'KDRT (Kekerasan Dalam Rumah Tangga)',
  'Perlindungan Anak (UU No. 35/2014)',
  'Korupsi & Tipikor',
  'Tindak Pidana Umum Lainnya',
  'Tindak Pidana Khusus Lainnya',
];

export const KATEGORI_DOKUMEN = [
  'Putusan Pengadilan',
  'Surat Keputusan (SK PB/CB/CMB)',
  'Litmas Awal Pembinaan',
  'Kartu Identitas (KTP / KK)',
  'Surat Jaminan / Pernyataan Keluarga',
  'Dokumen Pendukung Lainnya',
];

const roleBadge = {
  kepala: 'badge-blue',
  pk: 'badge-green',
  admin: 'badge-yellow',
  klien: 'badge-gray',
};

// Official WhatsApp direct chat URL helper
export const getWhatsAppLink = (phone) => {
  if (!phone) return '#';
  let cleaned = String(phone).replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }
  return `https://wa.me/${cleaned}`;
};

export const getKlienPhone = (u) => {
  if (!u) return '';
  if (u.telepon) return u.telepon;
  if (u.noWhatsapp) return u.noWhatsapp;
  if (u.no_whatsapp) return u.no_whatsapp;
  if (u.klien_telepon) return u.klien_telepon;
  if (u.email) {
    if (u.email.endsWith('@klien.simba.go.id')) {
      return u.email.replace('@klien.simba.go.id', '');
    }
    if (!u.email.includes('@')) {
      return u.email;
    }
  }
  return u.role === 'klien' ? '' : '';
};

function WhatsAppIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
    </svg>
  );
}

export default function ManajemenPenggunaPage() {
  const { users, currentUser, saveUser, deleteUser, refreshUsersFromDb, getResetRequests, approveResetPassword, rejectResetPassword } = useAuth();
  const { permissions, updatePermissions, resetToDefault } = useAccessControl();

  // Tab State: 'pengguna' | 'hak-akses'
  const [activeMainTab, setActiveMainTab] = useState('pengguna');

  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  // Password Reset Approval State (Sistem Bapas)
  const [resetRequests, setResetRequests] = useState([]);
  const [resetModalTarget, setResetModalTarget] = useState(null);
  const [resetRequestItem, setResetRequestItem] = useState(null);
  const [newPasswordInput, setNewPasswordInput] = useState('bapas1234');
  const [resetAdminNote, setResetAdminNote] = useState('Disetujui oleh Administrator Bapas');
  const [resetSubmitting, setResetSubmitting] = useState(false);

  const loadResetRequests = useCallback(async () => {
    if (!getResetRequests) return;
    try {
      const data = await getResetRequests();
      if (Array.isArray(data)) {
        setResetRequests(data);
      }
    } catch (e) {
      console.warn('Gagal memuat permohonan reset kata sandi:', e);
    }
  }, [getResetRequests]);

  useEffect(() => {
    loadResetRequests();
  }, [loadResetRequests]);

  const pendingResets = useMemo(() => {
    if (!Array.isArray(resetRequests)) return [];
    return resetRequests.filter((r) => r && r.status === 'menunggu_persetujuan');
  }, [resetRequests]);

  const handleOpenResetModal = (user) => {
    if (!user) return;
    const matchingReq = pendingResets.find((r) => r && (r.user_id === user.id || (r.nama && user.nama && String(r.nama).toLowerCase() === String(user.nama).toLowerCase())));
    setResetModalTarget(user);
    setResetRequestItem(matchingReq || null);
    setNewPasswordInput('bapas1234');
    setResetAdminNote('Disetujui oleh Administrator Bapas');
  };

  const handleApproveReset = async () => {
    if (!resetModalTarget) return;
    setResetSubmitting(true);
    try {
      const res = await approveResetPassword({
        requestId: resetRequestItem?.id,
        userId: resetModalTarget.id,
        newPassword: newPasswordInput || 'bapas1234',
        catatan: resetAdminNote,
      });
      setResetSubmitting(false);
      if (res && res.success) {
        showAlert(`Permohonan reset kata sandi "${resetModalTarget.nama}" disetujui! Password direset ke: ${newPasswordInput || 'bapas1234'}`, 'success');
        setResetModalTarget(null);
        setResetRequestItem(null);
        await loadResetRequests();
        if (refreshUsersFromDb) refreshUsersFromDb();
      } else {
        showAlert(res?.error || 'Gagal menyetujui reset password', 'error');
      }
    } catch (err) {
      setResetSubmitting(false);
      showAlert('Terjadi kesalahan: ' + err.message, 'error');
    }
  };

  const handleRejectReset = async () => {
    if (!resetModalTarget) return;
    setResetSubmitting(true);
    try {
      const res = await rejectResetPassword({
        requestId: resetRequestItem?.id,
        userId: resetModalTarget.id,
        alasan: resetAdminNote || 'Data verifikasi tidak sesuai',
      });
      setResetSubmitting(false);
      if (res && res.success) {
        showAlert(`Permohonan reset password "${resetModalTarget.nama}" telah ditolak.`, 'info');
        setResetModalTarget(null);
        setResetRequestItem(null);
        await loadResetRequests();
      } else {
        showAlert(res?.error || 'Gagal menolak permohonan reset password', 'error');
      }
    } catch (err) {
      setResetSubmitting(false);
      showAlert('Terjadi kesalahan: ' + err.message, 'error');
    }
  };

  // Matrix State for Access Control
  const [matrix, setMatrix] = useState(() => ({ ...permissions }));
  const [savingMatrix, setSavingMatrix] = useState(false);

  useEffect(() => {
    if (permissions) {
      setMatrix(permissions);
    }
  }, [permissions]);

  const safeUsers = useMemo(() => (Array.isArray(users) ? users : []), [users]);

  // Safe Date Formatting Helpers
  const formatSafeDate = (val) => {
    if (!val) return 'Belum pernah';
    try {
      const str = String(val).replace(' ', 'T');
      const d = new Date(str);
      if (isNaN(d.getTime())) return String(val);
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return String(val);
    }
  };

  const formatSafeDateTime = (val) => {
    if (!val) return '—';
    try {
      const str = String(val).replace(' ', 'T');
      const d = new Date(str);
      if (isNaN(d.getTime())) return String(val);
      return d.toLocaleString('id-ID');
    } catch {
      return String(val);
    }
  };

  // Available PKs for dropdown selection
  const availablePks = useMemo(() => {
    return safeUsers.filter((u) => u && u.role === 'pk' && u.pkId);
  }, [safeUsers]);

  useEffect(() => {
    if (refreshUsersFromDb) {
      refreshUsersFromDb();
    }
  }, [refreshUsersFromDb]);

  const handleSyncDb = async () => {
    setIsSyncing(true);
    try {
      const data = await refreshUsersFromDb();
      if (data && Array.isArray(data)) {
        showAlert(`Sinkronisasi berhasil! ${data.length} akun dimuat langsung dari database XAMPP MySQL (simba_db).`, 'success');
      } else {
        showAlert('Database XAMPP terhubung dan data pengguna berhasil diperbarui.', 'success');
      }
    } catch (e) {
      showAlert('Gagal menghubungi database XAMPP: ' + e.message, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  // Notifications
  const [alert, setAlert] = useState(null); // { type: 'success' | 'error', message: string }

  // Modal states
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Form states
  const [newUser, setNewUser] = useState({
    nama: '',
    email: '',
    nip: '',
    nik: '',
    telepon: '',
    role: 'pk',
    jabatan: '',
    status: 'aktif',
    pkId: 'PK-001',
    klienId: '',
    jenisKasus: 'Narkotika (UU No. 35/2009)',
  });

  const [editForm, setEditForm] = useState({
    nama: '',
    email: '',
    nip: '',
    nik: '',
    telepon: '',
    role: 'pk',
    jabatan: '',
    status: 'aktif',
    pkId: '',
    klienId: '',
    jenisKasus: 'Narkotika (UU No. 35/2009)',
  });

  // Uploaded documents states
  const [newDocs, setNewDocs] = useState([]);
  const [editDocs, setEditDocs] = useState([]);
  const [docCategoryNew, setDocCategoryNew] = useState(KATEGORI_DOKUMEN[0]);
  const [docCategoryEdit, setDocCategoryEdit] = useState(KATEGORI_DOKUMEN[0]);

  // State deskripsi kasus lainnya
  const KASUS_LAINNYA = ['Tindak Pidana Umum Lainnya', 'Tindak Pidana Khusus Lainnya'];
  const isKasusLainnya = (val) => KASUS_LAINNYA.some(k => val && val.startsWith(k));
  const parseKasusBase = (val) => KASUS_LAINNYA.find(k => val && val.startsWith(k)) || val;
  const parseKasusDesc = (val) => {
    const base = KASUS_LAINNYA.find(k => val && val.startsWith(k));
    if (!base) return '';
    const rest = val.slice(base.length).replace(/^:\s*/, '');
    return rest;
  };
  const [newKasusLainnya, setNewKasusLainnya] = useState('');
  const [editKasusLainnya, setEditKasusLainnya] = useState('');

  const handleFileChange = (e, isEdit = false) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    files.forEach((file) => {
      if (file.size > 8 * 1024 * 1024) {
        showAlert(`Berkas "${file.name}" melebihi batas 8 MB.`, 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const docObj = {
          id: `DOC-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          nama: file.name,
          ukuran: file.size,
          tipe: file.type || 'application/octet-stream',
          kategori: isEdit ? docCategoryEdit : docCategoryNew,
          tanggal: new Date().toISOString().split('T')[0],
          fileUrl: reader.result,
        };
        if (isEdit) {
          setEditDocs((prev) => [...prev, docObj]);
        } else {
          setNewDocs((prev) => [...prev, docObj]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const showAlert = (message, type = 'success') => {
    setAlert({ message, type });
    setTimeout(() => {
      setAlert(null);
    }, 3500);
  };

  const filtered = useMemo(() => {
    return safeUsers.filter((u) => {
      if (!u) return false;
      const q = (search || '').toLowerCase().trim();
      if (q) {
        const matchNama = u.nama && String(u.nama).toLowerCase().includes(q);
        const matchEmail = u.email && String(u.email).toLowerCase().includes(q);
        const matchNip = u.nip != null && String(u.nip).includes(q);
        const matchNik = u.nik != null && String(u.nik).includes(q);
        const phone = getKlienPhone(u);
        const matchPhone = phone != null && String(phone).includes(q);
        const matchReg = u.klienId != null && String(u.klienId).toLowerCase().includes(q);
        const matchPk = u.pkId != null && String(u.pkId).toLowerCase().includes(q);
        if (!matchNama && !matchEmail && !matchNip && !matchNik && !matchPhone && !matchReg && !matchPk) {
          return false;
        }
      }
      if (filterRole && u.role !== filterRole) return false;
      if (filterStatus && u.status !== filterStatus) return false;
      return true;
    });
  }, [safeUsers, search, filterRole, filterStatus]);

  // Open Edit Modal
  const handleOpenEdit = (user) => {
    const isKlien = user.role === 'klien';
    setEditTarget(user);
    const savedKasus = user.jenisKasus || user.jenis_kasus || 'Narkotika (UU No. 35/2009)';
    setEditForm({
      nama: user.nama || '',
      email: user.email || '',
      nip: user.nip || '',
      nik: user.nik || (isKlien ? user.nip : '') || '',
      telepon: user.telepon || user.noWhatsapp || user.no_whatsapp || (user.email && !user.email.includes('@') ? user.email : '') || '',
      role: user.role || 'pk',
      jabatan: user.jabatan || '',
      status: user.status || 'aktif',
      pkId: user.pkId || '',
      klienId: user.klienId || '',
      jenisKasus: parseKasusBase(savedKasus),
    });
    setEditKasusLainnya(parseKasusDesc(savedKasus));
    setEditDocs(
      Array.isArray(user.dokumen)
        ? user.dokumen
        : typeof user.dokumen === 'string'
        ? JSON.parse(user.dokumen || '[]')
        : []
    );
  };

  // Submit Edit
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;

    const isKlien = editForm.role === 'klien';
    if (!editForm.nama.trim()) {
      showAlert('Nama lengkap pengguna wajib diisi.', 'error');
      return;
    }

    if (isKlien) {
      if (!editForm.telepon?.trim()) {
        showAlert('Nomor WhatsApp klien wajib diisi.', 'error');
        return;
      }
    } else {
      if (!editForm.email?.trim()) {
        showAlert('Alamat email kedinasan wajib diisi.', 'error');
        return;
      }
    }

    const roleObj = ROLES.find((r) => r.value === editForm.role);
    const cleanPhone = (editForm.telepon || '').replace(/\D/g, '');
    const finalEmail = isKlien
      ? (editForm.email && editForm.email.includes('@') ? editForm.email : `${cleanPhone || 'klien'}@klien.simba.go.id`)
      : editForm.email;

    // Gabungkan deskripsi kasus jika "Lainnya" dipilih
    const finalKasus = isKasusLainnya(editForm.jenisKasus) && editKasusLainnya.trim()
      ? `${editForm.jenisKasus}: ${editKasusLainnya.trim()}`
      : editForm.jenisKasus;

    const updatedUser = {
      ...editTarget,
      ...editForm,
      email: finalEmail,
      jenisKasus: isKlien ? finalKasus : '',
      telepon: editForm.telepon || '',
      noWhatsapp: editForm.telepon || '',
      nik: isKlien ? (editForm.nik || '') : '',
      nip: isKlien ? (editForm.nik || editForm.nip) : editForm.nip,
      pkId: isKlien ? editForm.pkId : editForm.pkId,
      jabatan: isKlien ? '' : editForm.jabatan, // Jabatan struktural dihapus untuk klien
      dokumen: isKlien ? editDocs : (editTarget.dokumen || []),
      roleLabel: roleObj ? roleObj.label : editForm.role,
    };

    const res = await saveUser(updatedUser);
    if (res && res.success) {
      window.dispatchEvent(new CustomEvent('simba:klien_updated'));
      showAlert(`Data pengguna "${updatedUser.nama}" berhasil diperbarui di database`, 'success');
      setEditTarget(null);
      setEditKasusLainnya('');
    } else {
      showAlert(res?.error || 'Gagal memperbarui pengguna.', 'error');
    }
  };

  // Submit Add
  const handleAdd = async (e) => {
    e.preventDefault();
    const isKlien = newUser.role === 'klien';

    if (!newUser.nama.trim()) {
      showAlert('Nama lengkap pengguna wajib diisi.', 'error');
      return;
    }

    if (isKlien) {
      if (!newUser.telepon?.trim()) {
        showAlert('Nomor WhatsApp klien wajib diisi.', 'error');
        return;
      }
      if (!newUser.pkId) {
        showAlert('Harap pilih Pembimbing Kemasyarakatan (PK) penanggung jawab.', 'error');
        return;
      }
    } else {
      if (!newUser.email?.trim()) {
        showAlert('Alamat email kedinasan wajib diisi.', 'error');
        return;
      }
    }

    const roleObj = ROLES.find((r) => r.value === newUser.role);
    const cleanPhone = (newUser.telepon || '').replace(/\D/g, '');
    const finalEmail = isKlien
      ? (newUser.email && newUser.email.includes('@') ? newUser.email : `${cleanPhone || 'klien'}@klien.simba.go.id`)
      : newUser.email;

    // Gabungkan deskripsi kasus jika "Lainnya" dipilih
    const finalKasus = isKasusLainnya(newUser.jenisKasus) && newKasusLainnya.trim()
      ? `${newUser.jenisKasus}: ${newKasusLainnya.trim()}`
      : newUser.jenisKasus;

    const createdData = {
      ...newUser,
      email: finalEmail,
      jenisKasus: isKlien ? finalKasus : '',
      telepon: newUser.telepon || '',
      noWhatsapp: newUser.telepon || '',
      nik: isKlien ? (newUser.nik || '') : '',
      nip: isKlien ? (newUser.nik || '') : newUser.nip,
      pkId: isKlien ? (newUser.pkId || 'PK-001') : (newUser.pkId || null),
      jabatan: isKlien ? '' : newUser.jabatan, // Jabatan struktural ditiadakan untuk klien
      dokumen: isKlien ? newDocs : [],
      roleLabel: roleObj ? roleObj.label : newUser.role,
    };

    const res = await saveUser(createdData);
    if (res && res.success) {
      window.dispatchEvent(new CustomEvent('simba:klien_updated'));
      showAlert(`Pengguna baru "${createdData.nama}" berhasil ditambahkan dan disinkronkan ke database`, 'success');
      setAddOpen(false);
      setNewDocs([]);
      setNewKasusLainnya('');
      setNewUser({
        nama: '',
        email: '',
        nip: '',
        nik: '',
        telepon: '',
        role: 'pk',
        jabatan: '',
        status: 'aktif',
        pkId: 'PK-001',
        klienId: '',
        jenisKasus: 'Narkotika (UU No. 35/2009)',
      });
    } else {
      showAlert(res?.error || 'Gagal menambahkan pengguna.', 'error');
    }
  };

  // Submit Delete
  const handleDelete = async () => {
    if (!deleteTarget) return;

    if (currentUser && currentUser.id === deleteTarget.id) {
      showAlert('Anda tidak dapat menghapus akun Anda sendiri yang sedang aktif digunakan.', 'error');
      setDeleteTarget(null);
      return;
    }

    const res = await deleteUser(deleteTarget.id);
    if (res && res.success) {
      showAlert(`Akun "${deleteTarget.nama}" berhasil dihapus dari sistem.`, 'success');
    } else {
      showAlert(res?.error || 'Gagal menghapus pengguna.', 'error');
    }
    setDeleteTarget(null);
  };

  // Matrix handlers
  const handleTogglePermission = (roleKey, featurePath) => {
    setMatrix((prev) => {
      const currentList = prev[roleKey] || [];
      const exists = currentList.includes(featurePath);
      const updatedList = exists
        ? currentList.filter((p) => p !== featurePath)
        : [...currentList, featurePath];
      return {
        ...prev,
        [roleKey]: updatedList,
      };
    });
  };

  const handlePresetDefault = () => {
    setMatrix({ ...DEFAULT_PERMISSIONS });
    showAlert('Matriks dikembalikan ke pengaturan default institusi Bapas.', 'info');
  };

  const handlePresetLockKepala = () => {
    setMatrix((prev) => ({
      ...prev,
      kepala: ['/dashboard', '/notifikasi'], // Lock out report, stats, clients, users
    }));
    showAlert('Fitur untuk Kepala Bapas dibatasi (Klien, Jadwal, Laporan, Statistik, & Pengguna dinonaktifkan).', 'info');
  };

  const handlePresetLockKlien = () => {
    setMatrix((prev) => ({
      ...prev,
      klien: ['/dashboard'], // Only dashboard
    }));
    showAlert('Fitur untuk Klien dibatasi ke Dashboard saja.', 'info');
  };

  const handleSaveMatrix = async () => {
    setSavingMatrix(true);
    const res = await updatePermissions(matrix);
    setSavingMatrix(false);
    if (res && res.success) {
      showAlert('Pengaturan hak akses fitur berhasil disimpan ke database XAMPP MySQL (simba_db) dan berlaku seketika', 'success');
    } else {
      showAlert(res?.error || 'Gagal menyimpan hak akses.', 'error');
    }
  };

  const setN = (k) => (e) => setNewUser((f) => ({ ...f, [k]: e.target.value }));
  const setE = (k) => (e) => setEditForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div>
      <div className="page-header flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
        <div>
          <h1 className="page-title">Manajemen Pengguna & Hak Akses</h1>
          <p className="page-subtitle">
            {safeUsers.length} akun terdaftar dalam basis data sistem SIMBA Bapas Kelas I Jakarta Timur-Utara
          </p>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            onClick={handleSyncDb}
            disabled={isSyncing}
            className="btn-secondary btn text-xs sm:text-sm py-2 px-3 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 shadow-sm"
            title="Sinkronkan data dengan phpMyAdmin / MySQL di XAMPP"
            id="btn-sync-db"
          >
            <RefreshCw className={clsx("w-4 h-4 text-primary-600 dark:text-amber-400", isSyncing && "animate-spin")} />
            <span>{isSyncing ? "Menyinkronkan..." : "Sinkron DB XAMPP"}</span>
          </button>
          {activeMainTab === 'pengguna' && (
            <button
              onClick={() => setAddOpen(true)}
              className="btn-primary btn"
              id="btn-tambah-pengguna"
            >
              <Plus className="w-4 h-4" /> Tambah Pengguna Baru
            </button>
          )}
        </div>
      </div>

      {/* Tab Navigation: Khusus Administrator */}
      {currentUser?.role === 'admin' && (
        <div className="flex border-b border-zinc-200 dark:border-zinc-800 mb-5 gap-2">
          <button
            onClick={() => setActiveMainTab('pengguna')}
            className={clsx(
              "flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors",
              activeMainTab === 'pengguna'
                ? "border-amber-600 text-amber-700 dark:border-amber-400 dark:text-amber-300 bg-amber-50/50 dark:bg-amber-950/20"
                : "border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            )}
            id="tab-manajemen-pengguna"
          >
            <Users className="w-4 h-4" />
            <span>Manajemen Akun Pengguna</span>
            <span className="text-xs bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md font-semibold">
              {safeUsers.length}
            </span>
          </button>
          <button
            onClick={() => setActiveMainTab('hak-akses')}
            className={clsx(
              "flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors",
              activeMainTab === 'hak-akses'
                ? "border-amber-600 text-amber-700 dark:border-amber-400 dark:text-amber-300 bg-amber-50/50 dark:bg-amber-950/20"
                : "border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            )}
            id="tab-hak-akses-fitur"
          >
            <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Pengaturan Hak Akses Fitur</span>
            <span className="text-[11px] bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-semibold px-2 py-0.5 rounded-md border border-amber-300 dark:border-amber-800">
              Khusus Administrator
            </span>
          </button>
        </div>
      )}

      {/* Alert Banner */}
      {alert && (
        <div
          className={clsx(
            'mb-5 p-4 rounded-lg border text-xs sm:text-sm font-medium flex items-center gap-3 transition-colors animate-fadeIn',
            alert.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-status-green dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
              : alert.type === 'info'
                ? 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-300'
                : 'bg-red-50 border-red-200 text-status-red dark:bg-red-950/40 dark:border-red-800 dark:text-red-300'
          )}
        >
          {alert.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : alert.type === 'info' ? (
            <Info className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{alert.message}</span>
        </div>
      )}

      {/* TAB 1: MANAJEMEN AKUN PENGGUNA */}
      {activeMainTab === 'pengguna' && (
        <div className="card">
          {/* Pending Password Reset Banner (Sistem Bapas) */}
          {pendingResets.length > 0 && (
            <div className="mx-5 mt-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center flex-shrink-0 border border-amber-300 dark:border-amber-700 shadow-inner">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-display font-semibold text-sm text-amber-900 dark:text-amber-200">
                      Permohonan Reset Password Klien ({pendingResets.length} Menunggu Persetujuan)
                    </h4>
                    <span className="text-[11px] bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 font-semibold px-1.5 py-0.2 rounded-full">
                      PENTING
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-300/90 mt-0.5">
                    Klien: <strong className="font-semibold">{pendingResets.map((r) => r?.nama || 'Klien').join(', ')}</strong> mengklik Lupa Password dan membutuhkan persetujuan Administrator Bapas.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {pendingResets.slice(0, 2).map((req) => {
                  if (!req) return null;
                  const targetUser = safeUsers.find((u) => u?.id === req.user_id) || { id: req.user_id, nama: req.nama || 'Klien', role: 'klien' };
                  return (
                    <button
                      key={req.id || Math.random()}
                      onClick={() => handleOpenResetModal(targetUser)}
                      className="btn bg-[#C9A227] hover:bg-[#B59120] text-[#141415] font-semibold text-xs py-1.5 px-3 flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Proses: {req.nama || 'Klien'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                className="input pl-9"
                placeholder="Cari nama, NIP/NIK, WhatsApp, atau email…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                id="search-pengguna-input"
              />
            </div>
            <select
              className="select w-auto min-w-48"
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
            >
              <option value="">Semua Peran</option>
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <select
              className="select w-auto min-w-36"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">Semua Status</option>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            {filtered.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="Tidak Ada Pengguna"
                description="Tidak ditemukan akun dengan filter pencarian tersebut."
              />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Pengguna</th>
                    <th>NIP / NIK</th>
                    <th>Jabatan / PK Bimbingan</th>
                    <th>Peran</th>
                    <th>Status</th>
                    <th>Terakhir Login</th>
                    <th className="text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => {
                    if (!u) return null;
                    const isCurrent = currentUser?.id === u.id;
                    const isKlien = u.role === 'klien';
                    const waNumber = getKlienPhone(u);
                    const assignedPk = availablePks.find((p) => p?.pkId === u.pkId);
                    const hasPendingReset = pendingResets.some((r) => r && (r.user_id === u.id || (r.nama && u.nama && String(r.nama).toLowerCase() === String(u.nama).toLowerCase())));
                    const safeId = String(u.id || '').toLowerCase();

                    return (
                      <tr key={u.id} className={clsx(isCurrent && 'bg-blue-50/30 dark:bg-blue-950/20')}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-navy-800 dark:bg-zinc-700 text-white flex items-center justify-center flex-shrink-0 text-xs font-semibold shadow-sm">
                              {u.nama?.charAt(0) || 'U'}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="font-semibold text-zinc-900 dark:text-white text-sm truncate">{u.nama}</p>
                                {isCurrent && (
                                  <span className="text-[11px] bg-navy-100 dark:bg-zinc-800 text-navy-800 dark:text-amber-400 font-semibold px-1.5 py-0.2 rounded border border-navy-300 dark:border-zinc-700">
                                    Anda
                                  </span>
                                )}
                              </div>
                              {waNumber ? (
                                <a
                                  href={getWhatsAppLink(waNumber)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:underline mt-0.5 group"
                                  title={`Buka chat WhatsApp ke ${waNumber}`}
                                >
                                  <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0  transition-transform" />
                                  <span>{waNumber}</span>
                                </a>
                              ) : (
                                <p className="text-[11px] text-gray-400 dark:text-zinc-400 truncate">{isKlien ? '— No. WA belum diisi' : u.email}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="text-xs">
                          {isKlien ? (
                            <div className="flex flex-col">
                              <span className="font-mono text-xs text-zinc-800 dark:text-zinc-200 font-semibold">
                                {u.nik || u.nip || '—'}
                              </span>
                              <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                                NIK Klien {u.klienId ? `· Reg: ${u.klienId}` : ''}
                              </span>
                            </div>
                          ) : (
                            <div className="flex flex-col font-mono text-gray-600 dark:text-zinc-400">
                              <span>{u.nip || '—'}</span>
                              {u.pkId && <span className="text-[11px] text-gray-400">ID: {u.pkId}</span>}
                            </div>
                          )}
                        </td>
                        <td className="text-xs text-gray-700 dark:text-zinc-300 font-medium">
                          {isKlien ? (
                            assignedPk ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800/80">
                                <UserCheck className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                PK: {assignedPk.nama} ({assignedPk.pkId})
                              </span>
                            ) : u.pkId ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800/80">
                                <UserCheck className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                PK: {u.pkId}
                              </span>
                            ) : (
                              <span className="text-gray-400 italic">—</span>
                            )
                          ) : (
                            u.jabatan || '—'
                          )}
                        </td>
                        <td>
                          <span className={clsx('badge', roleBadge[u.role] || 'badge-gray')}>
                            {u.roleLabel || u.role}
                          </span>
                        </td>
                        <td>
                          <div className="flex flex-col gap-1 items-start">
                            <span
                              className={clsx(
                                'badge',
                                u.status === 'aktif' ? 'badge-green' : 'badge-red'
                              )}
                            >
                              {u.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                            </span>
                            {hasPendingReset && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                                <KeyRound className="w-2.5 h-2.5" />
                                Lupa Password
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="text-xs text-gray-500 whitespace-nowrap">
                          {formatSafeDate(u.terakhirLogin)}
                        </td>
                        <td>
                          <div className="flex items-center justify-center gap-1">
                            {/* Reset Password Button */}
                            <button
                              onClick={() => handleOpenResetModal(u)}
                              className={clsx(
                                "w-8 h-8 flex items-center justify-center rounded-lg transition-colors border",
                                hasPendingReset
                                  ? "bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/80 dark:hover:bg-amber-900 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700"
                                  : "text-gray-500 hover:text-amber-600 dark:text-zinc-400 dark:hover:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 border-transparent hover:border-amber-200"
                              )}
                              title={hasPendingReset ? "Setujui Permohonan Reset Kata Sandi Klien" : "Reset Kata Sandi"}
                              id={`btn-reset-user-${safeId}`}
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenEdit(u)}
                              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-gray-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 transition-colors"
                              title="Edit Data Pengguna"
                              id={`btn-edit-user-${safeId}`}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(u)}
                              disabled={isCurrent}
                              className={clsx(
                                'w-8 h-8 flex items-center justify-center rounded-lg transition-colors border border-transparent',
                                isCurrent
                                  ? 'text-gray-300 cursor-not-allowed'
                                  : 'text-gray-500 hover:text-status-red hover:bg-red-50 hover:border-red-200'
                              )}
                              title={isCurrent ? 'Tidak dapat menghapus akun Anda sendiri' : 'Hapus Akun'}
                              id={`btn-delete-user-${safeId}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Mobile Compact Card View */}
          <div className="block md:hidden divide-y divide-zinc-200 dark:divide-zinc-800">
            {filtered.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="Tidak Ada Pengguna"
                description="Tidak ditemukan akun dengan filter pencarian tersebut."
              />
            ) : (
              filtered.map((u) => {
                if (!u) return null;
                const isCurrent = currentUser?.id === u.id;
                const isKlien = u.role === 'klien';
                const waNumber = getKlienPhone(u);
                const assignedPk = availablePks.find((p) => p?.pkId === u.pkId);
                const hasPendingReset = pendingResets.some((r) => r && (r.user_id === u.id || (r.nama && u.nama && String(r.nama).toLowerCase() === String(u.nama).toLowerCase())));
                const safeId = String(u.id || '').toLowerCase();

                return (
                  <div key={u.id} className={clsx('p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors', isCurrent && 'bg-blue-50/20 dark:bg-blue-950/20')}>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-navy-800 dark:bg-zinc-700 text-white flex items-center justify-center flex-shrink-0 text-xs font-semibold shadow-sm">
                          {u.nama?.charAt(0) || 'U'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-zinc-900 dark:text-white text-sm truncate">{u.nama}</p>
                            {isCurrent && (
                              <span className="text-[11px] bg-navy-100 dark:bg-zinc-800 text-navy-800 dark:text-amber-400 font-semibold px-1.5 py-0.2 rounded border border-navy-300 dark:border-zinc-700">
                                Anda
                              </span>
                            )}
                          </div>
                          {waNumber ? (
                            <a
                              href={getWhatsAppLink(waNumber)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline mt-0.5"
                              title={`Hubungi via WhatsApp (${waNumber})`}
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                              <span>{waNumber}</span>
                            </a>
                          ) : (
                            <p className="text-[11px] text-gray-400 dark:text-zinc-400 truncate">{u.email}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className={clsx('badge', u.status === 'aktif' ? 'badge-green' : 'badge-red')}>
                          {u.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                        </span>
                        {hasPendingReset && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                            <KeyRound className="w-2.5 h-2.5" />
                            Lupa Password
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs py-2 border-y border-zinc-100 dark:border-zinc-800/80 my-2">
                      <div>
                        <span className="text-gray-400 text-[11px] block">Peran Sistem</span>
                        <span className={clsx('badge mt-0.5', roleBadge[u.role] || 'badge-gray')}>
                          {u.roleLabel || u.role}
                        </span>
                      </div>
                      {isKlien ? (
                        <div>
                          <span className="text-gray-400 text-[11px] block">PK Penanggung Jawab</span>
                          <span className="font-medium text-amber-700 dark:text-amber-400 text-xs truncate block mt-0.5">
                            {assignedPk ? `${assignedPk.nama} (${assignedPk.pkId})` : u.pkId || '—'}
                          </span>
                        </div>
                      ) : (
                        <div>
                          <span className="text-gray-400 text-[11px] block">Jabatan</span>
                          <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate block mt-0.5">{u.jabatan || '—'}</span>
                        </div>
                      )}
                      <div>
                        <span className="text-gray-400 text-[11px] block">
                          {isKlien ? 'NIK (Kependudukan)' : 'NIP / Identitas'}
                        </span>
                        <span className="font-mono text-gray-700 dark:text-zinc-300 block mt-0.5">
                          {isKlien ? (u.nik || u.nip || '—') : (u.nip || (u.klienId ? `Reg: ${u.klienId}` : '—'))}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 text-[11px] block">Terakhir Login</span>
                        <span className="text-gray-500 dark:text-zinc-400 block mt-0.5">
                          {formatSafeDate(u.terakhirLogin)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        onClick={() => handleOpenResetModal(u)}
                        className={clsx(
                          "inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded border transition-colors",
                          hasPendingReset
                            ? "bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/80 dark:hover:bg-amber-900 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700"
                            : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border-transparent hover:bg-zinc-200"
                        )}
                        title={hasPendingReset ? "Setujui Permohonan Reset Kata Sandi Klien" : "Reset Kata Sandi"}
                      >
                        <KeyRound className="w-3.5 h-3.5" /> {hasPendingReset ? 'Setujui Reset' : 'Reset Sandi'}
                      </button>
                      <button
                        onClick={() => handleOpenEdit(u)}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Edit
                      </button>
                      {!isCurrent && (
                        <button
                          onClick={() => setDeleteTarget(u)}
                          className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Hapus
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Summary */}
          <div className="px-5 py-4 border-t border-surface-border flex flex-wrap items-center justify-between gap-4 text-xs text-gray-500">
            <div className="flex flex-wrap gap-4">
              {ROLES.map((r) => (
                <span key={r.value}>
                  {r.label}:{' '}
                  <strong className="text-navy-800 dark:text-white font-semibold">
                    {safeUsers.filter((u) => u && u.role === r.value).length}
                  </strong>
                </span>
              ))}
            </div>
            <div>
              Aktif:{' '}
              <strong className="text-status-green font-semibold">
                {safeUsers.filter((u) => u && u.status === 'aktif').length}
              </strong>{' '}
              · Nonaktif:{' '}
              <strong className="text-status-red font-semibold">
                {safeUsers.filter((u) => u && u.status === 'nonaktif').length}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PENGATURAN HAK AKSES FITUR (KHUSUS ADMINISTRATOR) */}
      {activeMainTab === 'hak-akses' && currentUser?.role === 'admin' && (
        <div className="space-y-5 animate-fadeIn">
          {/* Header Card */}
          <div className="card p-5 border-l-4 border-l-amber-500 bg-amber-50/50 dark:bg-amber-950/20">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="p-1.5 bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 rounded-lg shadow-sm">
                    <Sliders className="w-4 h-4" />
                  </span>
                  <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                    Matriks Pengaturan Hak Akses Modul & Fitur SIMBA
                  </h2>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-500 text-navy-900 shadow-xs">
                    Live MySQL
                  </span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-3xl leading-relaxed">
                  Sebagai <strong>Administrator</strong>, Anda memiliki kendali mutlak untuk mengatur fitur mana saja yang dapat dibuka dan diakses oleh setiap peran.
                  Jika Anda menonaktifkan fitur di sini, maka siapapun termasuk <strong>Kepala Bapas</strong> tidak dapat membuka menu maupun mengakses modul tersebut via URL langsung.
                </p>
              </div>

              {/* Preset Buttons */}
              <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
                <button
                  type="button"
                  onClick={handlePresetDefault}
                  className="btn-secondary btn text-xs py-1.5 px-3 flex items-center gap-1.5 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100"
                  title="Kembalikan semua hak akses ke standar awal"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-zinc-500" /> Standar Bapas
                </button>
                <button
                  type="button"
                  onClick={handlePresetLockKepala}
                  className="btn-secondary btn text-xs py-1.5 px-3 flex items-center gap-1.5 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/80 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  title="Kunci akses fitur bagi Kepala Bapas (hanya Dashboard)"
                >
                  <Lock className="w-3.5 h-3.5 text-rose-500" /> Kunci Akses Kepala Bapas
                </button>
                <button
                  type="button"
                  onClick={handlePresetLockKlien}
                  className="btn-secondary btn text-xs py-1.5 px-3 flex items-center gap-1.5 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/80 hover:bg-amber-50"
                  title="Kunci akses fitur bagi Klien"
                >
                  <Lock className="w-3.5 h-3.5 text-amber-500" /> Kunci Akses Klien
                </button>
              </div>
            </div>
          </div>

          {/* Matrix Table */}
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="w-2/5">Modul / Fitur Sistem</th>
                    <th className="text-center w-36">Kepala Bapas</th>
                    <th className="text-center w-36">Pembimbing (PK)</th>
                    <th className="text-center w-36">Klien Pemasyarakatan</th>
                    <th className="text-center w-36">Administrator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {ALL_FEATURES.map((feat) => {
                    const isKepalaActive = Boolean(matrix?.kepala?.includes(feat.path));
                    const isPkActive = Boolean(matrix?.pk?.includes(feat.path));
                    const isKlienActive = Boolean(matrix?.klien?.includes(feat.path));

                    return (
                      <tr key={feat.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors">
                        <td>
                          <div className="flex flex-col py-1">
                            <span className="font-semibold text-sm text-zinc-900 dark:text-white flex items-center gap-2">
                              {feat.label}
                            </span>
                            <span className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                              {feat.desc}
                            </span>
                            <code className="text-[11px] text-zinc-400 dark:text-zinc-500 font-mono mt-0.5">
                              Path: {feat.path}
                            </code>
                          </div>
                        </td>

                        {/* Kepala Bapas Toggle */}
                        <td className="text-center">
                          <label className="relative inline-flex items-center cursor-pointer justify-center">
                            <input
                              type="checkbox"
                              checked={isKepalaActive}
                              onChange={() => handleTogglePermission('kepala', feat.path)}
                              className="sr-only peer"
                              id={`toggle-kepala-${feat.id}`}
                            />
                            <div className="w-9 h-5 bg-zinc-200 peer-focus:outline-none rounded-full peer dark:bg-zinc-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-colors peer-checked:bg-emerald-600 dark:peer-checked:bg-emerald-500"></div>
                          </label>
                          <div className="text-[11px] font-semibold mt-1">
                            {isKepalaActive ? (
                              <span className="text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
                                <Check className="w-3 h-3" /> Aktif
                              </span>
                            ) : (
                              <span className="text-rose-500 dark:text-rose-400 flex items-center justify-center gap-1">
                                <Lock className="w-3 h-3" /> Terkunci
                              </span>
                            )}
                          </div>
                        </td>

                        {/* PK Toggle */}
                        <td className="text-center">
                          <label className="relative inline-flex items-center cursor-pointer justify-center">
                            <input
                              type="checkbox"
                              checked={isPkActive}
                              onChange={() => handleTogglePermission('pk', feat.path)}
                              className="sr-only peer"
                              id={`toggle-pk-${feat.id}`}
                            />
                            <div className="w-9 h-5 bg-zinc-200 peer-focus:outline-none rounded-full peer dark:bg-zinc-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-colors peer-checked:bg-emerald-600 dark:peer-checked:bg-emerald-500"></div>
                          </label>
                          <div className="text-[11px] font-semibold mt-1">
                            {isPkActive ? (
                              <span className="text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
                                <Check className="w-3 h-3" /> Aktif
                              </span>
                            ) : (
                              <span className="text-rose-500 dark:text-rose-400 flex items-center justify-center gap-1">
                                <Lock className="w-3 h-3" /> Terkunci
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Klien Toggle */}
                        <td className="text-center">
                          <label className="relative inline-flex items-center cursor-pointer justify-center">
                            <input
                              type="checkbox"
                              checked={isKlienActive}
                              onChange={() => handleTogglePermission('klien', feat.path)}
                              className="sr-only peer"
                              id={`toggle-klien-${feat.id}`}
                            />
                            <div className="w-9 h-5 bg-zinc-200 peer-focus:outline-none rounded-full peer dark:bg-zinc-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-colors peer-checked:bg-emerald-600 dark:peer-checked:bg-emerald-500"></div>
                          </label>
                          <div className="text-[11px] font-semibold mt-1">
                            {isKlienActive ? (
                              <span className="text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
                                <Check className="w-3 h-3" /> Aktif
                              </span>
                            ) : (
                              <span className="text-rose-500 dark:text-rose-400 flex items-center justify-center gap-1">
                                <Lock className="w-3 h-3" /> Terkunci
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Administrator Status (Fixed Full Access) */}
                        <td className="text-center">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 shadow-xs">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            Akses Penuh
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Bottom Actions */}
            <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Pengaturan hak akses disimpan langsung ke database MySQL XAMPP (<code>simba_db.app_settings</code>) dan berlaku seketika pada navigasi sidebar dan otorisasi modul.
              </p>
              <button
                type="button"
                onClick={handleSaveMatrix}
                disabled={savingMatrix}
                className="btn-primary btn text-xs sm:text-sm py-2 px-5 flex items-center gap-2 shadow-md w-full sm:w-auto justify-center"
                id="btn-simpan-hak-akses"
              >
                <Save className="w-4 h-4" />
                <span>{savingMatrix ? "Menyimpan ke MySQL..." : "Simpan Pengaturan Hak Akses"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT PENGGUNA */}
      <Modal
        open={!!editTarget}
        onClose={() => setEditTarget(null)}
        title={`Edit Pengguna: ${editTarget?.nama || ''}`}
        size="lg"
        footer={
          <>
            <button
              type="button"
              className="btn-secondary btn"
              onClick={() => setEditTarget(null)}
            >
              Batal
            </button>
            <button
              type="button"
              className="btn-navy btn"
              onClick={handleSaveEdit}
              id="btn-save-edit-user"
            >
              Simpan Perubahan
            </button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={handleSaveEdit}>
          <div>
            <label className="label">
              {editForm.role === 'klien' ? 'Nama Lengkap Klien' : 'Nama Lengkap & Gelar'}{' '}
              <span className="text-status-red">*</span>
            </label>
            <input
              className="input"
              value={editForm.nama}
              onChange={setE('nama')}
              placeholder={editForm.role === 'klien' ? 'Nama lengkap klien sesuai KTP' : 'Nama lengkap dengan gelar kedinasan'}
              required
              id="input-edit-nama"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {editForm.role === 'klien' ? (
              <div>
                <label className="label flex items-center justify-between">
                  <span>Nomor WhatsApp Klien <span className="text-status-red">*</span></span>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <WhatsAppIcon className="w-3 h-3 text-emerald-500" /> Hubungi
                  </span>
                </label>
                <input
                  type="tel"
                  className="input"
                  value={editForm.telepon}
                  onChange={setE('telepon')}
                  placeholder="Contoh: 081234567890"
                  required
                  id="input-edit-telepon"
                />
                <span className="text-[11px] text-gray-500 mt-1 block">
                  Otomatis terhubung sebagai tautan WhatsApp langsung.
                </span>
              </div>
            ) : (
              <div>
                <label className="label">
                  Alamat Email Kedinasan <span className="text-status-red">*</span>
                </label>
                <input
                  type="email"
                  className="input"
                  value={editForm.email}
                  onChange={setE('email')}
                  placeholder="nama@kemenkumham.go.id"
                  required
                  id="input-edit-email"
                />
              </div>
            )}
          </div>

          {/* Nomor WhatsApp untuk Pengguna Non-Klien */}
          {editForm.role !== 'klien' && (
            <div>
              <label className="label flex items-center justify-between">
                <span>Nomor WhatsApp</span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <WhatsAppIcon className="w-3 h-3 text-emerald-500" /> Opsional
                </span>
              </label>
              <input
                type="tel"
                className="input"
                value={editForm.telepon}
                onChange={setE('telepon')}
                placeholder="Contoh: 081234567890"
                id="input-edit-telepon-staff"
              />
              <span className="text-[11px] text-gray-500 mt-1 block">
                Jika diisi, nomor ini tampil sebagai tautan WhatsApp langsung di daftar pengguna.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            {editForm.role === 'klien' ? (
              <div>
                <label className="label">NIK (Nomor Induk Kependudukan)</label>
                <input
                  className="input font-mono"
                  value={editForm.nik}
                  onChange={setE('nik')}
                  placeholder="16 digit NIK"
                  maxLength={16}
                  id="input-edit-nik"
                />
                <span className="text-[11px] text-gray-500 mt-1 block">
                  16 digit NIK kependudukan klien pemasyarakatan.
                </span>
              </div>
            ) : (
              <div>
                <label className="label">NIP (Nomor Induk Pegawai)</label>
                <input
                  className="input font-mono"
                  value={editForm.nip}
                  onChange={setE('nip')}
                  placeholder="18 digit NIP"
                  id="input-edit-nip"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">
                Peran Pengguna <span className="text-status-red">*</span>
              </label>
              <select
                className="select"
                value={editForm.role}
                onChange={setE('role')}
                id="select-edit-role"
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Status Akun</label>
              <select
                className="select"
                value={editForm.status}
                onChange={setE('status')}
                id="select-edit-status"
              >
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>
          </div>

          {/* Pemilihan Pembimbing Kemasyarakatan (PK) untuk Klien */}
          {editForm.role === 'klien' && (
            <div>
              <label className="label">
                Pembimbing Kemasyarakatan (PK) Penanggung Jawab
              </label>
              <select
                className="select"
                value={editForm.pkId}
                onChange={setE('pkId')}
                id="select-edit-pkId"
              >
                <option value="">Pilih Pembimbing Kemasyarakatan (PK)</option>
                {availablePks.map((p) => (
                  <option key={p.pkId || p.id} value={p.pkId || p.id}>
                    {p.nama} ({p.pkId || 'PK'}) {p.jabatan ? `· ${p.jabatan}` : ''}
                  </option>
                ))}
              </select>
              <span className="text-[11px] text-gray-500 mt-1 block">
                Ubah penanggung jawab bimbingan kemasyarakatan klien ini.
              </span>
            </div>
          )}

          {/* Pemilihan Jenis Kasus untuk Klien */}
          {editForm.role === 'klien' && (
            <div>
              <label className="label">
                Jenis Kasus / Perkara Hukum <span className="text-status-red">*</span>
              </label>
              <select
                className="select"
                value={editForm.jenisKasus}
                onChange={(e) => {
                  setE('jenisKasus')(e);
                  if (!isKasusLainnya(e.target.value)) setEditKasusLainnya('');
                }}
                id="select-edit-jenisKasus"
              >
                {PILIHAN_KASUS.map((kasus) => (
                  <option key={kasus} value={kasus}>
                    {kasus}
                  </option>
                ))}
              </select>
              {isKasusLainnya(editForm.jenisKasus) && (
                <div className="mt-2">
                  <label className="label text-xs">
                    Keterangan / Deskripsi Tindak Pidana <span className="text-status-red">*</span>
                  </label>
                  <textarea
                    className="input resize-none text-sm leading-relaxed"
                    rows={3}
                    placeholder={`Tuliskan deskripsi tindak pidana ${editForm.jenisKasus.toLowerCase()} secara singkat dan jelas…`}
                    value={editKasusLainnya}
                    onChange={(e) => setEditKasusLainnya(e.target.value)}
                    required
                    autoFocus
                    id="input-edit-kasus-lainnya-desc"
                  />
                  <span className="text-[11px] text-gray-500 mt-1 block">
                    Contoh: Perampokan bersenjata, pemalsuan dokumen, tindak pidana lingkungan hidup, dll.
                  </span>
                </div>
              )}
              <span className="text-[11px] text-gray-500 mt-1 block">
                Kategori perkara pidana / kasus hukum yang dijalani klien pemasyarakatan.
              </span>
            </div>
          )}

          {/* Impor Dokumen Tambahan Klien dari Komputer */}
          {editForm.role === 'klien' && (
            <div className="border border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg p-3 bg-zinc-50/50 dark:bg-zinc-800/40">
              <div className="flex items-center justify-between mb-2">
                <label className="label mb-0 flex items-center gap-1.5 font-medium text-xs text-zinc-700 dark:text-zinc-300">
                  <Paperclip className="w-3.5 h-3.5 text-blue-600" />
                  <span>Dokumen Tambahan Klien (Impor dari Komputer)</span>
                </label>
                <span className="text-[11px] text-zinc-400">PDF, Word, Scan (Maks 8MB)</span>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-2">
                <select
                  className="select text-xs py-1.5 w-full sm:w-48"
                  value={docCategoryEdit}
                  onChange={(e) => setDocCategoryEdit(e.target.value)}
                >
                  {KATEGORI_DOKUMEN.map((kat) => (
                    <option key={kat} value={kat}>{kat}</option>
                  ))}
                </select>

                <label className="btn-secondary btn text-xs py-1.5 px-3 flex items-center justify-center gap-1.5 cursor-pointer hover:bg-zinc-200 dark:hover:bg-zinc-700 flex-1">
                  <UploadCloud className="w-4 h-4 text-primary-600" />
                  <span>Pilih Berkas dari Komputer...</span>
                  <input
                    type="file"
                    className="hidden"
                    multiple
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    onChange={(e) => handleFileChange(e, true)}
                  />
                </label>
              </div>

              {/* Daftar Berkas Terunggah */}
              {editDocs.length > 0 ? (
                <div className="space-y-1.5 mt-2 max-h-36 overflow-y-auto">
                  {editDocs.map((doc, idx) => (
                    <div
                      key={doc.id || idx}
                      className="flex items-center justify-between p-2 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                        <div className="truncate">
                          <span className="font-semibold text-zinc-800 dark:text-zinc-200 block truncate">{doc.nama}</span>
                          <span className="text-[11px] text-zinc-400">
                            {doc.kategori} &bull; {doc.ukuran ? `${(doc.ukuran / 1024).toFixed(0)} KB` : 'Dokumen'} &bull; {doc.tanggal || 'Baru'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        {doc.fileUrl && (
                          <a
                            href={doc.fileUrl}
                            download={doc.nama}
                            className="text-zinc-500 hover:text-blue-600 p-1"
                            title="Unduh berkas"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditDocs((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-rose-500 hover:text-rose-700 p-1"
                          title="Hapus berkas"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-zinc-400 italic text-center py-1">
                  Belum ada dokumen tambahan yang diunggah untuk klien ini.
                </p>
              )}
            </div>
          )}

          {/* Jabatan Struktural: Dihapus / Disembunyikan untuk Klien */}
          {editForm.role !== 'klien' && (
            <div>
              <label className="label">Jabatan Struktural / Fungsional</label>
              <input
                className="input"
                value={editForm.jabatan}
                onChange={setE('jabatan')}
                placeholder="Contoh: PK Pertama, Kasubsi Bimbingan Klien, dll."
                id="input-edit-jabatan"
              />
            </div>
          )}

          {editForm.role === 'pk' && (
            <div>
              <label className="label">Kode Identitas PK (Opsional)</label>
              <input
                className="input font-mono"
                value={editForm.pkId}
                onChange={setE('pkId')}
                placeholder="Contoh: PK-001"
              />
            </div>
          )}

          {editForm.role === 'klien' && (
            <div>
              <label className="label">Nomor Registrasi Klien (Opsional)</label>
              <input
                className="input font-mono"
                value={editForm.klienId}
                onChange={setE('klienId')}
                placeholder="Contoh: KL-001"
              />
            </div>
          )}

          {editForm.role === 'klien' ? (
            <div className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50 rounded-lg p-3 text-xs text-emerald-950 dark:text-emerald-200 leading-relaxed flex items-start gap-2">
              <WhatsAppIcon className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong>Klien Pemasyarakatan:</strong> Nomor WhatsApp otomatis menjadi tautan pesan instan untuk komunikasi dan koordinasi bimbingan wajib lapor. Dokumen yang diimpor otomatis masuk ke detail klien.
              </div>
            </div>
          ) : (
            <div className="bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/50 rounded-lg p-3 text-xs text-blue-950 dark:text-blue-200 leading-relaxed">
              Perubahan data profil akan langsung diterapkan pada seluruh laporan, agenda, dan otentikasi login pengguna.
            </div>
          )}
        </form>
      </Modal>

      {/* MODAL: TAMBAH PENGGUNA */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tambah Pengguna Baru"
        size="lg"
        footer={
          <>
            <button
              type="button"
              className="btn-secondary btn"
              onClick={() => setAddOpen(false)}
            >
              Batal
            </button>
            <button
              type="button"
              className="btn-navy btn"
              onClick={handleAdd}
              id="btn-save-new-user"
            >
              Simpan Pengguna
            </button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={handleAdd}>
          <div>
            <label className="label">
              {newUser.role === 'klien' ? 'Nama Lengkap Klien' : 'Nama Lengkap & Gelar'}{' '}
              <span className="text-status-red">*</span>
            </label>
            <input
              className="input"
              value={newUser.nama}
              onChange={setN('nama')}
              placeholder={newUser.role === 'klien' ? 'Nama lengkap klien sesuai KTP' : 'Nama lengkap dengan gelar'}
              required
              id="input-new-nama"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {newUser.role === 'klien' ? (
              <div>
                <label className="label flex items-center justify-between">
                  <span>Nomor WhatsApp Klien <span className="text-status-red">*</span></span>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <WhatsAppIcon className="w-3 h-3 text-emerald-500" /> Tautan WA
                  </span>
                </label>
                <input
                  type="tel"
                  className="input"
                  value={newUser.telepon}
                  onChange={setN('telepon')}
                  placeholder="Contoh: 081234567890"
                  required
                  id="input-new-telepon"
                />
                <span className="text-[11px] text-gray-500 mt-1 block">
                  Otomatis menjadi link WhatsApp langsung ketika diklik.
                </span>
              </div>
            ) : (
              <div>
                <label className="label">
                  Alamat Email Kedinasan <span className="text-status-red">*</span>
                </label>
                <input
                  type="email"
                  className="input"
                  value={newUser.email}
                  onChange={setN('email')}
                  placeholder="nama@kemenkumham.go.id"
                  required
                  id="input-new-email"
                />
              </div>
            )}
          </div>

          {/* Nomor WhatsApp untuk Pengguna Non-Klien */}
          {newUser.role !== 'klien' && (
            <div>
              <label className="label flex items-center justify-between">
                <span>Nomor WhatsApp</span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <WhatsAppIcon className="w-3 h-3 text-emerald-500" /> Opsional
                </span>
              </label>
              <input
                type="tel"
                className="input"
                value={newUser.telepon}
                onChange={setN('telepon')}
                placeholder="Contoh: 081234567890"
                id="input-new-telepon-staff"
              />
              <span className="text-[11px] text-gray-500 mt-1 block">
                Jika diisi, nomor ini tampil sebagai tautan WhatsApp langsung di daftar pengguna.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            {newUser.role === 'klien' ? (
              <div>
                <label className="label">NIK (Nomor Induk Kependudukan)</label>
                <input
                  className="input font-mono"
                  value={newUser.nik}
                  onChange={setN('nik')}
                  placeholder="16 digit NIK"
                  maxLength={16}
                  id="input-new-nik"
                />
                <span className="text-[11px] text-gray-500 mt-1 block">
                  16 digit NIK kependudukan klien pemasyarakatan.
                </span>
              </div>
            ) : (
              <div>
                <label className="label">NIP (Nomor Induk Pegawai)</label>
                <input
                  className="input font-mono"
                  value={newUser.nip}
                  onChange={setN('nip')}
                  placeholder="18 digit NIP"
                  id="input-new-nip"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">
                Peran <span className="text-status-red">*</span>
              </label>
              <select
                className="select"
                value={newUser.role}
                onChange={setN('role')}
                id="select-new-role"
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Status Awal</label>
              <select
                className="select"
                value={newUser.status}
                onChange={setN('status')}
                id="select-new-status"
              >
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>
          </div>

          {/* Pemilihan Pembimbing Kemasyarakatan (PK) untuk Klien Baru */}
          {newUser.role === 'klien' && (
            <div>
              <label className="label">
                Pembimbing Kemasyarakatan (PK) Penanggung Jawab <span className="text-status-red">*</span>
              </label>
              <select
                className="select"
                value={newUser.pkId}
                onChange={setN('pkId')}
                required
                id="select-new-pkId"
              >
                <option value="">-- Pilih Pembimbing Kemasyarakatan dari Database --</option>
                {availablePks.map((p) => (
                  <option key={p.pkId || p.id} value={p.pkId || p.id}>
                    {p.nama} ({p.pkId || 'PK'}) {p.jabatan ? `· ${p.jabatan}` : ''}
                  </option>
                ))}
              </select>
              <span className="text-[11px] text-gray-500 mt-1 block">
                Data klien ini otomatis akan langsung masuk ke daftar binaan PK yang dipilih saat PK tersebut login.
              </span>
            </div>
          )}

          {/* Pemilihan Jenis Kasus untuk Klien Baru */}
          {newUser.role === 'klien' && (
            <div>
              <label className="label">
                Jenis Kasus / Perkara Hukum <span className="text-status-red">*</span>
              </label>
              <select
                className="select"
                value={newUser.jenisKasus}
                onChange={(e) => {
                  setN('jenisKasus')(e);
                  if (!isKasusLainnya(e.target.value)) setNewKasusLainnya('');
                }}
                id="select-new-jenisKasus"
              >
                {PILIHAN_KASUS.map((kasus) => (
                  <option key={kasus} value={kasus}>
                    {kasus}
                  </option>
                ))}
              </select>
              {isKasusLainnya(newUser.jenisKasus) && (
                <div className="mt-2">
                  <label className="label text-xs">
                    Keterangan / Deskripsi Tindak Pidana <span className="text-status-red">*</span>
                  </label>
                  <textarea
                    className="input resize-none text-sm leading-relaxed"
                    rows={3}
                    placeholder={`Tuliskan deskripsi tindak pidana ${newUser.jenisKasus.toLowerCase()} secara singkat dan jelas…`}
                    value={newKasusLainnya}
                    onChange={(e) => setNewKasusLainnya(e.target.value)}
                    required
                    autoFocus
                    id="input-new-kasus-lainnya-desc"
                  />
                  <span className="text-[11px] text-gray-500 mt-1 block">
                    Contoh: Perampokan bersenjata, pemalsuan dokumen, tindak pidana lingkungan hidup, dll.
                  </span>
                </div>
              )}
              <span className="text-[11px] text-gray-500 mt-1 block">
                Kategori perkara pidana / kasus hukum yang dijalani klien pemasyarakatan.
              </span>
            </div>
          )}

          {/* Impor Dokumen Tambahan Klien dari Komputer */}
          {newUser.role === 'klien' && (
            <div className="border border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg p-3 bg-zinc-50/50 dark:bg-zinc-800/40">
              <div className="flex items-center justify-between mb-2">
                <label className="label mb-0 flex items-center gap-1.5 font-medium text-xs text-zinc-700 dark:text-zinc-300">
                  <Paperclip className="w-3.5 h-3.5 text-blue-600" />
                  <span>Dokumen Tambahan Klien (Impor dari Komputer)</span>
                </label>
                <span className="text-[11px] text-zinc-400">PDF, Word, Scan (Maks 8MB)</span>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-2">
                <select
                  className="select text-xs py-1.5 w-full sm:w-48"
                  value={docCategoryNew}
                  onChange={(e) => setDocCategoryNew(e.target.value)}
                >
                  {KATEGORI_DOKUMEN.map((kat) => (
                    <option key={kat} value={kat}>{kat}</option>
                  ))}
                </select>

                <label className="btn-secondary btn text-xs py-1.5 px-3 flex items-center justify-center gap-1.5 cursor-pointer hover:bg-zinc-200 dark:hover:bg-zinc-700 flex-1">
                  <UploadCloud className="w-4 h-4 text-primary-600" />
                  <span>Pilih Berkas dari Komputer...</span>
                  <input
                    type="file"
                    className="hidden"
                    multiple
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    onChange={(e) => handleFileChange(e, false)}
                  />
                </label>
              </div>

              {/* Daftar Berkas Terunggah */}
              {newDocs.length > 0 && (
                <div className="space-y-1.5 mt-2 max-h-36 overflow-y-auto">
                  {newDocs.map((doc, idx) => (
                    <div
                      key={doc.id || idx}
                      className="flex items-center justify-between p-2 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                        <div className="truncate">
                          <span className="font-semibold text-zinc-800 dark:text-zinc-200 block truncate">{doc.nama}</span>
                          <span className="text-[11px] text-zinc-400">
                            {doc.kategori} &bull; {(doc.ukuran / 1024).toFixed(0)} KB &bull; Baru
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNewDocs((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-500 hover:text-rose-700 p-1 shrink-0 ml-2"
                        title="Hapus berkas"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Jabatan Struktural: Dihapus / Disembunyikan untuk Klien */}
          {newUser.role !== 'klien' && (
            <div>
              <label className="label">Jabatan Struktural / Fungsional</label>
              <input
                className="input"
                value={newUser.jabatan}
                onChange={setN('jabatan')}
                placeholder="Contoh: PK Pertama, Kasubsi Bimbingan Klien, dll."
                id="input-new-jabatan"
              />
            </div>
          )}

          <div className="bg-zinc-50 dark:bg-zinc-800/60 p-3 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-400">
            Kata sandi default untuk akun baru adalah <code className="bg-zinc-200 dark:bg-zinc-700 px-1 py-0.5 rounded font-mono font-semibold text-zinc-800 dark:text-zinc-200">bapas1234</code>. Pengguna dapat memperbaruinya setelah login.
          </div>
        </form>
      </Modal>

      {/* MODAL: KONFIRMASI HAPUS */}
      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus Akun Pengguna"
        message={`Apakah Anda yakin ingin menghapus akun "${deleteTarget?.nama || ''}" (${deleteTarget?.roleLabel || deleteTarget?.role || ''}) dari sistem SIMBA? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Ya, Hapus Akun"
        danger={true}
      />

      {/* MODAL: PERSETUJUAN RESET KATA SANDI (SISTEM BAPAS) */}
      <Modal
        open={Boolean(resetModalTarget)}
        onClose={() => {
          setResetModalTarget(null);
          setResetRequestItem(null);
        }}
        title="Persetujuan Reset Kata Sandi Klien"
        size="md"
        footer={
          <div className="flex items-center justify-between w-full">
            {resetRequestItem ? (
              <button
                type="button"
                onClick={handleRejectReset}
                disabled={resetSubmitting}
                className="btn border border-red-200 dark:border-red-900 text-status-red hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold cursor-pointer"
              >
                Tolak Permohonan
              </button>
            ) : <div />}
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn-secondary btn text-xs cursor-pointer"
                onClick={() => {
                  setResetModalTarget(null);
                  setResetRequestItem(null);
                }}
                disabled={resetSubmitting}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn bg-[#C9A227] hover:bg-[#B59120] text-[#141415] font-semibold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                onClick={handleApproveReset}
                disabled={resetSubmitting}
                id="btn-confirm-approve-reset"
              >
                <Check className="w-3.5 h-3.5" />
                {resetSubmitting ? "Menyimpan…" : (resetRequestItem ? "Setujui & Reset Password" : "Reset Kata Sandi")}
              </button>
            </div>
          </div>
        }
      >
        {resetModalTarget && (
          <div className="space-y-4">
            {/* Header info card */}
            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-sm text-zinc-900 dark:text-white">
                    {resetModalTarget.nama}
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {resetModalTarget.roleLabel || resetModalTarget.role} {resetModalTarget.klienId ? `· No. Reg: ${resetModalTarget.klienId}` : ''}
                  </p>
                </div>
                {resetRequestItem ? (
                  <span className="badge bg-amber-100 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-semibold text-[11px]">
                    Menunggu Persetujuan
                  </span>
                ) : (
                  <span className="badge badge-gray text-[11px]">Reset Manual Admin</span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-amber-200/60 dark:border-amber-800/60 text-xs">
                <div>
                  <span className="text-zinc-400 text-[11px] block">No. WhatsApp / Kontak:</span>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200 font-mono">
                    {getKlienPhone(resetModalTarget) || resetModalTarget.email || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400 text-[11px] block">NIK Klien:</span>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200 font-mono">
                    {resetModalTarget.nik || resetModalTarget.nip || '—'}
                  </span>
                </div>
              </div>

              {resetRequestItem?.waktu_pengajuan && (
                <div className="text-[11px] text-amber-800 dark:text-amber-300">
                  Diajukan pada: {formatSafeDateTime(resetRequestItem.waktu_pengajuan)} WIB
                </div>
              )}
            </div>

            {/* Form inputs */}
            <div>
              <label className="label">
                Kata Sandi Baru Pengguna <span className="text-status-red">*</span>
              </label>
              <input
                type="text"
                className="input font-mono font-semibold"
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                placeholder="bapas1234"
                required
              />
              <span className="text-[11px] text-zinc-500 mt-1 block">
                Standar Bapas: <code className="bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded">bapas1234</code>. Klien dapat masuk menggunakan password ini setelah Anda menyetujui permohonan.
              </span>
            </div>

            <div>
              <label className="label">Catatan Administrator / Alasan Persetujuan</label>
              <input
                type="text"
                className="input text-xs"
                value={resetAdminNote}
                onChange={(e) => setResetAdminNote(e.target.value)}
                placeholder="Disetujui oleh Administrator Bapas"
              />
            </div>

            <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 rounded-lg text-xs text-blue-800 dark:text-blue-300 flex items-start gap-2">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>
                Setelah Anda mengklik <strong>Setujui & Reset Password</strong>, sistem akan otomatis memperbarui database MySQL dan mengirim notifikasi konfirmasi ke akun klien yang bersangkutan.
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
