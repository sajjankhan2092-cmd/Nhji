import { useState, useEffect, useRef, useCallback } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { UserProfile } from '../types';
import {
  auth,
  CloudSyncStatus,
  formatGoogleAuthError,
  loadUserProfileFromFirestore,
  loginWithGoogle,
  logoutUser,
  mergeProfilesSmart,
  syncUserProfileToFirestore,
} from '../firebase/firebaseService';
import { sound } from '../utils/audio';
import { createDefaultUserProfile, getOrCreateStablePlayerId } from '../utils/profileStorage';

interface UseCloudAuthOptions {
  user: UserProfile;
  userRef: React.MutableRefObject<UserProfile>;
  setUser: React.Dispatch<React.SetStateAction<UserProfile>>;
  showStatusToast: (msg: string) => void;
  onCloseEditProfile: () => void;
}

export function useCloudAuth({
  user,
  userRef,
  setUser,
  showStatusToast,
  onCloseEditProfile,
}: UseCloudAuthOptions) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('IDLE');
  const cloudHydratedUidRef = useRef<string | null>(null);

  const syncProfileToCloud = useCallback(
    async (uid: string, profile: UserProfile, notify = false) => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setCloudSyncStatus('OFFLINE');
        if (notify) showStatusToast('Internet offline hai — cloud save nahi ho paya.');
        return;
      }
      setCloudSyncStatus('SYNCING');
      try {
        await syncUserProfileToFirestore(uid, profile);
        setCloudSyncStatus('SAVED');
        if (notify) showStatusToast('Cloud save confirm ho gaya!');
      } catch {
        setCloudSyncStatus('ERROR');
        if (notify) showStatusToast('Cloud save fail hua — Retry karke check karein.');
      }
    },
    [showStatusToast]
  );

  // Sync Firebase Google Auth session & cloud profile on load and sign-in
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      setFirebaseUser(fbUser);

      if (!fbUser) {
        cloudHydratedUidRef.current = null;
        setCloudSyncStatus('IDLE');
        return;
      }

      try {
        const cloudProfile = await loadUserProfileFromFirestore(fbUser.uid);
        if (!active) return;
        const merged = mergeProfilesSmart(userRef.current, cloudProfile, fbUser);
        cloudHydratedUidRef.current = fbUser.uid;
        setUser(merged);
        if (fbUser.emailVerified) {
          syncProfileToCloud(fbUser.uid, merged, false).catch(() => {});
        }
      } catch (err) {
        setCloudSyncStatus('ERROR');
        console.warn('Cloud profile load notice:', err);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [syncProfileToCloud, setUser, userRef]);

  const handleGoogleSignIn = useCallback(async () => {
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const signedInUser = await loginWithGoogle();
      if (signedInUser) {
        setIsLoginModalOpen(false);
        sound.play('win');
      }
    } catch (err) {
      const info = formatGoogleAuthError(err);
      setAuthError(info.message);
    } finally {
      setAuthBusy(false);
    }
  }, [authBusy]);

  const handleSignOut = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      cloudHydratedUidRef.current = null;
      setFirebaseUser(null);
      onCloseEditProfile();
      const stableId = getOrCreateStablePlayerId();
      setUser(createDefaultUserProfile(stableId, { loginProvider: 'GUEST' }));
    }
  }, [onCloseEditProfile, setUser]);

  const syncRealPlayerRank = useCallback(
    (profile: UserProfile) => {
      const cleanName = (profile.name || '').trim();
      const gamesPlayed = profile.gamesPlayed || 0;
      const wins = profile.wins || 0;
      if (!cleanName || (cleanName === 'Player' && gamesPlayed === 0 && wins === 0)) {
        return;
      }

      const playerId = profile.accountId || getOrCreateStablePlayerId();
      const level = Math.min(
        100,
        Math.max(1, profile.royalPassLevel || Math.floor((profile.royalPassXp || 0) / 100) + 1)
      );

      fetch('/api/leaderboard/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId,
          displayName: cleanName,
          avatarData: profile.avatarData,
          equippedFrame: profile.equippedFrame,
          wins,
          gamesPlayed: Math.max(wins, gamesPlayed),
          goatsCaptured: profile.goatsCaptured || 0,
          coins: profile.coins || 0,
          level,
          eloRating: profile.eloRating || 1000,
          isEliteUnlocked: Boolean(profile.isElitePassUnlocked),
        }),
      }).catch(() => {});

      if (
        auth.currentUser &&
        auth.currentUser.emailVerified &&
        cloudHydratedUidRef.current === auth.currentUser.uid
      ) {
        syncProfileToCloud(auth.currentUser.uid, profile, false).catch(() => {});
      }
    },
    [syncProfileToCloud]
  );

  // Local persistence, audio sound-pack sync, and 1s debounced leaderboard/cloud auto-save
  useEffect(() => {
    try {
      localStorage.setItem('bb_user_profile', JSON.stringify(user));
    } catch {
      // ignore storage quota errors
    }
    if (user.equipped && (user.equipped as { sound_pack?: string }).sound_pack) {
      sound.setSoundPack((user.equipped as { sound_pack: string }).sound_pack);
    }

    const syncTimer = setTimeout(() => {
      syncRealPlayerRank(user);
    }, 1000);

    return () => clearTimeout(syncTimer);
  }, [user, syncRealPlayerRank]);

  // Auto-retry cloud save automatically when internet reconnects
  useEffect(() => {
    const handleOnlineRetry = () => {
      if (
        auth.currentUser &&
        auth.currentUser.emailVerified &&
        cloudHydratedUidRef.current === auth.currentUser.uid
      ) {
        syncProfileToCloud(auth.currentUser.uid, userRef.current, false).catch(() => {});
      }
    };
    window.addEventListener('online', handleOnlineRetry);
    return () => window.removeEventListener('online', handleOnlineRetry);
  }, [syncProfileToCloud, userRef]);

  const retryCloudSyncNow = useCallback(() => {
    if (auth.currentUser && auth.currentUser.emailVerified) {
      syncProfileToCloud(auth.currentUser.uid, userRef.current, true).catch(() => {});
    }
  }, [syncProfileToCloud, userRef]);

  return {
    firebaseUser,
    isLoginModalOpen,
    setIsLoginModalOpen,
    authBusy,
    authError,
    setAuthError,
    cloudSyncStatus,
    handleGoogleSignIn,
    handleSignOut,
    syncProfileToCloud,
    syncRealPlayerRank,
    retryCloudSyncNow,
  };
}
