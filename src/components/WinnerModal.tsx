import React, { useEffect } from 'react';
import { Role } from '../types';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, Home, Share2, Sparkles, UserPlus, Check } from 'lucide-react';
import { sound } from '../utils/audio';
import { ConfettiExplosion } from './ConfettiExplosion';
import { getSkinById } from '../data/cosmeticsData';

interface WinnerModalProps {
  isOpen: boolean;
  winnerRole: Role | null;
  myRole: Role;
  bet: number;
  isVsComputer: boolean;
  equippedTigerEmoji: string;
  equippedSheepEmoji: string;
  equippedVictoryEffect?: string;
  onPlayAgain: () => void;
  onExitToLobby: () => void;
  onOpenAnalysis?: () => void;
  onShareCard?: () => void;
  customReason?: string;
  isOnline?: boolean;
  rematchState?: 'IDLE' | 'REQUESTED_BY_ME' | 'REQUESTED_BY_OPPONENT' | 'DECLINED';
  onRequestRematch?: () => void;
  onAcceptRematch?: () => void;
  onDeclineRematch?: () => void;
  opponentName?: string;
  isAlreadyFriend?: boolean;
  onAddFriend?: () => void;
  eloDelta?: number;
  xpGained?: number;
}

export const WinnerModal: React.FC<WinnerModalProps> = ({
  isOpen,
  winnerRole,
  myRole,
  bet,
  isVsComputer,
  equippedTigerEmoji,
  equippedSheepEmoji,
  equippedVictoryEffect,
  onPlayAgain,
  onExitToLobby,
  onOpenAnalysis,
  onShareCard,
  customReason,
  isOnline = false,
  rematchState = 'IDLE',
  onRequestRematch,
  onAcceptRematch,
  onDeclineRematch,
  opponentName,
  isAlreadyFriend = false,
  onAddFriend,
  eloDelta = 0,
  xpGained = 0,
}) => {
  const isIWinner = winnerRole === myRole;
  const victorySkin = isIWinner && equippedVictoryEffect ? getSkinById(equippedVictoryEffect) : null;

  useEffect(() => {
    if (isOpen && isIWinner) {
      sound.play('win');
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: victorySkin?.effectColor ? [victorySkin.effectColor, '#fbbf24', '#f59e0b', '#ffffff'] : undefined,
      });
    } else if (isOpen && !isIWinner) {
      sound.play('loss');
    }
  }, [isOpen, isIWinner, victorySkin]);

  if (!isOpen || !winnerRole) return null;

  const winnerEmoji = winnerRole === 'TIGER' ? equippedTigerEmoji : equippedSheepEmoji;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 dark:bg-black/85 backdrop-blur-md p-4 select-none overflow-hidden">
      {/* CSS Keyframe Particle Explosion & Rain */}
      <ConfettiExplosion particleCount={80} mode="full" />

      <div className="w-full max-w-sm bg-[#fbf7ef]/98 dark:bg-neutral-900/95 border border-[#d6c4a8] dark:border-neutral-800 rounded-3xl p-6 text-center text-[#1c1712] dark:text-neutral-100 shadow-2xl relative z-10 animate-celebratory-glow">
        {/* Equipped Victory Effect Banner */}
        {victorySkin && (
          <div className="mb-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 dark:bg-amber-500/20 border border-amber-600/35 dark:border-amber-500/40 text-amber-800 dark:text-amber-300 text-[11px] font-black uppercase tracking-wider animate-pulse">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{victorySkin.name} {victorySkin.emoji}</span>
          </div>
        )}

        <div className="text-6xl mb-3 animate-bounce">{winnerEmoji}</div>

        <div className="flex items-center justify-center gap-2 mb-1">
          <Trophy className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          <h2
            className={`text-xl font-bold uppercase tracking-wider ${
              winnerRole === 'TIGER' ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {winnerRole === 'TIGER' ? 'Tiger Wins!' : 'Sheep Wins!'}
          </h2>
        </div>

        <p className="text-xs text-[#6d5d4b] dark:text-neutral-400 mb-4 font-medium">
          {customReason || (winnerRole === 'TIGER'
            ? '5 Sheep captured on the board!'
            : 'All Tigers are blocked and trapped!')}
        </p>

        {/* Match Summary & Online Add Friend Strip */}
        <div className="p-3 mb-5 rounded-2xl bg-[#f2eadb] dark:bg-neutral-950 border border-[#e0d3be] dark:border-neutral-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[#5c4f41] dark:text-neutral-400 text-xs font-medium truncate">
              {isVsComputer ? '🤖 AI Match Finished' : `⚔️ vs ${opponentName || 'Opponent'}`}
            </div>
            {isOnline && onAddFriend && (
              <button
                type="button"
                disabled={isAlreadyFriend}
                onClick={() => {
                  sound.play('click');
                  onAddFriend();
                }}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 transition shrink-0 ${
                  isAlreadyFriend
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 cursor-default'
                    : 'bg-amber-500 hover:bg-amber-400 text-[#120e09] cursor-pointer'
                }`}
              >
                {isAlreadyFriend ? (
                  <>
                    <Check className="w-3 h-3" />
                    <span>Friends</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3 h-3" />
                    <span>Add Friend</span>
                  </>
                )}
              </button>
            )}
          </div>
          {(xpGained > 0 || eloDelta !== 0) && (
            <div className="flex items-center justify-center gap-3 pt-2 border-t border-[#e0d3be]/80 dark:border-neutral-800/80 text-xs font-mono font-bold">
              {xpGained > 0 && (
                <span className="text-amber-700 dark:text-amber-300">+{xpGained} XP</span>
              )}
              {eloDelta !== 0 && (
                <span className={eloDelta > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                  {eloDelta > 0 ? `+${eloDelta}` : eloDelta} ELO
                </span>
              )}
            </div>
          )}
        </div>

        {/* Match Analysis & Share Card Buttons */}
        <div className="space-y-2 mb-4">
          {onShareCard && (
            <button
              onClick={() => {
                sound.play('click');
                onShareCard();
              }}
              className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-[#120e09] font-black text-xs rounded-2xl shadow flex items-center justify-center gap-2 transition active:scale-95 border border-amber-300/40 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>👑 Share Victory Card / WhatsApp Status</span>
            </button>
          )}

          {onOpenAnalysis && (
            <button
              onClick={() => {
                sound.play('click');
                onOpenAnalysis();
              }}
              className="w-full py-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 font-black text-xs rounded-2xl border border-amber-600/30 dark:border-amber-500/30 flex items-center justify-center gap-2 transition active:scale-95 shadow-sm cursor-pointer"
            >
              📊 View Match Analysis &amp; Accuracy Report
            </button>
          )}
        </div>

        {/* Online Rematch Notification Banner */}
        {isOnline && rematchState === 'REQUESTED_BY_OPPONENT' && (
          <div className="mb-4 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/40 text-center animate-pulse">
            <p className="text-xs font-bold text-amber-800 dark:text-amber-300 mb-2">
              ⚔️ Opponent requested a Rematch!
            </p>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => {
                  sound.play('win');
                  onAcceptRematch?.();
                }}
                className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 text-[#0c1610] font-black text-xs rounded-xl shadow active:scale-95 transition cursor-pointer"
              >
                Accept Rematch
              </button>
              <button
                onClick={() => {
                  sound.play('click');
                  onDeclineRematch?.();
                }}
                className="px-3 py-2 bg-[#e6dac5] hover:bg-[#dacab0] dark:bg-neutral-800 dark:hover:bg-neutral-700 text-[#4a3e31] dark:text-neutral-300 font-bold text-xs rounded-xl border border-[#d6c4a8] dark:border-neutral-700 active:scale-95 transition cursor-pointer"
              >
                Decline
              </button>
            </div>
          </div>
        )}

        {isOnline && rematchState === 'REQUESTED_BY_ME' && (
          <div className="mb-4 p-2.5 rounded-2xl bg-[#f2eadb] dark:bg-neutral-950 border border-amber-500/35 text-center">
            <p className="text-xs font-mono text-amber-800 dark:text-amber-400 flex items-center justify-center gap-1.5 animate-pulse">
              <RotateCcw className="w-3.5 h-3.5 animate-spin" /> Waiting for opponent to accept rematch...
            </p>
          </div>
        )}

        {isOnline && rematchState === 'DECLINED' && (
          <div className="mb-4 p-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center">
            <p className="text-xs text-rose-600 dark:text-rose-300 font-medium">
              Opponent declined the rematch request.
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          {isOnline ? (
            <button
              onClick={() => {
                sound.play('click');
                if (rematchState === 'REQUESTED_BY_OPPONENT') {
                  onAcceptRematch?.();
                } else if (rematchState === 'IDLE') {
                  onRequestRematch?.();
                }
              }}
              disabled={rematchState === 'REQUESTED_BY_ME'}
              className={`py-3 px-4 text-xs font-bold rounded-2xl shadow-lg flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer ${
                rematchState === 'REQUESTED_BY_ME'
                  ? 'bg-[#e6dac5] dark:bg-neutral-800 text-[#8c7a64] dark:text-neutral-500 cursor-not-allowed'
                  : rematchState === 'REQUESTED_BY_OPPONENT'
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-[#0c1610] font-black animate-pulse'
                  : 'bg-amber-500 hover:bg-amber-400 text-[#120e09] font-bold'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
              {rematchState === 'REQUESTED_BY_ME'
                ? 'Requested...'
                : rematchState === 'REQUESTED_BY_OPPONENT'
                ? 'Accept Rematch'
                : 'Rematch'}
            </button>
          ) : (
            <button
              onClick={() => {
                sound.play('click');
                onPlayAgain();
              }}
              className="py-3 px-4 bg-amber-500 hover:bg-amber-400 text-[#120e09] font-bold text-xs rounded-2xl shadow-lg flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Play Again
            </button>
          )}

          <button
            onClick={() => {
              sound.play('click');
              onExitToLobby();
            }}
            className="py-3 px-4 bg-[#e6dac5] hover:bg-[#dacab0] dark:bg-neutral-800 dark:hover:bg-neutral-700 text-[#1c1712] dark:text-neutral-200 font-medium text-xs rounded-2xl border border-[#d6c4a8] dark:border-neutral-700/80 flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
          >
            <Home className="w-4 h-4" /> Lobby
          </button>
        </div>
      </div>
    </div>
  );
};
