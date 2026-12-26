export interface RoyalPassRewardItem {
  title: string;
  type: 'COINS' | 'ITEM' | 'CRATE' | 'SPIN' | 'AVATAR' | 'FRAME';
  amount?: number;
  itemId?: string;
  avatarId?: string;
  frameId?: string;
  icon: string;
  previewUrl?: string;
  color: string;
  rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC';
  desc?: string;
}

export type RoyalPassTrack = 'FREE' | 'ROYAL';

export interface RoyalPassReward {
  level: number;
  xpRequired: number;
  freeReward: RoyalPassRewardItem;
  eliteReward: RoyalPassRewardItem;
}

export interface RoyalPassSeason {
  seasonId: string;
  seasonNumber: number;
  seasonName: string;
  seasonSubtitle: string;
  maxLevel: number;
  xpPerLevel: number;
  daysRemaining: number;
  rewards: RoyalPassReward[];
}

export interface AvatarRewardDef {
  id: string;
  name: string;
  emoji: string;
  bgGradient: string;
  borderColor: string;
  rarity: 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC';
}

export interface FrameRewardDef {
  id: string;
  name: string;
  styleClass: string;
  glowColor: string;
  borderColor: string;
  rarity: 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC';
}

// Distinct Anime & Fantasy Profile Avatars
export const PROFILE_AVATARS: Record<string, AvatarRewardDef> = {
  avatar_goku_saiyan: {
    id: 'avatar_goku_saiyan',
    name: 'Goku Super Saiyan ⚡',
    emoji: '⚡',
    bgGradient: 'from-yellow-400 via-amber-500 to-orange-600',
    borderColor: 'border-yellow-300',
    rarity: 'EPIC',
  },
  avatar_naruto_fox: {
    id: 'avatar_naruto_fox',
    name: 'Naruto Nine-Tails Fox 🦊',
    emoji: '🦊',
    bgGradient: 'from-orange-500 via-amber-600 to-red-700',
    borderColor: 'border-orange-400',
    rarity: 'EPIC',
  },
  avatar_luffy_pirate: {
    id: 'avatar_luffy_pirate',
    name: 'Luffy Gear 5 Strawhat 👒',
    emoji: '👒',
    bgGradient: 'from-red-500 via-rose-600 to-purple-800',
    borderColor: 'border-red-400',
    rarity: 'EPIC',
  },
  avatar_gojo_infinity: {
    id: 'avatar_gojo_infinity',
    name: 'Gojo Six-Eyes Sorcerer 👁️',
    emoji: '👁️',
    bgGradient: 'from-cyan-400 via-blue-600 to-indigo-900',
    borderColor: 'border-cyan-300',
    rarity: 'LEGENDARY',
  },
  avatar_demon_slayer: {
    id: 'avatar_demon_slayer',
    name: 'Tanjiro Sun Hashira ⚔️',
    emoji: '⚔️',
    bgGradient: 'from-emerald-500 via-teal-700 to-slate-900',
    borderColor: 'border-emerald-400',
    rarity: 'LEGENDARY',
  },
  avatar_eren_titan: {
    id: 'avatar_eren_titan',
    name: 'Eren Attack Titan Warrior 🥷',
    emoji: '🥷',
    bgGradient: 'from-lime-500 via-emerald-800 to-stone-900',
    borderColor: 'border-lime-400',
    rarity: 'RARE',
  },
  avatar_cyber_ninja: {
    id: 'avatar_cyber_ninja',
    name: 'Cyber Punk Shinobi 🗡️',
    emoji: '🗡️',
    bgGradient: 'from-fuchsia-500 via-purple-700 to-blue-900',
    borderColor: 'border-fuchsia-400',
    rarity: 'RARE',
  },
  avatar_golden_god: {
    id: 'avatar_golden_god',
    name: 'Golden Dragon Emperor 🐉',
    emoji: '🐉',
    bgGradient: 'from-yellow-300 via-amber-500 to-red-600',
    borderColor: 'border-yellow-200',
    rarity: 'MYTHIC',
  },
  avatar_cyber_tiger: {
    id: 'avatar_cyber_tiger',
    name: 'Cyber Tiger Warrior 🐯',
    emoji: '🐯',
    bgGradient: 'from-amber-500 via-orange-600 to-amber-900',
    borderColor: 'border-amber-400',
    rarity: 'RARE',
  },
  avatar_hero_goat: {
    id: 'avatar_hero_goat',
    name: 'Heroic Shield Goat 🐑',
    emoji: '🐑',
    bgGradient: 'from-cyan-500 via-blue-600 to-indigo-900',
    borderColor: 'border-cyan-300',
    rarity: 'RARE',
  },
  avatar_shadow_panther: {
    id: 'avatar_shadow_panther',
    name: 'Shadow Panther Lord 🐆',
    emoji: '🐆',
    bgGradient: 'from-purple-600 via-indigo-800 to-neutral-950',
    borderColor: 'border-purple-400',
    rarity: 'EPIC',
  },
  avatar_phoenix_goat: {
    id: 'avatar_phoenix_goat',
    name: 'Phoenix Fire Goat 🐐',
    emoji: '🐐',
    bgGradient: 'from-red-500 via-orange-500 to-yellow-500',
    borderColor: 'border-yellow-300',
    rarity: 'LEGENDARY',
  },
  avatar_emperor_tiger: {
    id: 'avatar_emperor_tiger',
    name: 'Celestial Emperor Tiger 👑',
    emoji: '👑',
    bgGradient: 'from-yellow-300 via-amber-500 to-red-600',
    borderColor: 'border-yellow-200',
    rarity: 'MYTHIC',
  },
};

