import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Swords } from 'lucide-react';
import { sound } from '../utils/audio';
import { Role } from '../types';
import { getLeagueForElo } from '../utils/eloAndProgression';
import durbarBackdrop from '../assets/images/lobby_durbar_bg_1796982451615.jpg';

interface MatchCountdownOverlayProps {
  onFinished: () => void;
  playerName?: string;
  playerAvatar?: string | null;
  playerRole?: Role;
  playerElo?: number;
  opponentName?: string;
  opponentAvatar?: string | null;
  modeLabel?: string;
}

const MATCH_TIPS = [
  'Goats jeetne ke liye saare Tigers ko gher kar rok deti hain.',
  'Tigers jeetne ke liye 6 Goats ke upar jump kar ke pakadte hain.',
  'Goats ko saath-saath jode mein chalane se wo safe rehti hain.',
];

export const MatchCountdownOverlay: React.FC<MatchCountdownOverlayProps> = ({
  onFinished,
  playerName = 'You',
  playerAvatar = null,
  playerRole = 'GOAT',
  playerElo = 1000,
  opponentName = 'Challenger',
  opponentAvatar = null,
  modeLabel = 'Arena Match',
}) => {
  const [count, setCount] = useState<number>(3);
  const [tip] = useState(() => MATCH_TIPS[Math.floor(Math.random() * MATCH_TIPS.length)]);

  const opponentRole: Role = playerRole === 'TIGER' ? 'GOAT' : 'TIGER';
  const league = getLeagueForElo(playerElo);

  useEffect(() => {
    sound.play('click');
    const timer = setInterval(() => {
      setCount((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          sound.play('win');
          setTimeout(onFinished, 420);
          return 0;
        }
        sound.play('click');
        return prev - 1;
      });
    }, 640);

    return () => clearInterval(timer);
  }, [onFinished]);

  const renderAvatar = (name: string, avatar: string | null, role: Role) => {
    const isUrl =
      avatar &&
      (avatar.startsWith('http://') || avatar.startsWith('https://') || avatar.startsWith('data:'));
    return (
      <div
        className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 overflow-hidden flex items-center justify-center shadow-md ${
          role === 'TIGER'
            ? 'border-[#c25e1a] bg-gradient-to-br from-amber-100 to-orange-200'
            : 'border-[#2f6b47] bg-gradient-to-br from-emerald-100 to-teal-100'
        }`}
      >
        {isUrl ? (
          <img src={avatar} alt={name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        ) : (
          <span
            className={`font-royal text-2xl font-bold ${
              role === 'TIGER' ? 'text-[#9a3412]' : 'text-[#166534]'
            }`}
          >
            {(name || 'P').charAt(0).toUpperCase()}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#f5f0e6] text-[#1c1712] select-none overflow-hidden px-5 py-8">
      {/* Subtle Light Sandstone Durbar Backdrop */}
      <div className="absolute inset-0 pointer-events-none">
        <img
          src={durbarBackdrop}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-[0.12] scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#f5f0e6]/88 via-[#f5f0e6]/72 to-[#ebe3d3]/95" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140%] h-px bg-gradient-to-r from-transparent via-[#b8860b]/35 to-transparent -rotate-12" />
      </div>

      {/* Top Match Mode Label */}
      <div className="relative z-10 text-center">
        <p className="text-xs font-bold tracking-[0.18em] text-[#8a5512] uppercase">
          {modeLabel}
        </p>
      </div>

      {/* Center VS Face-Off Cards & Countdown */}
      <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-7">
        <div className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          {/* Player Side */}
          <motion.div
            initial={{ x: -40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center text-center bg-[#fffdf9]/95 border border-[#d6c7ae] rounded-2xl p-3.5 shadow-[0_10px_24px_rgba(88,66,38,0.1)]"
          >
            {renderAvatar(playerName, playerAvatar, playerRole)}
            <p className="mt-2.5 text-sm font-bold text-[#1c1712] truncate max-w-[115px]">{playerName}</p>
            <p
              className={`text-[11px] font-bold mt-0.5 ${
                playerRole === 'TIGER' ? 'text-[#b45309]' : 'text-[#2f6b47]'
              }`}
            >
              {playerRole === 'TIGER' ? 'Tigers (Shikari)' : 'Goats (Rakshak)'}
            </p>
            <p className="text-[10px] text-[#78654e] font-mono tabular-nums mt-0.5">
              {league.name} · {playerElo}
            </p>
          </motion.div>

          {/* Center VS Medallion */}
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.25, delay: 0.08 }}
            className="w-12 h-12 rounded-full bg-gradient-to-b from-[#f3d17a] to-[#9a630a] p-0.5 shadow-[0_8px_20px_rgba(180,120,20,0.3)] flex items-center justify-center"
          >
            <div className="w-full h-full rounded-full bg-[#fffdf9] flex items-center justify-center">
              <Swords className="w-5 h-5 text-[#9a630a]" />
            </div>
          </motion.div>

          {/* Opponent Side */}
          <motion.div
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center text-center bg-[#fffdf9]/95 border border-[#d6c7ae] rounded-2xl p-3.5 shadow-[0_10px_24px_rgba(88,66,38,0.1)]"
          >
            {renderAvatar(opponentName, opponentAvatar, opponentRole)}
            <p className="mt-2.5 text-sm font-bold text-[#1c1712] truncate max-w-[115px]">{opponentName}</p>
            <p
              className={`text-[11px] font-bold mt-0.5 ${
                opponentRole === 'TIGER' ? 'text-[#b45309]' : 'text-[#2f6b47]'
              }`}
            >
              {opponentRole === 'TIGER' ? 'Tigers (Shikari)' : 'Goats (Rakshak)'}
            </p>
            <p className="text-[10px] text-[#78654e] mt-0.5 flex items-center gap-1">
              <Shield className="w-3 h-3 text-[#8a755c]" /> Ready
            </p>
          </motion.div>
        </div>

        {/* Crisp Countdown Beat */}
        <div className="h-24 flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={count}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.35, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className={`font-royal font-black tracking-wider ${
                count > 0
                  ? 'text-7xl text-[#8a5512] drop-shadow-[0_3px_0_rgba(255,255,255,0.85)] tabular-nums'
                  : 'text-5xl text-[#2f6b47]'
              }`}
            >
              {count > 0 ? count : 'START!'}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Simple Strategy Tip */}
      <div className="relative z-10 max-w-sm text-center">
        <p className="text-xs font-medium text-[#5b4b38] leading-relaxed">{tip}</p>
      </div>
    </div>
  );
};
