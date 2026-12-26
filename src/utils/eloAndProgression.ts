import { AIDifficulty, BoardState, BoardVariant, Role } from '../types';
import { getValidMoves, getJumpedMiddleNode, calculateNodePositions } from './gameLogic';

// --- SEASONAL ELO LEAGUES ---
export interface LeagueTier {
  id: string;
  name: string;
  hindiName: string;
  minElo: number;
  maxElo: number;
  icon: string;
  colorClass: string;
  borderClass: string;
}

export const LEAGUE_TIERS: LeagueTier[] = [
  {
    id: 'mitti',
    name: 'Mitti League',
    hindiName: 'मिट्टी लीग',
    minElo: 0,
    maxElo: 1099,
    icon: '🪨',
    colorClass: 'text-stone-300',
    borderClass: 'border-stone-500/50',
  },
  {
    id: 'pital',
    name: 'Pital League',
    hindiName: 'पीतल लीग',
    minElo: 1100,
    maxElo: 1299,
    icon: '🥉',
    colorClass: 'text-amber-400',
    borderClass: 'border-amber-600/50',
  },
  {
    id: 'chandi',
    name: 'Chandi League',
    hindiName: 'चाँदी लीग',
    minElo: 1300,
    maxElo: 1549,
    icon: '🥈',
    colorClass: 'text-slate-200',
    borderClass: 'border-slate-400/50',
  },
  {
    id: 'sona',
    name: 'Sona League',
    hindiName: 'सोना लीग',
    minElo: 1550,
    maxElo: 1849,
    icon: '🥇',
    colorClass: 'text-yellow-300',
    borderClass: 'border-yellow-400/60',
  },
  {
    id: 'samrat',
    name: 'Bagh Samrat',
    hindiName: 'बाघ सम्राट',
    minElo: 1850,
    maxElo: 9999,
    icon: '👑',
    colorClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/70',
  },
];

export function getLeagueForElo(elo: number = 1000): LeagueTier {
  const safeElo = Number.isFinite(elo) ? Math.max(0, Math.floor(elo)) : 1000;
  return (
    LEAGUE_TIERS.find((tier) => safeElo >= tier.minElo && safeElo <= tier.maxElo) ||
    LEAGUE_TIERS[0]
  );
}

export function calculateEloDelta(
  playerElo: number,
  opponentElo: number,
  didWin: boolean
): number {
  const K = 32;
  const expected = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  const actual = didWin ? 1 : 0;
  return Math.round(K * (actual - expected));
}

// --- BOARD VARIANTS ---
export interface VariantConfig {
  id: BoardVariant;
  name: string;
  tagline: string;
  tigers: number;
  goats: number;
  winCaptures: number;
  tigerPositions: number[];
}

export const BOARD_VARIANTS: Record<BoardVariant, VariantConfig> = {
  CLASSIC: {
    id: 'CLASSIC',
    name: 'Classic Bagh Chal',
    tagline: '4 Tigers · 20 Goats · 6 Captures',
    tigers: 4,
    goats: 20,
    winCaptures: 6,
    tigerPositions: [0, 4, 20, 24],
  },
  ROYAL_HUNT: {
    id: 'ROYAL_HUNT',
    name: 'Royal Hunt (Aadu Puli)',
    tagline: '3 Tigers · 15 Goats · 5 Captures',
    tigers: 3,
    goats: 15,
    winCaptures: 5,
    tigerPositions: [0, 4, 12],
  },
  MEGA_CHAOS: {
    id: 'MEGA_CHAOS',
    name: 'Mega 5-Tiger Chaos',
    tagline: '5 Tigers · 20 Goats · 7 Captures',
    tigers: 5,
    goats: 20,
    winCaptures: 7,
    tigerPositions: [0, 4, 12, 20, 24],
  },
};

export function createVariantBoard(variant: BoardVariant): BoardState {
  const board: BoardState = Array(25).fill(null);
  const cfg = BOARD_VARIANTS[variant] || BOARD_VARIANTS.CLASSIC;

  if (variant === 'CLASSIC') {
    board[1] = ['T'];
    board[3] = ['T'];
    board[21] = ['T'];
    board[23] = ['T'];
    // Standard Bagh Bakri stacked setup (5 goats on 6, 8, 16, 18)
    board[6] = ['G', 'G', 'G', 'G', 'G'];
    board[8] = ['G', 'G', 'G', 'G', 'G'];
    board[16] = ['G', 'G', 'G', 'G', 'G'];
    board[18] = ['G', 'G', 'G', 'G', 'G'];
    return board;
  }

  if (variant === 'ROYAL_HUNT') {
    board[0] = ['T'];
    board[4] = ['T'];
    board[22] = ['T'];
    board[6] = ['G', 'G', 'G', 'G', 'G'];
    board[8] = ['G', 'G', 'G', 'G', 'G'];
    board[17] = ['G', 'G', 'G', 'G', 'G'];
    return board;
  }

  // MEGA_CHAOS: 5 Tigers, 20 Goats
  board[0] = ['T'];
  board[4] = ['T'];
  board[12] = ['T'];
  board[20] = ['T'];
  board[24] = ['T'];
  board[6] = ['G', 'G', 'G', 'G', 'G'];
  board[8] = ['G', 'G', 'G', 'G', 'G'];
  board[16] = ['G', 'G', 'G', 'G', 'G'];
  board[18] = ['G', 'G', 'G', 'G', 'G'];
  return board;
}

