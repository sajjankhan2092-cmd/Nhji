import React, { useState } from 'react';
import { UserProfile, Role, AIDifficulty } from '../types';
import { Users, X, Swords, Loader2 } from 'lucide-react';
import { sound } from '../utils/audio';

interface MatchmakingModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  peerId: string | null;
  onlinePlayers: any[];
  incomingChallenges: any[];
  outgoingChallenges: any[];
  onSendChallenge: (toPeerId: string, bet: number, sidePreference: 'RANDOM' | 'GOAT' | 'TIGER') => void;
  onRespondChallenge: (challengeId: string, response: 'ACCEPT' | 'DECLINE' | 'CANCEL') => void;
  onPlayVsAi: (side: Role, difficulty: AIDifficulty) => void;
}

export const MatchmakingModal: React.FC<MatchmakingModalProps> = ({
  isOpen,
  onClose,
  user,
  peerId,
  onlinePlayers,
  incomingChallenges,
  outgoingChallenges,
  onSendChallenge,
  onRespondChallenge,
}) => {
  const [selectedPlayer, setSelectedPlayer] = useState<any | null>(null);
  const [sidePreference, setSidePreference] = useState<'RANDOM' | 'GOAT' | 'TIGER'>('RANDOM');

  if (!isOpen) return null;

  const triggerChallenge = () => {
    if (!selectedPlayer) return;
    sound.play('click');
    onSendChallenge(selectedPlayer.peerId, 0, sidePreference);
    setSelectedPlayer(null);
  };

  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center bg-black/65 backdrop-blur-md p-4 select-none animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-[#fbf7ef] border-2 border-[#d6c4a8] rounded-[32px] p-6 text-[#1c1712] shadow-2xl relative overflow-hidden flex flex-col max-h-[85vh]">
        {/* Decorative Golden Top Line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e2d6c1] pb-3 mb-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-700">
              <Swords className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#1c1712] uppercase tracking-wide">Online Lobby Arena</h2>
              <p className="text-[10px] text-[#8a5512] font-mono font-bold">1v1 REALTIME CHALLENGES</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onClose();
            }}
            className="p-2 text-[#5c4f41] hover:text-[#1c1712] bg-[#efe6d6] hover:bg-[#e5d8c1] rounded-full border border-[#d6c7ae] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Status Header */}
        <div className="flex flex-col gap-2 shrink-0 mb-4 bg-[#f3eadb] p-3 rounded-2xl border border-[#dfd1ba]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#5c4f41] uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              Your Status: <span className="text-emerald-700">ONLINE</span>
            </span>
            <div className="text-[10px] font-mono text-[#6e5f4f]">
              Lobby: {onlinePlayers.length + 1} Active
            </div>
          </div>
        </div>

        {/* Main Scrollable Body */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {/* CHALLENGE CONFIGURATION POPUP OVERLAY INLINE */}
          {selectedPlayer && (
            <div className="p-4 bg-[#f3eadb] border-2 border-amber-500 rounded-2xl space-y-4 animate-in zoom-in-95 duration-150 shadow-md">
              <div className="flex items-center justify-between border-b border-[#dfd1ba] pb-2">
                <span className="text-xs font-bold text-[#8a5512] uppercase tracking-wider">
                  Challenge {selectedPlayer.name}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sound.play('click');
                    setSelectedPlayer(null);
                  }}
                  className="text-[#5c4f41] hover:text-[#1c1712] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Side Preference */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-[#5c4f41] uppercase tracking-wider flex items-center justify-between">
                  <span>Choose Side (साइड चुनें):</span>
                  <span className="text-[10px] text-[#8a5512] font-mono">
                    {sidePreference === 'TIGER'
                      ? '🐅 Tiger Selected'
                      : sidePreference === 'GOAT'
                      ? '🐑 Sheep Selected'
                      : '🎲 Random'}
                  </span>
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#efe6d6] rounded-2xl border border-[#d6c7ae]">
                  <button
                    type="button"
                    onClick={() => {
                      sound.play('click');
                      setSidePreference('TIGER');
                    }}
                    className={`py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      sidePreference === 'TIGER'
                        ? 'bg-amber-500 text-[#120e09] shadow-sm'
                        : 'text-[#6d5d4b] hover:text-[#1c1712]'
                    }`}
                  >
                    <span className="text-sm">🐅</span>
                    <span>Tiger</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sound.play('click');
                      setSidePreference('GOAT');
                    }}
                    className={`py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      sidePreference === 'GOAT'
                        ? 'bg-amber-500 text-[#120e09] shadow-sm'
                        : 'text-[#6d5d4b] hover:text-[#1c1712]'
                    }`}
                  >
                    <span className="text-sm">🐑</span>
                    <span>Sheep</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    sound.play('click');
                    setSidePreference('RANDOM');
                  }}
                  className={`w-full py-1.5 px-2 text-[11px] font-bold rounded-xl border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    sidePreference === 'RANDOM'
                      ? 'bg-amber-100 text-[#8a5512] border-amber-500/60'
                      : 'bg-[#fbf7ef] text-[#6d5d4b] border-[#d6c7ae] hover:bg-[#efe6d6]'
                  }`}
                >
                  <span>🎲</span>
                  <span>रैंडम / कोई भी साइड (Any Side)</span>
                </button>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedPlayer(null)}
                  className="flex-1 py-2.5 bg-[#e6dac5] hover:bg-[#dacab0] text-[#3c3024] text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={triggerChallenge}
                  className="flex-1 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-xs font-black rounded-xl shadow-md flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Swords className="w-4 h-4" />
                  <span>Send Challenge ⚔️</span>
                </button>
              </div>
            </div>
          )}

          {/* ACTIVE INCOMING CHALLENGES SECTION */}
          {incomingChallenges.length > 0 && (
            <div className="space-y-2.5 bg-amber-100/70 border border-amber-500/40 rounded-2xl p-4">
              <span className="text-[11px] font-black text-[#8a5512] uppercase tracking-widest flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                ⚠️ Pending Incoming Challenges
              </span>

              <div className="space-y-2">
                {incomingChallenges.map((chall) => (
                  <div key={chall.challengeId} className="flex flex-col gap-2.5 bg-[#fbf7ef] border border-amber-500/35 p-3 rounded-xl">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center font-bold text-amber-700 text-sm">
                        ⚔️
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-black text-[#1c1712] truncate block">{chall.fromName}</span>
                        <div className="text-[10px] text-[#6e5f4f] mt-0.5">
                          <span>Side preference: {chall.sidePreference}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 mt-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          sound.play('click');
                          onRespondChallenge(chall.challengeId, 'DECLINE');
                        }}
                        className="flex-1 py-1.5 bg-[#efe6d6] hover:bg-[#e5d8c1] text-[#4a3e31] text-[10px] font-bold rounded-lg transition cursor-pointer"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.play('win');
                          onRespondChallenge(chall.challengeId, 'ACCEPT');
                        }}
                        className="flex-1 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-[10px] font-black rounded-lg transition shadow cursor-pointer"
                      >
                        Accept &amp; Play
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ACTIVE OUTGOING CHALLENGES SECTION */}
          {outgoingChallenges.length > 0 && (
            <div className="space-y-2.5 bg-sky-50 border border-sky-300 rounded-2xl p-4">
              <span className="text-[11px] font-black text-sky-700 uppercase tracking-widest flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
                Sent Challenge Waiting...
              </span>

              <div className="space-y-2">
                {outgoingChallenges.map((chall) => (
                  <div key={chall.challengeId} className="flex items-center justify-between bg-[#fbf7ef] border border-sky-200 p-3 rounded-xl">
                    <div className="min-w-0 flex-1">
                      <span className="text-xs text-[#1c1712] font-semibold">Challenge sent to opponent</span>
                      <div className="text-[10px] text-[#6e5f4f] mt-0.5">
                        <span>Side: {chall.sidePreference}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.play('click');
                        onRespondChallenge(chall.challengeId, 'CANCEL');
                      }}
                      className="px-2.5 py-1.5 bg-[#efe6d6] hover:bg-rose-100 text-[#5c4f41] hover:text-rose-700 border border-[#d6c7ae] hover:border-rose-300 text-[10px] font-bold rounded-lg transition active:scale-95 ml-2 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ONLINE PLAYERS LIST */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-[#5c4f41] uppercase tracking-wider flex items-center gap-1.5 px-1">
              <Users className="w-4 h-4 text-amber-600" />
              <span>Available Online Players ({onlinePlayers.length})</span>
            </h3>

            {onlinePlayers.length === 0 ? (
              <div className="p-6 bg-[#f3eadb] border border-[#dfd1ba] rounded-2xl text-center space-y-3.5">
                <div className="w-12 h-12 rounded-full bg-[#fbf7ef] border border-[#d6c7ae] flex items-center justify-center text-xl mx-auto text-[#6e5f4f] animate-pulse">
                  📡
                </div>
                <div>
                  <p className="text-xs font-bold text-[#1c1712]">No other players in the lobby right now</p>
                  <p className="text-[10px] text-[#6e5f4f] mt-1 leading-relaxed px-3">
                    Open a second browser tab or invite a friend with your Room ID to play!
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {onlinePlayers.map((player) => (
                  <div
                    key={player.peerId}
                    className="flex items-center justify-between bg-[#f3eadb] border border-[#dfd1ba] hover:border-amber-500/60 p-3 rounded-2xl transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-base shrink-0">
                        🎮
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-black text-[#1c1712] truncate block">{player.name}</span>
                        <span className="text-[10px] text-emerald-700 font-mono font-semibold">Ready to play</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        sound.play('click');
                        setSelectedPlayer(player);
                      }}
                      className="py-1.5 px-3.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-[#120e09] font-black text-[11px] rounded-xl shadow-sm border-b-2 border-amber-700 active:border-b-0 active:translate-y-0.5 transition flex items-center gap-1.5 ml-2 cursor-pointer"
                    >
                      <span>Challenge</span>
                      <Swords className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
