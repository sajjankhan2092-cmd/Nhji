import React, { useState, useRef, useEffect, useCallback } from 'react';
import { UserProfile, AIDifficulty, BoardVariant, Role } from '../types';
import {
  Check,
  Copy,
  Swords,
  Share2,
  Link2,
  ChevronRight,
  ChevronLeft,
  Users,
} from 'lucide-react';
import { sound } from '../utils/audio';

import artVsComputer from '../assets/images/mode_vs_computer_1797786521125.jpg';
import artPlayOnline from '../assets/images/mode_play_online_1797786522859.jpg';
import artMultiplayer from '../assets/images/mode_multiplayer_1797786521459.jpg';
import artPassAndPlay from '../assets/images/mode_pass_and_play_1797786521854.jpg';

interface LobbyPanelProps {
  user: UserProfile;
  peerId: string | null;
  timerDuration?: number;
  onTimerDurationChange?: (duration: number) => void;
  onOpenAutoMatchmaking: () => void;
  onStartComputer: (side: Role, difficulty: AIDifficulty, variant?: BoardVariant) => void;
  onStartPassAndPlay: (p1Role: Role, p2Name: string, stake: number) => void;
  onCreateRoom: (side: Role, bet: number) => void;
  onJoinRoom: (roomId: string) => void;
  onJoinAsSpectator?: (roomId: string) => void;
  onOpenRules: () => void;
  onHostConfigChange?: (side: Role, bet: number) => void;
  onOpenStore?: () => void;
  onOpenFriends?: () => void;
  onlineFriendsCount?: number;
}

interface ModeCardItem {
  id: 'computer' | 'online' | 'multiplayer' | 'passplay';
  label: string;
  image: string;
  alt: string;
}

const MODE_CARDS: readonly ModeCardItem[] = [
  {
    id: 'computer',
    label: 'Vs COMPUTER',
    image: artVsComputer,
    alt: 'Friendly robot opponent for solo match',
  },
  {
    id: 'online',
    label: 'PLAY ONLINE',
    image: artPlayOnline,
    alt: 'Two players connecting across the globe',
  },
  {
    id: 'multiplayer',
    label: 'MULTIPLAYER',
    image: artMultiplayer,
    alt: 'Two hands playing on a glowing 5x5 game board',
  },
  {
    id: 'passplay',
    label: '2 PLAYERS',
    image: artPassAndPlay,
    alt: 'Tiger and goat pieces facing each other',
  },
] as const;

const STORAGE_KEY_DIFFICULTY = 'bagh_bakri_ai_difficulty';
const STORAGE_KEY_SIDE = 'bagh_bakri_preferred_side';

const getSavedDifficulty = (): AIDifficulty => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = localStorage.getItem(STORAGE_KEY_DIFFICULTY);
      if (saved && ['EASY', 'NORMAL', 'HARD', 'MASTER'].includes(saved)) {
        return saved as AIDifficulty;
      }
    }
  } catch {
    // Ignore storage error
  }
  return 'NORMAL';
};

const getSavedSide = (): Role => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = localStorage.getItem(STORAGE_KEY_SIDE);
      if (saved === 'TIGER' || saved === 'GOAT') {
        return saved;
      }
    }
  } catch {
    // Ignore storage error
  }
  return 'GOAT';
};