// 5 Distinct Profile Frames
export const PROFILE_FRAMES: Record<string, FrameRewardDef> = {
  frame_bronze: {
    id: 'frame_bronze',
    name: 'Bronze Warrior Frame 🥉',
    styleClass: 'ring-4 ring-amber-700/80 border-2 border-amber-600 shadow-[0_0_10px_rgba(180,83,9,0.5)]',
    glowColor: 'shadow-amber-800/40',
    borderColor: 'border-amber-700',
    rarity: 'RARE',
  },
  frame_silver: {
    id: 'frame_silver',
    name: 'Silver Electric Frame 🥈',
    styleClass: 'ring-4 ring-slate-300/90 border-2 border-cyan-400 shadow-[0_0_15px_rgba(148,163,184,0.7)] animate-pulse',
    glowColor: 'shadow-slate-400/50',
    borderColor: 'border-slate-300',
    rarity: 'RARE',
  },
  frame_gold: {
    id: 'frame_gold',
    name: 'Golden Royalty Frame 🥇',
    styleClass: 'ring-4 ring-yellow-400 border-2 border-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.8)]',
    glowColor: 'shadow-yellow-500/60',
    borderColor: 'border-yellow-400',
    rarity: 'EPIC',
  },
  frame_inferno: {
    id: 'frame_inferno',
    name: 'Inferno Flame Frame 🔥',
    styleClass: 'ring-4 ring-orange-500 border-2 border-red-500 shadow-[0_0_25px_rgba(239,68,68,0.9)] animate-pulse',
    glowColor: 'shadow-red-500/80',
    borderColor: 'border-orange-500',
    rarity: 'LEGENDARY',
  },
  frame_diamond: {
    id: 'frame_diamond',
    name: 'Mythic Diamond Frame 💎',
    styleClass: 'ring-4 ring-cyan-300 border-2 border-fuchsia-400 shadow-[0_0_30px_rgba(6,182,212,0.95),0_0_10px_rgba(217,70,239,0.8)] animate-bounce',
    glowColor: 'shadow-cyan-400',
    borderColor: 'border-cyan-300',
    rarity: 'MYTHIC',
  },
};

