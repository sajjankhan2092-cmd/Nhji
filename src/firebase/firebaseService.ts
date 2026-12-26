import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  deleteUser,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocFromServer,
  collection,
  getDocs,
  limit,
  query,
  where,
  serverTimestamp,
  runTransaction,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { EquippedSkins, FriendEntry, UserProfile } from '../types';

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// CRITICAL: Must pass firestoreDatabaseId according to Firebase integration guidelines
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Authentication Provider configured to allow clean account switching
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export type CloudSyncStatus = 'IDLE' | 'SYNCING' | 'SAVED' | 'ERROR' | 'OFFLINE';

export interface AuthErrorInfo {
  code: string;
  message: string;
  recoverable: boolean;
}

// Operation Types for Error Handler
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate Firestore Connection on initialization
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore offline status check:', error.message);
    }
    return false;
  }
}

// Test connection on boot
testConnection().catch(() => {});

// Friendly Bilingual Error Mapper for Firebase Google Popup Auth
export function formatGoogleAuthError(err: any): AuthErrorInfo {
  const code = err?.code || 'auth/unknown';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return {
        code,
        message: 'Google Sign-In popup band ho gaya. Dobara try karne ke liye button par click karein.',
        recoverable: true,
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: 'Pichla login popup cancel ho gaya. Kripya ek baar phir Sign in with Google par click karein.',
        recoverable: true,
      };
    case 'auth/popup-blocked':
      return {
        code,
        message: 'Browser ne Google popup block kar diya hai. Popup allow karein ya app ko naye tab mein kholein.',
        recoverable: true,
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        message: 'Is preview domain par Google Sign-In authorized nahi hai. Kripya Firebase Auth authorized domains check karein.',
        recoverable: false,
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: 'Internet connection slow ya offline hai. Network check karke dobara try karein.',
        recoverable: true,
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        message: 'Yeh email kisi aur login method se linked hai. Kripya usi account se sign in karein.',
        recoverable: false,
      };
    default:
      return {
        code,
        message: 'Google Sign-In complete nahi ho saka. Kripya internet check karke dobara try karein.',
        recoverable: true,
      };
  }
}

// Login with Google Popup
export async function loginWithGoogle(): Promise<FirebaseUser | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err: any) {
    console.warn('Google Sign-In popup notice:', err?.code || err);
    throw err;
  }
}

// Sign Out
export async function logoutUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch (err) {
    console.error('Logout error:', err);
  }
}

const DEFAULT_INVENTORY = [
  'board_artisan_inlay',
  'board_default',
  'tiger_default',
  'sheep_default',
];

const DEFAULT_EQUIPPED: EquippedSkins = {
  board: 'board_artisan_inlay',
  tiger: 'tiger_default',
  sheep: 'sheep_default',
};

const ALLOWED_EQUIPPED_KEYS: (keyof EquippedSkins)[] = [
  'board',
  'tiger',
  'sheep',
  'move_effect',
  'capture_effect',
  'victory_effect',
  'profile_frame',
  'profile_bg',
  'title',
  'emote',
  'chat_theme',
  'timer_skin',
  'sound_pack',
];

// Safely serialize avatar URL or preset ID without corrupting base64 data URIs or exceeding UTF-8 byte limits
function sanitizePhotoURLForCloud(avatarData: string | null | undefined): string {
  if (!avatarData || typeof avatarData !== 'string') return '';
  const trimmed = avatarData.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    const byteLen = typeof TextEncoder !== 'undefined'
      ? new TextEncoder().encode(trimmed).length
      : trimmed.length * 2;
    return byteLen <= 480 && trimmed.length <= 480 ? trimmed : '';
  }
  if (trimmed.startsWith('avatar_')) {
    return trimmed.slice(0, 64);
  }
  // Never slice base64 image strings into Firestore (keeps them local-only and prevents broken images)
  return '';
}

function isValidLoadedAvatar(val: unknown): val is string {
  if (typeof val !== 'string' || !val.trim()) return false;
  if (val.startsWith('https://') || val.startsWith('http://') || val.startsWith('avatar_')) {
    return true;
  }
  return false;
}

function sanitizeStringList(list: unknown, maxLen: number): string[] {
  if (!Array.isArray(list)) return [];
  const cleaned: string[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    if (typeof item === 'string' && item.trim()) {
      const val = item.trim().slice(0, 64);
      if (!seen.has(val)) {
        seen.add(val);
        cleaned.push(val);
        if (cleaned.length >= maxLen) break;
      }
    }
  }
  return cleaned;
}

function sanitizeNumberList(list: unknown, maxLen: number): number[] {
  if (!Array.isArray(list)) return [];
  const cleaned: number[] = [];
  const seen = new Set<number>();
  for (const item of list) {
    if (typeof item === 'number' && Number.isFinite(item) && item >= 0) {
      const val = Math.floor(item);
      if (!seen.has(val)) {
        seen.add(val);
        cleaned.push(val);
        if (cleaned.length >= maxLen) break;
      }
    }
  }
  return cleaned;
}

function sanitizeEquipped(equipped?: Partial<EquippedSkins> | null): EquippedSkins {
  const result: EquippedSkins = { ...DEFAULT_EQUIPPED };
  if (!equipped || typeof equipped !== 'object') return result;

  for (const key of ALLOWED_EQUIPPED_KEYS) {
    const val = equipped[key];
    if (typeof val === 'string' && val.trim()) {
      result[key] = val.trim().slice(0, 64);
    }
  }
  return result;
}

// Deterministic non-PII Player Friend Code (format: BB-XXXXXX)
export function generateFriendCode(seed: string): string {
  const clean = (seed || 'BAGHBAKRI').trim();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 16777619) >>> 0;
    h2 = (Math.imul(h2 ^ ch, 2654435761) + i) >>> 0;
  }
  let code = '';
  for (let i = 0; i < 6; i++) {
    const mixed = ((h1 >>> (i * 5)) ^ (h2 >>> ((5 - i) * 4))) >>> 0;
    code += alphabet[mixed % alphabet.length];
  }
  return `BB-${code}`;
}

