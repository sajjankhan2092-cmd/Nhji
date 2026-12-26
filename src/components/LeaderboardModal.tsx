import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { UserProfileAvatar } from './UserProfileAvatar';
import {
  Trophy,
  Crown,
  Flame,
  Sparkles,
  X,
  Award,
  CheckCircle2,
  Lock,
  ChevronRight,
  Users,
} from 'lucide-react';
import { sound } from '../utils/audio';
import { fetchGlobalLeaderboard } from '../firebase/firebaseService';

interface LeaderboardModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  onClose: () => void;
}

interface RealPlayerRecord {
  playerId: string;
  displayName: string;
  avatarData?: string | null;
  equippedFrame?: string;
  wins: number;
  gamesPlayed: number;
  goatsCaptured: number;
  coins: number;
  level: number;
  eloRating: number;
  isEliteUnlocked?: boolean;
  updatedAt?: number;
}

export interface PlayerAchievement {
  id: string;
  title: string;
  icon: string;
  desc: string;
  unlocked: boolean;
  progressText: string;
  colorClass: string;
}

const KNOWN_BOT_NAMES = new Set([
  'computer',
  'computer (easy)',
  'computer (normal)',
  'computer (hard)',
  'computer (master)',
  'vikram singh',
  'rani kavita',
  'senapati vikram',
  'ai bot',
  'bot',
]);

function isFakeOrBotEntry(id: string, name: string): boolean {
  const cleanId = (id || '').trim().toLowerCase();
  const cleanName = (name || '').trim().toLowerCase();
  if (!cleanId || !cleanName) return true;
  if (
    cleanId.startsWith('bot_') ||
    cleanId.startsWith('ai_') ||
    cleanId.startsWith('fake_') ||
    cleanId.startsWith('demo_') ||
    cleanId.startsWith('npc_') ||
    cleanId.startsWith('seed_')
  ) {
    return true;
  }
  if (KNOWN_BOT_NAMES.has(cleanName) || cleanName.startsWith('computer (')) {
    return true;
  }
  return false;
}

function canonicalPlayerKey(id: string): string {
  return (id || '').replace(/^google:/, '').trim();
}

export function computePlayerAchievements(profile: UserProfile): PlayerAchievement[] {
  const wins = profile.wins || 0;
  const gamesPlayed = profile.gamesPlayed || 0;
  const goatsCaptured = profile.goatsCaptured || 0;
  const coins = profile.coins || 0;
  const level = Math.min(
    50,
    Math.max(1, profile.royalPassLevel || Math.floor((profile.royalPassXp || 0) / 100) + 1)
  );
  const isElite = !!profile.isElitePassUnlocked;
  const inventoryCount = profile.inventory?.length || 0;
  const avatarCount = profile.unlockedAvatars?.length || 1;

  return [
    {
      id: 'ach_elite',
      title: 'Royal Elite Pass',
      icon: '👑',
      desc: 'Unlocked the Royal Elite Pass in game',
      unlocked: isElite,
      progressText: isElite ? 'Unlocked' : 'Locked',
      colorClass: 'from-amber-400 via-yellow-400 to-amber-600 text-neutral-950 border-yellow-300',
    },
    {
      id: 'ach_lvl50',
      title: 'Level 50 Supreme',
      icon: '🌟',
      desc: 'Reached maximum Royal Pass Level 50',
      unlocked: level >= 50,
      progressText: `${level}/50 Level`,
      colorClass: 'from-purple-500 via-fuchsia-500 to-indigo-600 text-white border-purple-300',
    },
    {
      id: 'ach_wins10',
      title: 'Grand Victor',
      icon: '🏆',
      desc: 'Won 10 or more Bagh Bakri matches',
      unlocked: wins >= 10,
      progressText: `${wins}/10 Wins`,
      colorClass: 'from-emerald-400 via-teal-400 to-emerald-600 text-neutral-950 border-emerald-300',
    },
    {
      id: 'ach_hunter',
      title: 'Apex Hunter',
      icon: '🐯',
      desc: 'Captured 25+ Goats in Tiger matches',
      unlocked: goatsCaptured >= 25,
      progressText: `${goatsCaptured}/25 Captured`,
      colorClass: 'from-orange-500 via-amber-500 to-red-600 text-white border-orange-300',
    },
    {
      id: 'ach_tycoon',
      title: 'Coin Tycoon',
      icon: '🪙',
      desc: 'Accumulated 100,000+ Coins balance',
      unlocked: coins >= 100000,
      progressText: `${coins.toLocaleString()}/100,000`,
      colorClass: 'from-yellow-300 via-amber-300 to-yellow-500 text-neutral-950 border-amber-200',
    },
    {
      id: 'ach_collector',
      title: 'Skin Collector',
      icon: '🎨',
      desc: 'Owned 5 or more custom boards & skins',
      unlocked: inventoryCount >= 5,
      progressText: `${inventoryCount}/5 Skins`,
      colorClass: 'from-pink-500 via-rose-400 to-fuchsia-600 text-white border-pink-300',
    },
    {
      id: 'ach_veteran',
      title: 'Battle Legend',
      icon: '⚡',
      desc: 'Played 20 or more Bagh Bakri matches',
      unlocked: gamesPlayed >= 20,
      progressText: `${gamesPlayed}/20 Matches`,
      colorClass: 'from-blue-500 via-cyan-400 to-indigo-600 text-white border-blue-300',
    },
    {
      id: 'ach_avatars',
      title: 'Avatar Master',
      icon: '🎭',
      desc: 'Unlocked 3 or more exclusive avatars',
      unlocked: avatarCount >= 3,
      progressText: `${avatarCount}/3 Avatars`,
      colorClass: 'from-cyan-400 via-teal-400 to-cyan-600 text-neutral-950 border-cyan-200',
    },
  ];
}

