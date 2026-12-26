import React from 'react';
import { ArrowLeft, BookOpen } from 'lucide-react';
import {
  AIDifficulty,
  BoardState,
  GamePhase,
  LastMoveInfo,
  OpponentProfile,
  Role,
  UserProfile,
} from '../types';
import { sound } from '../utils/audio';
import { LobbyBackground } from './LobbyBackground';
import { HeaderPlayerBar } from './HeaderPlayerBar';
import { StatusTimerPanel } from './StatusTimerPanel';
import { ConfettiExplosion } from './ConfettiExplosion';
import { GameBoard } from './GameBoard';
import { EmojiReactions } from './EmojiReactions';
import { ControlsBar } from './ControlsBar';
import { LetsTalkMiniWidget } from './LetsTalkMiniWidget';
import { LetsTalkVoiceHandle, LetsTalkVoiceState } from './LetsTalkVoiceChat';

interface ActiveMatchScreenProps {
  user: UserProfile;
  opponent: OpponentProfile;
  myRole: Role;
  turn: Role;
  phase: GamePhase;
  goatsPlaced: number;
  timeLeft: number;
  timerDuration: number;
  capturedGoats: number;
  isVsComputer: boolean;
  isPassAndPlay: boolean;
  aiDifficulty: AIDifficulty;
  isBrowserOffline: boolean;
  boardState: BoardState;
  selectedNode: number | null;
  lastMove: LastMoveInfo | null;
  gameOver: boolean;
  winnerRole: Role | null;
  goatMovesHistory: { from: number; to: number }[];
  repetitionWarning: string | null;
  latestChatBubble: { sender: 'ME' | 'OPPONENT'; text: string; id: number } | null;
  floatingEmoji: string | null;
  unreadChatCount: number;
  isSoundMuted: boolean;
  voiceState: LetsTalkVoiceState;
  voiceControlRef: React.RefObject<LetsTalkVoiceHandle | null>;
  onExitMatch: () => void;
  onOpenRules: () => void;
  onNodeClick: (nodeIndex: number) => void;
  onSendEmoji: (emoji: string) => void;
  onSendChatMessage: (text: string) => void;
  onRestart: () => void;
  onOpenChat: () => void;
  onToggleSound: () => void;
  onOpenLetsTalk: () => void;
}

