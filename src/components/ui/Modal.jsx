import { useEffect } from 'react';
import { X } from 'lucide-react';
import clsx from 'clsx';

export default function Modal({ open, onClose, title, children, size = 'md', footer }) {
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  const sizeClass = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-lg',
    lg: 'sm:max-w-2xl',
    xl: 'sm:max-w-4xl',
  }[size];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 "
        onClick={onClose}
      />
      {/* Panel */}
      <div className={clsx('relative bg-white dark:bg-[#19191b] rounded-xl shadow-lg w-full max-w-[92vw] flex flex-col max-h-[90vh] border border-transparent dark:border-zinc-800 text-gray-800 dark:text-zinc-100', sizeClass)}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-4 border-b border-surface-border dark:border-zinc-800 flex-shrink-0">
          <h2 className="font-display font-semibold text-navy-800 dark:text-zinc-100 text-sm sm:text-base leading-snug">{title}</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200 flex-shrink-0 ml-2"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5">
          {children}
        </div>
        {/* Footer */}
        {footer && (
          <div className="px-4 sm:px-6 py-4 sm:py-4 border-t border-surface-border dark:border-zinc-800 flex items-center justify-end gap-3 sm:gap-3 flex-shrink-0 flex-wrap">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmModal({ open, onClose, onConfirm, title, message, confirmLabel = 'Konfirmasi', danger = false, loading = false }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button className="btn-secondary btn" onClick={onClose} disabled={loading}>Batal</button>
          <button
            className={clsx('btn', danger ? 'btn-danger' : 'btn-navy')}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Memproses…' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-gray-600 dark:text-zinc-300 leading-relaxed">{message}</p>
    </Modal>
  );
}