export function normalizeFriendCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('BB-')) return cleaned.slice(0, 12);
  if (cleaned.startsWith('BB') && cleaned.length === 8) {
    return `BB-${cleaned.slice(2)}`;
  }
  return `BB-${cleaned.replace(/-/g, '').slice(0, 6)}`;
}

// --- GLOBAL UNIQUE USERNAME NORMALIZATION, VALIDATION & ATOMIC CLAIM ---

export function normalizeGameName(raw: string): { display: string; normalized: string } {
  const display = (raw || '').trim().replace(/\s+/g, ' ');
  const normalized = display.toLowerCase();
  return { display, normalized };
}

export function validateGameName(raw: string): {
  valid: boolean;
  error?: string;
  display: string;
  normalized: string;
} {
  const { display, normalized } = normalizeGameName(raw);
  const charCount = Array.from(display).length;
  if (charCount < 3) {
    return {
      valid: false,
      error: 'Game name kam se kam 3 characters ka hona chahiye.',
      display,
      normalized,
    };
  }
  if (charCount > 18) {
    return {
      valid: false,
      error: 'Game name 18 characters se zyada nahi ho sakta.',
      display,
      normalized,
    };
  }
  return { valid: true, display, normalized };
}

export async function computeUsernameKey(normalizedName: string): Promise<string> {
  const input = normalizedName.trim().toLowerCase();
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const bytes = new TextEncoder().encode(input);
      const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
      return `u_${hex}`;
    }
  } catch {
    // Fall through to deterministic fallback hash
  }
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  let h3 = 0x85ebca6b;
  let h4 = 0xc2b2ae35;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 2654435761) >>> 0;
    h3 = Math.imul(h3 ^ (c * 31), 2246822519) >>> 0;
    h4 = Math.imul(h4 ^ (c ^ (i << 3)), 3266489917) >>> 0;
  }
  return `u_${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}${h3
    .toString(16)
    .padStart(8, '0')}${h4.toString(16).padStart(8, '0')}`;
}

export async function checkUsernameAvailability(
  rawName: string,
  currentUid?: string
): Promise<{
  available: boolean;
  error?: string;
  nameKey?: string;
  display?: string;
  normalized?: string;
}> {
  const validation = validateGameName(rawName);
  if (!validation.valid) {
    return {
      available: false,
      error: validation.error,
      display: validation.display,
      normalized: validation.normalized,
    };
  }

  const nameKey = await computeUsernameKey(validation.normalized);
  try {
    const snap = await getDoc(doc(db, 'usernames', nameKey));
    if (!snap.exists()) {
      return {
        available: true,
        nameKey,
        display: validation.display,
        normalized: validation.normalized,
      };
    }
    const existingData = snap.data();
    if (currentUid && existingData?.userId === currentUid) {
      return {
        available: true,
        nameKey,
        display: validation.display,
        normalized: validation.normalized,
      };
    }
    return {
      available: false,
      error: 'Yeh naam pehle se kisi aur player ke paas hai. Koi aur unique naam chunein.',
      nameKey,
      display: validation.display,
      normalized: validation.normalized,
    };
  } catch (err) {
    console.warn('Username availability check error:', err);
    return {
      available: false,
      error: 'Availability check nahi ho saki. Internet check karke dobara try karein.',
      nameKey,
      display: validation.display,
      normalized: validation.normalized,
    };
  }
}

// Build an authoritative UserProfile directly from restored cloud data (reinstall / same Gmail)
export function buildRestoredCloudProfile(
  cloudProfile: Partial<UserProfile>,
  fbUser: FirebaseUser
): UserProfile {
  const targetAccountId = `google:${fbUser.uid}`;
  const inventory = sanitizeStringList(
    [...DEFAULT_INVENTORY, ...(cloudProfile.inventory || [])],
    100
  );
  const equipped = sanitizeEquipped(cloudProfile.equipped);
  const wins = Math.max(0, Math.floor(cloudProfile.wins || 0));
  const gamesPlayed = Math.max(wins, Math.floor(cloudProfile.gamesPlayed || 0));

  return {
    name: (cloudProfile.name || fbUser.displayName || 'Player').slice(0, 50),
    avatarData:
      (isValidLoadedAvatar(cloudProfile.avatarData) ? cloudProfile.avatarData : null) ||
      fbUser.photoURL ||
      null,
    coins:
      typeof cloudProfile.coins === 'number' && !isNaN(cloudProfile.coins)
        ? Math.max(0, Math.floor(cloudProfile.coins))
        : 0,
    inventory,
    equipped,
    favoriteSkins: sanitizeStringList(cloudProfile.favoriteSkins, 50),
    royalPassLevel: Math.min(100, Math.max(1, Math.floor(cloudProfile.royalPassLevel || 1))),
    royalPassXp: Math.max(0, Math.floor(cloudProfile.royalPassXp || 0)),
    claimedFreeLevels: sanitizeNumberList(cloudProfile.claimedFreeLevels, 60),
    claimedEliteLevels: sanitizeNumberList(cloudProfile.claimedEliteLevels, 60),
    isElitePassUnlocked: Boolean(cloudProfile.isElitePassUnlocked),
    unlockedAvatars: sanitizeStringList(cloudProfile.unlockedAvatars, 50),
    unlockedFrames: sanitizeStringList(cloudProfile.unlockedFrames, 50),
    equippedFrame: cloudProfile.equippedFrame,
    equippedTitle: cloudProfile.equippedTitle,
    equippedBg: cloudProfile.equippedBg,
    wins,
    gamesPlayed,
    goatsCaptured: Math.max(0, Math.floor(cloudProfile.goatsCaptured || 0)),
    eloRating: Math.min(5000, Math.max(100, Math.floor(cloudProfile.eloRating || 1000))),
    loginStreak: Math.min(365, Math.max(0, Math.floor(cloudProfile.loginStreak || 0))),
    lastStreakDate: cloudProfile.lastStreakDate,
    campaignLevel: Math.min(50, Math.max(0, Math.floor(cloudProfile.campaignLevel || 0))),
    solvedPuzzles: sanitizeStringList(cloudProfile.solvedPuzzles, 60),
    tournamentsWon: Math.max(0, Math.floor(cloudProfile.tournamentsWon || 0)),
    tutorialCompleted: Boolean(cloudProfile.tutorialCompleted),
    friendCode: cloudProfile.friendCode || generateFriendCode(fbUser.uid),
    nameLocked: Boolean(cloudProfile.nameLocked),
    usernameKey: cloudProfile.usernameKey,
    loginProvider: 'GOOGLE',
    loginEmail: fbUser.email || undefined,
    accountId: targetAccountId,
  };
}

