import React from 'react';
import {
  Trophy,
  Settings,
  Pencil,
  Volume2,
  VolumeX,
  Plus,
  Mail,
  Flame,
  Palette,
  Share2,
  HelpCircle,
  GraduationCap,
  Users,
  Check,
} from 'lucide-react';
import { type User as FirebaseUser } from 'firebase/auth';
import { AIDifficulty, BoardVariant, Role, UserProfile } from '../types';
import { sound } from '../utils/audio';
import { LobbyBackground } from './LobbyBackground';
import { LobbyPanel } from './LobbyPanel';
import { UserProfileAvatar } from './UserProfileAvatar';
import { GoogleLogoIcon } from './GoogleSignInModal';

interface LobbyScreenProps {
  user: UserProfile;
  firebaseUser: FirebaseUser | null;
  peerId: string | null;
  timerDuration: number;
  isSoundMuted: boolean;
  onlineFriendsCount: number;
  lobbyShareCopied: boolean;
  onOpenEditProfile: () => void;
  onOpenLogin: () => void;
  onToggleSound: () => void;
  onOpenFriends: () => void;
  onOpenStore: () => void;
  onOpenLeaderboard: () => void;
  onOpenStreaks: () => void;
  onOpenAutoMatchmaking: () => void;
  onOpenRules: () => void;
  onOpenTutorial: () => void;
  onOpenSettings: () => void;
  onShareLobbyApp: () => void;
  onTimerDurationChange: (val: number) => void;
  onStartComputer: (side: Role, difficulty: AIDifficulty, variant?: BoardVariant) => void;
  onStartPassAndPlay: (p1Role: Role, p2Name: string, stake: number) => void;
  onCreateRoom: (side: Role, stake: number) => void;
  onJoinRoom: (roomId: string) => void;
  onHostConfigChange: (side: Role, stake: number) => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  user,
  firebaseUser,
  peerId,
  timerDuration,
  isSoundMuted,
  onlineFriendsCount,
  lobbyShareCopied,
  onOpenEditProfile,
  onOpenLogin,
  onToggleSound,
  onOpenFriends,
  onOpenStore,
  onOpenLeaderboard,
  onOpenStreaks,
  onOpenAutoMatchmaking,
  onOpenRules,
  onOpenTutorial,
  onOpenSettings,
  onShareLobbyApp,
  onTimerDurationChange,
  onStartComputer,
  onStartPassAndPlay,
  onCreateRoom,
  onJoinRoom,
  onHostConfigChange,
}) => {
  return (
    <>
      <LobbyBackground equippedBoardId={user.equipped?.board} variant="menu" />
      <div className="flex-1 flex flex-col justify-between w-full max-w-4xl mx-auto px-3.5 sm:px-6 pt-3 pb-4 pb-safe relative z-10 overflow-y-auto text-white">
        {/* Top Bar Group: Profile/Currency + 4 Shortcut Tiles */}
        <div className="w-full space-y-4 shrink-0">
          {/* Row 1: Profile & Currency Bar */}
          <header className="w-full flex items-center justify-between gap-2 sm:gap-3 py-1">
            {firebaseUser ? (
              <button
                type="button"
                onClick={() => {
                  sound.play('click');
                  onOpenEditProfile();
                }}
                className="flex items-center gap-2 sm:gap-2.5 min-w-0 text-left cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5a123] rounded-full pr-2"
                title="View Profile & Account"
                data-testid="lobby-profile-btn"
              >
                <div className="relative shrink-0 ring-2 ring-emerald-400/70 rounded-full group-hover:ring-[#f5a123] transition">
                  <UserProfileAvatar user={user} sizeClassName="w-10 h-10" />
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#14101f]"
                  />
                </div>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    title={user.name || 'Player'}
                    className="text-sm sm:text-base font-bold text-white tracking-wide truncate max-w-[120px] sm:max-w-[200px]"
                  >
                    {user.name || 'Player'}
                  </span>
                  <Pencil className="w-3 h-3 text-white/55 group-hover:text-[#ffd266] shrink-0 transition" />
                </div>
              </button>
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    sound.play('click');
                    onOpenEditProfile();
                  }}
                  aria-label="Edit guest profile"
                  title="Edit Guest Profile"
                  className="shrink-0 ring-2 ring-white/25 hover:ring-[#f5a123] rounded-full transition cursor-pointer"
                >
                  <UserProfileAvatar user={user} sizeClassName="w-9 h-9 sm:w-10 sm:h-10" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.play('click');
                    onOpenLogin();
                  }}
                  data-testid="lobby-login-btn"
                  className="h-9 px-2.5 sm:px-3.5 rounded-lg bg-white hover:bg-amber-50 text-[#1a1523] font-extrabold text-xs sm:text-sm shadow-md flex items-center gap-1.5 shrink-0 transition active:scale-95 cursor-pointer"
                >
                  <GoogleLogoIcon className="w-4 h-4 shrink-0" />
                  <span>Login</span>
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onToggleSound();
                  if (isSoundMuted) {
                    sound.play('click');
                  }
                }}
                aria-label={isSoundMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
                title={isSoundMuted ? 'Sound Off' : 'Sound On'}
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition active:scale-95 cursor-pointer ${
                  isSoundMuted
                    ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                {isSoundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.play('click');
                  onOpenFriends();
                }}
                aria-label="Open Friends and Invites"
                title="Friends & Invites"
                className="relative w-9 h-9 rounded-lg text-[#f5a123] hover:text-[#ffd266] hover:bg-white/10 flex items-center justify-center transition active:scale-95 cursor-pointer"
              >
                <Mail className="w-5 h-5" />
                {onlineFriendsCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400" />
                )}
              </button>

              {/* Coins Box with Amber '+' Add/Store Trigger */}
              <button
                type="button"
                onClick={() => {
                  sound.play('click');
                  onOpenStore();
                }}
                aria-label={`Coins balance ${user.coins.toLocaleString()}, open store`}
                className="flex items-center bg-[#0f0c18]/90 border border-white/15 rounded-lg overflow-hidden h-9 cursor-pointer group hover:border-[#f5a123]/70 transition"
              >
                <span className="flex items-center gap-1.5 px-2.5">
                  <span
                    aria-hidden="true"
                    className="w-4 h-4 rounded-sm rotate-45 bg-gradient-to-br from-emerald-300 to-emerald-600 shadow-[0_0_8px_rgba(16,185,129,0.5)] shrink-0"
                  />
                  <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-white min-w-[32px] text-right">
                    {user.coins.toLocaleString()}
                  </span>
                </span>
                <span className="w-8 h-full bg-gradient-to-b from-[#f9b53b] to-[#d97706] group-hover:from-[#fcd34d] group-hover:to-[#f59e0b] text-[#1a1106] flex items-center justify-center shrink-0 transition">
                  <Plus className="w-4 h-4 stroke-[3]" />
                </span>
              </button>
            </div>
          </header>

          {/* Row 2: 4 Compact Top Shortcut Tiles */}
          <div className="grid grid-cols-4 gap-2 sm:gap-3.5 pt-1">
            <button
              type="button"
              onClick={() => {
                sound.play('click');
                onOpenLeaderboard();
              }}
              className="group relative flex flex-col items-center justify-end pt-4 pb-2 px-1 rounded-xl bg-[#14101f]/90 hover:bg-[#1e1830] border border-white/10 hover:border-[#f5a123]/55 transition cursor-pointer"
            >
              <span className="w-8 h-8 -mt-6 mb-1 rounded-lg bg-gradient-to-b from-amber-300 to-amber-600 text-[#1b1206] shadow-[0_6px_14px_rgba(245,158,11,0.35)] flex items-center justify-center group-hover:-translate-y-0.5 transition-transform">
                <Trophy className="w-4 h-4" />
              </span>
              <span className="text-[8.5px] min-[400px]:text-[9.5px] sm:text-[11px] font-extrabold tracking-tight sm:tracking-wide text-white uppercase whitespace-nowrap">
                Leaderboard
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.play('click');
                onOpenStore();
              }}
              className="group relative flex flex-col items-center justify-end pt-4 pb-2 px-1 rounded-xl bg-[#14101f]/90 hover:bg-[#1e1830] border border-white/10 hover:border-[#f5a123]/55 transition cursor-pointer"
            >
              <span className="w-8 h-8 -mt-6 mb-1 rounded-lg bg-gradient-to-b from-sky-300 to-blue-600 text-white shadow-[0_6px_14px_rgba(59,130,246,0.35)] flex items-center justify-center group-hover:-translate-y-0.5 transition-transform">
                <Palette className="w-4 h-4" />
              </span>
              <span className="text-[8.5px] min-[400px]:text-[9.5px] sm:text-[11px] font-extrabold tracking-tight sm:tracking-wide text-white uppercase whitespace-nowrap">
                Themes
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.play('click');
                onOpenStreaks();
              }}
              className="group relative flex flex-col items-center justify-end pt-4 pb-2 px-1 rounded-xl bg-[#14101f]/90 hover:bg-[#1e1830] border border-white/10 hover:border-[#f5a123]/55 transition cursor-pointer"
            >
              <span className="w-8 h-8 -mt-6 mb-1 rounded-lg bg-gradient-to-b from-orange-300 to-rose-600 text-white shadow-[0_6px_14px_rgba(244,63,94,0.35)] flex items-center justify-center group-hover:-translate-y-0.5 transition-transform">
                <Flame className="w-4 h-4" />
              </span>
              <span className="text-[8.5px] min-[400px]:text-[9.5px] sm:text-[11px] font-extrabold tracking-tight sm:tracking-wide text-white uppercase whitespace-nowrap">
                Streaks
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.play('click');
                onOpenFriends();
              }}
              className="group relative flex flex-col items-center justify-end pt-4 pb-2 px-1 rounded-xl bg-[#14101f]/90 hover:bg-[#1e1830] border border-white/10 hover:border-[#f5a123]/55 transition cursor-pointer"
            >
              <span className="w-8 h-8 -mt-6 mb-1 rounded-lg bg-gradient-to-b from-emerald-300 to-emerald-600 text-[#062417] shadow-[0_6px_14px_rgba(16,185,129,0.35)] flex items-center justify-center group-hover:-translate-y-0.5 transition-transform">
                <Users className="w-4 h-4" />
              </span>
              <span className="text-[8.5px] min-[400px]:text-[9.5px] sm:text-[11px] font-extrabold tracking-tight sm:tracking-wide text-white uppercase whitespace-nowrap">
                Friends
              </span>
            </button>
          </div>
        </div>

        {/* Subtle Calm Center Brand Anchor + Sliding Mode Boxes */}
        <div className="w-full my-auto py-6 flex flex-col items-center gap-6 sm:gap-8">
          <div className="text-center select-none">
            <h1 className="font-royal text-3xl sm:text-5xl font-black tracking-[0.12em] text-[#fdf2d4] drop-shadow-[0_4px_14px_rgba(0,0,0,0.45)]">
              BAGH BAKRI
            </h1>
            <p className="text-[11px] sm:text-xs font-semibold tracking-[0.18em] text-[#e8b85c]/85 uppercase mt-1.5">
              4 Tigers · 20 Goats
            </p>
          </div>

          <div className="w-[calc(100%+1.75rem)] -mx-3.5 sm:w-full sm:mx-0">
            <LobbyPanel
              user={user}
              peerId={peerId}
              timerDuration={timerDuration}
              onTimerDurationChange={onTimerDurationChange}
              onOpenAutoMatchmaking={onOpenAutoMatchmaking}
              onStartComputer={onStartComputer}
              onStartPassAndPlay={onStartPassAndPlay}
              onCreateRoom={onCreateRoom}
              onJoinRoom={onJoinRoom}
              onOpenRules={onOpenRules}
              onHostConfigChange={onHostConfigChange}
              onOpenStore={onOpenStore}
              onOpenFriends={onOpenFriends}
              onlineFriendsCount={onlineFriendsCount}
            />
          </div>
        </div>

        {/* Bottom 4 Circular Utility Icons */}
        <nav
          aria-label="Utility actions"
          className="w-full shrink-0 pt-2 pb-1 flex items-center justify-center"
        >
          <div className="grid grid-cols-4 gap-3 sm:gap-8 w-full max-w-md">
            <button
              type="button"
              onClick={onShareLobbyApp}
              className="group flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-b from-[#f8fafc] to-[#cbd5e1] text-[#334155] shadow-[0_6px_14px_rgba(0,0,0,0.38)] flex items-center justify-center group-hover:scale-105 group-active:scale-95 transition-transform">
                {lobbyShareCopied ? (
                  <Check className="w-5 h-5 text-emerald-600" />
                ) : (
                  <Share2 className="w-5 h-5" />
                )}
              </span>
              <span className="text-[11px] font-semibold text-white/90 whitespace-nowrap">
                {lobbyShareCopied ? 'Copied!' : 'Share'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.play('click');
                onOpenRules();
              }}
              className="group flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-b from-[#f8fafc] to-[#cbd5e1] text-[#c026d3] shadow-[0_6px_14px_rgba(0,0,0,0.38)] flex items-center justify-center group-hover:scale-105 group-active:scale-95 transition-transform">
                <HelpCircle className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold text-white/90 whitespace-nowrap">
                How to Play
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.play('click');
                onOpenTutorial();
              }}
              className="group flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-b from-[#f8fafc] to-[#cbd5e1] text-[#2563eb] shadow-[0_6px_14px_rgba(0,0,0,0.38)] flex items-center justify-center group-hover:scale-105 group-active:scale-95 transition-transform">
                <GraduationCap className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold text-white/90 whitespace-nowrap">
                Tutorial
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.play('click');
                onOpenSettings();
              }}
              className="group flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-b from-[#f8fafc] to-[#cbd5e1] text-[#0f766e] shadow-[0_6px_14px_rgba(0,0,0,0.38)] flex items-center justify-center group-hover:scale-105 group-active:scale-95 transition-transform">
                <Settings className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold text-white/90 whitespace-nowrap">
                Settings
              </span>
            </button>
          </div>
        </nav>
      </div>
    </>
  );
};
