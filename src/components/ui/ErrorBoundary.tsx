import React from 'react';
import { IconAlertTriangle, IconRefresh } from './Icons';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kesalahan yang tidak terduga pada antarmuka.',
    };
  }

  handleReload = () => {
    window.history.pushState({}, '', '/');
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-dot-grid flex items-center justify-center p-6">
          <div className="w-full max-w-lg neo-card p-8 text-center space-y-5">
            <div className="w-12 h-12 mx-auto rounded-full bg-rose-50 border-2 border-neo shadow-neo-1 flex items-center justify-center text-rose-600">
              <IconAlertTriangle size={22} />
            </div>
            <div className="space-y-2">
              <h1 className="font-bold text-2xl tracking-tight text-zinc-900">
                Terjadi Gangguan Tampilan
              </h1>
              <p className="text-sm text-zinc-600 leading-relaxed max-w-prose mx-auto">
                Sistem menemukan kesalahan tak terduga saat memuat halaman ini. Data lokal Anda tetap
                aman.
              </p>
              {this.state.errorMessage && (
                <p className="font-mono text-xs text-rose-700 bg-rose-50 border-2 border-neo rounded-lg px-3 py-2 break-words">
                  {this.state.errorMessage}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="neo-btn-primary h-11 px-6 mx-auto"
            >
              <IconRefresh size={16} />
              <span>Muat Ulang Halaman</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
