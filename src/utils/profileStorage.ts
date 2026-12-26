import { Mission, UserProfile } from '../types';

export const DEFAULT_INVENTORY = [
  'board_artisan_inlay',
  'board_default',
  'tiger_default',
  'sheep_default',
];

export const DEFAULT_EQUIPPED = {
  board: 'board_artisan_inlay',
  tiger: 'tiger_default',
  sheep: 'sheep_default',
};

export const DEFAULT_MISSIONS: Mission[] = [
  { id: 'm1', title: 'Play vs Computer', desc: 'Play 3 games with Computer', target: 3, progress: 0, reward: 500, claimed: false },
  { id: 'm2', title: 'Victor!', desc: 'Win 1 match (Any Mode)', target: 1, progress: 0, reward: 500, claimed: false },
  { id: 'm3', title: 'Sheep Hunter', desc: 'Capture 3 Sheep in total', target: 3, progress: 0, reward: 500, claimed: false },
];

export function getOrCreateStablePlayerId(): string {
  try {
    const existing = localStorage.getItem('bb_real_player_id');
    if (existing && existing.trim()) return existing.trim();
    const generated = `rp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem('bb_real_player_id', generated);
    return generated;
  } catch {
    return `rp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
  }
}

export function createDefaultUserProfile(
  stableId: string,
  overrides: Partial<UserProfile> = {}
): UserProfile {
  return {
    name: 'Player',
    avatarData: null,
    coins: 0,
    inventory: [...DEFAULT_INVENTORY],
    equipped: { ...DEFAULT_EQUIPPED },
    royalPassLevel: 1,
    royalPassXp: 0,
    isElitePassUnlocked: false,
    claimedFreeLevels: [],
    claimedEliteLevels: [],
    gamesPlayed: 0,
    wins: 0,
    goatsCaptured: 0,
    accountId: stableId,
    ...overrides,
  };
}

export function loadInitialUserProfile(): UserProfile {
  const stableId = getOrCreateStablePlayerId();
  const defaultProfile = createDefaultUserProfile(stableId);

  const saved = localStorage.getItem('bb_user_profile');
  if (!saved) return defaultProfile;

  try {
    const parsed = JSON.parse(saved);
    if (parsed && typeof parsed === 'object') {
      const validCoins =
        typeof parsed.coins === 'number' && !isNaN(parsed.coins)
          ? Math.max(0, parsed.coins)
          : 0;
      const validInventory = Array.isArray(parsed.inventory)
        ? Array.from(new Set(parsed.inventory))
        : [...defaultProfile.inventory];

      for (const baseItem of DEFAULT_INVENTORY) {
        if (!validInventory.includes(baseItem)) {
          validInventory.push(baseItem);
        }
      }

      const validEquipped = {
        ...DEFAULT_EQUIPPED,
        ...(parsed.equipped || {}),
        board: parsed.equipped?.board || DEFAULT_EQUIPPED.board,
        tiger: parsed.equipped?.tiger || DEFAULT_EQUIPPED.tiger,
        sheep: parsed.equipped?.sheep || DEFAULT_EQUIPPED.sheep,
      };

      const resolvedAccountId =
        typeof parsed.accountId === 'string' && parsed.accountId.trim()
          ? parsed.accountId.trim()
          : stableId;

      return {
        ...defaultProfile,
        ...parsed,
        coins: validCoins,
        inventory: validInventory,
        equipped: validEquipped,
        accountId: resolvedAccountId,
      };
    }
  } catch {
    // ignore corrupted JSON and fallback to defaultProfile
  }

  return defaultProfile;
}

export function loadInitialMissions(): Mission[] {
  const saved = localStorage.getItem('bb_daily_missions');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // ignore corrupted JSON and fallback
    }
  }
  return DEFAULT_MISSIONS;
}
