export type Role = 'TIGER' | 'GOAT';
export type PlayerRole = 'TIGER' | 'GOAT' | 'SPECTATOR';

export interface MatchShareCardData {
  winnerRole: Role;
  myRole: Role;
  playerName: string;
  opponentName: string;
  accuracy: number;
  grade: string;
  goatsCaptured: number;
  totalMoves: number;
  bet: number;
  isVsComputer: boolean;
  date: string;
  equippedTigerEmoji: string;
  equippedSheepEmoji: string;
}

export type AIDifficulty = 'EASY' | 'NORMAL' | 'HARD' | 'MASTER' | 'VERY_HARD' | 'IMPOSSIBLE';

export interface EquippedSkins {
  board: string;
  tiger: string;
  sheep: string;
  move_effect?: string;
  capture_effect?: string;
  victory_effect?: string;
  profile_frame?: string;
  profile_bg?: string;
  title?: string;
  emote?: string;
  chat_theme?: string;
  timer_skin?: string;
  sound_pack?: string;
}

export type AppLanguage = 'EN' | 'HI' | 'HINGLISH' | 'NE';
export type BoardVariant = 'CLASSIC' | 'ROYAL_HUNT' | 'MEGA_CHAOS';

export interface RivalRecord {
  wins: number;
  losses: number;
  lastPlayed: number;
}

export interface UserProfile {
  name: string;
  avatarData: string | null;
  coins: number;
  inventory: string[];
  equipped: EquippedSkins;
  favoriteSkins?: string[];
  royalPassXp?: number;
  royalPassLevel?: number;
  claimedFreeLevels?: number[];
  claimedEliteLevels?: number[];
  isElitePassUnlocked?: boolean;
  unlockedAvatars?: string[];
  unlockedFrames?: string[];
  equippedFrame?: string;
  equippedTitle?: string;
  equippedBg?: string;
  loginProvider?: 'GOOGLE' | 'FACEBOOK' | 'GUEST';
  loginEmail?: string;
  accountId?: string;
  gamesPlayed?: number;
  wins?: number;
  goatsCaptured?: number;
  eloRating?: number;
  loginStreak?: number;
  lastStreakDate?: string;
  campaignLevel?: number;
  solvedPuzzles?: string[];
  tournamentsWon?: number;
  tutorialCompleted?: boolean;
  rivals?: Record<string, RivalRecord>;
  friendCode?: string;
  nameLocked?: boolean;
  usernameKey?: string;
}

export interface OpponentProfile {
  name: string;
  avatarData: string | null;
  coins: number | string;
  isBot?: boolean;
  accountUid?: string;
  friendCode?: string;
  eloRating?: number;
}

export interface FriendEntry {
  friendUid: string;
  friendCode?: string;
  displayName: string;
  photoURL?: string;
  eloRating?: number;
  addedAt?: number;
}

export interface OnlineLobbyPlayer {
  peerId: string;
  name: string;
  avatarData?: string | null;
  level: number;
  coins: number;
  accountUid?: string;
  friendCode?: string;
  eloRating?: number;
  lastActive: number;
}

export interface LobbyChallenge {
  challengeId: string;
  fromPeerId: string;
  fromName: string;
  toPeerId: string;
  bet: number;
  sidePreference: 'RANDOM' | 'GOAT' | 'TIGER';
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED';
  matchId?: string;
  assignedRole?: string;
  hostPeerId?: string;
  opponentProfile?: any;
  timestamp: number;
}

export interface Mission {
  id: string;
  title: string;
  desc: string;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export type SkinRarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC';

export type CosmeticItemType =
  | 'board'
  | 'tiger'
  | 'sheep'
  | 'move_effect'
  | 'capture_effect'
  | 'victory_effect'
  | 'profile_frame'
  | 'profile_bg'
  | 'title'
  | 'emote'
  | 'chat_theme'
  | 'timer_skin'
  | 'sound_pack'
  | 'crate';

export interface StoreItem {
  id: string;
  type: CosmeticItemType;
  name: string;
  price: number;
  style?: string;
  line?: string;
  nodeDot?: string;
  bgGradient?: string;
  bgImage?: string;
  desc?: string;
  emoji?: string;
  rarity?: SkinRarity;
  badge?: string;
  glowClass?: string;
  tokenGradient?: string;
  isDefault?: boolean;
  isAnimated?: boolean;
  patternType?: string;
  borderColor?: string;
  cornerAccent?: string;
  accentColor?: string;
  // Specific metadata
  effectColor?: string;
  trailClass?: string;
  burstType?: string;
  victoryAnim?: string;
  frameStyleClass?: string;
  bgCardGradient?: string;
  titleColor?: string;
  discountPercent?: number;
  originalPrice?: number;
  isSeasonal?: boolean;
  isLimited?: boolean;
  collectionId?: string;
  soundType?: string;
}

export interface CosmeticCollection {
  id: string;
  name: string;
  desc: string;
  theme: string;
  rarity: SkinRarity;
  icon: string;
  bannerGradient: string;
  itemIds: string[];
  completionRewardCoins: number;
  completionTitle: string;
}

export interface BoardNodePos {
  id: number;
  row: number;
  col: number;
  x: number;
  y: number;
}

export type PieceType = 'T' | 'G';
export type Piece = PieceType;

export type GamePhase = 'PLACEMENT' | 'MOVEMENT' | 'GAME_OVER';
export type Winner = Role | 'DRAW' | null;

// Each node contains an array of pieces (e.g. ['T'] or ['G', 'G', 'G', 'G', 'G'] for stack)
export type NodeContent = PieceType[] | null;

export type BoardState = NodeContent[];

export interface MoveHistory {
  board: BoardState;
  captured: number;
  turn: Role;
  compCount: number;
  phase?: GamePhase;
  goatsPlaced?: number;
}

export interface Move {
  from: number;
  to: number;
  isPlacement?: boolean;
}

export interface LastMoveInfo {
  from: number;
  to: number;
  piece: PieceType;
  capturedNode?: number | null;
  timestamp: number;
}
