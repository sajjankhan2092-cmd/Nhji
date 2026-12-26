import React, { useState } from 'react';
import { X, Trophy, Swords } from 'lucide-react';
import {
  LEAGUE_TIERS,
  getLeagueForElo,
} from '../utils/eloAndProgression';
import { UserProfile } from '../types';
import { sound } from '../utils/audio';

interface DailyStreakRivalsModalProps {
  isOpen: boolean;
  initialTab?: 'STREAK' | 'LEAGUE' | 'RIVALS';
  onClose: () => void;
  user: UserProfile;
  onClaimStreak: (coins: number, xp: number, nextStreak: number) => void;
}

export const DailyStreakRivalsModal: React.FC<DailyStreakRivalsModalProps> = ({
  isOpen,
  initialTab = 'LEAGUE',
  onClose,
  user,
  onClaimStreak,
}) => {
  const normalizedInitial: 'LEAGUE' | 'RIVALS' = initialTab === 'RIVALS' ? 'RIVALS' : 'LEAGUE';
  const [tab, setTab] = useState<'LEAGUE' | 'RIVALS'>(normalizedInitial);

  React.useEffect(() => {
    if (isOpen) setTab(initialTab === 'RIVALS' ? 'RIVALS' : 'LEAGUE');
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const elo = user.eloRating || 1000;
  const currentLeague = getLeagueForElo(elo);
  const rivalsList = Object.entries(user.rivals || {}).sort(
    (a, b) => b[1].lastPlayed - a[1].lastPlayed
  );
  void onClaimStreak;

  return (
    <div
      className="fixed inset-0 z-[135] flex items-center justify-center bg-[#1c1712]/55 backdrop-blur-md p-4 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.play('click');
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md max-h-[85vh] flex flex-col bg-[#fbf7ef] border-2 border-[#d6c4a8] rounded-[32px] p-5 text-[#1c1712] shadow-2xl relative">
        <button
          type="button"
          onClick={() => {
            sound.play('click');
            onClose();
          }}
          className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-[#efe6d6] hover:bg-[#e5d6be] text-[#5c4e3e] flex items-center justify-center cursor-pointer transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Segmented Tabs */}
        <div className="flex gap-1 p-1 bg-[#f3eadb] rounded-2xl border border-[#dfd1ba] mr-10 mb-4">
          {([
            { id: 'LEAGUE', label: 'ELO League' },
            { id: 'RIVALS', label: 'Rivals' },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                sound.play('click');
                setTab(item.id);
              }}
              className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                tab === item.id
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-neutral-950 shadow-sm font-black'
                  : 'text-[#6d5d4b] hover:text-[#1c1712]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto pr-1">
          {/* TAB 1: SEASONAL ELO LEAGUES */}
          {tab === 'LEAGUE' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-[#f3eadb] border border-amber-500/45 text-center shadow-sm">
                <div className="text-3xl mb-1">{currentLeague.icon}</div>
                <div className="text-lg font-black text-amber-800">
                  {currentLeague.name} · {currentLeague.hindiName}
                </div>
                <div className="text-xs font-mono text-[#5c4e3e] mt-1">
                  ELO Rating: <strong className="text-amber-700">{elo}</strong> · Wins: {user.wins || 0}
                </div>
              </div>

              <div className="space-y-2">
                {LEAGUE_TIERS.map((tier) => {
                  const isCurrent = tier.id === currentLeague.id;
                  return (
                    <div
                      key={tier.id}
                      className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                        isCurrent
                          ? 'bg-amber-100/80 border-amber-500/60 shadow-sm'
                          : 'bg-white/75 border-[#dfd1ba]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-lg">{tier.icon}</span>
                        <div>
                          <div className="font-black text-[#1c1712]">{tier.name}</div>
                          <div className="text-[10px] text-[#7c6a56]">{tier.hindiName}</div>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-[#6d5d4b]">
                        {tier.maxElo >= 9999 ? `${tier.minElo}+ ELO` : `${tier.minElo}–${tier.maxElo}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: HEAD-TO-HEAD RIVALS */}
          {tab === 'RIVALS' && (
            <div className="space-y-2.5">
              <div className="text-xs text-[#6d5d4b]">
                Your head-to-head record against friends and AI opponents:
              </div>
              {rivalsList.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#f3eadb] border border-[#dfd1ba] text-center space-y-1.5">
                  <Swords className="w-6 h-6 text-[#8c7862] mx-auto" />
                  <p className="text-xs font-bold text-[#2b2219]">No Rivalries Yet</p>
                  <p className="text-[11px] text-[#7c6a56]">
                    Finish matches against friends or AI to track head-to-head scores here!
                  </p>
                </div>
              ) : (
                rivalsList.map(([oppName, rec]) => (
                  <div
                    key={oppName}
                    className="p-3 rounded-2xl bg-white/80 border border-[#dfd1ba] flex items-center justify-between shadow-sm"
                  >
                    <div>
                      <div className="text-xs font-black text-[#1c1712]">{oppName}</div>
                      <div className="text-[10px] text-[#7c6a56]">
                        Total Matches: {rec.wins + rec.losses}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs font-black">
                      <span className="text-emerald-700">{rec.wins}W</span>
                      <span className="text-[#9a8670]">-</span>
                      <span className="text-rose-600">{rec.losses}L</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
