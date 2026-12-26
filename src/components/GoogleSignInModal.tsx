import React from 'react';
import { X, Loader2, ShieldCheck, AlertCircle } from 'lucide-react';
import { sound } from '../utils/audio';

interface GoogleSignInModalProps {
  isOpen: boolean;
  isLoading: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSignIn: () => void;
}

export const GoogleLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export const GoogleSignInModal: React.FC<GoogleSignInModalProps> = ({
  isOpen,
  isLoading,
  errorMessage,
  onClose,
  onSignIn,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-login-title"
      data-testid="google-login-modal"
    >
      <div className="relative w-full max-w-sm rounded-[28px] bg-[#14101f] border border-[#f5a123]/40 shadow-[0_24px_60px_rgba(0,0,0,0.75)] p-6 text-white overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-60 h-40 rounded-full bg-amber-500/15 blur-3xl"
        />

        <button
          type="button"
          onClick={() => {
            sound.play('click');
            onClose();
          }}
          disabled={isLoading}
          aria-label="Close login modal"
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/75 hover:text-white flex items-center justify-center transition cursor-pointer disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#231b35] to-[#120e1c] border border-[#f5a123]/45 flex items-center justify-center shadow-lg mb-4">
            <GoogleLogoIcon className="w-7 h-7" />
          </div>

          <h2
            id="google-login-title"
            className="text-xl font-black tracking-wide text-[#ffd266]"
          >
            Sign In with Google
          </h2>

          <p className="mt-2 text-xs text-white/70 leading-relaxed max-w-[260px]">
            Apne coins, unlocked themes, streaks aur leaderboard rank ko har device par save aur sync karein.
          </p>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 w-full rounded-xl bg-rose-500/15 border border-rose-400/40 px-3 py-2.5 text-left flex items-start gap-2 text-xs text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onSignIn();
            }}
            disabled={isLoading}
            data-testid="google-signin-submit-btn"
            className="mt-5 w-full h-12 rounded-2xl bg-white hover:bg-amber-50 active:scale-[0.99] text-[#1a1523] font-extrabold text-sm shadow-[0_10px_25px_rgba(0,0,0,0.45)] flex items-center justify-center gap-3 transition cursor-pointer disabled:opacity-70 disabled:cursor-wait"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <GoogleLogoIcon className="w-5 h-5 shrink-0" />
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onClose();
            }}
            disabled={isLoading}
            className="mt-3 text-xs font-semibold text-white/55 hover:text-white/85 transition cursor-pointer disabled:opacity-50"
          >
            Play as Guest for now
          </button>

          <div className="mt-4 pt-3 border-t border-white/10 w-full flex items-center justify-center gap-1.5 text-[10px] text-white/50">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Secure Google Authentication · Cloud Save</span>
          </div>
        </div>
      </div>
    </div>
  );
};
