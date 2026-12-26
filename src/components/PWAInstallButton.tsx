import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';
import { sound } from '../utils/audio';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          sound.play('click');
          install();
        }}
        className={
          compact
            ? 'h-8 px-2.5 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-300 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer active:scale-95'
            : 'w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500/20 to-yellow-500/20 hover:from-amber-500/30 hover:to-yellow-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer active:scale-98'
        }
        title="Install Bagh Bakri App"
      >
        <Download className="w-3.5 h-3.5 text-amber-400" />
        <span>{compact ? 'Install' : 'Install App on Phone (Offline Ready)'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            sound.play('click');
            setShowIOSGuide(true);
          }}
          className={
            compact
              ? 'h-8 px-2.5 rounded-2xl bg-neutral-900 border border-amber-500/40 text-amber-300 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer'
              : 'w-full py-2.5 px-4 rounded-2xl bg-neutral-900 hover:bg-neutral-800 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer'
          }
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Install on iPhone</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-3xl bg-neutral-900 border border-amber-500/40 p-5 text-left text-neutral-100 shadow-2xl relative">
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="absolute top-4 right-4 p-1.5 rounded-xl bg-neutral-800 text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-base font-black text-amber-300">Install on iPhone / iPad</h3>
              <p className="mt-2 text-xs text-neutral-300 leading-relaxed">
                1. Tap the <strong>Share</strong> button in the Safari toolbar.<br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.<br />
                3. Launch Bagh Bakri full-screen anytime—even offline!
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full py-2.5 rounded-xl bg-amber-500 text-neutral-950 font-black text-xs cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[140] flex items-center gap-2 rounded-2xl bg-amber-950/95 border border-amber-500/50 px-3.5 py-1.5 text-[11px] font-bold text-amber-200 shadow-xl backdrop-blur-md">
      <WifiOff className="w-3.5 h-3.5 text-amber-400" />
      <span>Offline Mode · AI &amp; Pass-and-Play Active</span>
    </div>
  );
};