interface LeaderboardEntry {
  rank: number;
  id: string;
  name: string;
  level: number;
  wins: number;
  gamesPlayed: number;
  winRate: number;
  coins: number;
  eloRating: number;
  goatsCaptured: number;
  inventoryCount: number;
  isEliteUnlocked: boolean;
  avatarData?: string | null;
  frameId?: string | null;
  badge?: string;
  isUser?: boolean;
  updatedAt?: number;
  achievements: PlayerAchievement[];
  profile: UserProfile;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isOpen,
  currentUser,
  onClose,
}) => {
  const [tab, setTab] = useState<'GLOBAL' | 'WEEKLY'>('GLOBAL');
  const [viewingPlayer, setViewingPlayer] = useState<LeaderboardEntry | null>(null);
  const [realPlayers, setRealPlayers] = useState<RealPlayerRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setIsLoading(true);

    const loadAllRealPlayers = async () => {
      const [serverList, firestoreList] = await Promise.all([
        fetch('/api/leaderboard')
          .then((r) => (r.ok ? r.json() : { players: [] }))
          .then((data) => (Array.isArray(data?.players) ? (data.players as RealPlayerRecord[]) : []))
          .catch(() => [] as RealPlayerRecord[]),
        fetchGlobalLeaderboard().catch(() => []),
      ]);

      if (!active) return;

      const mergedByKey = new Map<string, RealPlayerRecord>();

      // Primary source: live Express real-player store
      for (const sp of serverList) {
        if (!sp || !sp.playerId || !sp.displayName) continue;
        if (isFakeOrBotEntry(sp.playerId, sp.displayName)) continue;
        mergedByKey.set(canonicalPlayerKey(sp.playerId), sp);
      }

      // Secondary source: verified real players from Firestore (only real human records)
      for (const fp of firestoreList) {
        if (!fp || !fp.userId || !fp.displayName) continue;
        if (isFakeOrBotEntry(fp.userId, fp.displayName)) continue;
        const key = canonicalPlayerKey(fp.userId);
        if (!mergedByKey.has(key)) {
          mergedByKey.set(key, {
            playerId: fp.userId,
            displayName: fp.displayName,
            avatarData: fp.photoURL || null,
            wins: Math.max(0, fp.wins || 0),
            gamesPlayed: Math.max(0, fp.wins || 0),
            goatsCaptured: 0,
            coins: Math.max(0, fp.coins || 0),
            level: Math.max(1, fp.level || 1),
            eloRating: fp.eloRating || 1000,
          });
        }
      }

      setRealPlayers(Array.from(mergedByKey.values()));
      setIsLoading(false);
    };

    loadAllRealPlayers();

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const currentUserId = currentUser.accountId || 'current_user';
  const currentUserKey = canonicalPlayerKey(currentUserId);
  let isCurrentUserInList = false;

  const rawEntries: Omit<LeaderboardEntry, 'rank' | 'isUser'>[] = [];
  const addedCanonicalIds = new Set<string>();

  for (const rp of realPlayers) {
    if (isFakeOrBotEntry(rp.playerId, rp.displayName)) continue;

    const rpKey = canonicalPlayerKey(rp.playerId);
    if (addedCanonicalIds.has(rpKey)) continue;
    addedCanonicalIds.add(rpKey);

    const isMe = rpKey === currentUserKey;
    if (isMe) isCurrentUserInList = true;

    const profile: UserProfile = isMe
      ? currentUser
      : {
          name: rp.displayName,
          avatarData: rp.avatarData || null,
          equippedFrame: rp.equippedFrame,
          coins: rp.coins || 0,
          inventory: ['board_artisan_inlay', 'board_default'],
          equipped: { board: 'board_artisan_inlay', tiger: 'tiger_default', sheep: 'sheep_default' },
          royalPassLevel: rp.level || 1,
          royalPassXp: 0,
          isElitePassUnlocked: Boolean(rp.isEliteUnlocked),
          claimedFreeLevels: [],
          claimedEliteLevels: [],
          wins: rp.wins || 0,
          gamesPlayed: Math.max(rp.wins || 0, rp.gamesPlayed || 0),
          goatsCaptured: rp.goatsCaptured || 0,
          eloRating: rp.eloRating || 1000,
          accountId: rp.playerId,
        };

    const games = Math.max(profile.wins || 0, profile.gamesPlayed || 0);
    const wins = profile.wins || 0;
    const winRate = games > 0 ? Math.round((wins / games) * 100) : 0;
    const level = Math.min(
      50,
      Math.max(1, profile.royalPassLevel || Math.floor((profile.royalPassXp || 0) / 100) + 1)
    );

    rawEntries.push({
      id: isMe ? currentUserId : rp.playerId,
      name: profile.name || 'Player',
      level,
      wins,
      gamesPlayed: games,
      winRate,
      coins: profile.coins || 0,
      eloRating: profile.eloRating || 1000,
      goatsCaptured: profile.goatsCaptured || 0,
      inventoryCount: profile.inventory?.length || 2,
      isEliteUnlocked: !!profile.isElitePassUnlocked,
      avatarData: profile.avatarData,
      frameId: profile.equippedFrame,
      badge: level >= 30 ? 'Legend' : level >= 15 ? 'Pro' : 'Player',
      updatedAt: isMe ? Date.now() : rp.updatedAt,
      achievements: computePlayerAchievements(profile),
      profile,
    });
  }

  // Always include the current local player so they can see their exact live rank
  if (!isCurrentUserInList) {
    const games = Math.max(currentUser.wins || 0, currentUser.gamesPlayed || 0);
    const wins = currentUser.wins || 0;
    const winRate = games > 0 ? Math.round((wins / games) * 100) : 0;
    const level = Math.min(
      50,
      Math.max(1, currentUser.royalPassLevel || Math.floor((currentUser.royalPassXp || 0) / 100) + 1)
    );

    rawEntries.push({
      id: currentUserId,
      name: currentUser.name || 'Player',
      level,
      wins,
      gamesPlayed: games,
      winRate,
      coins: currentUser.coins || 0,
      eloRating: currentUser.eloRating || 1000,
      goatsCaptured: currentUser.goatsCaptured || 0,
      inventoryCount: currentUser.inventory?.length || 0,
      isEliteUnlocked: !!currentUser.isElitePassUnlocked,
      avatarData: currentUser.avatarData,
      frameId: currentUser.equippedFrame,
      badge: level >= 30 ? 'Legend' : level >= 15 ? 'Pro' : 'Player',
      updatedAt: Date.now(),
      achievements: computePlayerAchievements(currentUser),
      profile: currentUser,
    });
  }

  const weekCutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const filteredEntries =
    tab === 'WEEKLY'
      ? rawEntries.filter(
          (e) => canonicalPlayerKey(e.id) === currentUserKey || (e.updatedAt && e.updatedAt >= weekCutoff)
        )
      : rawEntries;

  // Sort real players by wins, then ELO, then level, then coins
  filteredEntries.sort(
    (a, b) =>
      b.wins - a.wins ||
      b.eloRating - a.eloRating ||
      b.level - a.level ||
      b.coins - a.coins
  );

  const rankedList: LeaderboardEntry[] = filteredEntries.map((item, idx) => ({
    ...item,
    rank: idx + 1,
    isUser: canonicalPlayerKey(item.id) === currentUserKey,
  }));

  const myRankEntry = rankedList.find((e) => e.isUser) || null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 backdrop-blur-md p-3 select-none overflow-y-auto">
      <div className="w-full max-w-lg bg-[#fbf7ef] border-2 border-[#d6c4a8] rounded-[32px] p-4 text-[#1c1712] shadow-2xl relative my-auto animate-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-[#e2d6c1] pb-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-[#120e09] font-black shadow-md">
              <Trophy className="w-6 h-6 fill-current" />
            </div>
            <div>
              <h2 className="text-base font-black text-[#7c4d0f] uppercase tracking-wide flex items-center gap-1.5">
                <span>Real Players Rank</span>
                <Sparkles className="w-4 h-4 text-amber-600" />
              </h2>
              <p className="text-[11px] text-[#6e5f4f] font-medium">
                Sirf asli khiladiyon ki live rank aur jeet ka record
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-[#efe6d6] hover:bg-[#e5d8c1] text-[#4c3f31] flex items-center justify-center transition border border-[#d6c7ae] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* All-Time vs Weekly Tabs */}
        <div className="flex gap-2 p-1 bg-[#efe6d6] rounded-2xl border border-[#dfd2bc] mb-3">
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              setTab('GLOBAL');
            }}
            className={`flex-1 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'GLOBAL'
                ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-[#120e09] shadow-sm'
                : 'text-[#6d5d4b] hover:text-[#1c1712]'
            }`}
          >
            <Crown className="w-3.5 h-3.5 fill-current" /> All-Time
          </button>

          <button
            type="button"
            onClick={() => {
              sound.play('click');
              setTab('WEEKLY');
            }}
            className={`flex-1 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'WEEKLY'
                ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-[#120e09] shadow-sm'
                : 'text-[#6d5d4b] hover:text-[#1c1712]'
            }`}
          >
            <Flame className="w-3.5 h-3.5 fill-current" /> This Week
          </button>
        </div>

        {/* Current Player Rank Banner */}
        {myRankEntry && (
          <div className="p-3 bg-amber-100/80 border-2 border-amber-500/70 rounded-2xl flex items-center justify-between mb-3 shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-[#120e09] flex items-center justify-center font-black font-mono tabular-nums text-sm shadow-sm shrink-0">
                #{myRankEntry.rank}
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-[#8a5512] uppercase tracking-wider block">
                  Aapki Rank ({rankedList.length} {rankedList.length === 1 ? 'Player' : 'Players'})
                </span>
                <span className="text-xs font-black text-[#1c1712] block truncate">
                  {myRankEntry.name}
                </span>
                <div className="flex items-center gap-1 text-[10px] text-[#7c4d0f] font-mono tabular-nums mt-0.5">
                  <Award className="w-3 h-3 text-amber-600 shrink-0" />
                  <span>
                    {myRankEntry.wins} Wins · {myRankEntry.gamesPlayed} Games
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.play('click');
                setViewingPlayer(myRankEntry);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#120e09] font-black text-[10px] uppercase tracking-wider flex items-center gap-1 shadow-sm transition shrink-0 cursor-pointer"
            >
              <span>Stats</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Leaderboard List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 my-1 min-h-[220px]">
          {isLoading && rankedList.length <= 1 ? (
            <div className="py-8 text-center text-xs text-[#78654e] font-medium">
              Asli khiladiyon ki rank load ho rahi hai…
            </div>
          ) : (
            rankedList.map((entry) => {
              let rankColor = 'bg-[#efe6d6] text-[#4a3e31] border-[#d6c7ae]';
              let rankBadge = `#${entry.rank}`;

              if (entry.rank === 1) {
                rankColor =
                  'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-[#120e09] border-amber-300 shadow-sm';
                rankBadge = '🥇 #1';
              } else if (entry.rank === 2) {
                rankColor =
                  'bg-gradient-to-r from-slate-200 via-slate-100 to-slate-300 text-[#1c1712] border-slate-300';
                rankBadge = '🥈 #2';
              } else if (entry.rank === 3) {
                rankColor =
                  'bg-gradient-to-r from-amber-700 via-amber-600 to-amber-800 text-amber-50 border-amber-600';
                rankBadge = '🥉 #3';
              }

              const unlockedAchCount = entry.achievements.filter((a) => a.unlocked).length;

              return (
                <div
                  key={entry.id}
                  className={`p-3 rounded-2xl border-2 flex flex-col gap-2 transition-all ${
                    entry.isUser
                      ? 'bg-amber-50 border-amber-500 shadow-sm'
                      : 'bg-[#f3eadb] border-[#e2d6c1] hover:border-amber-500/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Rank Badge */}
                      <div
                        className={`px-2 py-1 rounded-xl font-black font-mono tabular-nums text-xs border shadow-sm shrink-0 ${rankColor}`}
                      >
                        {rankBadge}
                      </div>

                      {/* Avatar */}
                      <UserProfileAvatar
                        user={
                          entry.profile || {
                            name: entry.name,
                            avatarData: entry.avatarData,
                            equippedFrame: entry.frameId || undefined,
                            coins: entry.coins,
                            inventory: [],
                            equipped: {
                              board: 'board_default',
                              tiger: 'tiger_default',
                              sheep: 'sheep_default',
                            },
                            isElitePassUnlocked: entry.isEliteUnlocked,
                          }
                        }
                        sizeClassName="w-9 h-9"
                      />

                      {/* Player Info */}
                      <div className="min-w-0 flex flex-col">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-xs font-black truncate max-w-[140px] ${
                              entry.isUser ? 'text-[#92540d]' : 'text-[#1c1712]'
                            }`}
                          >
                            {entry.name}
                          </span>

                          {entry.isUser && (
                            <span className="text-[9px] text-[#92540d] font-bold">· You</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] font-mono tabular-nums text-[#6e5f4f]">
                          <span>{entry.gamesPlayed} Games</span>
                          <span>·</span>
                          <span>{entry.winRate}% Win</span>
                        </div>
                      </div>
                    </div>

                    {/* Wins & Coins */}
                    <div className="text-right shrink-0">
                      <div className="text-xs font-black font-mono tabular-nums text-[#92540d] flex items-center justify-end gap-1">
                        <span>{entry.wins}</span>
                        <span className="text-[10px] text-[#6e5f4f] font-sans font-normal">Wins</span>
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-emerald-700 font-bold">
                        {entry.coins.toLocaleString()} coins
                      </div>
                    </div>
                  </div>

                  {/* Achievements Preview Chips & View Button */}
                  <div className="flex items-center justify-between pt-1.5 border-t border-[#e2d6c1] gap-2">
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 max-w-[70%]">
                      {entry.achievements.map((ach) => (
                        <div
                          key={ach.id}
                          title={`${ach.title}: ${ach.desc}`}
                          className={`px-1.5 py-0.5 rounded-lg text-[9px] font-bold border flex items-center gap-1 whitespace-nowrap ${
                            ach.unlocked
                              ? `bg-gradient-to-r ${ach.colorClass} shadow-sm`
                              : 'bg-[#fbf7ef] text-[#9a8a74] border-[#dfd2bc] opacity-70'
                          }`}
                        >
                          <span>{ach.icon}</span>
                          <span className="hidden sm:inline text-[8px]">
                            {ach.title.split(' ')[0]}
                          </span>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        sound.play('click');
                        setViewingPlayer(entry);
                      }}
                      className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-[#8a5512] border border-amber-600/30 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition shrink-0 cursor-pointer tabular-nums"
                    >
                      <Award className="w-3 h-3 text-amber-600" />
                      <span>{unlockedAchCount}/8 View</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}

          {!isLoading && rankedList.length <= 1 && (
            <div className="p-3 rounded-2xl bg-[#f3eadb]/70 border border-[#e2d6c1] text-center text-[11px] text-[#6e5f4f] flex items-center justify-center gap-2">
              <Users className="w-4 h-4 text-[#8a5512] shrink-0" />
              <span>
                Yahan koi fake/bot player nahi dikhaya jata. Jaise hi aur real players khelenge, unke naam aur rank yahan dikhenge.
              </span>
            </div>
          )}
        </div>

        {/* Footer Note */}
        <div className="mt-2 pt-2 border-t border-[#e2d6c1] text-center text-[10px] text-[#7b6b57]">
          Matches jeetein aur apna naam real players rank list mein upar le jayein
        </div>
      </div>

      {/* DETAILED PLAYER ACHIEVEMENTS MODAL */}
      {viewingPlayer && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 backdrop-blur-md p-3 select-none">
          <div className="w-full max-w-md bg-[#fbf7ef] border-2 border-amber-500 rounded-[32px] p-5 text-[#1c1712] shadow-2xl relative my-auto animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#e2d6c1] pb-3 mb-3">
              <div className="flex items-center gap-2.5">
                <UserProfileAvatar
                  user={
                    viewingPlayer.profile || {
                      name: viewingPlayer.name,
                      avatarData: viewingPlayer.avatarData,
                      equippedFrame: viewingPlayer.frameId || undefined,
                      coins: viewingPlayer.coins,
                      inventory: [],
                      equipped: {
                        board: 'board_default',
                        tiger: 'tiger_default',
                        sheep: 'sheep_default',
                      },
                      isElitePassUnlocked: viewingPlayer.isEliteUnlocked,
                    }
                  }
                  sizeClassName="w-10 h-10"
                />
                <div>
                  <h3 className="text-sm font-black text-[#7c4d0f] uppercase tracking-wide flex items-center gap-1">
                    <span>{viewingPlayer.name}</span>
                  </h3>
                  <p className="text-[10px] text-[#6e5f4f] font-mono tabular-nums">
                    Rank #{viewingPlayer.rank} · {viewingPlayer.wins} Wins
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.play('click');
                  setViewingPlayer(null);
                }}
                className="w-8 h-8 rounded-full bg-[#efe6d6] hover:bg-[#e5d8c1] text-[#4c3f31] flex items-center justify-center transition border border-[#d6c7ae] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Achievements Completion Meter */}
            <div className="p-3 bg-[#f3eadb] border border-amber-500/40 rounded-2xl mb-3">
              <div className="flex items-center justify-between text-xs font-black mb-1.5">
                <span className="text-[#7c4d0f] uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600" />
                  <span>Player Achievements</span>
                </span>
                <span className="text-[#8a5512] font-mono tabular-nums">
                  {viewingPlayer.achievements.filter((a) => a.unlocked).length} /{' '}
                  {viewingPlayer.achievements.length}
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#e6dac5] rounded-full overflow-hidden border border-[#d6c7ae]">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-400 transition-all duration-500"
                  style={{
                    width: `${
                      (viewingPlayer.achievements.filter((a) => a.unlocked).length /
                        viewingPlayer.achievements.length) *
                      100
                    }%`,
                  }}
                />
              </div>
            </div>

            {/* Player Quick Stats Grid */}
            <div className="grid grid-cols-3 gap-2 mb-3">
              <div className="p-2 bg-[#f3eadb] border border-[#dfd1ba] rounded-xl text-center">
                <div className="text-[9px] text-[#6e5f4f] font-mono">Total Wins</div>
                <div className="text-xs font-black text-[#92540d] font-mono tabular-nums">
                  {viewingPlayer.wins}
                </div>
              </div>
              <div className="p-2 bg-[#f3eadb] border border-[#dfd1ba] rounded-xl text-center">
                <div className="text-[9px] text-[#6e5f4f] font-mono">Win Rate</div>
                <div className="text-xs font-black text-emerald-700 font-mono tabular-nums">
                  {viewingPlayer.winRate}%
                </div>
              </div>
              <div className="p-2 bg-[#f3eadb] border border-[#dfd1ba] rounded-xl text-center">
                <div className="text-[9px] text-[#6e5f4f] font-mono">Goats Captured</div>
                <div className="text-xs font-black text-orange-700 font-mono tabular-nums">
                  {viewingPlayer.goatsCaptured}
                </div>
              </div>
            </div>

            {/* Achievements List */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[180px]">
              {viewingPlayer.achievements.map((ach) => (
                <div
                  key={ach.id}
                  className={`p-2.5 rounded-2xl border flex items-center justify-between transition-all ${
                    ach.unlocked
                      ? 'bg-amber-50 border-amber-500/60 shadow-sm'
                      : 'bg-[#f3eadb]/70 border-[#e2d6c1] opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg border shrink-0 ${
                        ach.unlocked
                          ? `bg-gradient-to-br ${ach.colorClass} shadow-sm`
                          : 'bg-[#e6dac5] border-[#d6c7ae] text-[#7b6b57]'
                      }`}
                    >
                      {ach.icon}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span
                          className={`text-xs font-black ${
                            ach.unlocked ? 'text-[#1c1712]' : 'text-[#5c4f41]'
                          }`}
                        >
                          {ach.title}
                        </span>
                        {ach.unlocked && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                      </div>
                      <p className="text-[10px] text-[#6e5f4f] leading-tight truncate">
                        {ach.desc}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    {ach.unlocked ? (
                      <span className="text-[10px] font-bold text-emerald-700">Unlocked</span>
                    ) : (
                      <span className="text-[9px] font-mono tabular-nums text-[#7b6b57] flex items-center gap-1 justify-end">
                        <Lock className="w-3 h-3 text-[#8c7a64]" />
                        {ach.progressText}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Footer */}
            <button
              type="button"
              onClick={() => {
                sound.play('click');
                setViewingPlayer(null);
              }}
              className="mt-3 w-full py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 text-[#120e09] font-black text-xs uppercase tracking-wider shadow-md hover:brightness-105 transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
