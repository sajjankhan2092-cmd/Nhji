import fs from 'fs';
import path from 'path';

export interface RealLeaderboardPlayerRecord {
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
  updatedAt: number;
}

interface RealLeaderboardStoreData {
  players: Record<string, RealLeaderboardPlayerRecord>;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const LEADERBOARD_FILE = path.join(DATA_DIR, 'real_leaderboard.json');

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

export function isFakeOrBotPlayer(playerId: string, displayName: string): boolean {
  const cleanId = (playerId || '').trim().toLowerCase();
  const cleanName = (displayName || '').trim().toLowerCase();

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

let inMemoryStore: RealLeaderboardStoreData | null = null;

function loadStore(): RealLeaderboardStoreData {
  if (inMemoryStore) {
    return inMemoryStore;
  }

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(LEADERBOARD_FILE)) {
      const raw = fs.readFileSync(LEADERBOARD_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.players && typeof parsed.players === 'object') {
        inMemoryStore = { players: parsed.players };
        return inMemoryStore;
      }
    }
  } catch (err) {
    console.error('Failed to read real leaderboard file:', err);
  }

  inMemoryStore = { players: {} };
  return inMemoryStore;
}

function saveStore(store: RealLeaderboardStoreData): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    inMemoryStore = store;
    fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save real leaderboard file:', err);
  }
}

export function upsertRealLeaderboardPlayer(input: {
  playerId: string;
  displayName: string;
  avatarData?: string | null;
  equippedFrame?: string;
  wins?: number;
  gamesPlayed?: number;
  goatsCaptured?: number;
  coins?: number;
  level?: number;
  eloRating?: number;
  isEliteUnlocked?: boolean;
  isBot?: boolean;
}): RealLeaderboardPlayerRecord | null {
  if (input.isBot) return null;

  const cleanId = String(input.playerId || '')
    .replace(/[^a-zA-Z0-9_:\-]/g, '')
    .slice(0, 128);
  const cleanName = String(input.displayName || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 32);

  if (!cleanId || !cleanName || isFakeOrBotPlayer(cleanId, cleanName)) {
    return null;
  }

  const wins = Math.max(0, Math.floor(Number(input.wins) || 0));
  const gamesPlayed = Math.max(wins, Math.floor(Number(input.gamesPlayed) || 0));
  const goatsCaptured = Math.max(0, Math.floor(Number(input.goatsCaptured) || 0));
  const coins = Math.max(0, Math.floor(Number(input.coins) || 0));
  const level = Math.min(100, Math.max(1, Math.floor(Number(input.level) || 1)));
  const eloRating = Math.min(5000, Math.max(100, Math.floor(Number(input.eloRating) || 1000)));

  // Skip anonymous bounce visitors who never changed name from "Player" and never played a game
  if (cleanName === 'Player' && gamesPlayed === 0 && wins === 0) {
    return null;
  }

  let safeAvatar: string | null = null;
  if (typeof input.avatarData === 'string') {
    const trimmed = input.avatarData.trim();
    if (trimmed.startsWith('avatar_')) {
      safeAvatar = trimmed.slice(0, 64);
    } else if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
      safeAvatar = trimmed.slice(0, 500);
    } else if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed) && trimmed.length <= 120000) {
      safeAvatar = trimmed;
    }
  }

  const store = loadStore();
  const existing = store.players[cleanId];

  const record: RealLeaderboardPlayerRecord = {
    playerId: cleanId,
    displayName: cleanName,
    avatarData: safeAvatar ?? existing?.avatarData ?? null,
    equippedFrame:
      typeof input.equippedFrame === 'string' && input.equippedFrame.trim()
        ? input.equippedFrame.trim().slice(0, 64)
        : existing?.equippedFrame,
    wins,
    gamesPlayed,
    goatsCaptured,
    coins,
    level,
    eloRating,
    isEliteUnlocked: Boolean(input.isEliteUnlocked),
    updatedAt: Date.now(),
  };

  store.players[cleanId] = record;
  saveStore(store);
  return record;
}

export function getRealLeaderboardPlayers(): RealLeaderboardPlayerRecord[] {
  const store = loadStore();
  const list = Object.values(store.players).filter((p) => {
    if (!p || !p.playerId || !p.displayName) return false;
    if (isFakeOrBotPlayer(p.playerId, p.displayName)) return false;
    return p.gamesPlayed > 0 || p.wins > 0 || p.displayName.trim() !== 'Player';
  });

  list.sort(
    (a, b) =>
      b.wins - a.wins ||
      b.eloRating - a.eloRating ||
      b.level - a.level ||
      b.coins - a.coins ||
      b.updatedAt - a.updatedAt
  );

  return list.slice(0, 200);
}