export const ActiveMatchScreen: React.FC<ActiveMatchScreenProps> = ({
  user,
  opponent,
  myRole,
  turn,
  phase,
  goatsPlaced,
  timeLeft,
  timerDuration,
  capturedGoats,
  isVsComputer,
  isPassAndPlay,
  aiDifficulty,
  isBrowserOffline,
  boardState,
  selectedNode,
  lastMove,
  gameOver,
  winnerRole,
  goatMovesHistory,
  repetitionWarning,
  latestChatBubble,
  floatingEmoji,
  unreadChatCount,
  isSoundMuted,
  voiceState,
  voiceControlRef,
  onExitMatch,
  onOpenRules,
  onNodeClick,
  onSendEmoji,
  onSendChatMessage,
  onRestart,
  onOpenChat,
  onToggleSound,
  onOpenLetsTalk,
}) => {
  return (
    <>
      <LobbyBackground equippedBoardId={user.equipped?.board} />
      <div className="flex-1 flex flex-col justify-between max-w-md mx-auto w-full px-3 py-2 relative z-10">
        {/* Top In-Game Action Bar: Exit / Mode Info / Theme & Rules */}
        <div className="flex items-center justify-between px-1.5 py-1 mb-1.5 bg-[#fbf7ef]/85 dark:bg-neutral-900/60 border border-[#d6c7ae] dark:border-neutral-800/80 rounded-2xl backdrop-blur-sm">
          <button
            id="top-exit-match-btn"
            onClick={onExitMatch}
            className="flex items-center gap-1.5 py-1 px-2.5 rounded-xl bg-[#efe6d6] dark:bg-neutral-900 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-[#3c3024] dark:text-neutral-300 hover:text-rose-700 dark:hover:text-rose-400 text-xs font-bold border border-[#d2c2a7] dark:border-neutral-800 hover:border-rose-400 transition active:scale-95 cursor-pointer shadow-sm"
            title="Exit match to lobby"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>

          <div className="text-[11px] font-bold text-[#6e5f4f] dark:text-neutral-400 flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                isBrowserOffline && !isVsComputer && !isPassAndPlay
                  ? 'bg-amber-500 animate-ping'
                  : 'bg-emerald-500 dark:bg-emerald-400 animate-pulse'
              }`}
            />
            <span>
              {isVsComputer
                ? `Vs Computer (${aiDifficulty})`
                : isPassAndPlay
                ? 'Pass & Play'
                : isBrowserOffline
                ? 'Reconnecting...'
                : 'Live Match'}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              id="top-rules-btn"
              onClick={() => {
                sound.play('click');
                onOpenRules();
              }}
              className="flex items-center gap-1 py-1 px-2.5 rounded-xl bg-[#efe6d6] dark:bg-neutral-900 hover:bg-amber-500/20 text-[#3c3024] dark:text-neutral-300 hover:text-[#8a5512] dark:hover:text-amber-400 text-xs font-semibold border border-[#d2c2a7] dark:border-neutral-800 hover:border-amber-400/50 transition active:scale-95 cursor-pointer shadow-sm"
              title="Game Rules"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Rules</span>
            </button>
          </div>
        </div>

        {/* Top Player Header */}
        <HeaderPlayerBar
          user={user}
          opponent={opponent}
          myRole={myRole}
          turn={turn}
          latestChatBubble={latestChatBubble}
          isLocalSpeaking={voiceState.isSpeaking}
          isRemoteSpeaking={voiceState.isRemoteSpeaking}
        />

        {/* Status & Timer */}
        <StatusTimerPanel
          turn={turn}
          phase={phase}
          goatsPlaced={goatsPlaced}
          myRole={myRole}
          timeLeft={timeLeft}
          timerDuration={timerDuration}
          capturedGoats={capturedGoats}
          isVsComputer={isVsComputer}
          opponentName={opponent.name}
          equippedTimerSkin={user.equipped?.timer_skin}
        />

        {/* Interactive Bagh Bakri Board */}
        <div className="relative overflow-visible">
          {gameOver && winnerRole && (
            <ConfettiExplosion particleCount={80} mode="full" className="z-40 pointer-events-none" />
          )}
          <GameBoard
            boardState={boardState}
            selectedNode={selectedNode}
            turn={turn}
            phase={phase}
            goatsPlaced={goatsPlaced}
            myRole={myRole}
            isVsComputer={isVsComputer}
            equipped={user.equipped}
            onNodeClick={onNodeClick}
            lastMove={lastMove}
            winnerRole={gameOver ? winnerRole : null}
            goatMovesHistory={goatMovesHistory}
            repetitionWarning={repetitionWarning}
          />
        </div>

        {/* 1-Tap Quick Chat & Emoji Reactions Bar */}
        <EmojiReactions
          onSendEmoji={onSendEmoji}
          floatingEmoji={floatingEmoji}
          onSendQuickChat={onSendChatMessage}
        />

        {/* Controls Bar */}
        <ControlsBar
          onRestart={onRestart}
          onOpenRules={onOpenRules}
          onExit={onExitMatch}
          onOpenChat={onOpenChat}
          unreadCount={unreadChatCount}
          isSoundMuted={isSoundMuted}
          onToggleSound={onToggleSound}
          isOnlineOrPrivate={!isVsComputer && !isPassAndPlay}
          onOpenLetsTalk={onOpenLetsTalk}
          isVoiceActive={voiceState.isConnected}
        />

        {/* Floating Let's Talk Live Voice Mini Bar */}
        {!isVsComputer && !isPassAndPlay && (
          <div className="flex justify-center mt-1">
            <LetsTalkMiniWidget
              isVoiceActive={voiceState.isConnected}
              isMicOn={voiceState.isMicOn}
              isSpeakerOn={voiceState.isSpeakerOn}
              isLocalSpeaking={voiceState.isSpeaking}
              isRemoteSpeaking={voiceState.isRemoteSpeaking}
              onOpenModal={onOpenLetsTalk}
              onToggleMic={() => voiceControlRef.current?.toggleMic()}
              onToggleSpeaker={() => voiceControlRef.current?.toggleSpeaker()}
            />
          </div>
        )}
      </div>
    </>
  );
};
