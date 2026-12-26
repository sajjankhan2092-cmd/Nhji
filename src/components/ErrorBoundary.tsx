import React, { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw, RotateCcw, ShieldAlert } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Bagh Bakri Royale encountered an error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  private handleClearStorageAndReload = () => {
    try {
      localStorage.removeItem('bb_user_profile');
      sessionStorage.clear();
    } catch {
      // ignore
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-neutral-950 flex items-center justify-center p-4 select-none">
          <div className="w-full max-w-md bg-neutral-900 border-2 border-amber-500/50 rounded-3xl p-6 shadow-2xl text-center flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-amber-400">
              <ShieldAlert className="w-8 h-8 animate-pulse" />
            </div>

            <div>
              <h1 className="text-xl font-black text-amber-300 tracking-wide">
                Bagh Bakri Royale
              </h1>
              <p className="text-xs text-neutral-400 mt-1">
                Kripya dhyaan dein, game me ek temporary error aya hai.
              </p>
            </div>

            <div className="p-3 bg-neutral-950 rounded-2xl border border-neutral-800 text-xs text-neutral-300 w-full text-left font-mono">
              <span className="text-amber-400 font-bold block mb-1">Status:</span>
              <span>Game state has been safely protected. You can reload to resume.</span>
            </div>

            <div className="grid grid-cols-2 gap-3 w-full mt-2">
              <button
                onClick={this.handleReset}
                className="py-3 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 font-black text-xs rounded-2xl shadow-lg flex items-center justify-center gap-2 active:scale-95 transition"
              >
                <RefreshCw className="w-4 h-4" /> Reload Game
              </button>

              <button
                onClick={this.handleClearStorageAndReload}
                className="py-3 px-4 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold text-xs rounded-2xl border border-neutral-700 flex items-center justify-center gap-2 active:scale-95 transition"
              >
                <RotateCcw className="w-4 h-4" /> Reset Cache
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
