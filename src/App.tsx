import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { getSkinById } from "./data/cosmeticsData";
import Peer, { DataConnection } from 'peerjs';
import {
  UserProfile,
  OpponentProfile,
  Role,
  AIDifficulty,
  BoardState,
  BoardNodePos,
  MoveHistory,
  Mission,
  LastMoveInfo,
  GamePhase,
  Winner,
  Move,
  BoardVariant,
  FriendEntry,
} from './types';
import {
  ADJACENCY_LIST,
  createInitialBoard,
  getValidMoves,
  calculateAIMove,
  calculateNodePositions,
  getBoardSignature,
  STORE_ITEMS,
  evaluateMoveQuality,
  MoveQualityFeedback,
  getJumpedMiddleNode,
  TOTAL_GOATS,
  WIN_CAPTURED_GOATS,
  canPlaceGoat,
  canSelectPiece,
  placeGoat,
  makeMove,
  checkWinConditions as checkBoardWinConditions,
  clearAITranspositionTable,
  isGoatMoveRestrictedByRepetition,
  getGoatMoveRepetitionCount,
  MAX_GOAT_MOVE_REPETITIONS,
} from './utils/gameLogic';
import {
  validateAndApplyRemoteMove,
  sanitizeChatMessage,
  RateLimiter,
  createMessageId,
  MoveNetworkMessage,
} from './utils/multiplayerProtocol';
import {
  safeAddCoins,
  safeAddInventoryItem,
  safeBuyStoreItem,
  safeEquipItem,
  safeClaimMissionReward,
} from './utils/economyManager';
import { sound } from './utils/audio';
import { shouldSkipLoadingScreen } from './utils/loadingSequence';
import { playerMemory } from './utils/playerMemoryEngine';

import { SplashScreen } from './components/SplashScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { ActiveMatchScreen } from './components/ActiveMatchScreen';
import { AppModals } from './components/AppModals';
import { useTheme } from './hooks/useTheme';
import { useCloudAuth } from './hooks/useCloudAuth';
import { useRelayPolling } from './hooks/useRelayPolling';
import { MatchCountdownOverlay } from './components/MatchCountdownOverlay';
import { ChatMessage } from './components/InGameChatModal';
import { GameAnalysisData } from './components/GameAnalysisModal';
import { LetsTalkVoiceHandle, LetsTalkVoiceState } from './components/LetsTalkVoiceChat';
import { TournamentState } from './components/TournamentModal';
import { useLanguage } from './utils/i18n';
import {
  CampaignBoss,
  calculateEloDelta,
  createVariantBoard,
  getTodayDateKey,
} from './utils/eloAndProgression';
import { generateFriendCode } from './firebase/firebaseService';
import { loadInitialMissions, loadInitialUserProfile } from './utils/profileStorage';