// Generate full 50 levels with progressive scaling and rich unique item placements
export const ROYAL_PASS_LEVELS: RoyalPassReward[] = Array.from({ length: 50 }, (_, i) => {
  const level = i + 1;
  const xpRequired = level * 100;

  // Progressive coin amounts
  const baseCoinsFree = Math.floor(200 + level * 80);
  const baseCoinsElite = Math.floor(500 + level * 200);

  let freeReward: RoyalPassRewardItem;
  let eliteReward: RoyalPassRewardItem;

  // LEVEL 50 ULTIMATE FINALE
  if (level === 50) {
    freeReward = {
      title: '25,000 Grand Finale Coins 🪙',
      type: 'COINS',
      amount: 25000,
      icon: '🪙',
      color: 'from-amber-400 via-yellow-300 to-amber-500',
      rarity: 'MYTHIC',
      desc: 'Grand Finale Coin Reward for Free Pass Completion!',
    };
    eliteReward = {
      title: '3D Supreme God-King Throne Board 👑',
      type: 'ITEM',
      itemId: 'board_3d_supreme_god_king',
      icon: '👑',
      color: 'from-yellow-300 via-amber-400 to-yellow-100',
      rarity: 'MYTHIC',
      desc: 'The Absolute Apex Royal Pass Grand Finale! 24K Diamond & Celestial Gold Emperor Arena!',
    };
  }
  // LEVEL 1
  else if (level === 1) {
    freeReward = {
      title: '500 Starter Coins 🪙',
      type: 'COINS',
      amount: 500,
      icon: '🪙',
      color: 'from-yellow-500 to-amber-600',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Bronze Warrior Profile Frame 🥉',
      type: 'FRAME',
      frameId: 'frame_bronze',
      icon: '🥉',
      color: 'from-amber-700 to-amber-900',
      rarity: 'RARE',
      desc: 'Metallic Bronze Shield Profile Frame!',
    };
  }
  // LEVEL 2
  else if (level === 2) {
    freeReward = {
      title: 'Lucky Wheel Spin 🎡',
      type: 'SPIN',
      amount: 1,
      icon: '🎡',
      color: 'from-purple-600 to-indigo-500',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Obsidian Mountain Goat Skin 🐐',
      type: 'ITEM',
      itemId: 'sheep_black_goat',
      icon: '🐐',
      color: 'from-slate-700 to-stone-900',
      rarity: 'RARE',
      desc: 'Agile High-Altitude Black Goat Skin!',
    };
  }
  // LEVEL 3
  else if (level === 3) {
    freeReward = {
      title: '800 Coins 🪙',
      type: 'COINS',
      amount: 800,
      icon: '🪙',
      color: 'from-yellow-500 to-amber-600',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Royal Bamboo Grove Board 🎋',
      type: 'ITEM',
      itemId: 'board_bamboo',
      icon: '🎋',
      color: 'from-amber-700 to-emerald-800',
      rarity: 'RARE',
      desc: 'Woven Natural Bamboo Wood Canvas!',
    };
  }
  // LEVEL 4
  else if (level === 4) {
    freeReward = {
      title: '1,000 Coins 🪙',
      type: 'COINS',
      amount: 1000,
      icon: '🪙',
      color: 'from-yellow-500 to-amber-500',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Sabertooth Beast Tiger Skin 🐅',
      type: 'ITEM',
      itemId: 'tiger_sabertooth',
      icon: '🐅',
      color: 'from-amber-600 to-orange-700',
      rarity: 'RARE',
      desc: 'Prehistoric Giant Fanged Tiger!',
    };
  }
  // LEVEL 5
  else if (level === 5) {
    freeReward = {
      title: '1,500 Coins 🪙',
      type: 'COINS',
      amount: 1500,
      icon: '🪙',
      color: 'from-yellow-500 to-amber-500',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: '3D Cyberpunk Neon Grid Board 🏙️',
      type: 'ITEM',
      itemId: 'board_3d_neon_cyberpunk',
      icon: '🏙️',
      color: 'from-fuchsia-600 via-purple-600 to-cyan-500',
      rarity: 'LEGENDARY',
      desc: 'Holographic Synthwave City Grid with Glowing Magenta Laser Tracks!',
    };
  }
  // LEVEL 6
  else if (level === 6) {
    freeReward = {
      title: '1,200 Coins 🪙',
      type: 'COINS',
      amount: 1200,
      icon: '🪙',
      color: 'from-yellow-500 to-amber-600',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Naruto Nine-Tails Fox Pic 🦊',
      type: 'AVATAR',
      avatarId: 'avatar_naruto_fox',
      icon: '🦊',
      color: 'from-orange-500 to-red-600',
      rarity: 'EPIC',
      desc: 'Nine-Tails Chakra Anime Avatar Picture!',
    };
  }
  // LEVEL 7
  else if (level === 7) {
    freeReward = {
      title: '2x Lucky Wheel Spins 🎡',
      type: 'SPIN',
      amount: 2,
      icon: '🎡',
      color: 'from-purple-600 to-indigo-500',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Zen Master Panda Skin 🐼',
      type: 'ITEM',
      itemId: 'sheep_panda',
      icon: '🐼',
      color: 'from-stone-600 to-neutral-900',
      rarity: 'RARE',
      desc: 'Master of Calm Defense Sheep Skin!',
    };
  }
  // LEVEL 8
  else if (level === 8) {
    freeReward = {
      title: '1,500 Coins 🪙',
      type: 'COINS',
      amount: 1500,
      icon: '🪙',
      color: 'from-yellow-500 to-amber-500',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Wooden Mahogany Board 🪵',
      type: 'ITEM',
      itemId: 'board_classic',
      icon: '🪵',
      color: 'from-amber-800 to-stone-900',
      rarity: 'RARE',
      desc: 'Hand-Carved Polished Mahogany Board!',
    };
  }
  // LEVEL 9
  else if (level === 9) {
    freeReward = {
      title: '1,800 Coins 🪙',
      type: 'COINS',
      amount: 1800,
      icon: '🪙',
      color: 'from-yellow-500 to-amber-500',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Silver Electric Profile Frame 🥈',
      type: 'FRAME',
      frameId: 'frame_silver',
      icon: '🥈',
      color: 'from-slate-300 to-cyan-500',
      rarity: 'RARE',
      desc: 'Glowing Electric Silver Profile Frame!',
    };
  }
  // LEVEL 10
  else if (level === 10) {
    freeReward = {
      title: '2,500 Milestone Coins 🪙',
      type: 'COINS',
      amount: 2500,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-400',
      rarity: 'RARE',
      desc: 'Level 10 Milestone Free Reward!',
    };
    eliteReward = {
      title: '3D Supernova Plasma Core Board 🌌',
      type: 'ITEM',
      itemId: 'board_3d_supernova',
      icon: '🌌',
      color: 'from-purple-500 via-fuchsia-500 to-indigo-600',
      rarity: 'MYTHIC',
      desc: 'Ultra-Luxury 3D Stellar Explosion Board with Pulsing Plasma Beams!',
    };
  }
  // LEVEL 11
  else if (level === 11) {
    freeReward = {
      title: '2,000 Coins 🪙',
      type: 'COINS',
      amount: 2000,
      icon: '🪙',
      color: 'from-yellow-500 to-amber-500',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Eren Attack Titan Pic 🥷',
      type: 'AVATAR',
      avatarId: 'avatar_eren_titan',
      icon: '🥷',
      color: 'from-lime-500 to-emerald-800',
      rarity: 'RARE',
      desc: 'Attack Titan Warrior Anime Picture!',
    };
  }
  // LEVEL 12
  else if (level === 12) {
    freeReward = {
      title: 'Mystery Crate 🎁',
      type: 'CRATE',
      icon: '🎁',
      color: 'from-amber-500 to-yellow-400',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Cosmic Spirit Bunny Skin 🐇',
      type: 'ITEM',
      itemId: 'sheep_spirit_rabbit',
      icon: '🐇',
      color: 'from-pink-500 to-purple-700',
      rarity: 'RARE',
      desc: 'Swift Mystical Rabbit Defender Skin!',
    };
  }
  // LEVEL 13
  else if (level === 13) {
    freeReward = {
      title: '2,500 Coins 🪙',
      type: 'COINS',
      amount: 2500,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-400',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Cyber Shinobi Pic 🗡️',
      type: 'AVATAR',
      avatarId: 'avatar_cyber_ninja',
      icon: '🗡️',
      color: 'from-fuchsia-500 to-purple-800',
      rarity: 'RARE',
      desc: 'Neon Cyber Shinobi Profile Picture!',
    };
  }
  // LEVEL 14
  else if (level === 14) {
    freeReward = {
      title: '2x Lucky Wheel Spins 🎡',
      type: 'SPIN',
      amount: 2,
      icon: '🎡',
      color: 'from-purple-600 to-indigo-500',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Imperial Jade Temple Board 💚',
      type: 'ITEM',
      itemId: 'board_emerald',
      icon: '💚',
      color: 'from-emerald-600 to-teal-900',
      rarity: 'EPIC',
      desc: 'Jade Gemstone Board with Gold Lines!',
    };
  }
  // LEVEL 15
  else if (level === 15) {
    freeReward = {
      title: '3,000 Coins 🪙',
      type: 'COINS',
      amount: 3000,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: '3D Imperial Phoenix Altar Board 🦅',
      type: 'ITEM',
      itemId: 'board_3d_phoenix_blaze',
      icon: '🦅',
      color: 'from-amber-500 via-red-500 to-yellow-400',
      rarity: 'LEGENDARY',
      desc: 'Mythic Golden-Red Fiery Altar with Rising Phoenix Solar Wings!',
    };
  }
  // LEVEL 16
  else if (level === 16) {
    freeReward = {
      title: '3,200 Coins 🪙',
      type: 'COINS',
      amount: 3200,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Thunderstrike Beast Tiger Skin ⚡',
      type: 'ITEM',
      itemId: 'tiger_thunder',
      icon: '⚡',
      color: 'from-yellow-400 to-amber-600',
      rarity: 'EPIC',
      desc: 'Electric Lightning Bolt Predator Skin!',
    };
  }
  // LEVEL 17
  else if (level === 17) {
    freeReward = {
      title: '3,500 Coins 🪙',
      type: 'COINS',
      amount: 3500,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Cyber Tiger Warrior Pic 🐯',
      type: 'AVATAR',
      avatarId: 'avatar_cyber_tiger',
      icon: '🐯',
      color: 'from-amber-500 to-orange-700',
      rarity: 'RARE',
      desc: 'Cybernetic Hunter Profile Avatar!',
    };
  }
  // LEVEL 18
  else if (level === 18) {
    freeReward = {
      title: '3,800 Coins 🪙',
      type: 'COINS',
      amount: 3800,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Golden Guardian Ox Skin 🐂',
      type: 'ITEM',
      itemId: 'sheep_gold_ox',
      icon: '🐂',
      color: 'from-amber-400 to-yellow-600',
      rarity: 'RARE',
      desc: 'Armored Golden Ox Fortress Skin!',
    };
  }
  // LEVEL 19
  else if (level === 19) {
    freeReward = {
      title: '2x Mystery Crates 🎁',
      type: 'CRATE',
      icon: '🎁',
      color: 'from-amber-500 to-yellow-400',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Phoenix Fire Goat Pic 🐐',
      type: 'AVATAR',
      avatarId: 'avatar_phoenix_goat',
      icon: '🐐',
      color: 'from-red-500 to-yellow-500',
      rarity: 'LEGENDARY',
      desc: 'Fire Phoenix Goat Anime Picture!',
    };
  }
  // LEVEL 20
  else if (level === 20) {
    freeReward = {
      title: '5,000 Milestone Coins 🪙',
      type: 'COINS',
      amount: 5000,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'RARE',
      desc: 'Level 20 Milestone Free Reward!',
    };
    eliteReward = {
      title: '3D Volcanic Titan Core Board 🌋',
      type: 'ITEM',
      itemId: 'board_3d_volcanic_titan',
      icon: '🌋',
      color: 'from-red-600 via-orange-500 to-amber-600',
      rarity: 'MYTHIC',
      desc: 'Ultra-Luxury 3D Roaring Magma Chamber with Molten Lava Grid!',
    };
  }
  // LEVEL 21
  else if (level === 21) {
    freeReward = {
      title: '4,000 Coins 🪙',
      type: 'COINS',
      amount: 4000,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Inferno Flame Profile Frame 🔥',
      type: 'FRAME',
      frameId: 'frame_inferno',
      icon: '🔥',
      color: 'from-orange-500 to-red-600',
      rarity: 'LEGENDARY',
      desc: 'Fiery Animated Pulsing Flame Frame!',
    };
  }
  // LEVEL 22
  else if (level === 22) {
    freeReward = {
      title: '3x Lucky Wheel Spins 🎡',
      type: 'SPIN',
      amount: 3,
      icon: '🎡',
      color: 'from-purple-600 to-indigo-500',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Midnight Onyx Board 🖤',
      type: 'ITEM',
      itemId: 'board_midnight',
      icon: '🖤',
      color: 'from-cyan-900 to-neutral-950',
      rarity: 'EPIC',
      desc: 'Matte Onyx Surface with Electric Cyan Grid!',
    };
  }
  // LEVEL 23
  else if (level === 23) {
    freeReward = {
      title: '4,500 Coins 🪙',
      type: 'COINS',
      amount: 4500,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Cyber Shield Droid Sheep Skin 🛡️',
      type: 'ITEM',
      itemId: 'sheep_cyber_shield',
      icon: '🛡️',
      color: 'from-cyan-500 to-blue-700',
      rarity: 'EPIC',
      desc: 'High-Tech Forcefield Matrix Defender!',
    };
  }
  // LEVEL 24
  else if (level === 24) {
    freeReward = {
      title: '5,000 Coins 🪙',
      type: 'COINS',
      amount: 5000,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'COMMON',
    };
    eliteReward = {
      title: 'Luffy Gear 5 Strawhat Pic 👒',
      type: 'AVATAR',
      avatarId: 'avatar_luffy_pirate',
      icon: '👒',
      color: 'from-red-500 to-purple-800',
      rarity: 'EPIC',
      desc: 'Sun God Nika Strawhat Anime Picture!',
    };
  }
  // LEVEL 25
  else if (level === 25) {
    freeReward = {
      title: '2x Mystery Crates 🎁',
      type: 'CRATE',
      icon: '🎁',
      color: 'from-amber-500 to-yellow-400',
      rarity: 'RARE',
    };
    eliteReward = {
      title: '3D Starlight Constellation Board 🌟',
      type: 'ITEM',
      itemId: 'board_3d_starlight_palace',
      icon: '🌟',
      color: 'from-indigo-400 via-purple-500 to-cyan-400',
      rarity: 'LEGENDARY',
      desc: 'Shimmering Starlight Galaxy Board with Celestial Zodiac Lines!',
    };
  }
  // LEVEL 26
  else if (level === 26) {
    freeReward = {
      title: '5,500 Coins 🪙',
      type: 'COINS',
      amount: 5500,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Cyber Mech Apex Tiger Skin 🤖',
      type: 'ITEM',
      itemId: 'tiger_cyber',
      icon: '🤖',
      color: 'from-slate-700 to-cyan-900',
      rarity: 'EPIC',
      desc: 'Titanium-Plated Futuristic Cyber Hunter!',
    };
  }
  // LEVEL 27
  else if (level === 27) {
    freeReward = {
      title: '6,000 Coins 🪙',
      type: 'COINS',
      amount: 6000,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Volcanic Lava Board 🌋',
      type: 'ITEM',
      itemId: 'board_lava',
      icon: '🌋',
      color: 'from-red-600 to-orange-800',
      rarity: 'EPIC',
      desc: 'Glowing Fiery Lava Magma Grid!',
    };
  }
  // LEVEL 28
  else if (level === 28) {
    freeReward = {
      title: '3x Lucky Wheel Spins 🎡',
      type: 'SPIN',
      amount: 3,
      icon: '🎡',
      color: 'from-purple-600 to-indigo-500',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Celestial Unicorn Sheep Skin 🦄',
      type: 'ITEM',
      itemId: 'sheep_unicorn',
      icon: '🦄',
      color: 'from-fuchsia-500 to-pink-500',
      rarity: 'EPIC',
      desc: 'Golden Horn Magical Stardust Defender!',
    };
  }
  // LEVEL 29
  else if (level === 29) {
    freeReward = {
      title: '6,500 Coins 🪙',
      type: 'COINS',
      amount: 6500,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Goku Super Saiyan Pic ⚡',
      type: 'AVATAR',
      avatarId: 'avatar_goku_saiyan',
      icon: '⚡',
      color: 'from-yellow-400 to-orange-600',
      rarity: 'EPIC',
      desc: 'Super Saiyan God Aura Anime Picture!',
    };
  }
  // LEVEL 30
  else if (level === 30) {
    freeReward = {
      title: '8,000 Milestone Coins 🪙',
      type: 'COINS',
      amount: 8000,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'EPIC',
      desc: 'Level 30 Milestone Free Reward!',
    };
    eliteReward = {
      title: '3D Hyper Quantum Portal Board 🌀',
      type: 'ITEM',
      itemId: 'board_3d_quantum_nexus',
      icon: '🌀',
      color: 'from-teal-400 via-cyan-400 to-blue-500',
      rarity: 'MYTHIC',
      desc: 'Ultra-Luxury 3D Quantum Gateway with Swirling Energy Vortex!',
    };
  }
  // LEVEL 31
  else if (level === 31) {
    freeReward = {
      title: '7,000 Coins 🪙',
      type: 'COINS',
      amount: 7000,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Titan Armored Ram Sheep Skin 🐏',
      type: 'ITEM',
      itemId: 'sheep_mecha_ram',
      icon: '🐏',
      color: 'from-stone-600 to-neutral-900',
      rarity: 'LEGENDARY',
      desc: 'Unstoppable Steel-Horned Battle Ram!',
    };
  }
  // LEVEL 32
  else if (level === 32) {
    freeReward = {
      title: '4x Lucky Wheel Spins 🎡',
      type: 'SPIN',
      amount: 4,
      icon: '🎡',
      color: 'from-purple-600 to-indigo-500',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Tanjiro Sun Hashira Pic ⚔️',
      type: 'AVATAR',
      avatarId: 'avatar_demon_slayer',
      icon: '⚔️',
      color: 'from-emerald-500 to-slate-900',
      rarity: 'LEGENDARY',
      desc: 'Sun Breathing Demon Slayer Picture!',
    };
  }
  // LEVEL 33
  else if (level === 33) {
    freeReward = {
      title: '7,500 Coins 🪙',
      type: 'COINS',
      amount: 7500,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Gojo Six-Eyes Sorcerer Pic 👁️',
      type: 'AVATAR',
      avatarId: 'avatar_gojo_infinity',
      icon: '👁️',
      color: 'from-cyan-400 to-indigo-900',
      rarity: 'LEGENDARY',
      desc: 'Limitless Six-Eyes Anime Profile Picture!',
    };
  }
  // LEVEL 34
  else if (level === 34) {
    freeReward = {
      title: '8,000 Coins 🪙',
      type: 'COINS',
      amount: 8000,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Royal Golden Shrine Board 🌟',
      type: 'ITEM',
      itemId: 'board_gold',
      icon: '🌟',
      color: 'from-amber-300 to-yellow-600',
      rarity: 'LEGENDARY',
      desc: 'Imperial Shrine Board with Gilded Gold Leaf!',
    };
  }
  // LEVEL 35
  else if (level === 35) {
    freeReward = {
      title: '3x Mystery Crates 🎁',
      type: 'CRATE',
      icon: '🎁',
      color: 'from-amber-500 to-yellow-400',
      rarity: 'EPIC',
    };
    eliteReward = {
      title: '3D Emerald Dragon Temple Board 🐉',
      type: 'ITEM',
      itemId: 'board_3d_emerald_dragon_altar',
      icon: '🐉',
      color: 'from-emerald-500 via-teal-400 to-emerald-700',
      rarity: 'MYTHIC',
      desc: 'Ancient Sacred Jade Altar with Glowing Dragon Fire Mist!',
    };
  }
  // LEVEL 36
  else if (level === 36) {
    freeReward = {
      title: '8,500 Coins 🪙',
      type: 'COINS',
      amount: 8500,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Golden Phoenix Sheep Skin 🐤',
      type: 'ITEM',
      itemId: 'sheep_phoenix',
      icon: '🐤',
      color: 'from-yellow-400 to-orange-600',
      rarity: 'LEGENDARY',
      desc: 'Fiery Immortal Rebirth Bird Skin!',
    };
  }
  // LEVEL 37
  else if (level === 37) {
    freeReward = {
      title: '9,000 Coins 🪙',
      type: 'COINS',
      amount: 9000,
      icon: '🪙',
      color: 'from-amber-500 to-yellow-300',
      rarity: 'RARE',
    };
    eliteReward = {
      title: 'Celestial Emperor Tiger Pic 👑',
      type: 'AVATAR',
      avatarId: 'avatar_emperor_tiger',
      icon: '👑',
      color: 'from-amber-300 to-red-600',
      rarity: 'MYTHIC',
      desc: 'Celestial Sovereign Emperor Tiger Avatar!',
    };
  }
  // LEVEL 38
  else if (level === 38) {
    freeReward = {
      title: '5x Lucky Wheel Spins 🎡',
      type: 'SPIN',
      amount: 5,
      icon: '🎡',
      color: 'from-purple-600 to-indigo-500',
      rarity: 'EPIC',
    };
    eliteReward = {
      title: 'Inferno Fire Tiger Skin 🔥',
      type: 'ITEM',
      itemId: 'tiger_inferno',
      icon: '🔥',
      color: 'from-red-500 to-orange-600',
      rarity: 'LEGENDARY',
      desc: 'Flame-Engulfed Fiery Apex Predator!',
    };
  }
  // LEVEL 39
  else if (level === 39) {
    freeReward = {
      title: '10,000 Coins 🪙',
      type: 'COINS',
      amount: 10000,
      icon: '🪙',
      color: 'from-amber-400 to-yellow-200',
      rarity: 'EPIC',
    };
    eliteReward = {
      title: 'Golden Dragon Emperor Pic 🐉',
      type: 'AVATAR',
      avatarId: 'avatar_golden_god',
      icon: '🐉',
      color: 'from-yellow-300 via-amber-500 to-red-600',
      rarity: 'MYTHIC',
      desc: 'Supreme Mythic Golden Dragon Anime Picture!',
    };
  }
  // LEVEL 40
  else if (level === 40) {
    freeReward = {
      title: '12,000 Milestone Coins 🪙',
      type: 'COINS',
      amount: 12000,
      icon: '🪙',
      color: 'from-amber-400 to-yellow-200',
      rarity: 'MYTHIC',
      desc: 'Level 40 Milestone Free Reward!',
    };
    eliteReward = {
      title: '3D Abyssal Kraken Realm Board 🦑',
      type: 'ITEM',
      itemId: 'board_3d_abyssal_kraken',
      icon: '🦑',
      color: 'from-cyan-500 via-blue-600 to-indigo-700',
      rarity: 'MYTHIC',
      desc: 'Ultra-Luxury 3D Bioluminescent Ocean Abyss with Wave Lights!',
    };
  }
  // LEVEL 45
  else if (level === 45) {
    freeReward = {
      title: '15,000 Coins 🪙',
      type: 'COINS',
      amount: 15000,
      icon: '🪙',
      color: 'from-amber-400 to-yellow-200',
      rarity: 'MYTHIC',
    };
    eliteReward = {
      title: '3D Solaris Sun Emperor Board ☀️',
      type: 'ITEM',
      itemId: 'board_3d_solaris_emperor',
      icon: '☀️',
      color: 'from-amber-300 via-yellow-400 to-amber-600',
      rarity: 'MYTHIC',
      desc: 'Imperial Solar Throne Board Crafted with Radiant Gold Leaf & Divine Aura!',
    };
  }
  // LEVEL 48
  else if (level === 48) {
    freeReward = {
      title: '5x Lucky Wheel Spins 🎡',
      type: 'SPIN',
      amount: 5,
      icon: '🎡',
      color: 'from-purple-600 to-indigo-500',
      rarity: 'EPIC',
    };
    eliteReward = {
      title: 'Mythic Diamond Profile Frame 💎',
      type: 'FRAME',
      frameId: 'frame_diamond',
      icon: '💎',
      color: 'from-cyan-300 via-fuchsia-400 to-blue-500',
      rarity: 'MYTHIC',
      desc: 'Shimmering Cosmic Diamond Border Frame!',
    };
  }
  // LEVEL 49
  else if (level === 49) {
    freeReward = {
      title: '20,000 Coins 🪙',
      type: 'COINS',
      amount: 20000,
      icon: '🪙',
      color: 'from-amber-400 to-yellow-200',
      rarity: 'MYTHIC',
    };
    eliteReward = {
      title: 'Demon King Ravana Tiger Skin 👹',
      type: 'ITEM',
      itemId: 'tiger_demon',
      icon: '👹',
      color: 'from-yellow-300 via-amber-500 to-red-600',
      rarity: 'MYTHIC',
      desc: 'Dark Mythical Demon Overlord Tiger Skin!',
    };
  }
  // STANDARD LEVEL FILLERS (if any other level)
  else {
    const isRare = level > 20;
    const isEpic = level > 35;

    freeReward = {
      title: `${baseCoinsFree} Coins`,
      type: level % 4 === 0 ? 'SPIN' : 'COINS',
      amount: level % 4 === 0 ? 1 : baseCoinsFree,
      icon: level % 4 === 0 ? '🎡' : '🪙',
      color: isEpic ? 'from-amber-500 to-yellow-300' : isRare ? 'from-amber-600 to-yellow-400' : 'from-yellow-600 to-amber-500',
      rarity: isEpic ? 'EPIC' : isRare ? 'RARE' : 'COMMON',
    };

    eliteReward = {
      title: `${baseCoinsElite} Elite Coins`,
      type: level % 5 === 0 ? 'CRATE' : 'COINS',
      amount: baseCoinsElite,
      icon: level % 5 === 0 ? '🎁' : '⚡',
      color: isEpic ? 'from-purple-600 to-indigo-500' : isRare ? 'from-blue-600 to-cyan-400' : 'from-blue-700 to-indigo-600',
      rarity: isEpic ? 'LEGENDARY' : isRare ? 'EPIC' : 'RARE',
    };
  }

  return {
    level,
    xpRequired,
    freeReward,
    eliteReward,
  };
});

export const CURRENT_SEASON: RoyalPassSeason = {
  seasonId: 'season_1_royal_dynasty',
  seasonNumber: 1,
  seasonName: 'Season 1: Royal Dynasty',
  seasonSubtitle: 'Celestial Tiger & Emperor Sovereign',
  maxLevel: 50,
  xpPerLevel: 100,
  daysRemaining: 42,
  rewards: ROYAL_PASS_LEVELS,
};

export const ROYAL_PASS_ITEM_IDS = new Set<string>(
  ROYAL_PASS_LEVELS.flatMap((lvl) => {
    const ids: string[] = [];
    if (lvl.freeReward.type === 'ITEM' && lvl.freeReward.itemId) ids.push(lvl.freeReward.itemId);
    if (lvl.eliteReward.type === 'ITEM' && lvl.eliteReward.itemId) ids.push(lvl.eliteReward.itemId);
    return ids;
  })
);

