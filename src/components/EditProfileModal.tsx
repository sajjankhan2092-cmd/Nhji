import React, { useState } from 'react';
import { UserProfile } from '../types';
import { PROFILE_AVATARS, PROFILE_FRAMES } from '../utils/royalPassData';
import { UserProfileAvatar } from './UserProfileAvatar';
import { X, User, Sparkles, Upload, Link as LinkIcon, Trophy, Swords, Target, Award, Pencil, LogOut, Cloud, RefreshCw, AlertCircle } from 'lucide-react';
import { GoogleLogoIcon } from './GoogleSignInModal';
import { sound } from '../utils/audio';
import { CloudSyncStatus } from '../firebase/firebaseService';

interface EditProfileModalProps {
  isOpen: boolean;
  user: UserProfile;
  onClose: () => void;
  onSaveProfile: (updates: Partial<UserProfile>) => void;
  isGoogleSignedIn?: boolean;
  cloudSyncStatus?: CloudSyncStatus;
  onRetryCloudSync?: () => void;
  onOpenGoogleSignIn?: () => void;
  onSignOut?: () => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  user,
  onClose,
  onSaveProfile,
  isGoogleSignedIn = false,
  cloudSyncStatus = 'IDLE',
  onRetryCloudSync,
  onOpenGoogleSignIn,
  onSignOut,
}) => {
  const [nameInput, setNameInput] = useState<string>(user.name || 'Player');
  const hasCustomPhoto =
    Boolean(user.avatarData) &&
    (user.avatarData!.startsWith('data:image') || user.avatarData!.startsWith('http'));

  const [selectedAvatarId, setSelectedAvatarId] = useState<string | null>(
    user.avatarData && !hasCustomPhoto ? user.avatarData : 'avatar_goku_saiyan'
  );
  const [customImageUrl, setCustomImageUrl] = useState<string>(
    hasCustomPhoto && user.avatarData ? user.avatarData : ''
  );
  const [selectedFrameId, setSelectedFrameId] = useState<string>(user.equippedFrame || 'frame_bronze');
  const [activeTab, setActiveTab] = useState<'PREDEFINED' | 'FRAMES' | 'CUSTOM'>(
    hasCustomPhoto ? 'CUSTOM' : 'PREDEFINED'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const wasOpenRef = React.useRef(false);
  const autoSaveTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedKeyRef = React.useRef<string>('');
  const latestDraftRef = React.useRef<{
    name: string;
    avatarData: string | null;
    equippedFrame: string;
  } | null>(null);

  const buildDraftPayload = React.useCallback(
    (
      rawName: string,
      rawAvatarId: string | null,
      rawCustomUrl: string,
      rawFrameId: string,
      tab: 'PREDEFINED' | 'FRAMES' | 'CUSTOM'
    ) => {
      const cleanName = user.nameLocked
        ? (user.name || 'Player')
        : (rawName.trim().slice(0, 18) || 'Player');
      let finalAvatarData: string | null = rawAvatarId;
      if ((tab === 'CUSTOM' || tab === 'FRAMES') && rawCustomUrl.trim()) {
        finalAvatarData = rawCustomUrl.trim();
      }
      return {
        name: cleanName,
        avatarData: finalAvatarData,
        equippedFrame: rawFrameId,
      };
    },
    [user.name, user.nameLocked]
  );

  const commitDraft = React.useCallback(
    (payload: { name: string; avatarData: string | null; equippedFrame: string }) => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      const nextKey = JSON.stringify(payload);
      if (nextKey === lastSavedKeyRef.current) return;
      lastSavedKeyRef.current = nextKey;
      onSaveProfile(payload);
    },
    [onSaveProfile]
  );

  const scheduleAutoSave = React.useCallback(
    (payload: { name: string; avatarData: string | null; equippedFrame: string }, delayMs = 1000) => {
      latestDraftRef.current = payload;
      const nextKey = JSON.stringify(payload);
      if (nextKey === lastSavedKeyRef.current) {
        if (autoSaveTimerRef.current) {
          clearTimeout(autoSaveTimerRef.current);
          autoSaveTimerRef.current = null;
        }
        return;
      }
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      if (delayMs <= 0) {
        commitDraft(payload);
        return;
      }
      autoSaveTimerRef.current = setTimeout(() => {
        commitDraft(payload);
      }, delayMs);
    },
    [commitDraft]
  );

  // Sync local draft state only when modal transitions closed -> open so auto-save never interrupts typing
  React.useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const userHasCustomPhoto =
        Boolean(user.avatarData) &&
        (user.avatarData!.startsWith('data:image') || user.avatarData!.startsWith('http'));
      const initialAvatarId =
        user.avatarData && !userHasCustomPhoto ? user.avatarData : 'avatar_goku_saiyan';
      const initialCustomUrl = userHasCustomPhoto && user.avatarData ? user.avatarData : '';
      const initialFrameId = user.equippedFrame || 'frame_bronze';
      const initialTab = userHasCustomPhoto ? 'CUSTOM' : 'PREDEFINED';

      setNameInput(user.name || 'Player');
      setSelectedAvatarId(initialAvatarId);
      setCustomImageUrl(initialCustomUrl);
      setSelectedFrameId(initialFrameId);
      setActiveTab(initialTab);
      setErrorMsg(null);

      const initialPayload = {
        name: user.name || 'Player',
        avatarData: userHasCustomPhoto ? initialCustomUrl : initialAvatarId,
        equippedFrame: initialFrameId,
      };
      lastSavedKeyRef.current = JSON.stringify(initialPayload);
      latestDraftRef.current = initialPayload;
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, user]);

  React.useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
    };
  }, []);

  if (!isOpen) return null;

  const compressImageDataUrl = (rawDataUrl: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxSize = 180;
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const w = Math.max(48, Math.round(img.width * scale));
          const h = Math.max(48, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL('image/jpeg', 0.82);
          resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg('Image file size 5MB se kam honi chahiye.');
        return;
      }
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          const optimized = await compressImageDataUrl(reader.result);
          setCustomImageUrl(optimized);
          setActiveTab('CUSTOM');
          setErrorMsg(null);
          sound.play('click');
          scheduleAutoSave(
            buildDraftPayload(nameInput, selectedAvatarId, optimized, selectedFrameId, 'CUSTOM'),
            0
          );
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCloseModal = () => {
    if (latestDraftRef.current) {
      commitDraft(latestDraftRef.current);
    }
    sound.play('click');
    onClose();
  };

  // Preview object for UserProfileAvatar component
  const tempPreviewUser: UserProfile = {
    ...user,
    name: nameInput.trim() || 'Player',
    avatarData: activeTab === 'CUSTOM' && customImageUrl.trim() ? customImageUrl.trim() : selectedAvatarId,
    equippedFrame: selectedFrameId,
  };

  // Calculate player stats
  const gamesPlayed = user.gamesPlayed || 0;
  const wins = user.wins || 0;
  const winRate = gamesPlayed > 0 ? Math.round((wins / gamesPlayed) * 100) : 0;
  const goatsCaptured = user.goatsCaptured || 0;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 select-none overflow-y-auto">
      <div className="w-full max-w-lg bg-[#fbf7ef] dark:bg-neutral-900 border-2 border-[#d6c7ae] dark:border-amber-500/60 rounded-[32px] p-5 sm:p-6 text-[#1c1712] dark:text-neutral-100 shadow-2xl relative my-auto">
        
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-[#e2d6c1] dark:border-neutral-800 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-500/15 dark:bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-700 dark:text-amber-400">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-[#7c4d0f] dark:text-amber-300 tracking-wide flex items-center gap-1.5">
                <span>Profile</span>
                <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </h2>
              <p className="text-[11px] text-[#6e5f4f] dark:text-neutral-400 font-medium">
                Customize your player name, avatar and frame
              </p>
            </div>
          </div>

          <button
            onClick={handleCloseModal}
            className="w-8 h-8 rounded-full bg-[#efe6d6] hover:bg-[#e5d8c1] dark:bg-neutral-800 dark:hover:bg-neutral-700 text-[#4c3f31] dark:text-neutral-400 dark:hover:text-white flex items-center justify-center transition border border-[#d6c7ae] dark:border-neutral-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Preview Header Card */}
        <div className="p-3.5 bg-[#f3eadb] dark:bg-gradient-to-r dark:from-neutral-950 dark:via-neutral-900 dark:to-neutral-950 border border-[#dfd1ba] dark:border-neutral-800 rounded-2xl flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <UserProfileAvatar user={tempPreviewUser} sizeClassName="w-12 h-12" />
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold text-[#8a5512] dark:text-amber-400 tracking-wider font-mono">
                {isGoogleSignedIn ? 'Google Account' : 'Guest Profile'}
              </span>
              <span className="text-sm font-black text-[#b8770a] dark:text-amber-300 truncate max-w-[200px]">
                {nameInput.trim() || 'Player'}
              </span>
              <span className="text-[10px] text-[#6e5f4f] dark:text-neutral-400 font-mono tabular-nums">
                Coins: {user.coins.toLocaleString()}
              </span>
            </div>
          </div>
          {isGoogleSignedIn && (
            <span
              data-testid="cloud-sync-badge"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold shrink-0 ${
                cloudSyncStatus === 'SAVED'
                  ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                  : cloudSyncStatus === 'SYNCING'
                  ? 'bg-amber-100 border-amber-300 text-amber-800'
                  : cloudSyncStatus === 'ERROR'
                  ? 'bg-rose-100 border-rose-300 text-rose-800'
                  : 'bg-neutral-200 border-neutral-300 text-neutral-700'
              }`}
            >
              {cloudSyncStatus === 'SYNCING' ? (
                <RefreshCw className="w-3 h-3 animate-spin" />
              ) : cloudSyncStatus === 'ERROR' ? (
                <AlertCircle className="w-3 h-3" />
              ) : (
                <Cloud className="w-3 h-3" />
              )}
              <span>
                {cloudSyncStatus === 'SAVED'
                  ? 'Cloud Saved'
                  : cloudSyncStatus === 'SYNCING'
                  ? 'Saving...'
                  : cloudSyncStatus === 'ERROR'
                  ? 'Sync Failed'
                  : cloudSyncStatus === 'OFFLINE'
                  ? 'Offline'
                  : 'Pending Sync'}
              </span>
            </span>
          )}
        </div>

        {/* Google Account Sign-In / Sign-Out Strip */}
        {(onOpenGoogleSignIn || onSignOut) && (
          <div className="mb-4 px-3 py-2.5 rounded-2xl bg-[#f3eadb] border border-[#dfd1ba] flex items-center justify-between gap-2.5">
            {isGoogleSignedIn ? (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-white border border-[#dfd1ba] flex items-center justify-center shrink-0">
                    <GoogleLogoIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#1c1712] truncate">
                      Google Connected
                    </div>
                    {user.friendCode && (
                      <div className="text-[10px] font-mono text-[#7b6b57]">
                        Friend Code: {user.friendCode}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {onRetryCloudSync && cloudSyncStatus === 'ERROR' && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.play('click');
                        onRetryCloudSync();
                      }}
                      data-testid="profile-sync-now-btn"
                      className="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Retry</span>
                    </button>
                  )}
                  {onSignOut && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.play('click');
                        onSignOut();
                      }}
                      data-testid="profile-signout-btn"
                      className="px-2.5 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 border border-rose-300 text-rose-800 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Logout</span>
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-white border border-[#dfd1ba] flex items-center justify-center shrink-0">
                    <GoogleLogoIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#1c1712]">
                      Save Progress Online
                    </div>
                    <div className="text-[10px] text-[#6e5f4f] truncate">
                      Sign in with Google for Cloud Save
                    </div>
                  </div>
                </div>
                {onOpenGoogleSignIn && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.play('click');
                      onClose();
                      onOpenGoogleSignIn();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-50 border border-[#d6c7ae] text-[#1c1712] text-[11px] font-extrabold shrink-0 transition cursor-pointer shadow-sm"
                  >
                    Sign In
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {/* Section 1: Editable Player Name (Placed front & center) */}
        <div className="space-y-1.5 mb-4 p-3 rounded-2xl bg-[#f3eadb] dark:bg-neutral-950 border border-[#dfd1ba] dark:border-amber-500/30">
          <div className="flex items-center justify-between text-xs font-bold text-[#3c3024] dark:text-amber-300">
            <label htmlFor="profile-player-name-input" className="flex items-center gap-1.5">
              <Pencil className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Edit Player Name</span>
            </label>
            <span className="text-[10px] font-mono text-[#8a5512] dark:text-amber-400 tabular-nums">
              {nameInput.trim().length}/18
            </span>
          </div>

          <input
            id="profile-player-name-input"
            type="text"
            maxLength={18}
            disabled={Boolean(user.nameLocked)}
            value={nameInput}
            onChange={(e) => {
              const nextName = e.target.value;
              setNameInput(nextName);
              scheduleAutoSave(
                buildDraftPayload(nextName, selectedAvatarId, customImageUrl, selectedFrameId, activeTab),
                1000
              );
            }}
            onBlur={() => {
              commitDraft(
                buildDraftPayload(nameInput, selectedAvatarId, customImageUrl, selectedFrameId, activeTab)
              );
            }}
            placeholder="Apna game naam likhein..."
            className={`w-full bg-[#fbf7ef] dark:bg-neutral-900 border-2 border-[#d6c7ae] dark:border-neutral-700 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#1c1712] dark:text-amber-200 placeholder-[#8f7e6a] dark:placeholder-neutral-500 focus:outline-none transition ${
              user.nameLocked ? 'opacity-70 cursor-not-allowed' : ''
            }`}
          />
          <p className="text-[10px] text-[#6e5f4f] dark:text-neutral-400">
            {user.nameLocked
              ? 'Yeh unique username account ke saath locked hai aur badla nahi ja sakta.'
              : 'Yeh naam menu mein golden colour mein dikhega. Badalte hi auto-save ho jata hai.'}
          </p>
        </div>

        {/* Player Career Stats Section */}
        <div className="mb-4 bg-[#f3eadb] p-3 rounded-2xl border border-[#dfd1ba]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono font-bold text-[#8a5512] uppercase tracking-widest flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-amber-600" /> Career Player Stats
            </span>
            <span className="text-[9px] font-mono text-[#7b6b57]">Battle Summary</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {/* Total Games */}
            <div className="p-2 bg-[#fbf7ef] rounded-xl border border-[#e2d6c1] flex flex-col items-center justify-center text-center">
              <div className="flex items-center gap-1 text-sky-700 text-[10px] font-bold">
                <Swords className="w-3 h-3" /> Games
              </div>
              <div className="text-sm font-black font-mono text-[#1c1712] mt-0.5">
                {gamesPlayed}
              </div>
            </div>

            {/* Total Wins */}
            <div className="p-2 bg-[#fbf7ef] rounded-xl border border-[#e2d6c1] flex flex-col items-center justify-center text-center">
              <div className="flex items-center gap-1 text-amber-700 text-[10px] font-bold">
                <Trophy className="w-3 h-3" /> Wins
              </div>
              <div className="text-sm font-black font-mono text-[#92540d] mt-0.5">
                {wins}
              </div>
            </div>

            {/* Win Rate */}
            <div className="p-2 bg-[#fbf7ef] rounded-xl border border-[#e2d6c1] flex flex-col items-center justify-center text-center">
              <div className="flex items-center gap-1 text-emerald-700 text-[10px] font-bold">
                <Target className="w-3 h-3" /> Win Rate
              </div>
              <div className="text-sm font-black font-mono text-emerald-700 mt-0.5">
                {winRate}%
              </div>
            </div>

            {/* Goats Captured */}
            <div className="p-2 bg-[#fbf7ef] rounded-xl border border-[#e2d6c1] flex flex-col items-center justify-center text-center">
              <div className="flex items-center gap-1 text-rose-700 text-[10px] font-bold">
                <span>🐐</span> Captured
              </div>
              <div className="text-sm font-black font-mono text-rose-700 mt-0.5">
                {goatsCaptured}
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Avatar Selection Tabs */}
        <div className="space-y-2 mb-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#3c3024]">Choose Avatar Image</span>
            <div className="flex gap-1 bg-[#efe6d6] p-1 rounded-xl border border-[#d6c7ae]">
              <button
                type="button"
                onClick={() => {
                  sound.play('click');
                  setActiveTab('PREDEFINED');
                }}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                  activeTab === 'PREDEFINED'
                    ? 'bg-amber-500 text-[#120e09] font-black shadow-sm'
                    : 'text-[#6d5d4b] hover:text-[#1c1712]'
                }`}
              >
                Characters
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.play('click');
                  setActiveTab('FRAMES');
                }}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                  activeTab === 'FRAMES'
                    ? 'bg-amber-500 text-[#120e09] font-black shadow-sm'
                    : 'text-[#6d5d4b] hover:text-[#1c1712]'
                }`}
              >
                👑 Frames
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.play('click');
                  setActiveTab('CUSTOM');
                }}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                  activeTab === 'CUSTOM'
                    ? 'bg-amber-500 text-[#120e09] font-black shadow-sm'
                    : 'text-[#6d5d4b] hover:text-[#1c1712]'
                }`}
              >
                Custom
              </button>
            </div>
          </div>

          {/* TAB 1: PREDEFINED AVATAR GRID */}
          {activeTab === 'PREDEFINED' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1 p-2 bg-[#f3eadb] rounded-2xl border border-[#dfd1ba]">
              {Object.values(PROFILE_AVATARS).map((av) => {
                const isSelected = selectedAvatarId === av.id && activeTab === 'PREDEFINED';

                return (
                  <button
                    type="button"
                    key={av.id}
                    onClick={() => {
                      sound.play('click');
                      setSelectedAvatarId(av.id);
                      setErrorMsg(null);
                      scheduleAutoSave(
                        buildDraftPayload(nameInput, av.id, customImageUrl, selectedFrameId, 'PREDEFINED'),
                        0
                      );
                    }}
                    className={`p-2.5 rounded-2xl border-2 flex items-center gap-2.5 transition-all text-left relative overflow-hidden cursor-pointer ${
                      isSelected
                        ? 'bg-amber-100 border-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.35)] scale-[1.02]'
                        : 'bg-[#fbf7ef] border-[#e2d6c1] hover:border-amber-500/60'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl bg-gradient-to-br ${av.bgGradient} border ${av.borderColor} flex items-center justify-center text-lg shrink-0 shadow-sm`}
                    >
                      <span>{av.emoji}</span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-[#1c1712] truncate leading-tight">
                        {av.name.split(' ')[0]}
                      </div>
                      <div className="text-[9px] font-mono text-[#6e5f4f] truncate">
                        {av.rarity}
                      </div>
                    </div>

                    {isSelected && (
                      <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-amber-500 text-[#120e09] flex items-center justify-center text-[10px] font-black shadow-sm">
                        ✓
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* TAB 2: PROFILE FRAMES GRID */}
          {activeTab === 'FRAMES' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1 p-2 bg-[#f3eadb] rounded-2xl border border-[#dfd1ba]">
              {Object.values(PROFILE_FRAMES).map((frame) => {
                const isSelected = selectedFrameId === frame.id;
                const isUnlocked =
                  frame.id === 'frame_bronze' ||
                  (user.unlockedFrames && user.unlockedFrames.includes(frame.id));

                return (
                  <button
                    type="button"
                    key={frame.id}
                    disabled={!isUnlocked}
                    onClick={() => {
                      if (!isUnlocked) return;
                      sound.play('click');
                      setSelectedFrameId(frame.id);
                      setErrorMsg(null);
                      scheduleAutoSave(
                        buildDraftPayload(nameInput, selectedAvatarId, customImageUrl, frame.id, activeTab),
                        0
                      );
                    }}
                    className={`p-3 rounded-2xl border-2 flex items-center gap-3 transition-all text-left relative ${
                      isSelected
                        ? 'bg-amber-100 border-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.35)] scale-[1.02] cursor-pointer'
                        : isUnlocked
                        ? 'bg-[#fbf7ef] border-[#e2d6c1] hover:border-amber-500/60 cursor-pointer'
                        : 'bg-[#efe6d6] border-[#e2d6c1] opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl bg-[#fbf7ef] flex items-center justify-center text-base shrink-0 ${frame.styleClass}`}>
                      👑
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#1c1712] truncate">
                        {frame.name}
                      </div>
                      <div className="text-[9px] font-mono font-semibold text-[#8a5512]">
                        {isUnlocked ? (isSelected ? 'EQUIPPED ✓' : 'UNLOCKED') : 'LOCKED'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* TAB 3: CUSTOM IMAGE URL & UPLOAD */}
          {activeTab === 'CUSTOM' && (
            <div className="p-4 bg-[#f3eadb] rounded-2xl border border-[#dfd1ba] space-y-3">
              <div>
                <label htmlFor="custom-avatar-url" className="text-[10px] font-mono font-bold text-[#6e5f4f] uppercase tracking-wider block mb-1">
                  Option 1: Image URL Link
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      id="custom-avatar-url"
                      type="url"
                      value={customImageUrl.startsWith('data:') ? '' : customImageUrl}
                      onChange={(e) => {
                        const nextUrl = e.target.value;
                        setCustomImageUrl(nextUrl);
                        setErrorMsg(null);
                        scheduleAutoSave(
                          buildDraftPayload(nameInput, selectedAvatarId, nextUrl, selectedFrameId, 'CUSTOM'),
                          1000
                        );
                      }}
                      onBlur={() => {
                        commitDraft(
                          buildDraftPayload(nameInput, selectedAvatarId, customImageUrl, selectedFrameId, 'CUSTOM')
                        );
                      }}
                      placeholder="Paste image URL (https://...)"
                      className="w-full bg-[#fbf7ef] border border-[#d6c7ae] focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-[#1c1712] placeholder-[#9a8a74] outline-none"
                    />
                    <LinkIcon className="w-3.5 h-3.5 text-[#8c7a64] absolute right-3 top-2.5" />
                  </div>
                </div>
              </div>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-[#d6c7ae]" />
                <span className="flex-shrink mx-2 text-[9px] font-mono text-[#7b6b57] uppercase">OR</span>
                <div className="flex-grow border-t border-[#d6c7ae]" />
              </div>

              <div>
                <label className="text-[10px] font-mono font-bold text-[#6e5f4f] uppercase tracking-wider block mb-1">
                  Option 2: Upload Image File
                </label>
                <label htmlFor="custom-avatar-file-upload" className="flex items-center justify-center gap-2 p-3 bg-[#fbf7ef] hover:bg-[#efe6d6] border border-dashed border-[#c9b799] hover:border-amber-500 rounded-xl text-xs font-bold text-[#3c3024] cursor-pointer transition">
                  <Upload className="w-4 h-4 text-amber-600" />
                  <span>Choose Image File (PNG, JPG)</span>
                  <input
                    id="custom-avatar-file-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Error Message if any */}
        {errorMsg && (
          <div className="mb-3 px-3 py-2 bg-rose-100 border border-rose-300 rounded-xl text-rose-700 text-xs font-bold text-center">
            ⚠️ {errorMsg}
          </div>
        )}

        {/* Auto-Save Status Footer */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#e2d6c1] dark:border-neutral-800">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#6e5f4f] dark:text-neutral-400">
            <Cloud className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>
              {isGoogleSignedIn
                ? cloudSyncStatus === 'SYNCING'
                  ? 'Auto-saving to cloud...'
                  : cloudSyncStatus === 'ERROR'
                  ? 'Cloud save failed — tap Retry above'
                  : cloudSyncStatus === 'OFFLINE'
                  ? 'Offline — saved locally'
                  : 'Changes auto-save automatically'
                : 'Changes auto-save on this device'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            className="px-4 py-2 rounded-xl bg-[#efe6d6] hover:bg-[#e5d8c1] border border-[#d6c7ae] text-[#1c1712] text-xs font-extrabold transition cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