// Atomically claim a globally unique username and create/lock the user's cloud profile
export async function claimUniqueUsernameAndSaveProfile(
  uid: string,
  fbUser: FirebaseUser,
  rawName: string,
  chosenAvatar: string | null,
  existingCloudProfile?: Partial<UserProfile> | null
): Promise<UserProfile> {
  const validation = validateGameName(rawName);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid game name.');
  }

  const nameKey = await computeUsernameKey(validation.normalized);
  const friendCode = existingCloudProfile?.friendCode || generateFriendCode(uid);

  const baseProfile: UserProfile = existingCloudProfile
    ? buildRestoredCloudProfile(existingCloudProfile, fbUser)
    : {
        name: validation.display,
        avatarData: chosenAvatar || fbUser.photoURL || null,
        coins: 0,
        inventory: [...DEFAULT_INVENTORY],
        equipped: { ...DEFAULT_EQUIPPED },
        favoriteSkins: [],
        royalPassLevel: 1,
        royalPassXp: 0,
        claimedFreeLevels: [],
        claimedEliteLevels: [],
        isElitePassUnlocked: false,
        unlockedAvatars: chosenAvatar && chosenAvatar.startsWith('avatar_') ? [chosenAvatar] : [],
        unlockedFrames: [],
        wins: 0,
        gamesPlayed: 0,
        goatsCaptured: 0,
        eloRating: 1000,
        loginStreak: 0,
        campaignLevel: 0,
        solvedPuzzles: [],
        tournamentsWon: 0,
        tutorialCompleted: false,
        friendCode,
        loginProvider: 'GOOGLE',
        loginEmail: fbUser.email || undefined,
        accountId: `google:${uid}`,
      };

  const finalProfile: UserProfile = {
    ...baseProfile,
    name: validation.display,
    avatarData: chosenAvatar || baseProfile.avatarData || fbUser.photoURL || null,
    unlockedAvatars:
      chosenAvatar && chosenAvatar.startsWith('avatar_')
        ? sanitizeStringList([...(baseProfile.unlockedAvatars || []), chosenAvatar], 50)
        : baseProfile.unlockedAvatars || [],
    friendCode,
    nameLocked: true,
    usernameKey: nameKey,
    loginProvider: 'GOOGLE',
    loginEmail: fbUser.email || baseProfile.loginEmail,
    accountId: `google:${uid}`,
  };

  const cleanPhoto = sanitizePhotoURLForCloud(finalProfile.avatarData);
  const cleanEquipped = sanitizeEquipped(finalProfile.equipped);
  const cleanInventory = sanitizeStringList(
    [...DEFAULT_INVENTORY, ...(finalProfile.inventory || [])],
    100
  );
  const cleanWins = Math.max(0, Math.floor(finalProfile.wins || 0));
  const cleanGamesPlayed = Math.max(cleanWins, Math.floor(finalProfile.gamesPlayed || 0));

  const userPayload: Record<string, any> = {
    uid,
    displayName: finalProfile.name,
    photoURL: cleanPhoto,
    coins: Math.max(0, Math.floor(finalProfile.coins)),
    level: Math.min(100, Math.max(1, Math.floor(finalProfile.royalPassLevel || 1))),
    xp: Math.max(0, Math.floor(finalProfile.royalPassXp || 0)),
    wins: cleanWins,
    losses: Math.max(0, cleanGamesPlayed - cleanWins),
    gamesPlayed: cleanGamesPlayed,
    tigersTrapped: cleanWins,
    goatsCaptured: Math.max(0, Math.floor(finalProfile.goatsCaptured || 0)),
    eloRating: Math.min(5000, Math.max(100, Math.floor(finalProfile.eloRating || 1000))),
    loginStreak: Math.min(365, Math.max(0, Math.floor(finalProfile.loginStreak || 0))),
    campaignLevel: Math.min(50, Math.max(0, Math.floor(finalProfile.campaignLevel || 0))),
    solvedPuzzles: sanitizeStringList(finalProfile.solvedPuzzles, 60),
    tournamentsWon: Math.max(0, Math.floor(finalProfile.tournamentsWon || 0)),
    tutorialCompleted: Boolean(finalProfile.tutorialCompleted),
    activeTheme: String(cleanEquipped.board || 'board_artisan_inlay').slice(0, 64),
    activeSkin: String(cleanEquipped.tiger || 'tiger_default').slice(0, 64),
    inventory: cleanInventory,
    equipped: cleanEquipped,
    favoriteSkins: sanitizeStringList(finalProfile.favoriteSkins, 50),
    claimedFreeLevels: sanitizeNumberList(finalProfile.claimedFreeLevels, 60),
    claimedEliteLevels: sanitizeNumberList(finalProfile.claimedEliteLevels, 60),
    isElitePassUnlocked: Boolean(finalProfile.isElitePassUnlocked),
    unlockedAvatars: sanitizeStringList(finalProfile.unlockedAvatars, 50),
    unlockedFrames: sanitizeStringList(finalProfile.unlockedFrames, 50),
    friendCode,
    nameLocked: true,
    usernameKey: nameKey,
    updatedAt: serverTimestamp(),
  };

  if (finalProfile.lastStreakDate) userPayload.lastStreakDate = finalProfile.lastStreakDate.slice(0, 20);
  if (finalProfile.equippedFrame) userPayload.equippedFrame = finalProfile.equippedFrame.slice(0, 64);
  if (finalProfile.equippedTitle) userPayload.equippedTitle = finalProfile.equippedTitle.slice(0, 64);
  if (finalProfile.equippedBg) userPayload.equippedBg = finalProfile.equippedBg.slice(0, 64);

  const usernameRef = doc(db, 'usernames', nameKey);
  const userDocRef = doc(db, 'users', uid);

  await runTransaction(db, async (tx) => {
    const usernameSnap = await tx.get(usernameRef);
    if (usernameSnap.exists() && usernameSnap.data()?.userId !== uid) {
      throw new Error('USERNAME_TAKEN');
    }

    if (!usernameSnap.exists()) {
      tx.set(usernameRef, {
        nameKey,
        normalizedName: validation.normalized,
        displayName: validation.display,
        userId: uid,
        createdAt: serverTimestamp(),
      });
    }

    tx.set(userDocRef, userPayload);
  });

  // Also sync public leaderboard and O(1) friendCode lookup directory
  try {
    await setDoc(doc(db, 'leaderboard', uid), {
      userId: uid,
      displayName: finalProfile.name,
      photoURL: cleanPhoto,
      coins: userPayload.coins,
      level: userPayload.level,
      wins: cleanWins,
      eloRating: userPayload.eloRating,
      friendCode,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Leaderboard sync after name claim notice:', err);
  }

  try {
    await setDoc(doc(db, 'friendCodes', friendCode), {
      code: friendCode,
      userId: uid,
      displayName: finalProfile.name,
      photoURL: cleanPhoto,
      eloRating: userPayload.eloRating,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Friend code sync after name claim notice:', err);
  }

  return finalProfile;
}

// Smart Progress Merge: Preserves guest/offline progress when linking to Google,
// while isolating accounts cleanly when switching between two different Google accounts.
export function mergeProfilesSmart(
  localProfile: UserProfile,
  cloudProfile: Partial<UserProfile> | null,
  fbUser: FirebaseUser
): UserProfile {
  const targetAccountId = `google:${fbUser.uid}`;
  const isSwitchingGoogleAccount =
    localProfile.loginProvider === 'GOOGLE' &&
    Boolean(localProfile.accountId) &&
    localProfile.accountId !== targetAccountId;

  const baseLocal: UserProfile = isSwitchingGoogleAccount
    ? {
        name: fbUser.displayName || 'Player',
        avatarData: fbUser.photoURL || null,
        coins: 0,
        inventory: [...DEFAULT_INVENTORY],
        equipped: { ...DEFAULT_EQUIPPED },
        favoriteSkins: [],
        royalPassLevel: 1,
        royalPassXp: 0,
        claimedFreeLevels: [],
        claimedEliteLevels: [],
        isElitePassUnlocked: false,
        unlockedAvatars: [],
        unlockedFrames: [],
        gamesPlayed: 0,
        wins: 0,
        goatsCaptured: 0,
      }
    : localProfile;

  const mergedInventory = sanitizeStringList(
    [...DEFAULT_INVENTORY, ...(cloudProfile?.inventory || []), ...(baseLocal.inventory || [])],
    100
  );

  const mergedFavoriteSkins = sanitizeStringList(
    [...(cloudProfile?.favoriteSkins || []), ...(baseLocal.favoriteSkins || [])],
    50
  );

  const mergedClaimedFree = sanitizeNumberList(
    [...(cloudProfile?.claimedFreeLevels || []), ...(baseLocal.claimedFreeLevels || [])],
    60
  );

  const mergedClaimedElite = sanitizeNumberList(
    [...(cloudProfile?.claimedEliteLevels || []), ...(baseLocal.claimedEliteLevels || [])],
    60
  );

  const mergedUnlockedAvatars = sanitizeStringList(
    [...(cloudProfile?.unlockedAvatars || []), ...(baseLocal.unlockedAvatars || [])],
    50
  );

  const mergedUnlockedFrames = sanitizeStringList(
    [...(cloudProfile?.unlockedFrames || []), ...(baseLocal.unlockedFrames || [])],
    50
  );

  const mergedEquipped = sanitizeEquipped({
    ...baseLocal.equipped,
    ...(cloudProfile?.equipped || {}),
  });

  const localCoins =
    typeof baseLocal.coins === 'number' && !isNaN(baseLocal.coins) ? Math.max(0, baseLocal.coins) : 0;
  const cloudCoins =
    typeof cloudProfile?.coins === 'number' && !isNaN(cloudProfile.coins)
      ? Math.max(0, cloudProfile.coins)
      : null;

  // When switching Google accounts or cloud exists for same account, take max so progress is never lost
  const mergedCoins =
    cloudCoins !== null
      ? isSwitchingGoogleAccount
        ? cloudCoins
        : Math.max(cloudCoins, localCoins)
      : localCoins;

  const mergedWins = Math.max(cloudProfile?.wins || 0, baseLocal.wins || 0);
  const mergedGamesPlayed = Math.max(
    cloudProfile?.gamesPlayed || 0,
    baseLocal.gamesPlayed || 0,
    mergedWins
  );
  const mergedGoatsCaptured = Math.max(
    cloudProfile?.goatsCaptured || 0,
    baseLocal.goatsCaptured || 0
  );
  const mergedLevel = Math.min(
    100,
    Math.max(1, cloudProfile?.royalPassLevel || 1, baseLocal.royalPassLevel || 1)
  );
  const mergedXp = Math.max(cloudProfile?.royalPassXp || 0, baseLocal.royalPassXp || 0);

  const resolvedName = cloudProfile?.nameLocked
    ? cloudProfile.name || 'Player'
    : (cloudProfile?.name && cloudProfile.name !== 'Player' ? cloudProfile.name : null) ||
      fbUser.displayName ||
      (baseLocal.name && baseLocal.name !== 'Player' ? baseLocal.name : null) ||
      'Player';

  const resolvedAvatar =
    (isValidLoadedAvatar(cloudProfile?.avatarData) ? cloudProfile?.avatarData : null) ||
    fbUser.photoURL ||
    baseLocal.avatarData ||
    null;

  const mergedSolvedPuzzles = sanitizeStringList(
    [...(cloudProfile?.solvedPuzzles || []), ...(baseLocal.solvedPuzzles || [])],
    60
  );

  return {
    ...baseLocal,
    name: resolvedName.slice(0, 50),
    avatarData: resolvedAvatar,
    coins: mergedCoins,
    inventory: mergedInventory,
    equipped: mergedEquipped,
    favoriteSkins: mergedFavoriteSkins,
    royalPassLevel: mergedLevel,
    royalPassXp: mergedXp,
    claimedFreeLevels: mergedClaimedFree,
    claimedEliteLevels: mergedClaimedElite,
    isElitePassUnlocked: Boolean(cloudProfile?.isElitePassUnlocked || baseLocal.isElitePassUnlocked),
    unlockedAvatars: mergedUnlockedAvatars,
    unlockedFrames: mergedUnlockedFrames,
    equippedFrame: cloudProfile?.equippedFrame || baseLocal.equippedFrame,
    equippedTitle: cloudProfile?.equippedTitle || baseLocal.equippedTitle,
    equippedBg: cloudProfile?.equippedBg || baseLocal.equippedBg,
    wins: mergedWins,
    gamesPlayed: mergedGamesPlayed,
    goatsCaptured: mergedGoatsCaptured,
    eloRating: Math.max(cloudProfile?.eloRating || 1000, baseLocal.eloRating || 1000),
    loginStreak: Math.max(cloudProfile?.loginStreak || 0, baseLocal.loginStreak || 0),
    lastStreakDate: cloudProfile?.lastStreakDate || baseLocal.lastStreakDate,
    campaignLevel: Math.max(cloudProfile?.campaignLevel || 0, baseLocal.campaignLevel || 0),
    solvedPuzzles: mergedSolvedPuzzles,
    tournamentsWon: Math.max(cloudProfile?.tournamentsWon || 0, baseLocal.tournamentsWon || 0),
    tutorialCompleted: Boolean(cloudProfile?.tutorialCompleted || baseLocal.tutorialCompleted),
    friendCode: cloudProfile?.friendCode || generateFriendCode(fbUser.uid),
    nameLocked: Boolean(cloudProfile?.nameLocked || baseLocal.nameLocked),
    usernameKey: cloudProfile?.usernameKey || baseLocal.usernameKey,
    loginProvider: 'GOOGLE',
    loginEmail: fbUser.email || baseLocal.loginEmail,
    accountId: targetAccountId,
  };
}

// Sync Complete User Profile to Firestore & Public Leaderboard
export async function syncUserProfileToFirestore(
  uid: string,
  profile: UserProfile
): Promise<void> {
  if (!uid) return;

  const userPath = `users/${uid}`;
  const leaderboardPath = `leaderboard/${uid}`;

  const safeInt = (val: unknown, min: number, max: number | null, fallback: number): number => {
    const n = typeof val === 'number' ? val : Number(val);
    if (!Number.isFinite(n)) return fallback;
    const floored = Math.floor(n);
    if (floored < min) return min;
    if (max !== null && floored > max) return max;
    return floored;
  };

  const cleanName = (profile.name || 'Player').trim().slice(0, 50) || 'Player';
  const cleanPhoto = sanitizePhotoURLForCloud(profile.avatarData);
  const cleanCoins = safeInt(profile.coins, 0, null, 0);
  const cleanLevel = safeInt(profile.royalPassLevel, 1, 100, 1);
  const cleanXp = safeInt(profile.royalPassXp, 0, null, 0);
  const cleanWins = safeInt(profile.wins, 0, null, 0);
  const cleanGamesPlayed = Math.max(cleanWins, safeInt(profile.gamesPlayed, 0, null, 0));
  const cleanLosses = Math.max(0, cleanGamesPlayed - cleanWins);
  const cleanGoatsCaptured = safeInt(profile.goatsCaptured, 0, null, 0);
  const cleanEquipped = sanitizeEquipped(profile.equipped);
  const cleanInventory = sanitizeStringList(
    [...DEFAULT_INVENTORY, ...(profile.inventory || [])],
    100
  );

  const cleanElo = safeInt(profile.eloRating, 100, 5000, 1000);
  const cleanStreak = safeInt(profile.loginStreak, 0, 365, 0);
  const cleanCampaign = safeInt(profile.campaignLevel, 0, 50, 0);
  const cleanTournaments = safeInt(profile.tournamentsWon, 0, null, 0);

  const cleanFriendCode = (profile.friendCode || generateFriendCode(uid)).trim().toUpperCase().slice(0, 20);

  const userData: Record<string, any> = {
    uid,
    displayName: cleanName,
    photoURL: cleanPhoto,
    coins: cleanCoins,
    level: cleanLevel,
    xp: cleanXp,
    wins: cleanWins,
    losses: cleanLosses,
    gamesPlayed: cleanGamesPlayed,
    tigersTrapped: cleanWins,
    goatsCaptured: cleanGoatsCaptured,
    eloRating: cleanElo,
    loginStreak: cleanStreak,
    campaignLevel: cleanCampaign,
    solvedPuzzles: sanitizeStringList(profile.solvedPuzzles, 60),
    tournamentsWon: cleanTournaments,
    tutorialCompleted: Boolean(profile.tutorialCompleted),
    activeTheme: String(cleanEquipped.board || 'board_artisan_inlay').slice(0, 64),
    activeSkin: String(cleanEquipped.tiger || 'tiger_default').slice(0, 64),
    inventory: cleanInventory,
    equipped: cleanEquipped,
    favoriteSkins: sanitizeStringList(profile.favoriteSkins, 50),
    claimedFreeLevels: sanitizeNumberList(profile.claimedFreeLevels, 60),
    claimedEliteLevels: sanitizeNumberList(profile.claimedEliteLevels, 60),
    isElitePassUnlocked: Boolean(profile.isElitePassUnlocked),
    unlockedAvatars: sanitizeStringList(profile.unlockedAvatars, 50),
    unlockedFrames: sanitizeStringList(profile.unlockedFrames, 50),
    friendCode: cleanFriendCode,
    updatedAt: serverTimestamp(),
  };

  if (typeof profile.nameLocked === 'boolean') {
    userData.nameLocked = profile.nameLocked;
  }
  if (typeof profile.usernameKey === 'string' && (profile.usernameKey.length > 0 || profile.nameLocked)) {
    userData.usernameKey = profile.usernameKey.slice(0, 128);
  }
  if (profile.lastStreakDate && typeof profile.lastStreakDate === 'string') {
    userData.lastStreakDate = profile.lastStreakDate.slice(0, 20);
  }
  if (profile.equippedFrame && typeof profile.equippedFrame === 'string') {
    userData.equippedFrame = profile.equippedFrame.slice(0, 64);
  }
  if (profile.equippedTitle && typeof profile.equippedTitle === 'string') {
    userData.equippedTitle = profile.equippedTitle.slice(0, 64);
  }
  if (profile.equippedBg && typeof profile.equippedBg === 'string') {
    userData.equippedBg = profile.equippedBg.slice(0, 64);
  }

  if (!uid || !auth.currentUser || auth.currentUser.uid !== uid) return;

  const userDocRef = doc(db, 'users', uid);
  let existingData: Record<string, any> | null = null;
  let preReadCode: string | null = null;
  try {
    const existingSnap = await getDoc(userDocRef);
    if (existingSnap.exists()) {
      existingData = existingSnap.data();
    }
  } catch (preErr: any) {
    preReadCode = preErr?.code || preErr?.message || 'read_err';
  }

  let effectiveName = cleanName;
  if (existingData?.nameLocked === true) {
    if (typeof existingData.displayName === 'string' && existingData.displayName.length > 0) {
      effectiveName = existingData.displayName;
    }
    userData.displayName = effectiveName;
    userData.nameLocked = true;
    if ('usernameKey' in existingData) {
      userData.usernameKey = existingData.usernameKey;
    }
  }

  const allowedKeys = new Set([
    'uid', 'displayName', 'photoURL', 'coins', 'level', 'xp',
    'wins', 'losses', 'gamesPlayed', 'tigersTrapped', 'goatsCaptured',
    'eloRating', 'loginStreak', 'lastStreakDate', 'campaignLevel',
    'solvedPuzzles', 'tournamentsWon', 'tutorialCompleted',
    'activeTheme', 'activeSkin', 'inventory', 'equipped', 'favoriteSkins',
    'claimedFreeLevels', 'claimedEliteLevels', 'isElitePassUnlocked',
    'unlockedAvatars', 'unlockedFrames', 'equippedFrame', 'equippedTitle',
    'equippedBg', 'friendCode', 'nameLocked', 'usernameKey', 'updatedAt',
  ]);
  const canonicalEqual = (a: unknown, b: unknown): boolean => {
    if (a === b) return true;
    if (typeof a !== typeof b || a === null || b === null) return false;
    if (Array.isArray(a) || Array.isArray(b)) {
      if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
      return a.every((v, i) => canonicalEqual(v, b[i]));
    }
    if (typeof a === 'object' && typeof b === 'object') {
      const aObj = a as Record<string, unknown>;
      const bObj = b as Record<string, unknown>;
      const aKeys = Object.keys(aObj).sort();
      const bKeys = Object.keys(bObj).sort();
      if (aKeys.length !== bKeys.length) return false;
      return aKeys.every((k, i) => k === bKeys[i] && canonicalEqual(aObj[k], bObj[k]));
    }
    return false;
  };

  const extHasOnlyAllowed = existingData
    ? Object.keys(existingData).every((k) => allowedKeys.has(k))
    : false;
  const useUpdateDoc = Boolean(existingData && existingData.uid === uid && extHasOnlyAllowed);
  const removedKeysForWrite = existingData
    ? Object.keys(existingData).filter((k) => !(k in userData))
    : [];

  let updatePatch: Record<string, any> | null = null;
  if (useUpdateDoc && existingData) {
    const patch: Record<string, any> = {};
    for (const k of Object.keys(userData)) {
      if (k === 'uid' || k === 'updatedAt') continue;
      if (!(k in existingData) || !canonicalEqual(existingData[k], userData[k])) {
        patch[k] = userData[k];
      }
    }
    if (Object.keys(patch).length === 0 && removedKeysForWrite.length === 0) {
      // Skip no-op write to avoid unnecessary Firestore writes and update errors
      return;
    }
    if (Object.keys(patch).length > 0 && removedKeysForWrite.length === 0) {
      patch.updatedAt = serverTimestamp();
      updatePatch = patch;
    }
  }

  try {
    if (updatePatch) {
      await updateDoc(userDocRef, updatePatch);
    } else if (useUpdateDoc) {
      const { uid: _immutableUid, ...updatePayload } = userData;
      await updateDoc(userDocRef, updatePayload);
    } else {
      await setDoc(userDocRef, userData);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  // Sync non-PII summary to global public leaderboard
  const leaderboardData = {
    userId: uid,
    displayName: effectiveName.slice(0, 50),
    photoURL: cleanPhoto,
    coins: cleanCoins,
    level: cleanLevel,
    wins: cleanWins,
    eloRating: cleanElo,
    friendCode: cleanFriendCode,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'leaderboard', uid), leaderboardData);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, leaderboardPath);
  }

  // Sync O(1) non-PII friend code directory entry
  try {
    await setDoc(doc(db, 'friendCodes', cleanFriendCode), {
      code: cleanFriendCode,
      userId: uid,
      displayName: cleanName,
      photoURL: cleanPhoto,
      eloRating: cleanElo,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Friend code directory sync notice:', err);
  }
}

// Load Complete User Profile from Firestore
export async function loadUserProfileFromFirestore(
  uid: string
): Promise<Partial<UserProfile> | null> {
  if (!uid) return null;
  const path = `users/${uid}`;

  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();

    const loadedInventory = sanitizeStringList(data.inventory, 100);
    const loadedEquipped = sanitizeEquipped({
      ...(data.equipped || {}),
      board: data.equipped?.board || data.activeTheme || 'board_artisan_inlay',
      tiger: data.equipped?.tiger || data.activeSkin || 'tiger_default',
      sheep: data.equipped?.sheep || 'sheep_default',
    });

    const wins = typeof data.wins === 'number' && data.wins >= 0 ? data.wins : 0;
    const losses = typeof data.losses === 'number' && data.losses >= 0 ? data.losses : 0;
    const gamesPlayed =
      typeof data.gamesPlayed === 'number' && data.gamesPlayed >= wins
        ? data.gamesPlayed
        : wins + losses;

    return {
      name: typeof data.displayName === 'string' && data.displayName ? data.displayName : 'Player',
      avatarData: isValidLoadedAvatar(data.photoURL) ? data.photoURL : null,
      coins: typeof data.coins === 'number' && data.coins >= 0 ? data.coins : 0,
      inventory: loadedInventory.length > 0 ? loadedInventory : [...DEFAULT_INVENTORY],
      equipped: loadedEquipped,
      favoriteSkins: sanitizeStringList(data.favoriteSkins, 50),
      royalPassLevel: typeof data.level === 'number' && data.level >= 1 ? data.level : 1,
      royalPassXp: typeof data.xp === 'number' && data.xp >= 0 ? data.xp : 0,
      claimedFreeLevels: sanitizeNumberList(data.claimedFreeLevels, 60),
      claimedEliteLevels: sanitizeNumberList(data.claimedEliteLevels, 60),
      isElitePassUnlocked: Boolean(data.isElitePassUnlocked),
      unlockedAvatars: sanitizeStringList(data.unlockedAvatars, 50),
      unlockedFrames: sanitizeStringList(data.unlockedFrames, 50),
      equippedFrame: typeof data.equippedFrame === 'string' ? data.equippedFrame : undefined,
      equippedTitle: typeof data.equippedTitle === 'string' ? data.equippedTitle : undefined,
      equippedBg: typeof data.equippedBg === 'string' ? data.equippedBg : undefined,
      wins,
      gamesPlayed,
      goatsCaptured: typeof data.goatsCaptured === 'number' ? data.goatsCaptured : 0,
      eloRating: typeof data.eloRating === 'number' ? data.eloRating : 1000,
      loginStreak: typeof data.loginStreak === 'number' ? data.loginStreak : 0,
      lastStreakDate: typeof data.lastStreakDate === 'string' ? data.lastStreakDate : undefined,
      campaignLevel: typeof data.campaignLevel === 'number' ? data.campaignLevel : 0,
      solvedPuzzles: sanitizeStringList(data.solvedPuzzles, 60),
      tournamentsWon: typeof data.tournamentsWon === 'number' ? data.tournamentsWon : 0,
      tutorialCompleted: Boolean(data.tutorialCompleted),
      friendCode: typeof data.friendCode === 'string' && data.friendCode ? data.friendCode : generateFriendCode(uid),
      nameLocked: Boolean(data.nameLocked),
      usernameKey: typeof data.usernameKey === 'string' ? data.usernameKey : undefined,
      loginProvider: 'GOOGLE',
      accountId: `google:${uid}`,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    return null;
  }
}

// Save Match History to Subcollection
export async function recordMatchInFirestore(
  uid: string,
  matchData: {
    opponentName: string;
    playerRole: 'TIGER' | 'GOAT';
    winner: 'TIGER' | 'GOAT' | 'DRAW';
    movesCount?: number;
    capturedGoats?: number;
    gameMode?: string;
  }
): Promise<void> {
  if (!uid) return;
  const matchId = `m_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const path = `users/${uid}/matches/${matchId}`;

  const payload = {
    userId: uid,
    opponentName: (matchData.opponentName || 'Opponent').trim().slice(0, 50) || 'Opponent',
    playerRole: matchData.playerRole,
    winner: matchData.winner,
    movesCount: Math.max(0, Math.floor(matchData.movesCount || 0)),
    capturedGoats: Math.min(20, Math.max(0, Math.floor(matchData.capturedGoats || 0))),
    gameMode: (matchData.gameMode || 'Classic').trim().slice(0, 50) || 'Classic',
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'matches', matchId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// Fetch Real Global Leaderboard from Firestore
export interface GlobalLeaderboardPlayer {
  userId: string;
  displayName: string;
  photoURL: string;
  coins: number;
  level: number;
  wins: number;
  eloRating: number;
}

export async function fetchGlobalLeaderboard(): Promise<GlobalLeaderboardPlayer[]> {
  const path = 'leaderboard';
  try {
    // Query satisfies hardened Firestore rule: allow list: if resource.data.wins >= 0;
    const q = query(collection(db, path), where('wins', '>=', 0), limit(50));
    const querySnapshot = await getDocs(q);
    const results: GlobalLeaderboardPlayer[] = [];

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      results.push({
        userId: data.userId || docSnap.id,
        displayName: data.displayName || 'Champion',
        photoURL: isValidLoadedAvatar(data.photoURL) ? data.photoURL : '',
        coins: typeof data.coins === 'number' ? data.coins : 0,
        level: typeof data.level === 'number' ? data.level : 1,
        wins: typeof data.wins === 'number' ? data.wins : 0,
        eloRating: typeof data.eloRating === 'number' ? data.eloRating : 1000,
      });
    });

    // Sort by ELO then wins then coins descending
    results.sort((a, b) => b.eloRating - a.eloRating || b.wins - a.wins || b.coins - a.coins);
    return results;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
    return [];
  }
}

// --- SOCIAL FRIENDS LIST CRUD (Firestore) ---

export async function fetchUserFriends(uid: string): Promise<FriendEntry[]> {
  if (!uid) return [];
  const path = `users/${uid}/friends`;
  try {
    const q = query(collection(db, 'users', uid, 'friends'), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    const list: FriendEntry[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      list.push({
        friendUid: data.friendUid || docSnap.id,
        friendCode: typeof data.friendCode === 'string' ? data.friendCode : undefined,
        displayName: typeof data.displayName === 'string' ? data.displayName : 'Player',
        photoURL: isValidLoadedAvatar(data.photoURL) ? data.photoURL : '',
        eloRating: typeof data.eloRating === 'number' ? data.eloRating : 1000,
        addedAt: data.addedAt?.toMillis ? data.addedAt.toMillis() : Date.now(),
      });
    });
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
    return [];
  }
}

export async function addUserFriend(uid: string, friend: FriendEntry): Promise<void> {
  if (!uid || !friend.friendUid || friend.friendUid === uid) return;
  const cleanFriendId = friend.friendUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!cleanFriendId || cleanFriendId === uid) return;

  const path = `users/${uid}/friends/${cleanFriendId}`;
  const payload: Record<string, any> = {
    userId: uid,
    friendUid: cleanFriendId,
    displayName: (friend.displayName || 'Player').trim().slice(0, 50) || 'Player',
    photoURL: sanitizePhotoURLForCloud(friend.photoURL),
    eloRating: Math.min(5000, Math.max(100, Math.floor(friend.eloRating || 1000))),
    addedAt: serverTimestamp(),
  };
  if (friend.friendCode) {
    payload.friendCode = friend.friendCode.trim().toUpperCase().slice(0, 20);
  }

  try {
    await setDoc(doc(db, 'users', uid, 'friends', cleanFriendId), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeUserFriend(uid: string, friendUid: string): Promise<void> {
  if (!uid || !friendUid) return;
  const cleanFriendId = friendUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!cleanFriendId) return;
  const path = `users/${uid}/friends/${cleanFriendId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'friends', cleanFriendId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function lookupPlayerByFriendCode(rawCode: string): Promise<FriendEntry | null> {
  const code = normalizeFriendCode(rawCode);
  if (!code || code.length < 5) return null;
  const path = `friendCodes/${code}`;
  try {
    const snap = await getDoc(doc(db, 'friendCodes', code));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      friendUid: data.userId,
      friendCode: data.code || code,
      displayName: data.displayName || 'Player',
      photoURL: isValidLoadedAvatar(data.photoURL) ? data.photoURL : '',
      eloRating: typeof data.eloRating === 'number' ? data.eloRating : 1000,
    };
  } catch (err) {
    console.warn('Friend code lookup notice:', err);
    return null;
  }
}

// Play Store Mandatory In-App Account & Cloud Data Deletion
export async function deleteUserCloudAccount(): Promise<void> {
  const current = auth.currentUser;
  if (current) {
    const uid = current.uid;

    // 1. Delete user's match history documents
    try {
      const matchesQ = query(
        collection(db, 'users', uid, 'matches'),
        where('userId', '==', uid),
        limit(100)
      );
      const snap = await getDocs(matchesQ);
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    } catch (err) {
      console.warn('Match cleanup notice during deletion:', err);
    }

    // 1b. Delete user's friends subcollection documents
    try {
      const friendsQ = query(
        collection(db, 'users', uid, 'friends'),
        where('userId', '==', uid),
        limit(100)
      );
      const snap = await getDocs(friendsQ);
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    } catch (err) {
      console.warn('Friends cleanup notice during deletion:', err);
    }

    // 1c. Delete user's friendCode directory entry and username reservation
    try {
      const userSnap = await getDoc(doc(db, 'users', uid));
      const userData = userSnap.exists() ? userSnap.data() : null;
      const codeToDelete =
        typeof userData?.friendCode === 'string' && userData.friendCode
          ? userData.friendCode
          : generateFriendCode(uid);
      await deleteDoc(doc(db, 'friendCodes', codeToDelete)).catch(() => {});
      if (typeof userData?.usernameKey === 'string' && userData.usernameKey) {
        await deleteDoc(doc(db, 'usernames', userData.usernameKey)).catch(() => {});
      }
    } catch (err) {
      console.warn('Friend code / username cleanup notice during deletion:', err);
    }

    // 2. Delete leaderboard document
    try {
      await deleteDoc(doc(db, 'leaderboard', uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `leaderboard/${uid}`);
    }

    // 3. Delete user profile document
    try {
      await deleteDoc(doc(db, 'users', uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
    }

    // 4. Delete Firebase Auth record (falls back to signOut if recent login required)
    try {
      await deleteUser(current);
    } catch {
      await signOut(auth);
    }
  }
}