// --- 7-DAY DAILY LOGIN STREAK ---
export interface StreakReward {
  day: number;
  coins: number;
  xp: number;
  label: string;
  bonusItem?: string;
}

export const SEVEN_DAY_STREAK_REWARDS: StreakReward[] = [
  { day: 1, coins: 300, xp: 40, label: '300 Coins' },
  { day: 2, coins: 500, xp: 60, label: '500 Coins' },
  { day: 3, coins: 750, xp: 80, label: '750 Coins' },
  { day: 4, coins: 1000, xp: 100, label: '1,000 Coins' },
  { day: 5, coins: 1250, xp: 120, label: '1,250 Coins' },
  { day: 6, coins: 1600, xp: 150, label: '1,600 Coins' },
  { day: 7, coins: 2500, xp: 300, label: '2,500 Coins + Royal Bonus' },
];

export function getTodayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function canClaimDailyStreak(lastStreakDate?: string): boolean {
  return lastStreakDate !== getTodayDateKey();
}

// --- CAMPAIGN JOURNEY ("GAON SE RAJMAHAL TAK") ---
export interface CampaignBoss {
  stage: number;
  name: string;
  title: string;
  location: string;
  avatar: string;
  difficulty: AIDifficulty;
  playerRole: Role;
  variant: BoardVariant;
  rewardCoins: number;
  quote: string;
}

export const CAMPAIGN_BOSSES: CampaignBoss[] = [
  {
    stage: 1,
    name: 'Chacha Ramu',
    title: 'Village Shepherd',
    location: 'Peepal Chaupal',
    avatar: '🧑‍🌾',
    difficulty: 'EASY',
    playerRole: 'GOAT',
    variant: 'CLASSIC',
    rewardCoins: 400,
    quote: 'Beta, pehle gaon ke maidan mein bakriyon ko surakshit rakhna seekho!',
  },
  {
    stage: 2,
    name: 'Bheema Tracker',
    title: 'Bamboo Forest Scout',
    location: 'Bans Jungle',
    avatar: '🏹',
    difficulty: 'EASY',
    playerRole: 'TIGER',
    variant: 'CLASSIC',
    rewardCoins: 500,
    quote: 'Jungle mein shikaar karne ke liye sahi chhalang zaroori hai!',
  },
  {
    stage: 3,
    name: 'Meera Devi',
    title: 'Riverbank Tactician',
    location: 'Kosi Ghat',
    avatar: '🧝‍♀️',
    difficulty: 'NORMAL',
    playerRole: 'GOAT',
    variant: 'ROYAL_HUNT',
    rewardCoins: 650,
    quote: 'Teen baaghon ko gher kar dikhao, tab maanungi tumhara dimaag!',
  },
  {
    stage: 4,
    name: 'Shera Hunter',
    title: 'Dusk Stalker',
    location: 'Terai Foothills',
    avatar: '🦁',
    difficulty: 'NORMAL',
    playerRole: 'TIGER',
    variant: 'CLASSIC',
    rewardCoins: 800,
    quote: 'Meri bakriyan ek saath chalti hain—ek bhi pakad sako toh dikhao!',
  },
  {
    stage: 5,
    name: 'Senapati Vikram',
    title: 'Fortress Captain',
    location: 'Lohagarh Qila',
    avatar: '🛡️',
    difficulty: 'HARD',
    playerRole: 'GOAT',
    variant: 'CLASSIC',
    rewardCoins: 1000,
    quote: 'Qile ke darwaze par bina galti ke khelna padega!',
  },
  {
    stage: 6,
    name: 'Rani Padmavati',
    title: 'Palace Strategist',
    location: 'Sheesh Mahal',
    avatar: '👸',
    difficulty: 'HARD',
    playerRole: 'TIGER',
    variant: 'ROYAL_HUNT',
    rewardCoins: 1200,
    quote: 'Har chaal mein shahi chaalbaazi chhipi hoti hai.',
  },
  {
    stage: 7,
    name: 'Guru Tenzing',
    title: 'Himalayan Bagh Chal Sage',
    location: 'Kathmandu Courtyard',
    avatar: '🧘‍♂️',
    difficulty: 'HARD',
    playerRole: 'GOAT',
    variant: 'MEGA_CHAOS',
    rewardCoins: 1500,
    quote: 'Paanch baagh! Shant mann se hi inhe bandha ja sakta hai.',
  },
  {
    stage: 8,
    name: 'Maharaja Rudra',
    title: 'Bagh Samrat (Final Boss)',
    location: 'Swarna Darbar',
    avatar: '👑',
    difficulty: 'MASTER',
    playerRole: 'GOAT',
    variant: 'CLASSIC',
    rewardCoins: 3000,
    quote: 'Swarna Darbar ke Samrat ko hara diya toh Bagh Bakri ke asli badshah tum!',
  },
];

