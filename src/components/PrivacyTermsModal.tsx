import React from 'react';
import { ShieldCheck, X, Lock, Trash2, FileText } from 'lucide-react';
import { sound } from '../utils/audio';

interface PrivacyTermsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyTermsModal: React.FC<PrivacyTermsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.play('click');
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md max-h-[85vh] flex flex-col bg-neutral-900 border-2 border-amber-500/40 rounded-[32px] p-5 text-neutral-100 shadow-2xl relative">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-amber-200">Privacy Policy &amp; Terms</h2>
              <p className="text-[10px] text-neutral-400">Google Play Data Safety Compliant</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onClose();
            }}
            className="w-8 h-8 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto space-y-4 pr-1 text-xs text-neutral-300 leading-relaxed">
          <section className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1.5">
            <h3 className="font-black text-amber-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> 1. Data We Collect
            </h3>
            <p>
              When you play as a Guest, all progress stays strictly on your device in local storage.
              If you choose <strong>Sign in with Google</strong>, we store your display name, Google
              profile photo URL, ELO rating, game progress (coins, skins, campaign stage, puzzles,
              match history) securely in Google Cloud Firestore solely for cloud backup and the
              public leaderboard.
            </p>
          </section>

          <section className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1.5">
            <h3 className="font-black text-amber-300 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> 2. Voice Chat &amp; Online Play
            </h3>
            <p>
              Optional live voice chat uses peer-to-peer WebRTC connections only when you explicitly
              enable your microphone inside a private or online match. Audio is never recorded or
              stored on any server.
            </p>
          </section>

          <section className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1.5">
            <h3 className="font-black text-emerald-300 flex items-center gap-1.5">
              <Trash2 className="w-3.5 h-3.5" /> 3. Account &amp; Data Deletion
            </h3>
            <p>
              You have full control over your data. At any time, open <strong>Settings → Delete Account &amp; Data</strong> to permanently erase your Firestore cloud profile, leaderboard entry, match history, and local device cache.
            </p>
          </section>

          <section className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1.5">
            <h3 className="font-black text-amber-300">4. Fair Play Terms</h3>
            <p>
              Bagh Bakri Arena is a skill-based traditional strategy board game. Virtual coins and
              cosmetic items have no real-world monetary value and cannot be exchanged for cash.
              Abusive chat or cheating may lead to leaderboard removal.
            </p>
          </section>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.play('click');
            onClose();
          }}
          className="mt-4 w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-black text-xs cursor-pointer transition"
        >
          Close
        </button>
      </div>
    </div>
  );
};
