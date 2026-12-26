import React from 'react';
import { Role, GamePhase } from '../types';
import { Timer, ShieldAlert, Sparkles, Bot, User } from 'lucide-react';
import { getSkinById } from '../data/cosmeticsData';

interface StatusTimerPanelProps {
  turn: Role;
  myRole: Role;
  timeLeft: number;
  timerDuration: number;
  capturedGoats: number;
  isVsComputer: boolean;
  opponentName: string;
  phase?: GamePhase;
  goatsPlaced?: number;
  equippedTimerSkin?: string;
}

export const StatusTimerPanel: React.FC<StatusTimerPanelProps> = ({
  turn,
  myRole,
  timeLeft,
  timerDuration,
  capturedGoats,
  isVsComputer,
  opponentName,
  phase = 'MOVEMENT',
  goatsPlaced = 20,
  equippedTimerSkin,
}) => {
  const isMyTurn = turn === myRole;
  const isTigerTurn = turn === 'TIGER';
  const remainingGoatsToPlace = Math.max(0, 20 - goatsPlaced);
  const timerSkinItem = equippedTimerSkin ? getSkinById(equippedTimerSkin) : null;
  const timerGradient = timerSkinItem?.bgGradient || 'from-amber-500 to-emerald-400';
  const timerEmoji = timerSkinItem?.emoji || '⏳';
  
  const getTurnDetails = () => {
    if (isMyTurn) {
      return {
        label: 'YOUR TURN',
        badgeColor: isTigerTurn 
          ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-600/40 dark:border-amber-500/50 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
          : 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-600/40 dark:border-emerald-500/50 shadow-[0_0_12px_rgba(16,185,129,0.2)]',
        icon: isTigerTurn ? '🐯' : '🐑',
        subtext: isTigerTurn 
          ? 'Move Tiger or Jump to Capture' 
          : phase === 'PLACEMENT'
          ? `Place Goat (${remainingGoatsToPlace} remaining)`
          : 'Move Goat to adjacent empty spot',
      };
    }
    
    if (isVsComputer) {
      return {
        label: "COMPUTER'S TURN",
        badgeColor: 'bg-[#efe6d6] dark:bg-neutral-800/90 text-[#5c4f41] dark:text-neutral-300 border-[#d6c4a8] dark:border-neutral-700/80',
        icon: isTigerTurn ? '🐯' : '🐑',
        subtext: 'Waiting for move...',
      };
    }
    
    return {
      label: `${opponentName.toUpperCase()}'S TURN`,
      badgeColor: 'bg-[#efe6d6] dark:bg-neutral-800/90 text-[#5c4f41] dark:text-neutral-300 border-[#d6c4a8] dark:border-neutral-700/80',
      icon: isTigerTurn ? '🐯' : '🐑',
      subtext: 'Waiting for opponent move...',
    };
  };

  const turnDetails = getTurnDetails();
  const isTimerOff = timerDuration === 0;
  const isWarning = !isTimerOff && timeLeft <= 10;

  return (
    <div className="w-full max-w-md mx-auto my-1.5 px-3.5 py-2.5 bg-[#fbf7ef]/95 dark:bg-neutral-900/95 border border-[#dfd2bc] dark:border-neutral-800/90 rounded-2xl shadow-lg dark:shadow-xl backdrop-blur-md flex flex-col gap-2 text-center select-none transition-all">
      <div className="flex items-center justify-between gap-2">
        {/* Turn Badge with smooth transition */}
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`px-3 py-1 rounded-xl text-xs font-mono font-black tracking-wider uppercase flex items-center gap-1.5 border transition-all duration-200 truncate ${turnDetails.badgeColor}`}
          >
            <span className="text-sm">{turnDetails.icon}</span>
            <span className="truncate">{turnDetails.label}</span>
            {isMyTurn && <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />}
          </div>
        </div>

        {/* Timer Badge */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-mono font-bold tracking-wider border transition-colors shrink-0 ${
            isTimerOff
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-500/30'
              : isWarning
              ? 'bg-rose-500/15 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/50 animate-pulse shadow-[0_0_10px_rgba(244,63,94,0.3)]'
              : 'bg-[#efe6d6] dark:bg-neutral-950/80 text-[#1c1712] dark:text-neutral-200 border-[#d6c4a8] dark:border-neutral-800'
          }`}
        >
          <span className="text-xs">{timerEmoji}</span>
          <span className="tabular-nums">{isTimerOff ? '♾️' : `${timeLeft}s`}</span>
        </div>
      </div>

      {/* Captured Goats Counter */}
      <div className="flex items-center justify-between text-xs text-[#6d5d4b] dark:text-neutral-400 font-medium pt-1.5 border-t border-[#e5d8c3] dark:border-neutral-800/80">
        <div className="flex items-center gap-2">
          <span className="text-[11px] uppercase tracking-wider text-[#6d5d4b] dark:text-neutral-400 font-semibold">Captured:</span>
          <div className="flex items-center gap-1">
            {[...Array(6)].map((_, i) => (
              <span
                key={`goat-cap-dot-${i}`}
                className={`w-2.5 h-2.5 rounded-full border transition-all ${
                  i < capturedGoats
                    ? 'bg-rose-500 border-rose-400 shadow-[0_0_6px_rgba(244,63,94,0.8)] scale-110'
                    : 'bg-[#e6dac5] dark:bg-neutral-950 border-[#cbbba3] dark:border-neutral-700 opacity-70'
                }`}
                title={`Goat ${i + 1}`}
              />
            ))}
          </div>
          <span className="font-mono tabular-nums font-bold text-amber-800 dark:text-amber-400 text-xs ml-1">{capturedGoats}/6</span>
        </div>
        <span className="text-[10px] text-[#7b6b57] dark:text-neutral-400 truncate max-w-[165px]">
          {turnDetails.subtext}
        </span>
      </div>

      {/* Animated Timer Progress Bar */}
      {!isTimerOff && (
        <div className="w-full bg-[#e6dac5] dark:bg-neutral-950 h-1.5 rounded-full overflow-hidden border border-[#d6c4a8] dark:border-neutral-800 relative">
          <div
            style={{ width: `${Math.max(0, Math.min(100, (timeLeft / timerDuration) * 100))}%` }}
            className={`h-full transition-all duration-1000 ease-linear bg-gradient-to-r ${
              isWarning ? 'from-rose-600 to-rose-400 shadow-[0_0_8px_#f43f5e]' : timerGradient
            }`}
          />
        </div>
      )}
    </div>
  );
};

