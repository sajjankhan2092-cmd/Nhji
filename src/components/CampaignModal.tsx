import React from 'react';
import { X, Lock, CheckCircle2, Swords, MapPin } from 'lucide-react';
import { CAMPAIGN_BOSSES, CampaignBoss } from '../utils/eloAndProgression';
import { sound } from '../utils/audio';

interface CampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  completedStage: number;
  onChallengeBoss: (boss: CampaignBoss) => void;
}

export const CampaignModal: React.FC<CampaignModalProps> = ({
  isOpen,
  onClose,
  completedStage,
  onChallengeBoss,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[135] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.play('click');
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md max-h-[85vh] flex flex-col bg-neutral-900 border-2 border-amber-500/40 rounded-[32px] p-5 text-neutral-100 shadow-2xl relative">
        <button
          type="button"
          onClick={() => {
            sound.play('click');
            onClose();
          }}
          className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-4 pr-8">
          <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-400">
            Campaign Journey · {Math.min(completedStage, CAMPAIGN_BOSSES.length)}/{CAMPAIGN_BOSSES.length} Defeated
          </div>
          <h2 className="text-xl font-black text-amber-100 mt-0.5">Gaon se Rajmahal Tak</h2>
          <p className="text-xs text-neutral-400">
            Defeat 8 legendary masters across India &amp; Nepal to claim the Bagh Samrat crown.
          </p>
        </div>

        <div className="overflow-y-auto space-y-2.5 pr-1">
          {CAMPAIGN_BOSSES.map((boss) => {
            const isDefeated = boss.stage <= completedStage;
            const isUnlocked = boss.stage <= completedStage + 1;

            return (
              <div
                key={boss.stage}
                className={`p-3.5 rounded-2xl border transition ${
                  isDefeated
                    ? 'bg-emerald-950/25 border-emerald-500/35'
                    : isUnlocked
                    ? 'bg-neutral-950 border-amber-500/50 shadow-lg'
                    : 'bg-neutral-950/50 border-neutral-800/70 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-neutral-900 border border-amber-500/30 flex items-center justify-center text-2xl shrink-0">
                      {isUnlocked ? boss.avatar : <Lock className="w-4 h-4 text-neutral-500" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-neutral-100 flex items-center gap-1.5 truncate">
                        <span>
                          {boss.stage}. {boss.name}
                        </span>
                        {isDefeated && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      </div>
                      <div className="text-[10px] text-neutral-400 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                        <span>{boss.location}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-300 font-semibold">{boss.difficulty}</span>
                      </div>
                      <div className="text-[10px] text-neutral-500 mt-0.5">
                        Play as {boss.playerRole === 'TIGER' ? 'Tiger' : 'Goat'} · Reward: {boss.rewardCoins} Coins
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => {
                      sound.play('click');
                      onChallengeBoss(boss);
                    }}
                    className={`px-3 py-2 rounded-xl text-[11px] font-black shrink-0 flex items-center gap-1 transition ${
                      isUnlocked
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-neutral-950 cursor-pointer active:scale-95'
                        : 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                    }`}
                  >
                    <Swords className="w-3.5 h-3.5" />
                    {isDefeated ? 'Replay' : 'Fight'}
                  </button>
                </div>

                {isUnlocked && (
                  <p className="mt-2 pt-2 border-t border-neutral-800/80 text-[11px] text-neutral-400 italic">
                    &ldquo;{boss.quote}&rdquo;
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
