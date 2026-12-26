import { UserProfile, Mission, StoreItem } from '../types';
import { getSkinById } from "../data/cosmeticsData";
import { CURATED_THEME_FREE_IDS } from "../data/curatedThemes";
import { STORE_ITEMS } from './gameLogic';

/**
 * Validates and safely adds/subtracts coins from a user profile.
 * Guarantees integer coin amounts, prevents NaN, and caps at minimum 0.
 */
export function safeAddCoins(profile: UserProfile, delta: number): UserProfile {
  const currentCoins = typeof profile.coins === 'number' && !isNaN(profile.coins) ? Math.max(0, profile.coins) : 0;
  const safeDelta = typeof delta === 'number' && !isNaN(delta) ? Math.round(delta) : 0;
  const newCoins = Math.max(0, currentCoins + safeDelta);

  return {
    ...profile,
    coins: newCoins,
  };
}

/**
 * Atomically buys a store item if the user has sufficient coins and does not already own it.
 */
export interface BuyResult {
  success: boolean;
  updatedProfile: UserProfile;
  message: string;
}

export function safeBuyStoreItem(profile: UserProfile, itemId: string): BuyResult {
  const item = getSkinById(itemId);
  if (!item) {
    return { success: false, updatedProfile: profile, message: 'Item not found in store' };
  }

  const currentInventory = Array.isArray(profile.inventory) ? Array.from(new Set(profile.inventory)) : [];
  if (currentInventory.includes(item.id) || item.isDefault || item.price === 0) {
    // Already owned -> just equip
    const equippedUpdates: any = { [item.type]: item.id };
    const extraProfileUpdates: Partial<UserProfile> = {};
    if (item.type === 'profile_frame') {
      extraProfileUpdates.equippedFrame = item.id;
    } else if (item.type === 'title') {
      extraProfileUpdates.equippedTitle = item.name;
    } else if (item.type === 'profile_bg') {
      extraProfileUpdates.equippedBg = item.id;
    }

    return {
      success: true,
      updatedProfile: {
        ...profile,
        ...extraProfileUpdates,
        inventory: Array.from(new Set([...currentInventory, item.id])),
        equipped: { ...profile.equipped, ...equippedUpdates },
      },
      message: `Equipped ${item.name}!`,
    };
  }

  const currentCoins = typeof profile.coins === 'number' && !isNaN(profile.coins) ? Math.max(0, profile.coins) : 0;
  if (currentCoins < item.price) {
    return {
      success: false,
      updatedProfile: profile,
      message: `Insufficient coins. Need 🪙 ${item.price}, but you have 🪙 ${currentCoins}.`,
    };
  }

  const newCoins = Math.max(0, currentCoins - item.price);
  const newInventory = Array.from(new Set([...currentInventory, item.id]));
  const equippedUpdates: any = { [item.type]: item.id };
  const extraProfileUpdates: Partial<UserProfile> = {};
  if (item.type === 'profile_frame') {
    extraProfileUpdates.equippedFrame = item.id;
  } else if (item.type === 'title') {
    extraProfileUpdates.equippedTitle = item.name;
  } else if (item.type === 'profile_bg') {
    extraProfileUpdates.equippedBg = item.id;
  }

  return {
    success: true,
    updatedProfile: {
      ...profile,
      ...extraProfileUpdates,
      coins: newCoins,
      inventory: newInventory,
      equipped: { ...profile.equipped, ...equippedUpdates },
    },
    message: `Successfully purchased and equipped ${item.name}!`,
  };
}

/**
 * Validates item ownership before equipping.
 */
export function safeEquipItem(profile: UserProfile, itemId: string): UserProfile {
  const item = getSkinById(itemId);
  if (!item) return profile;

  const currentInventory = Array.isArray(profile.inventory) ? profile.inventory : [];
  const isDefault = item.isDefault || item.price === 0 || [
    ...CURATED_THEME_FREE_IDS,
    'tiger_classic', 'tiger_default', 'sheep_classic', 'sheep_default',
    'move_golden_trail', 'cap_gold_burst', 'vic_royal_crown',
    'frame_bronze', 'bg_royal_court', 'title_novice_shepherd',
    'emote_laugh_tiger', 'chat_royal_gold', 'timer_royal_sandglass', 'sound_classic_royale'
  ].includes(item.id);
  
  if (!isDefault && !currentInventory.includes(item.id)) {
    return profile;
  }

  const equippedUpdates: any = { [item.type]: item.id };
  const extraProfileUpdates: Partial<UserProfile> = {};
  if (item.type === 'profile_frame') {
    extraProfileUpdates.equippedFrame = item.id;
  } else if (item.type === 'title') {
    extraProfileUpdates.equippedTitle = item.name;
  } else if (item.type === 'profile_bg') {
    extraProfileUpdates.equippedBg = item.id;
  }

  return {
    ...profile,
    ...extraProfileUpdates,
    equipped: {
      ...profile.equipped,
      ...equippedUpdates,
    },
  };
}

