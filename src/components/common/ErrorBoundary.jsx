import React from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("SIMBA ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-navy-800 flex items-center justify-center p-6 text-center">
          <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-lg p-8 max-w-md w-full border border-surface-border dark:border-zinc-800">
            <div className="w-12 h-12 bg-red-100 dark:bg-red-950/60 rounded-full flex items-center justify-center mx-auto mb-4 text-status-red">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="font-display font-semibold text-navy-800 dark:text-white text-lg mb-2">
              Terjadi Kesalahan Sistem
            </h2>
            <p className="text-sm text-gray-600 dark:text-zinc-400 mb-4 leading-relaxed">
              Aplikasi mengalami kendala teknis yang tidak terduga. Untuk alasan keamanan, detail kesalahan telah dicatat secara internal.
            </p>
            {this.state.error && (
              <div className="mb-5 p-3 bg-red-50 dark:bg-red-950/40 rounded-lg text-left text-xs text-status-red font-mono border border-red-200 dark:border-red-900/60 break-words max-h-32 overflow-y-auto">
                {this.state.error?.message || String(this.state.error)}
              </div>
            )}
            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.reload();
                }}
                className="btn-primary btn w-full justify-center text-xs"
              >
                <RefreshCw className="w-4 h-4" /> Muat Ulang Halaman
              </button>
              <button
                onClick={() => window.location.href = '/dashboard'}
                className="btn-secondary btn w-full justify-center text-xs"
              >
                Kembali ke Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
