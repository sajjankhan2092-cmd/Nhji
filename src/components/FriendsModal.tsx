import React, { useMemo, useState } from 'react';
import {
  X,
  Users,
  UserPlus,
  Swords,
  Copy,
  Check,
  Search,
  Trash2,
  Loader2,
  Clock,
} from 'lucide-react';
import { FriendEntry, LobbyChallenge, OnlineLobbyPlayer } from '../types';
import { lookupPlayerByFriendCode, normalizeFriendCode } from '../firebase/firebaseService';
import { sound } from '../utils/audio';

interface FriendsModalProps {
  isOpen: boolean;
  onClose: () => void;
  myFriendCode: string;
  myAccountUid?: string;
  friends: FriendEntry[];
  onlinePlayers: OnlineLobbyPlayer[];
  outgoingChallenges: LobbyChallenge[];
  onAddFriend: (friend: FriendEntry) => Promise<void> | void;
  onRemoveFriend: (friendUid: string) => Promise<void> | void;
  onChallengePlayer: (targetPeerId: string, targetName: string) => Promise<void> | void;
}

export const FriendsModal: React.FC<FriendsModalProps> = ({
  isOpen,
  onClose,
  myFriendCode,
  myAccountUid,
  friends,
  onlinePlayers,
  outgoingChallenges,
  onAddFriend,
  onRemoveFriend,
  onChallengePlayer,
}) => {
  const [activeTab, setActiveTab] = useState<'FRIENDS' | 'ADD'>('FRIENDS');
  const [codeInput, setCodeInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupSuccess, setLookupSuccess] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [challengingPeerId, setChallengingPeerId] = useState<string | null>(null);

  // Resolve each saved friend against live online lobby presence
  const resolvedFriends = useMemo(() => {
    const matchOnline = (friend: FriendEntry): OnlineLobbyPlayer | undefined => {
      return onlinePlayers.find(
        (p) =>
          (friend.friendUid && (p.accountUid === friend.friendUid || p.peerId === friend.friendUid)) ||
          (friend.friendCode && p.friendCode && p.friendCode.toUpperCase() === friend.friendCode.toUpperCase())
      );
    };

    return friends
      .map((friend) => ({
        friend,
        online: matchOnline(friend),
      }))
      .sort((a, b) => {
        if (a.online && !b.online) return -1;
        if (!a.online && b.online) return 1;
        return a.friend.displayName.localeCompare(b.friend.displayName);
      });
  }, [friends, onlinePlayers]);

  const onlineFriendsCount = useMemo(
    () => resolvedFriends.filter((item) => Boolean(item.online)).length,
    [resolvedFriends]
  );

  const isAlreadyFriend = (candidateUid?: string, candidateCode?: string) => {
    return friends.some(
      (f) =>
        (candidateUid && f.friendUid === candidateUid) ||
        (candidateCode && f.friendCode && f.friendCode.toUpperCase() === candidateCode.toUpperCase())
    );
  };

  const hasPendingOutgoingTo = (peerId: string) => {
    return outgoingChallenges.some((c) => c.toPeerId === peerId && c.status === 'PENDING');
  };

  if (!isOpen) return null;

  const handleCopyMyCode = () => {
    sound.play('click');
    if (!myFriendCode) return;
    navigator.clipboard?.writeText(myFriendCode).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleAddByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    sound.play('click');
    setLookupError(null);
    setLookupSuccess(null);

    const normalized = normalizeFriendCode(codeInput);
    if (!normalized || normalized.length < 5) {
      setLookupError('Enter a valid Friend Code (e.g. BB-7K4M2P).');
      return;
    }

    if (normalized === myFriendCode.toUpperCase()) {
      setLookupError('You cannot add your own Friend Code.');
      return;
    }

    if (isAlreadyFriend(undefined, normalized)) {
      setLookupError('This player is already in your Friends list.');
      return;
    }

    setLookupLoading(true);
    try {
      // 1. Check live online lobby first (works for guests and Google players alike)
      const onlineMatch = onlinePlayers.find(
        (p) => p.friendCode && p.friendCode.toUpperCase() === normalized
      );

      if (onlineMatch) {
        const entry: FriendEntry = {
          friendUid: onlineMatch.accountUid || onlineMatch.peerId,
          friendCode: onlineMatch.friendCode || normalized,
          displayName: onlineMatch.name,
          photoURL: typeof onlineMatch.avatarData === 'string' ? onlineMatch.avatarData : '',
          eloRating: onlineMatch.eloRating || 1000,
          addedAt: Date.now(),
        };
        await onAddFriend(entry);
        setLookupSuccess(`${entry.displayName} added to your Friends!`);
        setCodeInput('');
        return;
      }

      // 2. Fallback to O(1) Firestore Friend Code directory lookup
      const found = await lookupPlayerByFriendCode(normalized);
      if (!found) {
        setLookupError('No player found with that Friend Code.');
        return;
      }
      if (myAccountUid && found.friendUid === myAccountUid) {
        setLookupError('You cannot add yourself.');
        return;
      }
      await onAddFriend({ ...found, addedAt: Date.now() });
      setLookupSuccess(`${found.displayName} added to your Friends!`);
      setCodeInput('');
    } catch {
      setLookupError('Could not look up that Friend Code right now.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleChallengeClick = async (peerId: string, name: string) => {
    sound.play('click');
    setChallengingPeerId(peerId);
    try {
      await onChallengePlayer(peerId, name);
    } finally {
      setTimeout(() => setChallengingPeerId(null), 600);
    }
  };

  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center bg-black/75 dark:bg-black/85 backdrop-blur-md p-4 select-none overflow-y-auto">
      <div className="w-full max-w-md bg-[#fbf7ef] dark:bg-[#14110e] border border-[#d6c4a8] dark:border-amber-500/35 rounded-[28px] p-5 text-[#1c1712] dark:text-stone-100 shadow-2xl relative my-auto max-h-[86vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#e5d8c3] dark:border-stone-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-amber-500/15 border border-amber-600/30 dark:border-amber-400/40 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-royal text-base font-bold text-amber-800 dark:text-amber-200 truncate">
                Royal Friends
              </h2>
              <p className="text-[11px] text-[#6d5d4b] dark:text-stone-400">
                {onlineFriendsCount} Online <span aria-hidden="true">·</span> {friends.length} Saved
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onClose();
            }}
            aria-label="Close Friends"
            className="w-8 h-8 rounded-full bg-[#efe6d6] hover:bg-[#e5d8c3] dark:bg-stone-800 dark:hover:bg-stone-700 text-[#5c4f41] dark:text-stone-400 hover:text-[#1c1712] dark:hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Your Friend Code Strip */}
        <div className="mt-3 p-3 rounded-2xl bg-[#f2eadb] dark:bg-[#0e0c0a] border border-[#e0d3be] dark:border-stone-800 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6d5d4b] dark:text-stone-400 block">
              Your Friend Code
            </span>
            <span className="font-mono text-sm font-bold text-amber-800 dark:text-amber-300 tracking-wider">
              {myFriendCode}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopyMyCode}
            className="px-3 py-1.5 rounded-xl bg-[#e6dac5] hover:bg-[#dacab0] dark:bg-stone-800 dark:hover:bg-stone-700 text-[#1c1712] dark:text-stone-100 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            {copiedCode ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-3 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#efe6d6] dark:bg-[#0e0c0a] border border-[#dfd2bc] dark:border-stone-800 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              setActiveTab('FRIENDS');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'FRIENDS'
                ? 'bg-amber-500 dark:bg-amber-400 text-[#120e09] shadow-sm'
                : 'text-[#6d5d4b] dark:text-stone-400 hover:text-[#1c1712] dark:hover:text-stone-100'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>My Friends ({friends.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              setActiveTab('ADD');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'ADD'
                ? 'bg-amber-500 dark:bg-amber-400 text-[#120e09] shadow-sm'
                : 'text-[#6d5d4b] dark:text-stone-400 hover:text-[#1c1712] dark:hover:text-stone-100'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Friend</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="mt-3 overflow-y-auto flex-1 space-y-2.5 pr-0.5">
          {activeTab === 'FRIENDS' && (
            <>
              {resolvedFriends.length === 0 ? (
                <div className="py-10 px-4 text-center rounded-2xl bg-[#f2eadb]/70 dark:bg-[#0e0c0a]/70 border border-dashed border-[#d6c4a8] dark:border-stone-800 space-y-2">
                  <Users className="w-8 h-8 text-amber-700/60 dark:text-amber-400/60 mx-auto" />
                  <p className="text-sm font-bold text-[#1c1712] dark:text-stone-200">
                    No friends added yet
                  </p>
                  <p className="text-xs text-[#6d5d4b] dark:text-stone-400">
                    Share your Friend Code or add online rivals to send instant 1-tap match invites.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      sound.play('click');
                      setActiveTab('ADD');
                    }}
                    className="mt-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#120e09] text-xs font-bold transition cursor-pointer"
                  >
                    Add Your First Friend
                  </button>
                </div>
              ) : (
                resolvedFriends.map(({ friend, online }) => {
                  const isPending = online ? hasPendingOutgoingTo(online.peerId) : false;
                  const isSending = online ? challengingPeerId === online.peerId : false;

                  return (
                    <div
                      key={friend.friendUid}
                      className="p-3 rounded-2xl bg-[#f2eadb] dark:bg-[#1a1612] border border-[#e0d3be] dark:border-stone-800 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative w-10 h-10 rounded-full bg-[#e6dac5] dark:bg-stone-800 border border-[#d6c4a8] dark:border-stone-700 flex items-center justify-center shrink-0 overflow-hidden">
                          {friend.photoURL && friend.photoURL.startsWith('http') ? (
                            <img
                              src={friend.photoURL}
                              alt={friend.displayName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-sm font-bold text-amber-800 dark:text-amber-300">
                              {friend.displayName.charAt(0).toUpperCase()}
                            </span>
                          )}
                          <span
                            className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#f2eadb] dark:border-[#1a1612] ${
                              online ? 'bg-emerald-500' : 'bg-stone-400 dark:bg-stone-600'
                            }`}
                          />
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1c1712] dark:text-stone-100 truncate">
                            {friend.displayName}
                          </p>
                          <p className="text-[10px] text-[#6d5d4b] dark:text-stone-400 font-mono truncate">
                            {online ? 'Online Now' : 'Offline'}{' '}
                            <span aria-hidden="true">·</span> {online?.eloRating || friend.eloRating || 1000} ELO
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {online ? (
                          <button
                            type="button"
                            disabled={isPending || isSending}
                            onClick={() => handleChallengeClick(online.peerId, friend.displayName)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                              isPending
                                ? 'bg-[#e6dac5] dark:bg-stone-800 text-amber-800 dark:text-amber-300 cursor-default'
                                : 'bg-amber-500 hover:bg-amber-400 text-[#120e09]'
                            }`}
                          >
                            {isPending ? (
                              <>
                                <Clock className="w-3.5 h-3.5" />
                                <span>Sent</span>
                              </>
                            ) : (
                              <>
                                <Swords className="w-3.5 h-3.5" />
                                <span>Challenge</span>
                              </>
                            )}
                          </button>
                        ) : (
                          <span className="text-[10px] font-semibold text-[#8c7a64] dark:text-stone-500 px-2">
                            Away
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            sound.play('click');
                            onRemoveFriend(friend.friendUid);
                          }}
                          title="Remove Friend"
                          className="w-8 h-8 rounded-xl bg-[#e6dac5] hover:bg-rose-100 dark:bg-stone-800 dark:hover:bg-rose-950/60 text-[#6d5d4b] hover:text-rose-600 dark:text-stone-400 dark:hover:text-rose-400 flex items-center justify-center transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </>
          )}

          {activeTab === 'ADD' && (
            <div className="space-y-4">
              {/* Lookup by Friend Code */}
              <form onSubmit={handleAddByCode} className="space-y-2">
                <label
                  htmlFor="friend-code-input"
                  className="text-xs font-semibold text-[#4a3e31] dark:text-stone-300 block"
                >
                  Add by Friend Code
                </label>
                <div className="flex gap-2">
                  <input
                    id="friend-code-input"
                    type="text"
                    value={codeInput}
                    onChange={(e) => {
                      setCodeInput(e.target.value.toUpperCase());
                      if (lookupError) setLookupError(null);
                      if (lookupSuccess) setLookupSuccess(null);
                    }}
                    placeholder="BB-7K4M2P"
                    className="flex-1 px-3 py-2.5 rounded-xl bg-[#f2eadb] dark:bg-[#0e0c0a] border border-[#d6c4a8] dark:border-stone-700 focus:border-amber-600 dark:focus:border-amber-400 focus:outline-none text-xs font-mono text-[#1c1712] dark:text-stone-100 placeholder:text-[#9a8a74] dark:placeholder:text-stone-600"
                  />
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#120e09] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {lookupLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                    <span>Add</span>
                  </button>
                </div>
                {lookupError && <p className="text-xs text-rose-600 dark:text-rose-400">{lookupError}</p>}
                {lookupSuccess && <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">{lookupSuccess}</p>}
              </form>

              {/* Online Players currently in Lobby */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#4a3e31] dark:text-stone-300">
                    Online in Lobby Now
                  </span>
                  <span className="text-[11px] font-mono text-[#7b6b57] dark:text-stone-500">
                    {onlinePlayers.length} active
                  </span>
                </div>

                {onlinePlayers.length === 0 ? (
                  <p className="text-xs text-[#6d5d4b] dark:text-stone-400 p-3 rounded-xl bg-[#f2eadb]/70 dark:bg-[#0e0c0a]/70 border border-[#e0d3be] dark:border-stone-800 text-center">
                    No other players visible in lobby right now. Share your Friend Code above to invite a friend!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {onlinePlayers.map((player) => {
                      const uidKey = player.accountUid || player.peerId;
                      const added = isAlreadyFriend(uidKey, player.friendCode);
                      return (
                        <div
                          key={player.peerId}
                          className="p-2.5 rounded-xl bg-[#f2eadb] dark:bg-[#1a1612] border border-[#e0d3be] dark:border-stone-800 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#1c1712] dark:text-stone-100 truncate">
                              {player.name}
                            </p>
                            <p className="text-[10px] font-mono text-[#6d5d4b] dark:text-stone-400 truncate">
                              {player.friendCode || 'Guest'} <span aria-hidden="true">·</span> {player.eloRating || 1000} ELO
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={added}
                            onClick={() => {
                              sound.play('click');
                              onAddFriend({
                                friendUid: uidKey,
                                friendCode: player.friendCode,
                                displayName: player.name,
                                photoURL: typeof player.avatarData === 'string' ? player.avatarData : '',
                                eloRating: player.eloRating || 1000,
                                addedAt: Date.now(),
                              });
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition shrink-0 ${
                              added
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 cursor-default'
                                : 'bg-amber-500 hover:bg-amber-400 text-[#120e09] cursor-pointer'
                            }`}
                          >
                            {added ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Added</span>
                              </>
                            ) : (
                              <>
                                <UserPlus className="w-3.5 h-3.5" />
                                <span>Add</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