export const LobbyPanel: React.FC<LobbyPanelProps> = ({
  peerId,
  onOpenAutoMatchmaking,
  onStartComputer,
  onStartPassAndPlay,
  onCreateRoom,
  onJoinRoom,
  onHostConfigChange,
  onOpenFriends,
  onlineFriendsCount = 0,
}) => {
  const [view, setView] = useState<'MAIN' | 'COMPUTER' | 'FRIEND'>('MAIN');
  const [friendTab, setFriendTab] = useState<'CREATE' | 'JOIN'>('CREATE');
  const [side, setSideState] = useState<Role>(() => getSavedSide());
  const [difficulty, setDifficultyState] = useState<AIDifficulty>(() => getSavedDifficulty());
  const [joinRoomId, setJoinRoomId] = useState<string>('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);

  // Horizontal mode carousel refs & scroll state
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef({ active: false, startX: 0, startScrollLeft: 0, moved: false });
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [activeDot, setActiveDot] = useState(0);

  const updateScrollState = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(maxScroll - el.scrollLeft > 8);
    if (maxScroll > 0) {
      const ratio = el.scrollLeft / maxScroll;
      const step = Math.round(ratio * (MODE_CARDS.length - 1));
      setActiveDot(Math.max(0, Math.min(MODE_CARDS.length - 1, step)));
    } else {
      setActiveDot(0);
    }
  }, []);

  useEffect(() => {
    if (view !== 'MAIN') return;
    updateScrollState();
    const el = carouselRef.current;
    if (!el) return;

    const handleResize = () => updateScrollState();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [view, updateScrollState]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = carouselRef.current;
    if (!el) return;
    sound.play('click');
    const step = Math.max(170, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const scrollToCard = (index: number) => {
    const el = carouselRef.current;
    if (!el) return;
    sound.play('click');
    const card = el.querySelector<HTMLElement>(`[data-mode-index="${index}"]`);
    if (card) {
      el.scrollTo({
        left: Math.max(0, card.offsetLeft - el.offsetLeft - 16),
        behavior: 'smooth',
      });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return; // let native smooth touch swipe handle mobile
    const el = carouselRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st.active) return;
    const el = carouselRef.current;
    if (!el) return;
    const dx = e.clientX - st.startX;
    if (Math.abs(dx) > 6) {
      st.moved = true;
    }
    el.scrollLeft = st.startScrollLeft - dx;
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = carouselRef.current;
    if (!el) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) {
      el.scrollLeft += e.deltaY;
    }
  };

  const handleModeClick = (modeId: ModeCardItem['id']) => {
    if (dragStateRef.current.moved) {
      dragStateRef.current.moved = false;
      return;
    }
    sound.play('click');
    switch (modeId) {
      case 'computer':
        setView('COMPUTER');
        break;
      case 'online':
        onOpenAutoMatchmaking();
        break;
      case 'multiplayer':
        setJoinError(null);
        setFriendTab('CREATE');
        onCreateRoom(side, 0);
        setView('FRIEND');
        break;
      case 'passplay':
        onStartPassAndPlay('GOAT', 'Player 2', 0);
        break;
    }
  };

  const handleSideChange = (newSide: Role) => {
    setSideState(newSide);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(STORAGE_KEY_SIDE, newSide);
      }
    } catch {
      // Ignore storage error
    }
  };

  const handleDifficultyChange = (newDiff: AIDifficulty) => {
    setDifficultyState(newDiff);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(STORAGE_KEY_DIFFICULTY, newDiff);
      }
    } catch {
      // Ignore storage error
    }
  };

  React.useEffect(() => {
    if (view === 'FRIEND' && friendTab === 'CREATE' && onHostConfigChange) {
      onHostConfigChange(side, 0);
    }
  }, [side, view, friendTab, onHostConfigChange]);

  const getInviteUrl = () => {
    if (!peerId || typeof window === 'undefined') return '';
    return `${window.location.origin}/?room=${encodeURIComponent(peerId)}`;
  };

  const handleCopyPeerId = () => {
    if (peerId) {
      navigator.clipboard?.writeText(peerId).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyInviteLink = () => {
    const url = getInviteUrl();
    if (!url) return;
    navigator.clipboard?.writeText(url).catch(() => {});
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleShareChallenge = async () => {
    sound.play('click');
    const url = getInviteUrl();
    if (!url) return;
    const shareText = `Bagh Bakri khelte hain! Mera room join karo: ${url}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Bagh Bakri Match Invite',
          text: shareText,
          url,
        });
        return;
      } catch {
        // User cancelled or share unavailable
      }
    }
    handleCopyInviteLink();
  };

  return (
    <div className="w-full text-white select-none relative">
      {view === 'MAIN' && (
        <section aria-label="Game Modes" className="w-full flex flex-col items-center gap-4">
          {/* Horizontal Side-by-Side Sliding Mode Boxes */}
          <div className="relative w-full">
            {/* Desktop Left Slide Button (outside card area, unclipped) */}
            {canScrollLeft && (
              <button
                type="button"
                aria-label="Slide game modes left"
                onClick={() => scrollByStep(-1)}
                className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#161222]/95 hover:bg-[#f5a123] text-amber-300 hover:text-[#171108] border border-[#e08b1b]/60 shadow-[0_8px_20px_rgba(0,0,0,0.45)] items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            {/* Inner Viewport with Subtle Scroll Edge Fades */}
            <div className="relative w-full overflow-hidden">
              {canScrollLeft && (
                <div
                  aria-hidden="true"
                  className="hidden sm:block pointer-events-none absolute left-0 top-0 bottom-0 w-7 z-10 bg-gradient-to-r from-[#1d182d] to-transparent"
                />
              )}
              {canScrollRight && (
                <div
                  aria-hidden="true"
                  className="hidden sm:block pointer-events-none absolute right-0 top-0 bottom-0 w-9 z-10 bg-gradient-to-l from-[#1d182d] to-transparent"
                />
              )}

              {/* Swipeable & Draggable Carousel Track */}
              <div
                ref={carouselRef}
                onScroll={updateScrollState}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onWheel={handleWheel}
                data-testid="mode-carousel"
                className={`flex items-stretch gap-3.5 sm:gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth px-4 sm:px-2 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                  canScrollLeft || canScrollRight
                    ? 'cursor-grab active:cursor-grabbing'
                    : 'sm:justify-center'
                }`}
              >
                {MODE_CARDS.map((mode, idx) => (
                  <button
                    key={mode.id}
                    type="button"
                    data-mode-index={idx}
                    data-mode-id={mode.id}
                    onClick={() => handleModeClick(mode.id)}
                    className="group shrink-0 snap-start w-[150px] sm:w-[178px] rounded-2xl border-2 border-[#e8941e] hover:border-[#ffd266] bg-[#1e1828] overflow-hidden shadow-[0_12px_26px_rgba(0,0,0,0.48),0_4px_0_#9b5106] hover:-translate-y-1 active:translate-y-[2px] transition-[transform,border-color,box-shadow] duration-150 flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd266]"
                  >
                    {/* Illustration Frame */}
                    <div className="relative w-full aspect-[1/0.92] bg-[#1e1828] overflow-hidden flex items-center justify-center">
                      <img
                        src={mode.image}
                        alt={mode.alt}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    </div>

                    {/* Bold Amber Label Banner */}
                    <div className="w-full py-2.5 sm:py-3 px-2 bg-gradient-to-b from-[#f9a825] to-[#e07b08] border-t border-[#ffd266]/45 text-center shrink-0">
                      <span className="block text-[13px] sm:text-sm font-extrabold tracking-wide text-white drop-shadow-[0_1px_1px_rgba(120,53,15,0.65)] whitespace-nowrap">
                        {mode.label}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Desktop Right Slide Button (outside card area, unclipped) */}
            {canScrollRight && (
              <button
                type="button"
                aria-label="Slide game modes right"
                onClick={() => scrollByStep(1)}
                className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#161222]/95 hover:bg-[#f5a123] text-amber-300 hover:text-[#171108] border border-[#e08b1b]/60 shadow-[0_8px_20px_rgba(0,0,0,0.45)] items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Interactive Slide Dots (only visible when horizontally scrollable) */}
          {(canScrollLeft || canScrollRight) && (
            <div className="flex items-center justify-center gap-2" aria-label="Slide position">
              {MODE_CARDS.map((mode, idx) => (
                <button
                  key={mode.id}
                  type="button"
                  aria-label={`Show ${mode.label}`}
                  onClick={() => scrollToCard(idx)}
                  className={`h-1.5 rounded-full transition-[width,background-color] duration-200 cursor-pointer ${
                    activeDot === idx
                      ? 'w-6 bg-[#f5a123]'
                      : 'w-1.5 bg-white/25 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* VS COMPUTER SETUP */}
      {view === 'COMPUTER' && (
        <div className="max-w-md mx-auto p-5 rounded-3xl bg-[#1c1729]/95 border border-[#e8941e]/45 shadow-[0_20px_50px_rgba(0,0,0,0.55)] space-y-5">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                sound.play('click');
                setView('MAIN');
              }}
              className="flex items-center gap-1 text-xs font-semibold text-stone-300 hover:text-white transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <h2 className="font-royal text-base font-bold text-[#ffd266]">Vs Computer</h2>
            <span className="w-10" />
          </div>

          {/* Step 1: Choose Side */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-stone-200">1. Choose your side</p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.play('click');
                  handleSideChange('TIGER');
                }}
                className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                  side === 'TIGER'
                    ? 'bg-amber-500/20 border-[#f5a123] shadow-sm'
                    : 'bg-[#14101e] border-white/10 hover:border-amber-400/50'
                }`}
              >
                <div className="text-xl mb-1">🐯</div>
                <div className="text-sm font-extrabold text-white">Tiger</div>
                <div className="text-[11px] text-stone-300">Capture 6 goats to win</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.play('click');
                  handleSideChange('GOAT');
                }}
                className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                  side === 'GOAT'
                    ? 'bg-emerald-500/20 border-emerald-400 shadow-sm'
                    : 'bg-[#14101e] border-white/10 hover:border-emerald-400/50'
                }`}
              >
                <div className="text-xl mb-1">🐐</div>
                <div className="text-sm font-extrabold text-white">Goat</div>
                <div className="text-[11px] text-stone-300">Trap all 4 tigers to win</div>
              </button>
            </div>
          </div>

          {/* Step 2: Difficulty */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-stone-200">2. Choose difficulty</p>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#14101e] rounded-2xl border border-white/10">
              {([
                { id: 'EASY', label: 'Easy' },
                { id: 'NORMAL', label: 'Medium' },
                { id: 'HARD', label: 'Hard' },
              ] as const).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    sound.play('click');
                    handleDifficultyChange(item.id);
                  }}
                  className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    difficulty === item.id || (item.id === 'HARD' && difficulty === 'MASTER')
                      ? 'bg-[#f5a123] text-[#171108] shadow-sm'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onStartComputer(side, difficulty, 'CLASSIC');
            }}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-[#f9a825] to-[#e07b08] hover:from-[#fbbf24] hover:to-[#f59e0b] text-white font-extrabold text-sm shadow-[0_6px_18px_rgba(224,123,8,0.35),0_3px_0_#9b5106] active:translate-y-[1px] transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Swords className="w-4 h-4" />
            <span>Start Match</span>
          </button>
        </div>
      )}

      {/* MULTIPLAYER FRIEND ROOM (CREATE OR JOIN) */}
      {view === 'FRIEND' && (
        <div className="max-w-md mx-auto p-5 rounded-3xl bg-[#1c1729]/95 border border-[#e8941e]/45 shadow-[0_20px_50px_rgba(0,0,0,0.55)] space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                sound.play('click');
                setView('MAIN');
              }}
              className="flex items-center gap-1 text-xs font-semibold text-stone-300 hover:text-white transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <h2 className="font-royal text-base font-bold text-[#ffd266]">Multiplayer Room</h2>
            <span className="w-10" />
          </div>

          {/* Create / Join Switch */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#14101e] rounded-2xl border border-white/10">
            <button
              type="button"
              onClick={() => {
                sound.play('click');
                setFriendTab('CREATE');
                onCreateRoom(side, 0);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                friendTab === 'CREATE'
                  ? 'bg-[#f5a123] text-[#171108] shadow-sm'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              Create Room
            </button>
            <button
              type="button"
              onClick={() => {
                sound.play('click');
                setFriendTab('JOIN');
              }}
              className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                friendTab === 'JOIN'
                  ? 'bg-[#f5a123] text-[#171108] shadow-sm'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              Join with Code
            </button>
          </div>

          {friendTab === 'CREATE' ? (
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#14101e] rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    sound.play('click');
                    handleSideChange('TIGER');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    side === 'TIGER' ? 'bg-amber-500 text-[#120e09]' : 'text-stone-300 hover:text-white'
                  }`}
                >
                  🐯 Play as Tiger
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.play('click');
                    handleSideChange('GOAT');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    side === 'GOAT' ? 'bg-emerald-600 text-white' : 'text-stone-300 hover:text-white'
                  }`}
                >
                  🐐 Play as Goat
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#14101e] border border-white/10 text-center space-y-2">
                <p className="text-[11px] text-stone-300">Share this Room Code with your friend</p>
                <div className="flex items-center justify-between gap-2 bg-[#1e1828] border border-[#e8941e]/35 rounded-xl px-3 py-2">
                  <span className="font-mono text-xs font-bold text-[#ffd266] truncate">
                    {peerId || 'Creating room...'}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPeerId}
                    disabled={!peerId}
                    className="px-2.5 py-1.5 rounded-lg bg-[#2e2640] hover:bg-[#3d3254] text-white text-xs font-semibold flex items-center gap-1 shrink-0 transition cursor-pointer disabled:opacity-40"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleShareChallenge}
                  disabled={!peerId}
                  className="py-3 px-3 rounded-2xl bg-gradient-to-b from-[#f9a825] to-[#e07b08] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-40"
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span>Share Link</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  disabled={!peerId}
                  className="py-3 px-3 rounded-2xl bg-[#2e2640] hover:bg-[#3d3254] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-40"
                >
                  {linkCopied ? <Check className="w-4 h-4 text-emerald-400 shrink-0" /> : <Link2 className="w-4 h-4 text-[#ffd266] shrink-0" />}
                  <span>{linkCopied ? 'Link Copied' : 'Copy Link'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="room-code-input" className="text-xs font-semibold text-stone-200 block">
                  Enter your friend's Room Code
                </label>
                <input
                  id="room-code-input"
                  type="text"
                  value={joinRoomId}
                  onChange={(e) => {
                    setJoinRoomId(e.target.value);
                    if (joinError) setJoinError(null);
                  }}
                  placeholder="Paste Room Code here..."
                  className="w-full px-3.5 py-3 rounded-xl bg-[#14101e] border border-white/15 focus:border-[#f5a123] focus:outline-none text-sm font-mono text-white placeholder:text-stone-500"
                />
                {joinError && <p className="text-xs text-rose-400">{joinError}</p>}
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.play('click');
                  const trimmed = joinRoomId.trim();
                  if (!trimmed) {
                    setJoinError('Please enter a Room Code.');
                    return;
                  }
                  if (peerId && trimmed === peerId) {
                    setJoinError('You cannot join your own room.');
                    return;
                  }
                  setJoinError(null);
                  onJoinRoom(trimmed);
                }}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-[#f9a825] to-[#e07b08] hover:from-[#fbbf24] hover:to-[#f59e0b] text-white font-extrabold text-sm transition cursor-pointer"
              >
                Join Match
              </button>
            </div>
          )}

          {onOpenFriends && (
            <button
              type="button"
              onClick={() => {
                sound.play('click');
                onOpenFriends();
              }}
              className="w-full py-2 text-center text-xs font-semibold text-stone-300 hover:text-[#ffd266] transition flex items-center justify-center gap-1.5 border-t border-white/10 pt-3 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-[#f5a123]" />
              <span>
                Open Friends List{onlineFriendsCount > 0 ? ` (${onlineFriendsCount} online)` : ''}
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