/**
 * Equips all items of a collection that the user owns.
 */
export function safeEquipCollection(profile: UserProfile, itemIds: string[]): UserProfile {
  let updated = { ...profile };
  for (const itemId of itemIds) {
    updated = safeEquipItem(updated, itemId);
  }
  return updated;
}

/**
 * Toggles a skin in user's favoriteSkins list
 */
export function toggleFavoriteSkin(profile: UserProfile, skinId: string): UserProfile {
  const favorites = Array.isArray(profile.favoriteSkins) ? [...profile.favoriteSkins] : [];
  const index = favorites.indexOf(skinId);
  if (index > -1) {
    favorites.splice(index, 1);
  } else {
    favorites.push(skinId);
  }
  return {
    ...profile,
    favoriteSkins: favorites,
  };
}

/**
 * Claims a mission reward atomically, preventing duplicate claims.
 */
export interface ClaimMissionResult {
  success: boolean;
  updatedMissions: Mission[];
  updatedProfile: UserProfile;
  rewardAmount: number;
}

export function safeClaimMissionReward(
  missions: Mission[],
  missionId: string,
  profile: UserProfile
): ClaimMissionResult {
  const target = missions.find((m) => m.id === missionId);
  if (!target || target.claimed || target.progress < target.target) {
    return {
      success: false,
      updatedMissions: missions,
      updatedProfile: profile,
      rewardAmount: 0,
    };
  }

  const updatedMissions = missions.map((m) =>
    m.id === missionId ? { ...m, claimed: true } : m
  );

  const updatedProfile = safeAddCoins(profile, target.reward);

  return {
    success: true,
    updatedMissions,
    updatedProfile,
    rewardAmount: target.reward,
  };
}

/**
 * Safely adds an item to inventory without duplicates.
 */
export function safeAddInventoryItem(profile: UserProfile, itemId: string): UserProfile {
  const currentInventory = Array.isArray(profile.inventory) ? Array.from(new Set(profile.inventory)) : [];
  if (currentInventory.includes(itemId)) {
    return profile;
  }
  return {
    ...profile,
    inventory: [...currentInventory, itemId],
  };
}

/**
 * Claims a Royal Pass tier reward atomically.
 */
export interface ClaimPassResult {
  success: boolean;
  updatedProfile: UserProfile;
  message: string;
}

export function safeClaimRoyalPassReward(
  profile: UserProfile,
  level: number,
  isElite: boolean,
  rewardType: 'COINS' | 'ITEM',
  rewardValue: number | string
): ClaimPassResult {
  const userLevel = profile.royalPassLevel || 1;
  if (userLevel < level) {
    return { success: false, updatedProfile: profile, message: `Reach Royal Pass Level ${level} to unlock this reward!` };
  }

  if (isElite && !profile.isElitePassUnlocked) {
    return { success: false, updatedProfile: profile, message: 'Unlock Elite Pass to claim this reward!' };
  }

  const claimedList = isElite ? (profile.claimedEliteLevels || []) : (profile.claimedFreeLevels || []);
  if (claimedList.includes(level)) {
    return { success: false, updatedProfile: profile, message: 'Reward already claimed!' };
  }

  const newClaimedList = Array.from(new Set([...claimedList, level]));
  let updated: UserProfile = {
    ...profile,
    ...(isElite ? { claimedEliteLevels: newClaimedList } : { claimedFreeLevels: newClaimedList }),
  };

  if (rewardType === 'COINS' && typeof rewardValue === 'number') {
    updated = safeAddCoins(updated, rewardValue);
  } else if (rewardType === 'ITEM' && typeof rewardValue === 'string') {
    updated = safeAddInventoryItem(updated, rewardValue);
  }

  return {
    success: true,
    updatedProfile: updated,
    message: `Claimed Level ${level} ${isElite ? 'Elite' : 'Free'} Reward!`,
  };
}
