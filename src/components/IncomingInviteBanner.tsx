import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Swords, Check, X } from 'lucide-react';
import { LobbyChallenge } from '../types';
import { sound } from '../utils/audio';

interface IncomingInviteBannerProps {
  challenge: LobbyChallenge | null;
  onAccept: (challenge: LobbyChallenge) => void;
  onDecline: (challenge: LobbyChallenge) => void;
}

const INVITE_TTL_MS = 30000;

export const IncomingInviteBanner: React.FC<IncomingInviteBannerProps> = ({
  challenge,
  onAccept,
  onDecline,
}) => {
  const [remainingMs, setRemainingMs] = useState<number>(INVITE_TTL_MS);

  useEffect(() => {
    if (!challenge) return;
    const update = () => {
      const elapsed = Date.now() - (challenge.timestamp || Date.now());
      const left = Math.max(0, INVITE_TTL_MS - elapsed);
      setRemainingMs(left);
    };
    update();
    const interval = setInterval(update, 200);
    return () => clearInterval(interval);
  }, [challenge?.challengeId, challenge?.timestamp]);

  const progressPct = Math.max(0, Math.min(100, (remainingMs / INVITE_TTL_MS) * 100));
  const secondsLeft = Math.ceil(remainingMs / 1000);

  return (
    <AnimatePresence>
      {challenge && challenge.status === 'PENDING' && remainingMs > 0 && (
        <motion.div
          key={challenge.challengeId}
          initial={{ y: -90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -90, opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[125] w-[calc(100%-1.5rem)] max-w-md pointer-events-auto"
        >
          <div className="rounded-2xl overflow-hidden bg-[#fbf7ef]/98 dark:bg-[#181410]/98 border-2 border-amber-500/75 shadow-[0_16px_40px_rgba(0,0,0,0.45)] backdrop-blur-md">
            <div className="p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
                  <Swords className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Live Match Invite · {secondsLeft}s
                  </p>
                  <p className="text-sm font-bold text-[#1c1712] dark:text-stone-100 truncate">
                    {challenge.fromName} challenges you!
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    sound.play('win');
                    onAccept(challenge);
                  }}
                  className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0b1710] font-extrabold text-xs flex items-center gap-1 transition cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Accept</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.play('click');
                    onDecline(challenge);
                  }}
                  aria-label="Decline Invite"
                  className="w-8 h-8 rounded-xl bg-[#e6dac5] hover:bg-rose-100 dark:bg-stone-800 dark:hover:bg-rose-950/70 text-[#5c4f41] hover:text-rose-600 dark:text-stone-300 dark:hover:text-rose-400 flex items-center justify-center transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Smooth 30s Countdown Bar */}
            <div className="h-1 w-full bg-[#e6dac5] dark:bg-stone-900">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-[width] duration-200 ease-linear"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