// --- DAILY TACTICAL PUZZLES ---
export interface TacticalPuzzle {
  id: string;
  title: string;
  subtitle: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  playerRole: Role;
  rewardCoins: number;
  hint: string;
  board: BoardState;
  solutionFrom: number;
  solutionTo: number;
  successNote: string;
}

function makePuzzleBoard(tigers: number[], goats: number[]): BoardState {
  const b: BoardState = Array(25).fill(null);
  tigers.forEach((n) => (b[n] = ['T']));
  goats.forEach((n) => (b[n] = ['G']));
  return b;
}

export const TACTICAL_PUZZLES: TacticalPuzzle[] = [
  {
    id: 'pz_01_corner_trap',
    title: 'Corner Lockdown',
    subtitle: 'Trap the corner Tiger completely in 1 move!',
    difficulty: 'EASY',
    playerRole: 'GOAT',
    rewardCoins: 200,
    hint: 'Move the Goat from node 7 to block the diagonal escape at node 6.',
    board: makePuzzleBoard([0], [1, 2, 5, 7, 10, 12]),
    solutionFrom: 7,
    solutionTo: 6,
    successNote: 'Perfect! Every adjacent and jump landing square around node 0 is sealed!',
  },
  {
    id: 'pz_02_center_leap',
    title: 'Royal Center Leap',
    subtitle: 'Capture the unprotected center Goat in 1 jump!',
    difficulty: 'EASY',
    playerRole: 'TIGER',
    rewardCoins: 200,
    hint: 'Jump diagonally from node 6 over the center Goat at node 12 to node 18.',
    board: makePuzzleBoard([6], [12, 1, 5, 11]),
    solutionFrom: 6,
    solutionTo: 18,
    successNote: 'Crisp diagonal hunt! Controlling node 12 & 18 opens the whole board.',
  },
  {
    id: 'pz_03_save_sheep',
    title: 'Block the Fatal Jump',
    subtitle: 'Tiger at node 0 threatens to jump node 1! Plug the landing node.',
    difficulty: 'EASY',
    playerRole: 'GOAT',
    rewardCoins: 250,
    hint: 'Move the Goat from node 7 up to node 2 to block the Tiger landing.',
    board: makePuzzleBoard([0], [1, 5, 7, 10]),
    solutionFrom: 7,
    solutionTo: 2,
    successNote: 'Brilliant defense! A backed-up Goat line can never be jumped.',
  },
  {
    id: 'pz_04_fork_strike',
    title: 'Edge Ambush',
    subtitle: 'Tiger at node 20 can leap straight up the left edge!',
    difficulty: 'MEDIUM',
    playerRole: 'TIGER',
    rewardCoins: 300,
    hint: 'Jump vertically from node 20 over node 15 to land on node 10.',
    board: makePuzzleBoard([20], [15, 16, 21, 22]),
    solutionFrom: 20,
    solutionTo: 10,
    successNote: 'Deadly edge capture! Always watch vertical corridors.',
  },
  {
    id: 'pz_05_seal_right_corner',
    title: 'Seal the East Fortress',
    subtitle: 'Lock the Tiger at top-right corner (node 4) in 1 move.',
    difficulty: 'MEDIUM',
    playerRole: 'GOAT',
    rewardCoins: 350,
    hint: 'Slide the Goat from node 7 right into diagonal anchor node 8.',
    board: makePuzzleBoard([4], [2, 3, 7, 9, 12, 14]),
    solutionFrom: 7,
    solutionTo: 8,
    successNote: 'Masterful cage! Node 8 is the key diagonal hinge of the northeast corner.',
  },
  {
    id: 'pz_06_diagonal_snipe',
    title: 'Grand Diagonal Snipe',
    subtitle: 'Find the hidden diagonal jump from the center!',
    difficulty: 'HARD',
    playerRole: 'TIGER',
    rewardCoins: 450,
    hint: 'Jump diagonally from center node 12 over node 16 to bottom-left corner node 20.',
    board: makePuzzleBoard([12], [6, 7, 8, 11, 13, 16, 17, 18]),
    solutionFrom: 12,
    solutionTo: 20,
    successNote: 'Grandmaster vision! Escaped an 8-Goat encirclement with a diagonal capture.',
  },
];

// --- LIVE THREAT RADAR HELPER ---
// Returns node IDs of Goats currently vulnerable to being captured by a Tiger on the next turn
export function computeThreatenedGoatNodes(board: BoardState): number[] {
  const nodePos = calculateNodePositions(320);
  const threatened = new Set<number>();

  for (let i = 0; i < 25; i++) {
    const piece = board[i];
    if (piece && piece.length > 0 && piece[0] === 'T') {
      const moves = getValidMoves(i, board, nodePos, 'MOVEMENT', 'TIGER');
      for (const target of moves) {
        const jumped = getJumpedMiddleNode(i, target, board, nodePos);
        if (jumped !== null && board[jumped] && board[jumped]![0] === 'G') {
          threatened.add(jumped);
        }
      }
    }
  }
  return Array.from(threatened);
}
