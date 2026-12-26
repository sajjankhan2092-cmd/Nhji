import React from 'react';
import { RotateCcw, BookOpen, LogOut, MessageSquare, Volume2, VolumeX, Radio } from 'lucide-react';
import { sound } from '../utils/audio';

interface ControlsBarProps {
  onRestart: () => void;
  onOpenRules: () => void;
  onExit: () => void;
  onOpenChat: () => void;
  unreadCount?: number;
  isSoundMuted: boolean;
  onToggleSound: () => void;
  isOnlineOrPrivate?: boolean;
  onOpenLetsTalk?: () => void;
  isVoiceActive?: boolean;
}

export const ControlsBar: React.FC<ControlsBarProps> = ({
  onRestart,
  onOpenRules,
  onExit,
  onOpenChat,
  unreadCount = 0,
  isSoundMuted,
  onToggleSound,
  isOnlineOrPrivate = false,
  onOpenLetsTalk,
  isVoiceActive = false,
}) => {
  return (
    <div className="w-full max-w-md mx-auto my-1 flex flex-col gap-2">
      {/* Action Buttons Row 1 */}
      <div className={`grid ${isOnlineOrPrivate && onOpenLetsTalk ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
        {/* Let's Talk Live Voice Feature Button */}
        {isOnlineOrPrivate && onOpenLetsTalk && (
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onOpenLetsTalk();
            }}
            className={`relative flex items-center justify-center gap-1.5 py-2.5 px-2 bg-[#f4e8d1] hover:bg-[#ebdab8] text-[#1c1712] text-xs font-black rounded-2xl border border-[#cfa86a] shadow-sm transition active:scale-95 cursor-pointer ${
              isVoiceActive ? 'ring-2 ring-emerald-600 bg-emerald-50 border-emerald-600' : ''
            }`}
            title="Open Let's Talk Live Voice"
          >
            <Radio className={`w-4 h-4 ${isVoiceActive ? 'text-emerald-700 animate-pulse' : 'text-amber-800'}`} />
            <span className="uppercase text-[11px] tracking-tight">Let's Talk</span>
            {isVoiceActive && (
              <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
            )}
          </button>
        )}

        {/* Live Chat & Quick Taunts */}
        <button
          type="button"
          onClick={() => {
            sound.play('click');
            onOpenChat();
          }}
          className="relative flex items-center justify-center gap-2 py-2.5 px-2 bg-[#fbf7ef] hover:bg-[#f3ead9] text-[#1c1712] text-xs font-bold rounded-2xl border border-[#d6c4a8] shadow-sm transition active:scale-95 cursor-pointer"
          title="Open Match Chat"
        >
          <MessageSquare className="w-4 h-4 text-amber-700" />
          <span>Live Chat</span>
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1 bg-rose-600 text-white text-[10px] font-mono tabular-nums font-bold px-1.5 rounded-full border border-[#fbf7ef]">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Sound Toggle */}
        <button
          onClick={() => {
            onToggleSound();
          }}
          className={`flex items-center justify-center gap-2 py-2.5 px-2 text-xs font-bold rounded-2xl border shadow-sm dark:shadow-md transition active:scale-95 cursor-pointer ${
            isSoundMuted
              ? 'bg-[#fbf7ef] dark:bg-neutral-900 text-rose-700 dark:text-rose-400 border-rose-400/50 dark:border-rose-500/30'
              : 'bg-[#fbf7ef] dark:bg-neutral-900 text-emerald-700 dark:text-emerald-400 border-emerald-500/50 dark:border-emerald-500/30'
          }`}
          title={isSoundMuted ? 'Unmute Sound' : 'Mute Sound'}
        >
          {isSoundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          <span>{isSoundMuted ? 'Muted' : 'Sound On'}</span>
        </button>
      </div>

      {/* Action Buttons Row 2 */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => {
            sound.play('click');
            onRestart();
          }}
          className="flex items-center justify-center gap-1.5 py-2 px-3 bg-[#fbf7ef] dark:bg-neutral-900 hover:bg-[#efe6d6] dark:hover:bg-neutral-800 text-[#2d231a] dark:text-neutral-200 text-xs font-semibold rounded-2xl border border-[#d6c7ae] dark:border-neutral-800 shadow-sm dark:shadow-md transition active:scale-95 cursor-pointer"
          title="Restart match"
        >
          <RotateCcw className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>Restart</span>
        </button>

        <button
          onClick={() => {
            sound.play('click');
            onOpenRules();
          }}
          className="flex items-center justify-center gap-1.5 py-2 px-3 bg-[#fbf7ef] dark:bg-neutral-900 hover:bg-[#efe6d6] dark:hover:bg-neutral-800 text-[#2d231a] dark:text-neutral-200 text-xs font-semibold rounded-2xl border border-[#d6c7ae] dark:border-neutral-800 shadow-sm dark:shadow-md transition active:scale-95 cursor-pointer"
          title="Game Rules"
        >
          <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Rules</span>
        </button>

        <button
          id="controls-exit-btn"
          onClick={() => {
            sound.play('click');
            onExit();
          }}
          className="flex items-center justify-center gap-1.5 py-2 px-3 bg-rose-100/80 dark:bg-rose-500/15 hover:bg-rose-200/80 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 text-xs font-semibold rounded-2xl border border-rose-400/50 dark:border-rose-500/40 transition active:scale-95 cursor-pointer shadow-sm dark:shadow-md"
          title={isOnlineOrPrivate ? "Resign or Exit match" : "Exit match to lobby"}
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{isOnlineOrPrivate ? 'Resign' : 'Exit'}</span>
        </button>
      </div>
    </div>
  );
};