export default function App() {
  const [screen, setScreen] = useState<'SPLASH' | 'LOBBY' | 'COUNTDOWN' | 'GAME'>(() => {
    if (typeof window !== 'undefined' && shouldSkipLoadingScreen(window.location.search)) {
      return 'LOBBY';
    }
    return 'SPLASH';
  });
  const screenRef = useRef<typeof screen>(screen);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  // Profile & User State with Robust Schema Migration & Sanitization
  const [user, setUser] = useState<UserProfile>(loadInitialUserProfile);

  const [missions, setMissions] = useState<Mission[]>(loadInitialMissions);

  // PeerJS Connection Refs & State
  const [peerId, setPeerId] = useState<string | null>(() => {
    return 'bb-peer-' + Math.floor(100000 + Math.random() * 900000);
  });
  
  // Ensure light theme is always active
  useTheme();

  // Lobby & Challenges State
  const [onlinePlayers, setOnlinePlayers] = useState<any[]>([]);
  const [incomingChallenges, setIncomingChallenges] = useState<any[]>([]);
  const [outgoingChallenges, setOutgoingChallenges] = useState<any[]>([]);

  // Social Friends State
  const [isFriendsOpen, setIsFriendsOpen] = useState<boolean>(false);
  const [lobbyShareCopied, setLobbyShareCopied] = useState<boolean>(false);

  const handleShareLobbyApp = useCallback(async () => {
    sound.play('click');
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    const shareText = `Bagh Bakri (Tigers & Goats) khelte hain! ${url}`;
    if (typeof navigator !== 'undefined' && navigator.share && url) {
      try {
        await navigator.share({
          title: 'Bagh Bakri - Tigers & Goats',
          text: shareText,
          url,
        });
        return;
      } catch {
        // user cancelled or share unavailable
      }
    }
    if (url && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
      setLobbyShareCopied(true);
      setTimeout(() => setLobbyShareCopied(false), 1800);
    }
  }, []);
  const [friends, setFriends] = useState<FriendEntry[]>(() => {
    try {
      const saved = localStorage.getItem('bb_local_friends');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('bb_local_friends', JSON.stringify(friends));
    } catch {
      // ignore storage quota
    }
  }, [friends]);

  const myFriendCode = useMemo(() => {
    return (
      user.friendCode ||
      generateFriendCode(user.accountId || peerId || user.name || 'player')
    );
  }, [user.friendCode, user.accountId, peerId, user.name]);

  const onlineFriendsCount = useMemo(() => {
    return friends.filter((friend) =>
      onlinePlayers.some(
        (p) =>
          (friend.friendUid && (p.accountUid === friend.friendUid || p.peerId === friend.friendUid)) ||
          (friend.friendCode &&
            p.friendCode &&
            String(p.friendCode).toUpperCase() === friend.friendCode.toUpperCase())
      )
    ).length;
  }, [friends, onlinePlayers]);

  const handleAddFriend = useCallback(async (entry: FriendEntry) => {
    setFriends((prev) => {
      const exists = prev.some(
        (f) =>
          f.friendUid === entry.friendUid ||
          (entry.friendCode &&
            f.friendCode &&
            f.friendCode.toUpperCase() === entry.friendCode.toUpperCase())
      );
      if (exists) return prev;
      return [entry, ...prev];
    });
  }, []);

  const handleRemoveFriend = useCallback(async (friendUid: string) => {
    setFriends((prev) => prev.filter((f) => f.friendUid !== friendUid));
  }, []);

  const {
    peerRef,
    connRef,
    onDataRef,
    relayChannelIdRef,
    lastRelayMsgIdRef,
    processedMsgIdsRef,
    processedPayloadIdsRef,
    sendNetworkData,
  } = useRelayPolling(peerId);

  // Match Configuration State
  const [myRole, setMyRole] = useState<Role>('GOAT');
  const [opponent, setOpponent] = useState<OpponentProfile>({
    name: 'Computer',
    avatarData: null,
    coins: '∞',
    isBot: true,
  });
  const [isVsComputer, setIsVsComputer] = useState<boolean>(true);
  const [isPassAndPlay, setIsPassAndPlay] = useState<boolean>(false);
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = localStorage.getItem('bagh_bakri_ai_difficulty');
        if (saved && ['EASY', 'NORMAL', 'HARD', 'MASTER'].includes(saved)) {
          return saved as AIDifficulty;
        }
      }
    } catch {
      // Ignore storage error
    }
    return 'HARD';
  });
  const [bet, setBet] = useState<number>(0);
  const [lastMatchEloDelta, setLastMatchEloDelta] = useState<number>(0);
  const [lastMatchXpGain, setLastMatchXpGain] = useState<number>(0);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [isBrowserOffline, setIsBrowserOffline] = useState<boolean>(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showStatusToast = useCallback((message: string) => {
    setStatusToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setStatusToast(null);
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    const onOnline = () => setIsBrowserOffline(false);
    const onOffline = () => setIsBrowserOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Refs to always access current role and bet in connection closures
  const myRoleRef = useRef<Role>('GOAT');
  const betRef = useRef<number>(0);

  useEffect(() => {
    myRoleRef.current = myRole;
  }, [myRole]);

  useEffect(() => {
    betRef.current = bet;
  }, [bet]);

  // Board Game Engine State
  const [boardState, setBoardState] = useState<BoardState>(() => createInitialBoard(false));
  const [historyStack, setHistoryStack] = useState<MoveHistory[]>([]);
  const [turn, setTurn] = useState<Role>('GOAT');
  const [phase, setPhase] = useState<GamePhase>('MOVEMENT');
  const [goatsPlaced, setGoatsPlaced] = useState<number>(20);
  const [selectedNode, setSelectedNode] = useState<number | null>(null);
  const [capturedGoats, setCapturedGoats] = useState<number>(0);
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [winnerRole, setWinnerRole] = useState<Role | null>(null);
  const [compCount, setCompCount] = useState<number>(0);
  const [lastMove, setLastMove] = useState<LastMoveInfo | null>(null);
  const [customWinReason, setCustomWinReason] = useState<string | undefined>(undefined);

  // Network Sequence & Synchronization Refs
  const moveSequenceRef = useRef<number>(0);
  const lastProcessedSeqRef = useRef<number>(0);
  const currentMatchIdRef = useRef<string | null>(null);
  const matchCompletedIdsRef = useRef<Set<string>>(new Set());
  const chatRateLimiterRef = useRef<RateLimiter>(new RateLimiter(300));
  const emoteRateLimiterRef = useRef<RateLimiter>(new RateLimiter(250));
  const [rematchState, setRematchState] = useState<'IDLE' | 'REQUESTED_BY_ME' | 'REQUESTED_BY_OPPONENT' | 'DECLINED'>('IDLE');

  // Synchronization refs for network and fast-paced moves to prevent stale closures and state-batching race conditions
  const boardStateRef = useRef<BoardState>(boardState);
  const turnRef = useRef<Role>(turn);
  const phaseRef = useRef<GamePhase>(phase);
  const goatsPlacedRef = useRef<number>(goatsPlaced);
  const capturedGoatsRef = useRef<number>(capturedGoats);
  const gameOverRef = useRef<boolean>(gameOver);
  const goatMovesHistoryRef = useRef<{ from: number; to: number }[]>([]);
  const tigerMovesHistoryRef = useRef<{ from: number; to: number }[]>([]);
  const boardStateHistoryRef = useRef<string[]>([getBoardSignature(boardState)]);

  // React state for reactive UI updates of repetition rules
  const [goatMovesHistory, setGoatMovesHistory] = useState<Move[]>([]);
  const [repetitionWarning, setRepetitionWarning] = useState<string | null>(null);

  useEffect(() => {
    if (repetitionWarning) {
      const timer = setTimeout(() => {
        setRepetitionWarning(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [repetitionWarning]);

  useEffect(() => {
    boardStateRef.current = boardState;
  }, [boardState]);

  useEffect(() => {
    turnRef.current = turn;
  }, [turn]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    goatsPlacedRef.current = goatsPlaced;
  }, [goatsPlaced]);

  useEffect(() => {
    capturedGoatsRef.current = capturedGoats;
  }, [capturedGoats]);

  useEffect(() => {
    gameOverRef.current = gameOver;
  }, [gameOver]);

  // Timer State
  const [timerDuration, setTimerDuration] = useState<number>(() => {
    const saved = localStorage.getItem('bb_timer_duration');
    return saved !== null ? parseInt(saved, 10) : 30;
  });
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const handleTimerDurationChange = (val: number) => {
    setTimerDuration(val);
    localStorage.setItem('bb_timer_duration', val.toString());
  };

  // Floating Reactions, Chat & Modals
  const [floatingEmoji, setFloatingEmoji] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [unreadChatCount, setUnreadChatCount] = useState<number>(0);
  const [latestChatBubble, setLatestChatBubble] = useState<{ sender: 'ME' | 'OPPONENT'; text: string; id: number } | null>(null);
  const chatBubbleTimerRef = useRef<NodeJS.Timeout | null>(null);

  const showBubble = useCallback((sender: 'ME' | 'OPPONENT', text: string) => {
    setLatestChatBubble({ sender, text, id: Date.now() });
    if (chatBubbleTimerRef.current) clearTimeout(chatBubbleTimerRef.current);
    chatBubbleTimerRef.current = setTimeout(() => {
      setLatestChatBubble(null);
    }, 2800);
  }, []);

  const handleOpenChat = () => {
    setIsChatOpen(true);
    setUnreadChatCount(0);
  };

  const [isMatchmakingOpen, setIsMatchmakingOpen] = useState<boolean>(false);
  const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
  const { t } = useLanguage();
  const [isPrivacyOpen, setIsPrivacyOpen] = useState<boolean>(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState<boolean>(false);
  const [isPuzzlesOpen, setIsPuzzlesOpen] = useState<boolean>(false);
  const [isCampaignOpen, setIsCampaignOpen] = useState<boolean>(false);
  const [isTournamentOpen, setIsTournamentOpen] = useState<boolean>(false);
  const [isStreakModalOpen, setIsStreakModalOpen] = useState<boolean>(false);
  const [streakModalTab, setStreakModalTab] = useState<'STREAK' | 'LEAGUE' | 'RIVALS'>('STREAK');
  const [activeVariant, setActiveVariant] = useState<BoardVariant>('CLASSIC');
  const activeVariantRef = useRef<BoardVariant>('CLASSIC');
  const [activeCampaignBoss, setActiveCampaignBoss] = useState<CampaignBoss | null>(null);
  const activeCampaignBossRef = useRef<CampaignBoss | null>(null);
  const [tournamentState, setTournamentState] = useState<TournamentState>({
    active: false,
    round: 'IDLE',
    semiOpponent: 'Vikram Singh',
    finalOpponent: 'Rani Kavita',
    entryFee: 200,
    prizePool: 1000,
  });
  const tournamentStateRef = useRef<TournamentState>(tournamentState);
  useEffect(() => {
    tournamentStateRef.current = tournamentState;
  }, [tournamentState]);
  const userRef = useRef<UserProfile>(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Dynamic Tension BGM tempo boost during intense endgames
  useEffect(() => {
    sound.setTensionLevel(screen === 'GAME' && capturedGoats >= 3 ? 'HIGH' : 'CALM');
  }, [screen, capturedGoats]);

  // Android / Mobile Back Button protection while in active match
  useEffect(() => {
    if (screen !== 'GAME') return;
    window.history.pushState({ inGame: true }, '');
    const handlePopState = () => {
      if (screenRef.current === 'GAME' && !gameOverRef.current) {
        window.history.pushState({ inGame: true }, '');
        setIsExitConfirmOpen(true);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [screen]);
  const [isStoreOpen, setIsStoreOpen] = useState<boolean>(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState<boolean>(false);
  const closeEditProfile = useCallback(() => setIsEditProfileOpen(false), []);
  const {
    firebaseUser,
    isLoginModalOpen,
    setIsLoginModalOpen,
    authBusy,
    authError,
    setAuthError,
    cloudSyncStatus,
    handleGoogleSignIn,
    handleSignOut,
    retryCloudSyncNow,
  } = useCloudAuth({
    user,
    userRef,
    setUser,
    showStatusToast,
    onCloseEditProfile: closeEditProfile,
  });

  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isAnalysisOpen, setIsAnalysisOpen] = useState<boolean>(false);
  const [isShareCardOpen, setIsShareCardOpen] = useState<boolean>(false);
  const [isLetsTalkOpen, setIsLetsTalkOpen] = useState<boolean>(false);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState<boolean>(false);
  const [remotePeerId, setRemotePeerId] = useState<string | null>(null);
  const voiceControlRef = useRef<LetsTalkVoiceHandle>(null);
  const [voiceState, setVoiceState] = useState<LetsTalkVoiceState>({
    isMicOn: false,
    isSpeakerOn: true,
    isSpeaking: false,
    isRemoteSpeaking: false,
    isConnected: false,
  });
  const [gameAnalysisData, setGameAnalysisData] = useState<GameAnalysisData | null>(null);
  const moveQualityStatsRef = useRef<{ brilliant: number; good: number; inaccurate: number; blunder: number }>({
    brilliant: 0,
    good: 0,
    inaccurate: 0,
    blunder: 0,
  });
  const [isSoundMuted, setIsSoundMuted] = useState<boolean>(() => sound.isMuted);

  const handleToggleSound = () => {
    const nextMuted = !isSoundMuted;
    sound.setSoundMuted(nextMuted);
    setIsSoundMuted(nextMuted);
  };

  // Coin & Inventory Helpers for Rewards (Spin & Crates & Pass)
  const handleAddCoins = (amount: number) => {
    setUser((u) => safeAddCoins(u, amount));
  };

  const handleAddInventoryItem = (itemId: string) => {
    setUser((u) => safeAddInventoryItem(u, itemId));
  };

  const handleUpdatePass = (updates: Partial<UserProfile>) => {
    setUser((u) => ({
      ...u,
      ...updates,
    }));
  };

  useEffect(() => {
    localStorage.setItem('bb_daily_missions', JSON.stringify(missions));
  }, [missions]);

  // Update Mission Progress Helper
  const updateMissionProgress = useCallback((id: string, amount: number) => {
    setMissions((prev) =>
      prev.map((m) => {
        if (m.id === id && !m.claimed) {
          return { ...m, progress: Math.min(m.target, m.progress + amount) };
        }
        return m;
      })
    );
  }, []);

  // Splash Screen Finish - Open Lobby automatically once per launch
  const handleSplashComplete = () => {
    try {
      localStorage.removeItem('bb_loading_shown_v1');
    } catch {
      // Ignore storage errors
    }
    setScreen('LOBBY');
  };

  // Turn Timer Loop
  const startTurnTimer = useCallback(() => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

    if (timerDuration === 0) {
      setTimeLeft(0);
      return;
    }

    setTimeLeft(timerDuration);

    timerIntervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
          sound.play('timer');
          // Switch turn automatically on timeout
          setTurn((currentTurn) => {
            const nextTurn: Role = currentTurn === 'TIGER' ? 'GOAT' : 'TIGER';
            return nextTurn;
          });
          return timerDuration;
        }
        if (prev <= 6) {
          sound.play('timer');
        }
        return prev - 1;
      });
    }, 1000);
  }, [timerDuration]);

  useEffect(() => {
    if (screen === 'GAME' && !gameOver) {
      startTurnTimer();
    } else {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [screen, gameOver, turn, startTurnTimer]);

  // Win Condition Check
  const checkWinConditions = useCallback((
    currentBoard: BoardState,
    currentCaptured: number,
    nodePositions?: BoardNodePos[],
    phase?: GamePhase,
    currentTurn?: Role,
    goatMovesHistory?: Move[]
  ): Role | null => {
    const nodePos = nodePositions || calculateNodePositions(320);
    const win = checkBoardWinConditions(currentBoard, currentCaptured, nodePos, phase, currentTurn, goatMovesHistory);
    if (win === 'TIGER' || win === 'GOAT') return win;
    return null;
  }, []);

  // Handle Game Over Logic (Stats, Royal Pass, Economy, Missions)
  const handleGameOver = useCallback(
    (winner: Role, customReason?: string) => {
      gameOverRef.current = true;
      setGameOver(true);
      setWinnerRole(winner);
      if (customReason) {
        setCustomWinReason(customReason);
      }

      // Generate Grandmaster Match Analysis
      const stats = moveQualityStatsRef.current;
      const totalHumanMoves = stats.brilliant + stats.good + stats.inaccurate + stats.blunder;
      const acc =
        totalHumanMoves > 0
          ? Math.round(
              ((stats.brilliant * 1.0 + stats.good * 0.9 + stats.inaccurate * 0.4) / totalHumanMoves) * 100
            )
          : 85;

      let grade: 'S+' | 'S' | 'A' | 'B' | 'C' = 'B';
      if (acc >= 95) grade = 'S+';
      else if (acc >= 88) grade = 'S';
      else if (acc >= 75) grade = 'A';
      else if (acc >= 60) grade = 'B';
      else grade = 'C';

      setGameAnalysisData({
        role: myRole,
        totalMoves: totalHumanMoves,
        brilliantMoves: stats.brilliant,
        goodMoves: stats.good,
        inaccuracies: stats.inaccurate,
        blunders: stats.blunder,
        accuracyPercent: acc,
        grade: grade,
        winner: winner,
        capturedCount: capturedGoatsRef.current,
      });

      const isWin = winner === myRole;
      const boss = activeCampaignBossRef.current;
      const tState = tournamentStateRef.current;

      const xpGain = isPassAndPlay ? 0 : isWin ? 50 : 20;
      const computedOppElo = boss
        ? 900 + boss.stage * 110
        : aiDifficulty === 'MASTER'
        ? 1550
        : aiDifficulty === 'HARD'
        ? 1300
        : aiDifficulty === 'NORMAL'
        ? 1100
        : 950;
      const computedEloDelta = isPassAndPlay
        ? 0
        : calculateEloDelta(userRef.current.eloRating || 1000, computedOppElo, isWin);
      setLastMatchEloDelta(computedEloDelta);
      setLastMatchXpGain(xpGain);

      setUser((u) => {
        const currentElo = u.eloRating || 1000;
        const eloDelta = isPassAndPlay ? 0 : calculateEloDelta(currentElo, computedOppElo, isWin);
        const nextElo = Math.min(5000, Math.max(100, currentElo + eloDelta));
        const nextXp = (u.royalPassXp || 0) + xpGain;
        const nextLevel = Math.min(100, Math.max(u.royalPassLevel || 1, Math.floor(nextXp / 100) + 1));

        const oppKey = (opponent.name || 'Opponent').slice(0, 40);
        const prevRival = u.rivals?.[oppKey] || { wins: 0, losses: 0, lastPlayed: 0 };
        const updatedRivals = {
          ...(u.rivals || {}),
          [oppKey]: {
            wins: prevRival.wins + (isWin ? 1 : 0),
            losses: prevRival.losses + (isWin ? 0 : 1),
            lastPlayed: Date.now(),
          },
        };

        let bonusCoins = 0;
        let nextCampaignLevel = u.campaignLevel || 0;
        let nextTournamentsWon = u.tournamentsWon || 0;

        if (boss && isWin) {
          bonusCoins += boss.rewardCoins;
          nextCampaignLevel = Math.max(nextCampaignLevel, boss.stage);
        }
        if (tState.active && tState.round === 'FINAL' && isWin) {
          bonusCoins += tState.prizePool;
          nextTournamentsWon += 1;
        }

        return {
          ...u,
          coins: u.coins + bonusCoins,
          royalPassXp: nextXp,
          royalPassLevel: nextLevel,
          gamesPlayed: (u.gamesPlayed || 0) + 1,
          wins: isWin ? (u.wins || 0) + 1 : u.wins || 0,
          eloRating: nextElo,
          campaignLevel: nextCampaignLevel,
          tournamentsWon: nextTournamentsWon,
          rivals: updatedRivals,
        };
      });

      // Advance Swarna Knockout Tournament bracket if active
      if (tState.active) {
        if (isWin && tState.round === 'SEMIFINAL') {
          setTournamentState((prev) => ({ ...prev, round: 'FINAL' }));
        } else if (isWin && tState.round === 'FINAL') {
          setTournamentState((prev) => ({ ...prev, active: false, round: 'CHAMPION' }));
        } else if (!isWin) {
          setTournamentState((prev) => ({ ...prev, active: false, round: 'ELIMINATED' }));
        }
      }

      if (isWin) {
        updateMissionProgress('m2', 1);
      }

      // Finalize learning profile and push match intelligence to Global Cloud Brain
      playerMemory.finalizeGame(myRole, winner);
    },
    [myRole, bet, isVsComputer, isPassAndPlay, aiDifficulty, opponent.name, updateMissionProgress]
  );

  // Execute Goat Placement (Placement Phase)
  const executePlaceGoat = useCallback(
    (
      nodeId: number,
      sendNetwork = true,
      backupBoard?: BoardState,
      backupGoatsPlaced?: number,
      backupPhase?: GamePhase,
      backupTurn?: Role
    ) => {
      // If we received an authoritative backup from the opponent
      if (backupBoard) {
        boardStateRef.current = backupBoard;
        setBoardState(backupBoard);

        const newGoatsPlaced = backupGoatsPlaced !== undefined ? backupGoatsPlaced : goatsPlacedRef.current + 1;
        goatsPlacedRef.current = newGoatsPlaced;
        setGoatsPlaced(newGoatsPlaced);

        const newPhase = backupPhase || (newGoatsPlaced >= TOTAL_GOATS ? 'MOVEMENT' : 'PLACEMENT');
        phaseRef.current = newPhase;
        setPhase(newPhase);

        if (backupTurn !== undefined) {
          turnRef.current = backupTurn;
          setTurn(backupTurn);
        } else {
          turnRef.current = 'TIGER';
          setTurn('TIGER');
        }

        setSelectedNode(null);
        sound.play('move', 'G');

        setLastMove({
          from: nodeId,
          to: nodeId,
          piece: 'G',
          capturedNode: null,
          timestamp: Date.now(),
        });

        const winner = checkWinConditions(backupBoard, capturedGoatsRef.current);
        if (winner) {
          handleGameOver(winner);
        }
        return;
      }

      // Local goat placement
      const currentBoard = boardStateRef.current;
      if (!canPlaceGoat(nodeId, currentBoard)) return;

      // Track player placement in adaptive learning memory
      if (!isVsComputer || turn === myRole) {
        playerMemory.recordPlayerAction({ from: -1, to: nodeId, isPlacement: true }, turn, currentBoard);
      }

      const placementResult = placeGoat(nodeId, currentBoard, goatsPlacedRef.current);
      const newBoard = placementResult.nextBoard;
      const newGoatsPlaced = placementResult.newGoatsPlaced;
      const nextPhase: GamePhase = placementResult.nextPhase;
      const nextTurn: Role = 'TIGER';

      boardStateRef.current = newBoard;
      goatsPlacedRef.current = newGoatsPlaced;
      phaseRef.current = nextPhase;
      turnRef.current = nextTurn;

      setBoardState(newBoard);
      setGoatsPlaced(newGoatsPlaced);
      setPhase(nextPhase);
      setTurn(nextTurn);
      setSelectedNode(null);

      setHistoryStack((prev) => [
        ...prev,
        {
          board: JSON.parse(JSON.stringify(currentBoard)),
          captured: capturedGoatsRef.current,
          turn: 'GOAT',
          compCount: compCount,
          phase: 'PLACEMENT',
          goatsPlaced: goatsPlacedRef.current - 1,
        },
      ]);

      sound.play('move', 'G');

      setLastMove({
        from: nodeId,
        to: nodeId,
        piece: 'G',
        capturedNode: null,
        timestamp: Date.now(),
      });

      const winner = checkWinConditions(newBoard, capturedGoatsRef.current);
      if (winner) {
        handleGameOver(winner);
      }

      if (sendNetwork && !isVsComputer && !isPassAndPlay) {
        moveSequenceRef.current += 1;
        const signature = getBoardSignature(newBoard);
        sendNetworkData({
          type: 'MOVE',
          seq: moveSequenceRef.current,
          isPlacement: true,
          from: nodeId,
          to: nodeId,
          role: 'GOAT',
          expectedSignature: signature,
          goatsPlaced: newGoatsPlaced,
          boardState: newBoard,
          phase: nextPhase,
          turn: nextTurn,
        });
      }
    },
    [compCount, checkWinConditions, handleGameOver, isVsComputer, isPassAndPlay, sendNetworkData]
  );

  // Execute Move Helper
  const executeMove = useCallback(
    (
      from: number,
      to: number,
      sendNetwork = true,
      backupBoard?: BoardState,
      backupCapturedGoats?: number,
      backupTurn?: Role,
      backupPhase?: GamePhase
    ) => {
      // If we received an authoritative backup from the opponent, adoption guarantees 100% synchronization
      if (backupBoard) {
        const previousCaptured = capturedGoatsRef.current;
        boardStateRef.current = backupBoard;
        setBoardState(backupBoard);

        if (backupCapturedGoats !== undefined) {
          capturedGoatsRef.current = backupCapturedGoats;
          setCapturedGoats(backupCapturedGoats);
        }

        if (backupTurn !== undefined) {
          turnRef.current = backupTurn;
          setTurn(backupTurn);
        }

        if (backupPhase !== undefined) {
          phaseRef.current = backupPhase;
          setPhase(backupPhase);
        }

        setSelectedNode(null);

        // Play correct move/capture sound
        if (backupCapturedGoats !== undefined && backupCapturedGoats > previousCaptured) {
          sound.play('capture');
        } else {
          sound.play('move');
        }

        setLastMove({
          from,
          to,
          piece: (backupBoard[to]?.[backupBoard[to]!.length - 1] as 'T' | 'G') || 'G',
          capturedNode: null,
          timestamp: Date.now(),
        });

        const winner = checkWinConditions(backupBoard, backupCapturedGoats ?? 0);
        if (winner) {
          handleGameOver(winner);
        }
        return;
      }

      // Normal local move logic
      const currentBoard = boardStateRef.current;
      const stack = currentBoard[from];
      if (!stack || stack.length === 0) return;

      const piece = stack[stack.length - 1];
      const currentPhase = phaseRef.current;
      const currentGoatsPlaced = goatsPlacedRef.current;

      // Track player move in adaptive learning engine
      if (!isVsComputer || turn === myRole) {
        playerMemory.recordPlayerAction({ from, to }, turn, currentBoard);
      }

      // Track Move Quality for end-game analysis
      if (turn === myRole) {
        const nodePos = calculateNodePositions(400);
        const quality = evaluateMoveQuality(currentBoard, { from, to }, myRole, nodePos);

        if (quality.quality === 'EXCELLENT') {
          moveQualityStatsRef.current.brilliant++;
        } else if (quality.quality === 'GOOD') {
          moveQualityStatsRef.current.good++;
        } else if (quality.quality === 'INACCURATE') {
          moveQualityStatsRef.current.inaccurate++;
        } else if (quality.quality === 'BLUNDER') {
          moveQualityStatsRef.current.blunder++;
        }
      }

      // Rule: Tiger can repeat moves unlimited times. Sheep cannot repeat more than 3 times.
      if (piece === 'G') {
        if (isGoatMoveRestrictedByRepetition(from, to, goatMovesHistoryRef.current)) {
          setRepetitionWarning('⚠️ भेड़ 3 समान चाल चल चुकी है! अब चाल बदलना अनिवार्य है। (Sheep has completed 3 same moves! You must change your move.)');
          setSelectedNode(null);
          return;
        }
      }

      if (piece === 'G') {
        goatMovesHistoryRef.current.push({ from, to });
        setGoatMovesHistory([...goatMovesHistoryRef.current]);
      } else if (piece === 'T') {
        tigerMovesHistoryRef.current.push({ from, to });
      }

      const nodePos = calculateNodePositions(320);
      const moveResult = makeMove(from, to, currentBoard, nodePos);
      const newBoard = moveResult.nextBoard;
      const isCapture = moveResult.isCapture;
      const newCaptured = capturedGoatsRef.current + (isCapture ? 1 : 0);
      const capturedNodeId = moveResult.capturedNode;

      if (isCapture) {
        goatMovesHistoryRef.current = [];
        setGoatMovesHistory([]);
      }

      if (isCapture && capturedNodeId !== null && isVsComputer && myRole === 'GOAT') {
        playerMemory.recordPlayerGoatCaptured(capturedNodeId);
      }

      const moveTurn: Role = piece === 'T' ? 'TIGER' : 'GOAT';
      const nextTurn: Role = piece === 'T' ? 'GOAT' : 'TIGER';
      const winner = checkWinConditions(newBoard, newCaptured, nodePos, phaseRef.current, nextTurn, goatMovesHistoryRef.current);

      const sig = getBoardSignature(newBoard);
      if (isCapture) {
        boardStateHistoryRef.current = [sig];
      } else {
        boardStateHistoryRef.current.push(sig);
      }

      let effectiveWinner = winner;
      let winReason: string | undefined = undefined;

      // Immediately update refs to avoid stale closures in consecutive synchronous ticks
      boardStateRef.current = newBoard;
      capturedGoatsRef.current = newCaptured;
      turnRef.current = nextTurn;

      setBoardState(newBoard);

      setHistoryStack((prev) => [
        ...prev,
        {
          board: JSON.parse(JSON.stringify(currentBoard)),
          captured: capturedGoatsRef.current,
          turn: moveTurn,
          compCount: compCount,
          phase: currentPhase,
          goatsPlaced: currentGoatsPlaced,
        },
      ]);

      if (isCapture) {
        setCapturedGoats(newCaptured);
        sound.play('capture');
        updateMissionProgress('m3', 1);
        setUser((u) => ({ ...u, goatsCaptured: (u.goatsCaptured || 0) + 1 }));
      } else {
        sound.play('move', piece);
      }

      setLastMove({
        from,
        to,
        piece: piece as 'T' | 'G',
        capturedNode: capturedNodeId,
        timestamp: Date.now(),
      });

      setTurn(nextTurn);
      setSelectedNode(null);

      if (effectiveWinner) {
        handleGameOver(effectiveWinner, winReason);
      }

      // Send over network if P2P
      if (sendNetwork && !isVsComputer && !isPassAndPlay) {
        moveSequenceRef.current += 1;
        const signature = getBoardSignature(newBoard);
        sendNetworkData({
          type: 'MOVE',
          seq: moveSequenceRef.current,
          isPlacement: false,
          from,
          to,
          role: moveTurn,
          expectedSignature: signature,
          boardState: newBoard,
          capturedGoats: newCaptured,
          turn: nextTurn,
          phase: currentPhase,
        });
      }
    },
    [compCount, myRole, updateMissionProgress, isVsComputer, isPassAndPlay, checkWinConditions, handleGameOver, sendNetworkData, turn]
  );

  // AI Turn Execution
  useEffect(() => {
    if (screen === 'GAME' && isVsComputer && turn !== myRole && !gameOver) {
      const aiTimer = setTimeout(() => {
        requestAnimationFrame(() => {
          if (screenRef.current !== 'GAME' || gameOverRef.current || turnRef.current === myRoleRef.current) return;
          const nodePos = calculateNodePositions(320);
          const history = turnRef.current === 'TIGER' ? tigerMovesHistoryRef.current : goatMovesHistoryRef.current;
          const aiMove = calculateAIMove(
            boardStateRef.current,
            turnRef.current,
            aiDifficulty,
            nodePos,
            history,
            phaseRef.current,
            goatsPlacedRef.current
          );
          if (aiMove && !gameOverRef.current) {
            setCompCount((c) => c + 1);
            if (aiMove.isPlacement) {
              executePlaceGoat(aiMove.to, false);
            } else {
              executeMove(aiMove.from, aiMove.to, false);
            }
          }
        });
      }, 250);
      return () => clearTimeout(aiTimer);
    }
  }, [screen, isVsComputer, turn, myRole, gameOver, boardState, aiDifficulty, phase, goatsPlaced, executeMove, executePlaceGoat]);

  // Handle Node Click by Player
  const handleNodeClick = (id: number) => {
    if (gameOver) return;
    if (isVsComputer && turn !== myRole) return;
    if (!isVsComputer && !isPassAndPlay && turn !== myRole) return;

    const currentPhase = phaseRef.current;
    const currentTurn = turnRef.current;
    const currentBoard = boardStateRef.current;
    const stack = currentBoard[id];

    // 1. PLACEMENT PHASE FOR GOATS
    if (currentPhase === 'PLACEMENT' && currentTurn === 'GOAT') {
      if (canPlaceGoat(id, currentBoard)) {
        executePlaceGoat(id, true);
      }
      return;
    }

    // 2. MOVEMENT PHASE (or Tiger's turn during PLACEMENT)
    if (selectedNode === null) {
      if (canSelectPiece(id, currentBoard, currentPhase, currentTurn)) {
        sound.play('click');
        setSelectedNode(id);
      }
    } else {
      if (selectedNode === id) {
        setSelectedNode(null);
      } else {
        const nodePos = calculateNodePositions(320);
        const validMoves = getValidMoves(selectedNode, currentBoard, nodePos, currentPhase, currentTurn, goatMovesHistoryRef.current);
        if (validMoves.includes(id)) {
          executeMove(selectedNode, id, true);
        } else if (canSelectPiece(id, currentBoard, currentPhase, currentTurn)) {
          sound.play('click');
          setSelectedNode(id);
        } else if (currentTurn === 'GOAT' && isGoatMoveRestrictedByRepetition(selectedNode, id, goatMovesHistoryRef.current)) {
          sound.play('click');
          setRepetitionWarning('⚠️ भेड़ 3 समान चाल चल चुकी है! अब चाल बदलना अनिवार्य है। (Sheep has completed 3 same moves! You must change your move.)');
        }
      }
    }
  };

  // Keeps the network incoming message handler updated with fresh React closures
  useEffect(() => {
    onDataRef.current = (data: any) => {
      if (!data) return;
      if (data.senderPeerId || data.peerId) {
        setRemotePeerId(data.senderPeerId || data.peerId);
      }
      if (data.id) {
        if (processedPayloadIdsRef.current.has(data.id)) {
          return;
        }
        processedPayloadIdsRef.current.add(data.id);
      }

      if (data.type === 'INIT') {
        setMyRole(data.role);
        setOpponent(data.profile);
        setBet(data.bet);
        if (data.timerDuration !== undefined) {
          setTimerDuration(data.timerDuration);
        }
        if (screen === 'LOBBY') {
          sendNetworkData({ type: 'JOIN_PROFILE', profile: user });
        }
        setRematchState('IDLE');
        setScreen('COUNTDOWN');
      } else if (data.type === 'JOIN_PROFILE') {
        setOpponent(data.profile);
        if (screen === 'LOBBY') {
          const joinerRole: Role = myRoleRef.current === 'TIGER' ? 'GOAT' : 'TIGER';
          sendNetworkData({
            type: 'INIT',
            role: joinerRole,
            profile: user,
            bet: betRef.current,
            timerDuration,
          });
        }
        setRematchState('IDLE');
        setScreen('COUNTDOWN');
      } else if (data.type === 'MOVE') {
        // Sequence Number Check for Out-of-Order or Replayed Move Protection
        if (data.seq !== undefined) {
          if (data.seq <= lastProcessedSeqRef.current) {
            console.warn(`Ignoring stale move with sequence ${data.seq} (already at ${lastProcessedSeqRef.current})`);
            return;
          }
          lastProcessedSeqRef.current = data.seq;
        }

        // Validate and apply using strict game logic
        const moveValidation = validateAndApplyRemoteMove(
          data as MoveNetworkMessage,
          boardStateRef.current,
          turnRef.current,
          phaseRef.current,
          goatsPlacedRef.current,
          capturedGoatsRef.current
        );

        if (moveValidation.valid && moveValidation.resultingBoard) {
          const newBoard = moveValidation.resultingBoard;
          const nextTurn = moveValidation.resultingTurn!;
          const nextPhase = moveValidation.resultingPhase!;
          const nextGoatsPlaced = moveValidation.resultingGoatsPlaced!;
          const nextCaptured = moveValidation.resultingCaptured!;
          const isCapture = nextCaptured > capturedGoatsRef.current;

          boardStateRef.current = newBoard;
          turnRef.current = nextTurn;
          phaseRef.current = nextPhase;
          goatsPlacedRef.current = nextGoatsPlaced;
          capturedGoatsRef.current = nextCaptured;

          setBoardState(newBoard);
          setTurn(nextTurn);
          setPhase(nextPhase);
          setGoatsPlaced(nextGoatsPlaced);
          setCapturedGoats(nextCaptured);
          setSelectedNode(null);

          if (isCapture) {
            sound.play('capture');
          } else {
            sound.play('move');
          }

          setLastMove({
            from: data.from,
            to: data.to,
            piece: (data.role === 'TIGER' ? 'T' : 'G'),
            capturedNode: null,
            timestamp: Date.now(),
          });

          if (moveValidation.winner) {
            handleGameOver(moveValidation.winner);
          }

          // Desync verification
          if (data.expectedSignature && moveValidation.resultingSignature !== data.expectedSignature) {
            console.warn('Board signature mismatch with remote peer. Requesting authoritative synchronization.');
            sendNetworkData({
              type: 'SYNC_REQUEST',
              lastSeq: lastProcessedSeqRef.current,
              reason: 'signature_mismatch',
            });
          }
        } else {
          console.warn('Remote move failed validation:', moveValidation.reason);
          // If validation fails (due to race condition/network reordering), adopt provided backup if present
          if (data.boardState) {
            executeMove(data.from, data.to, false, data.boardState, data.capturedGoats, data.turn, data.phase);
          } else {
            sendNetworkData({
              type: 'SYNC_REQUEST',
              lastSeq: lastProcessedSeqRef.current,
              reason: 'validation_failed',
            });
          }
        }
      } else if (data.type === 'PLACE_GOAT') {
        executePlaceGoat(data.nodeId, false, data.boardState, data.goatsPlaced, data.phase, data.turn);
      } else if (data.type === 'SYNC_REQUEST') {
        // Authoritative state response
        sendNetworkData({
          type: 'SYNC_RESPONSE',
          board: boardStateRef.current,
          turn: turnRef.current,
          phase: phaseRef.current,
          goatsPlaced: goatsPlacedRef.current,
          capturedGoats: capturedGoatsRef.current,
          seq: moveSequenceRef.current,
          signature: getBoardSignature(boardStateRef.current),
        });
      } else if (data.type === 'SYNC_RESPONSE') {
        if (data.board) {
          boardStateRef.current = data.board;
          setBoardState(data.board);
          turnRef.current = data.turn;
          setTurn(data.turn);
          phaseRef.current = data.phase;
          setPhase(data.phase);
          goatsPlacedRef.current = data.goatsPlaced;
          setGoatsPlaced(data.goatsPlaced);
          capturedGoatsRef.current = data.capturedGoats;
          setCapturedGoats(data.capturedGoats);
          if (data.seq !== undefined) {
            lastProcessedSeqRef.current = data.seq;
          }
          const win = checkWinConditions(data.board, data.capturedGoats);
          if (win) {
            handleGameOver(win);
          }
        }
      } else if (data.type === 'REMATCH_REQUEST') {
        sound.play('win');
        setRematchState('REQUESTED_BY_OPPONENT');
      } else if (data.type === 'REMATCH_ACCEPT') {
        sound.play('win');
        setRematchState('IDLE');
        const nextRole: Role = myRoleRef.current === 'TIGER' ? 'GOAT' : 'TIGER';
        setMyRole(nextRole);
        initBoard();
        setScreen('COUNTDOWN');
      } else if (data.type === 'REMATCH_DECLINE') {
        setRematchState('DECLINED');
      } else if (data.type === 'RESTART') {
        initBoard();
      } else if (data.type === 'UNDO') {
        performUndo();
      } else if (data.type === 'EMOJI') {
        if (emoteRateLimiterRef.current.canProceed()) {
          setFloatingEmoji(data.emoji);
          setTimeout(() => setFloatingEmoji(null), 1200);
        }
      } else if (data.type === 'VOICE_TALKING' || data.type === 'VOICE_JOINED' || data.type === 'VOICE_AUDIO_CHUNK') {
        window.dispatchEvent(new CustomEvent('lets_talk_network', { detail: data }));
      } else if (data.type === 'CHAT') {
        const cleanText = sanitizeChatMessage(data.text);
        if (cleanText) {
          sound.play('click');
          setChatMessages((prev) => [
            ...prev,
            {
              id: data.id || createMessageId('chat'),
              sender: 'OPPONENT',
              senderName: data.senderName || 'Opponent',
              text: cleanText,
              timestamp: data.timestamp || Date.now(),
            },
          ]);
          showBubble('OPPONENT', cleanText);
          setUnreadChatCount((c) => (isChatOpen ? 0 : c + 1));
        }
      } else if (data.type === 'QUIT' || data.type === 'RESIGN') {
        if (!gameOverRef.current) {
          gameOverRef.current = true;
          setGameOver(true);
          setWinnerRole(myRoleRef.current);
          setCustomWinReason("Opponent ne match resign / forfeit kar diya! Aap jeet gaye.");
          setUser((u) => {
            let coinsBonus = u.coins;
            if (betRef.current > 0) {
              coinsBonus += betRef.current;
            }
            return {
              ...u,
              coins: coinsBonus,
              gamesPlayed: (u.gamesPlayed || 0) + 1,
              wins: (u.wins || 0) + 1,
            };
          });
        }
      }
    };
  }, [user, bet, executeMove, executePlaceGoat, checkWinConditions, handleGameOver, isChatOpen, showBubble, screen, timerDuration, sendNetworkData]);

  // Peer Connection Handlers
  const setupConnection = useCallback(
    (conn: DataConnection) => {
      connRef.current = conn;
      if (conn.peer) {
        setRemotePeerId(conn.peer);
      }

      conn.on('data', (data: any) => {
        onDataRef.current(data);
      });

      conn.on('close', () => {
        if (screenRef.current === 'GAME' && !gameOverRef.current) {
          gameOverRef.current = true;
          setGameOver(true);
          setWinnerRole(myRoleRef.current);
          setCustomWinReason("Opponent ka connection disconnect ho gaya! Aap automatically jeet gaye.");
          setUser((u) => {
            let coinsBonus = u.coins;
            if (betRef.current > 0) {
              coinsBonus += betRef.current;
            }
            return {
              ...u,
              coins: coinsBonus,
              gamesPlayed: (u.gamesPlayed || 0) + 1,
              wins: (u.wins || 0) + 1,
            };
          });
        } else {
          showStatusToast('Opponent disconnect ho gaya ya lobby leave kar di.');
          handleExitMatch();
        }
      });
    },
    [showStatusToast]
  );

  const handleSendChatMessage = (text: string) => {
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'ME',
      senderName: user.name,
      text,
      timestamp: Date.now(),
    };
    setChatMessages((prev) => [...prev, newMsg]);
    showBubble('ME', text);

    if (!isVsComputer) {
      sendNetworkData({
        type: 'CHAT',
        id: newMsg.id,
        senderName: user.name,
        text,
        timestamp: newMsg.timestamp,
      });
    } else if (isVsComputer) {
      setTimeout(() => {
        const botReplies = [
          'Main AI hu, har move soch samajhkar chalta hu! 🤖',
          'Sahi chaal hai, par mere paas backup plan hai! 🧠',
          'Mast khele aap! Par game abhi baki hai! 🎯',
          'Ghar se bahar niklo, main ready hu! 🐯',
          'Haha achhi koshish hai! 😂',
          'Dhyaan se! Bagh ki nazar aap par hai! 👁️',
          'Bagh Bakri ka asli raja kaun banega? 👑',
        ];
        const replyText = botReplies[Math.floor(Math.random() * botReplies.length)];
        sound.play('click');
        setChatMessages((prev) => [
          ...prev,
          {
            id: `bot-msg-${Date.now()}`,
            sender: 'OPPONENT',
            senderName: opponent.name,
            text: replyText,
            timestamp: Date.now(),
          },
        ]);
        showBubble('OPPONENT', replyText);
      }, 1200);
    }
  };

  const handleStartComputer = (side: Role, difficulty: AIDifficulty, variant: BoardVariant = 'CLASSIC') => {
    playerMemory.resetCurrentGame();
    activeCampaignBossRef.current = null;
    setActiveCampaignBoss(null);
    activeVariantRef.current = variant;
    setActiveVariant(variant);
    setIsVsComputer(true);
    setIsPassAndPlay(false);
    setMyRole(side);
    setAiDifficulty(difficulty);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem('bagh_bakri_ai_difficulty', difficulty);
      }
    } catch {
      // Ignore storage error
    }
    setOpponent({ name: `Computer (${difficulty})`, avatarData: null, coins: '∞', isBot: true });
    setBet(0);
    updateMissionProgress('m1', 1);
    setScreen('COUNTDOWN');
  };

  const handleChallengeCampaignBoss = (boss: CampaignBoss) => {
    setIsCampaignOpen(false);
    playerMemory.resetCurrentGame();
    activeCampaignBossRef.current = boss;
    setActiveCampaignBoss(boss);
    activeVariantRef.current = boss.variant;
    setActiveVariant(boss.variant);
    setIsVsComputer(true);
    setIsPassAndPlay(false);
    setMyRole(boss.playerRole);
    setAiDifficulty(boss.difficulty);
    setOpponent({
      name: `${boss.name} (${boss.location})`,
      avatarData: null,
      coins: boss.rewardCoins,
      isBot: true,
    });
    setBet(0);
    setScreen('COUNTDOWN');
  };

  const handleStartTournament = () => {
    if (user.coins < tournamentState.entryFee) return;
    setUser((u) => safeAddCoins(u, -tournamentState.entryFee));
    setTournamentState({
      active: true,
      round: 'SEMIFINAL',
      semiOpponent: 'Vikram Singh',
      finalOpponent: 'Rani Kavita',
      entryFee: 200,
      prizePool: 1000,
    });
  };

  const handlePlayTournamentRound = () => {
    setIsTournamentOpen(false);
    playerMemory.resetCurrentGame();
    activeCampaignBossRef.current = null;
    setActiveCampaignBoss(null);
    activeVariantRef.current = 'CLASSIC';
    setActiveVariant('CLASSIC');
    setIsVsComputer(true);
    setIsPassAndPlay(false);
    setMyRole('GOAT');
    const isFinal = tournamentState.round === 'FINAL';
    setAiDifficulty(isFinal ? 'HARD' : 'NORMAL');
    setOpponent({
      name: isFinal ? `${tournamentState.finalOpponent} (Final)` : `${tournamentState.semiOpponent} (Semi)`,
      avatarData: null,
      coins: tournamentState.prizePool,
      isBot: true,
    });
    setBet(0);
    setScreen('COUNTDOWN');
  };

  const handleClaimDailyStreak = (coins: number, xp: number, nextStreak: number) => {
    setUser((u) => ({
      ...safeAddCoins(u, coins),
      royalPassXp: (u.royalPassXp || 0) + xp,
      loginStreak: nextStreak,
      lastStreakDate: getTodayDateKey(),
    }));
  };

  const handleSolvePuzzle = (puzzleId: string, rewardCoins: number) => {
    setUser((u) => {
      const existingSolved = u.solvedPuzzles || [];
      if (existingSolved.includes(puzzleId)) return u;
      return {
        ...safeAddCoins(u, rewardCoins),
        solvedPuzzles: [...existingSolved, puzzleId],
      };
    });
  };

  const handleCompleteTutorial = (rewardCoins: number) => {
    setUser((u) => ({
      ...(rewardCoins > 0 ? safeAddCoins(u, rewardCoins) : u),
      tutorialCompleted: true,
    }));
  };

  const handleStartPassAndPlay = (p1Role: Role, p2Name: string, stake: number) => {
    setIsVsComputer(false);
    setIsPassAndPlay(true);
    setMyRole(p1Role);
    setOpponent({
      name: p2Name || 'Player 2 👥',
      avatarData: null,
      coins: stake || 0,
      isBot: false,
    });
    setBet(stake || 0);
    updateMissionProgress('m1', 1);
    setScreen('COUNTDOWN');
  };

  const handleCreateRoom = (side: Role, stake: number) => {
    setIsVsComputer(false);
    setIsPassAndPlay(false);
    setMyRole(side);
    setBet(stake);

    const customRoomId = 'bb-' + Math.floor(1000 + Math.random() * 9000);
    
    // Set displayed Room ID immediately to ensure consistency even if PeerJS hangs
    setPeerId(customRoomId);

    // Initialize Relay for Custom Room
    relayChannelIdRef.current = customRoomId;
    lastRelayMsgIdRef.current = null;
    processedMsgIdsRef.current.clear();
    processedPayloadIdsRef.current.clear();

    const peer = new Peer(customRoomId, {
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
        ],
      },
    });
    peerRef.current = peer;

    peer.on('open', (id) => {
      setPeerId(id);
    });

    peer.on('error', (err) => {
      console.warn('PeerJS error on host (relying on hybrid relay):', err);
    });

    peer.on('connection', (c) => {
      setupConnection(c);
      c.on('open', () => {
        const joinerRole: Role = myRoleRef.current === 'TIGER' ? 'GOAT' : 'TIGER';
        sendNetworkData({ type: 'INIT', role: joinerRole, profile: user, bet: betRef.current, timerDuration });
      });
    });
  };

  const handleJoinRoom = (roomId: string) => {
    setIsVsComputer(false);
    setIsPassAndPlay(false);

    // Initialize Relay for Custom Room
    relayChannelIdRef.current = roomId;
    setRemotePeerId(roomId);
    lastRelayMsgIdRef.current = null;
    processedMsgIdsRef.current.clear();
    processedPayloadIdsRef.current.clear();

    // Immediately send Join Profile through relay as backup/first response
    sendNetworkData({ type: 'JOIN_PROFILE', profile: user });

    const peer = new Peer({
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
        ],
      },
    });
    peerRef.current = peer;

    peer.on('error', (err) => {
      console.warn('PeerJS error on joiner (relying on hybrid relay):', err);
    });

    peer.on('open', () => {
      const c = peer.connect(roomId);
      setupConnection(c);
      c.on('open', () => {
        sendNetworkData({ type: 'JOIN_PROFILE', profile: user });
      });
    });
  };

  const handleStartAutoMatch = (side: Role, stake: number) => {
    setIsVsComputer(false);
    setTimerDuration(30);
    setMyRole(side);
    setBet(stake);

    if (!peerRef.current) {
      const customId = peerId || 'bb-auto-' + Math.floor(100000 + Math.random() * 900000);
      const peer = new Peer(customId, {
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' },
          ],
        },
      });
      peerRef.current = peer;

      peer.on('open', (id) => {
        setPeerId(id);
      });

      peer.on('error', (err) => {
        console.warn('PeerJS error on auto-match:', err);
      });

      peer.on('connection', (c) => {
        setupConnection(c);
        const joinerRole: Role = side === 'TIGER' ? 'GOAT' : 'TIGER';
        c.on('open', () => {
          sendNetworkData({ type: 'INIT', role: joinerRole, profile: user, bet: stake, timerDuration: 30 });
        });
      });
    }
  };

  const handleAutoMatchFound = (
    opponentProfile: any,
    assignedRole: Role,
    stake: number,
    isHost: boolean,
    hostPeerId: string,
    matchId?: string
  ) => {
    setIsMatchmakingOpen(false);
    setIsFriendsOpen(false);
    setIsVsComputer(false);
    setTimerDuration(30);
    setMyRole(assignedRole);
    setOpponent(opponentProfile);
    setBet(stake);

    // Initialize Relay for Match
    if (matchId) {
      relayChannelIdRef.current = matchId;
      lastRelayMsgIdRef.current = null;
      processedMsgIdsRef.current.clear();
      processedPayloadIdsRef.current.clear();
    }

    const networkProfile = {
      ...user,
      friendCode: myFriendCode,
      accountUid: user.accountId || peerId || undefined,
    };

    if (isHost) {
      // Host immediately sends INIT over the relay!
      const joinerRole: Role = assignedRole === 'TIGER' ? 'GOAT' : 'TIGER';
      sendNetworkData({
        type: 'INIT',
        role: joinerRole,
        profile: networkProfile,
        bet: stake,
        timerDuration: 30,
      });
      setScreen('COUNTDOWN');
    } else {
      // Joiner immediately sends JOIN_PROFILE over the relay!
      sendNetworkData({ type: 'JOIN_PROFILE', profile: networkProfile });

      if (peerRef.current) {
        peerRef.current.destroy();
      }
      const peer = new Peer({
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' },
          ],
        },
      });
      peerRef.current = peer;

      peer.on('error', (err) => {
        console.warn('PeerJS error in matchmaking joiner:', err);
      });

      peer.on('open', () => {
        const c = peer.connect(hostPeerId);
        setupConnection(c);
        c.on('open', () => {
          sendNetworkData({ type: 'JOIN_PROFILE', profile: user });
          setScreen('COUNTDOWN');
        });
      });
    }
  };

  // Lobby Heartbeat Loop (broadcasts live presence for matchmaking & challenges)
  useEffect(() => {
    if (!peerId || !user) return;

    let active = true;
    let heartbeatTimer: any = null;

    const doHeartbeat = async () => {
      try {
        const res = await fetch('/api/lobby/heartbeat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            peerId,
            name: user.name || 'Player',
            avatarData: user.avatarData,
            level: user.royalPassLevel || 1,
            coins: user.coins || 0,
            accountUid: user.accountId || peerId,
            friendCode: myFriendCode,
            eloRating: user.eloRating || 1000,
          }),
        });

        if (res.ok && active) {
          const data = await res.json();
          if (data.success) {
            setOnlinePlayers(data.onlinePlayers || []);
            setIncomingChallenges(data.incomingChallenges || []);
            setOutgoingChallenges(data.outgoingChallenges || []);

            // Check if any outgoing challenge has been ACCEPTED
            const acceptedChallenge = data.outgoingChallenges?.find(
              (c: any) => c.status === 'ACCEPTED'
            );

            if (acceptedChallenge) {
              // Found an accepted challenge! Start the match immediately!
              sound.play('win');
              
              // We are the host (challenger), so isHost = true
              const stake = acceptedChallenge.bet;
              const assignedRole = acceptedChallenge.assignedRole as Role;
              const opponentProfile = acceptedChallenge.opponentProfile || {
                name: 'Challenger',
                level: 1,
                coins: 100
              };
              const matchId = acceptedChallenge.matchId;

              // Transition to game screen
              handleAutoMatchFound(
                opponentProfile,
                assignedRole,
                stake,
                true, // isHost = true
                peerId, // our peer ID
                matchId
              );

              // Cancel/dismiss challenge so we don't trigger again
              fetch('/api/lobby/challenge/respond', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ challengeId: acceptedChallenge.challengeId, response: 'CANCEL', peerId })
              }).catch(() => {});
            }
          }
        }
      } catch (err) {
        console.warn('Lobby heartbeat issue (network or server restart):', err);
      }

      if (active) {
        // Poll every 2 seconds for fresh active player list & challenges
        heartbeatTimer = setTimeout(doHeartbeat, 2000);
      }
    };

    doHeartbeat();

    return () => {
      active = false;
      if (heartbeatTimer) clearTimeout(heartbeatTimer);
    };
  }, [peerId, user, myFriendCode]);

  const handleSendChallenge = async (toPeerId: string, bet: number, sidePreference: 'RANDOM' | 'GOAT' | 'TIGER') => {
    if (!peerId || !user) return;
    try {
      await fetch('/api/lobby/challenge/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromPeerId: peerId,
          fromName: user.name,
          toPeerId,
          bet,
          sidePreference,
        }),
      });
    } catch (err) {
      console.warn('Error sending challenge:', err);
    }
  };

  const handleRespondChallenge = async (challengeId: string, response: 'ACCEPT' | 'DECLINE' | 'CANCEL') => {
    if (!peerId) return;
    try {
      const res = await fetch('/api/lobby/challenge/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeId,
          response,
          peerId,
        }),
      });

      if (res.ok && response === 'ACCEPT') {
        const data = await res.json();
        if (data.success && data.challenge) {
          // We are the receiver, so isHost = false
          const stake = data.challenge.bet;
          // Our assigned role is the opposite of the challenger's host role
          const challengerRole = data.challenge.assignedRole as Role;
          const assignedRole: Role = challengerRole === 'TIGER' ? 'GOAT' : 'TIGER';
          const opponentProfile = data.challenge.opponentProfile || {
            name: data.challenge.fromName,
            level: 1,
            coins: 100
          };
          const matchId = data.challenge.matchId;
          const hostPeerId = data.challenge.fromPeerId;

          sound.play('win');

          // Transition to game screen
          handleAutoMatchFound(
            opponentProfile,
            assignedRole,
            stake,
            false, // isHost = false
            hostPeerId,
            matchId
          );
        }
      }
    } catch (err) {
      console.warn('Error responding to challenge:', err);
    }
  };

  // Auto-join friend room if opened via ?room= deep link (only after authenticated in LOBBY)
  const pendingDeepLinkRoomRef = useRef<string | null>(null);
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get('room');
      if (roomParam && roomParam.trim()) {
        pendingDeepLinkRoomRef.current = roomParam.trim();
        const cleanUrl = `${window.location.pathname}`;
        window.history.replaceState({}, '', cleanUrl);
      }
    } catch {
      // ignore URL parsing errors
    }
  }, []);

  useEffect(() => {
    if (screen === 'LOBBY' && pendingDeepLinkRoomRef.current) {
      const code = pendingDeepLinkRoomRef.current;
      pendingDeepLinkRoomRef.current = null;
      setTimeout(() => {
        handleJoinRoom(code);
      }, 450);
    }
  }, [screen]);

  const initBoard = () => {
    clearAITranspositionTable();
    const initial =
      activeVariantRef.current === 'CLASSIC'
        ? createInitialBoard(false)
        : createVariantBoard(activeVariantRef.current);
    boardStateRef.current = initial;
    setBoardState(initial);
    setHistoryStack([]);
    turnRef.current = 'GOAT';
    setTurn('GOAT');
    phaseRef.current = 'MOVEMENT';
    setPhase('MOVEMENT');
    goatsPlacedRef.current = 20;
    setGoatsPlaced(20);
    setSelectedNode(null);
    capturedGoatsRef.current = 0;
    setCapturedGoats(0);
    gameOverRef.current = false;
    setGameOver(false);
    setWinnerRole(null);
    setCustomWinReason(undefined);
    setLastMatchEloDelta(0);
    setLastMatchXpGain(0);
    setCompCount(0);
    setLastMove(null);
    setChatMessages([]);
    setIsChatOpen(false);
    setUnreadChatCount(0);
    setLatestChatBubble(null);
    setIsAnalysisOpen(false);
    setIsShareCardOpen(false);
    goatMovesHistoryRef.current = [];
    setGoatMovesHistory([]);
    setRepetitionWarning(null);
    tigerMovesHistoryRef.current = [];
    boardStateHistoryRef.current = [getBoardSignature(initial)];
    moveQualityStatsRef.current = { brilliant: 0, good: 0, inaccurate: 0, blunder: 0 };
    setGameAnalysisData(null);
  };

  const handleMatchCountdownFinished = () => {
    initBoard();
    setScreen('GAME');
  };

  const performUndo = () => {
    setHistoryStack((prev) => {
      if (prev.length === 0) return prev;
      const newStack = [...prev];
      const lastState = newStack.pop()!;

      if (lastState.turn === 'GOAT') {
        goatMovesHistoryRef.current.pop();
        setGoatMovesHistory([...goatMovesHistoryRef.current]);
      } else if (lastState.turn === 'TIGER') {
        tigerMovesHistoryRef.current.pop();
      }
      setRepetitionWarning(null);
      boardStateHistoryRef.current.pop();

      boardStateRef.current = lastState.board;
      setBoardState(lastState.board);
      capturedGoatsRef.current = lastState.captured;
      setCapturedGoats(lastState.captured);
      turnRef.current = lastState.turn;
      setTurn(lastState.turn);
      if (lastState.phase) {
        phaseRef.current = lastState.phase;
        setPhase(lastState.phase);
      }
      if (lastState.goatsPlaced !== undefined) {
        goatsPlacedRef.current = lastState.goatsPlaced;
        setGoatsPlaced(lastState.goatsPlaced);
      }
      setCompCount(lastState.compCount);
      setSelectedNode(null);

      return newStack;
    });
  };

  const handleUndo = () => {
    if (historyStack.length === 0 || gameOver) return;
    performUndo();
    if (isVsComputer && historyStack.length > 0) {
      performUndo(); // undo both player & computer move
    }
    if (!isVsComputer) {
      sendNetworkData({ type: 'UNDO' });
    }
  };

  const handleRestart = () => {
    initBoard();
    if (!isVsComputer) {
      sendNetworkData({ type: 'RESTART' });
    }
  };

  const handleRequestRematch = () => {
    setRematchState('REQUESTED_BY_ME');
    sendNetworkData({
      type: 'REMATCH_REQUEST',
      requestedByName: user.name,
    });
  };

  const handleAcceptRematch = () => {
    setRematchState('IDLE');
    sendNetworkData({
      type: 'REMATCH_ACCEPT',
      matchId: currentMatchIdRef.current || `match_${Date.now()}`,
      hostRole: myRoleRef.current,
      guestRole: myRoleRef.current === 'TIGER' ? 'GOAT' : 'TIGER',
    });
    const nextRole: Role = myRoleRef.current === 'TIGER' ? 'GOAT' : 'TIGER';
    setMyRole(nextRole);
    initBoard();
    setScreen('COUNTDOWN');
  };

  const handleDeclineRematch = () => {
    setRematchState('IDLE');
    sendNetworkData({
      type: 'REMATCH_DECLINE',
    });
  };

  const handleConfirmExit = () => {
    setIsExitConfirmOpen(false);
    if (!gameOverRef.current && screenRef.current === 'GAME') {
      if (!isVsComputer && !isPassAndPlay) {
        sendNetworkData({ type: 'RESIGN', resigningRole: myRoleRef.current });
        setUser((u) => ({
          ...u,
          gamesPlayed: (u.gamesPlayed || 0) + 1,
        }));
      }
    }

    if (peerRef.current) {
      peerRef.current.destroy();
      peerRef.current = null;
    }
    connRef.current = null;
    relayChannelIdRef.current = null;
    lastRelayMsgIdRef.current = null;
    processedMsgIdsRef.current.clear();
    processedPayloadIdsRef.current.clear();
    setRematchState('IDLE');
    initBoard();
    setScreen('LOBBY');
  };

  const handleExitMatch = () => {
    sound.play('click');
    if (!gameOver && screen === 'GAME') {
      setIsExitConfirmOpen(true);
      return;
    }
    handleConfirmExit();
  };

  const handleSendEmoji = (emoji: string) => {
    if (!emoteRateLimiterRef.current.canProceed()) return;
    setFloatingEmoji(emoji);
    setTimeout(() => setFloatingEmoji(null), 1200);
    if (!isVsComputer) {
      sendNetworkData({ type: 'EMOJI', emoji });
    }
  };

  const handleBuyStoreItem = (id: string) => {
    setUser((prevUser) => {
      const res = safeBuyStoreItem(prevUser, id);
      if (res.success) {
        sound.play('win');
        return res.updatedProfile;
      }
      return prevUser;
    });
  };

  const handleEquipStoreItem = (id: string) => {
    setUser((prevUser) => safeEquipItem(prevUser, id));
  };

  const handleClaimMission = (id: string) => {
    const res = safeClaimMissionReward(missions, id, user);
    if (res.success) {
      setMissions(res.updatedMissions);
      setUser(res.updatedProfile);
      sound.play('win');
      showStatusToast(`Claimed ${res.rewardAmount} Coins!`);
    }
  };

  const getEquippedEmoji = (type: 'tiger' | 'sheep') => {
    const skinId = user.equipped[type];
    const found = getSkinById(skinId);
    if (found && found.emoji) return found.emoji;
    return type === 'tiger' ? '🐯' : '🐑';
  };

  const handleHostConfigChange = (side: Role, stake: number) => {
    setMyRole(side);
    setBet(stake);
  };

  const isCurrentOpponentFriend = useMemo(() => {
    if (isVsComputer || isPassAndPlay || opponent.isBot) return false;
    return friends.some(
      (f) =>
        (opponent.accountUid && f.friendUid === opponent.accountUid) ||
        (opponent.friendCode &&
          f.friendCode &&
          f.friendCode.toUpperCase() === opponent.friendCode.toUpperCase()) ||
        (remotePeerId && f.friendUid === remotePeerId) ||
        f.displayName.toLowerCase() === opponent.name.toLowerCase()
    );
  }, [friends, opponent, isVsComputer, isPassAndPlay, remotePeerId]);

  const handleAddCurrentOpponentAsFriend = useCallback(() => {
    if (isVsComputer || isPassAndPlay || opponent.isBot) return;
    const candidateUid =
      opponent.accountUid ||
      remotePeerId ||
      `player-${opponent.name.toLowerCase().replace(/[^a-z0-9]/g, '') || Date.now()}`;
    handleAddFriend({
      friendUid: candidateUid,
      displayName: opponent.name,
      friendCode: opponent.friendCode,
      photoURL: opponent.avatarData || undefined,
      eloRating: opponent.eloRating || 1000,
      addedAt: Date.now(),
    });
  }, [isVsComputer, isPassAndPlay, opponent, remotePeerId, handleAddFriend]);

  const pendingLobbyInvite = useMemo(() => {
    if (screen !== 'LOBBY' || isMatchmakingOpen) return null;
    return incomingChallenges.find((c: any) => c.status === 'PENDING') || null;
  }, [screen, isMatchmakingOpen, incomingChallenges]);

  return (
    <div className="w-full h-screen bg-[#f5f0e6] dark:bg-[#0b0a09] text-[#1c1712] dark:text-stone-100 flex flex-col justify-between select-none overflow-hidden relative transition-colors duration-200">
      {screen === 'SPLASH' && <SplashScreen onComplete={handleSplashComplete} />}

      {screen === 'LOBBY' && (
        <LobbyScreen
          user={user}
          firebaseUser={firebaseUser}
          peerId={peerId}
          timerDuration={timerDuration}
          isSoundMuted={isSoundMuted}
          onlineFriendsCount={onlineFriendsCount}
          lobbyShareCopied={lobbyShareCopied}
          onOpenEditProfile={() => setIsEditProfileOpen(true)}
          onOpenLogin={() => {
            setAuthError(null);
            setIsLoginModalOpen(true);
          }}
          onToggleSound={handleToggleSound}
          onOpenFriends={() => setIsFriendsOpen(true)}
          onOpenStore={() => setIsStoreOpen(true)}
          onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
          onOpenStreaks={() => setIsStreakModalOpen(true)}
          onOpenAutoMatchmaking={() => setIsMatchmakingOpen(true)}
          onOpenRules={() => setIsRulesOpen(true)}
          onOpenTutorial={() => setIsTutorialOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onShareLobbyApp={handleShareLobbyApp}
          onTimerDurationChange={handleTimerDurationChange}
          onStartComputer={handleStartComputer}
          onStartPassAndPlay={handleStartPassAndPlay}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onHostConfigChange={handleHostConfigChange}
        />
      )}

      {screen === 'COUNTDOWN' && (
        <MatchCountdownOverlay
          onFinished={handleMatchCountdownFinished}
          playerName={user.name}
          playerAvatar={user.avatarData}
          playerRole={myRole}
          playerElo={user.eloRating || 1000}
          opponentName={opponent.name}
          opponentAvatar={opponent.avatarData}
          modeLabel={
            isVsComputer
              ? `AI Arena · ${aiDifficulty}`
              : isPassAndPlay
              ? 'Pass & Play 1v1'
              : 'Live Online Match'
          }
        />
      )}

      {screen === 'GAME' && (
        <ActiveMatchScreen
          user={user}
          opponent={opponent}
          myRole={myRole}
          turn={turn}
          phase={phase}
          goatsPlaced={goatsPlaced}
          timeLeft={timeLeft}
          timerDuration={timerDuration}
          capturedGoats={capturedGoats}
          isVsComputer={isVsComputer}
          isPassAndPlay={isPassAndPlay}
          aiDifficulty={aiDifficulty}
          isBrowserOffline={isBrowserOffline}
          boardState={boardState}
          selectedNode={selectedNode}
          lastMove={lastMove}
          gameOver={gameOver}
          winnerRole={winnerRole}
          goatMovesHistory={goatMovesHistory}
          repetitionWarning={repetitionWarning}
          latestChatBubble={latestChatBubble}
          floatingEmoji={floatingEmoji}
          unreadChatCount={unreadChatCount}
          isSoundMuted={isSoundMuted}
          voiceState={voiceState}
          voiceControlRef={voiceControlRef}
          onExitMatch={handleExitMatch}
          onOpenRules={() => setIsRulesOpen(true)}
          onNodeClick={handleNodeClick}
          onSendEmoji={handleSendEmoji}
          onSendChatMessage={handleSendChatMessage}
          onRestart={handleRestart}
          onOpenChat={handleOpenChat}
          onToggleSound={handleToggleSound}
          onOpenLetsTalk={() => setIsLetsTalkOpen(true)}
        />
      )}

      <AppModals
        user={user}
        setUser={setUser}
        opponent={opponent}
        peerId={peerId}
        peer={peerRef.current}
        remotePeerId={remotePeerId}
        myRole={myRole}
        bet={bet}
        isVsComputer={isVsComputer}
        isPassAndPlay={isPassAndPlay}
        gameOver={gameOver}
        winnerRole={winnerRole}
        capturedGoats={capturedGoats}
        historyStack={historyStack}
        boardState={boardState}
        customWinReason={customWinReason}
        rematchState={rematchState}
        isCurrentOpponentFriend={isCurrentOpponentFriend}
        lastMatchEloDelta={lastMatchEloDelta}
        lastMatchXpGain={lastMatchXpGain}
        statusToast={statusToast}
        getEquippedEmoji={getEquippedEmoji}
        sendNetworkData={sendNetworkData}
        isChatOpen={isChatOpen}
        setIsChatOpen={setIsChatOpen}
        chatMessages={chatMessages}
        onSendChatMessage={handleSendChatMessage}
        isMatchmakingOpen={isMatchmakingOpen}
        setIsMatchmakingOpen={setIsMatchmakingOpen}
        onlinePlayers={onlinePlayers}
        incomingChallenges={incomingChallenges}
        outgoingChallenges={outgoingChallenges}
        pendingLobbyInvite={pendingLobbyInvite}
        onSendChallenge={handleSendChallenge}
        onRespondChallenge={handleRespondChallenge}
        onStartComputer={handleStartComputer}
        isFriendsOpen={isFriendsOpen}
        setIsFriendsOpen={setIsFriendsOpen}
        myFriendCode={myFriendCode}
        friends={friends}
        onAddFriend={handleAddFriend}
        onRemoveFriend={handleRemoveFriend}
        onAddCurrentOpponentAsFriend={handleAddCurrentOpponentAsFriend}
        isRulesOpen={isRulesOpen}
        setIsRulesOpen={setIsRulesOpen}
        isSettingsOpen={isSettingsOpen}
        setIsSettingsOpen={setIsSettingsOpen}
        isPrivacyOpen={isPrivacyOpen}
        setIsPrivacyOpen={setIsPrivacyOpen}
        isTutorialOpen={isTutorialOpen}
        setIsTutorialOpen={setIsTutorialOpen}
        isSoundMuted={isSoundMuted}
        onToggleSound={handleToggleSound}
        timerDuration={timerDuration}
        onTimerDurationChange={handleTimerDurationChange}
        onCompleteTutorial={handleCompleteTutorial}
        isAnalysisOpen={isAnalysisOpen}
        setIsAnalysisOpen={setIsAnalysisOpen}
        gameAnalysisData={gameAnalysisData}
        isShareCardOpen={isShareCardOpen}
        setIsShareCardOpen={setIsShareCardOpen}
        isLetsTalkOpen={isLetsTalkOpen}
        setIsLetsTalkOpen={setIsLetsTalkOpen}
        voiceControlRef={voiceControlRef}
        onVoiceStateChange={setVoiceState}
        isExitConfirmOpen={isExitConfirmOpen}
        setIsExitConfirmOpen={setIsExitConfirmOpen}
        onConfirmExit={handleConfirmExit}
        onRestart={handleRestart}
        onExitMatch={handleExitMatch}
        onRequestRematch={handleRequestRematch}
        onAcceptRematch={handleAcceptRematch}
        onDeclineRematch={handleDeclineRematch}
        isPuzzlesOpen={isPuzzlesOpen}
        setIsPuzzlesOpen={setIsPuzzlesOpen}
        onSolvePuzzle={handleSolvePuzzle}
        isCampaignOpen={isCampaignOpen}
        setIsCampaignOpen={setIsCampaignOpen}
        onChallengeCampaignBoss={handleChallengeCampaignBoss}
        isTournamentOpen={isTournamentOpen}
        setIsTournamentOpen={setIsTournamentOpen}
        tournamentState={tournamentState}
        setTournamentState={setTournamentState}
        onStartTournament={handleStartTournament}
        onPlayTournamentRound={handlePlayTournamentRound}
        isStreakModalOpen={isStreakModalOpen}
        setIsStreakModalOpen={setIsStreakModalOpen}
        streakModalTab={streakModalTab}
        onClaimDailyStreak={handleClaimDailyStreak}
        isStoreOpen={isStoreOpen}
        setIsStoreOpen={setIsStoreOpen}
        onBuyStoreItem={handleBuyStoreItem}
        onEquipStoreItem={handleEquipStoreItem}
        isLeaderboardOpen={isLeaderboardOpen}
        setIsLeaderboardOpen={setIsLeaderboardOpen}
        isEditProfileOpen={isEditProfileOpen}
        setIsEditProfileOpen={setIsEditProfileOpen}
        firebaseUser={firebaseUser}
        cloudSyncStatus={cloudSyncStatus}
        onRetryCloudSync={retryCloudSyncNow}
        isLoginModalOpen={isLoginModalOpen}
        setIsLoginModalOpen={setIsLoginModalOpen}
        authBusy={authBusy}
        authError={authError}
        setAuthError={setAuthError}
        onGoogleSignIn={handleGoogleSignIn}
        onSignOut={handleSignOut}
      />
    </div>
  );
}

