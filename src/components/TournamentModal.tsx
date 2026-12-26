import React from 'react';
import { X, Trophy, Swords, Crown, CheckCircle2 } from 'lucide-react';
import { sound } from '../utils/audio';

export interface TournamentState {
  active: boolean;
  round: 'IDLE' | 'SEMIFINAL' | 'FINAL' | 'CHAMPION' | 'ELIMINATED';
  semiOpponent: string;
  finalOpponent: string;
  entryFee: number;
  prizePool: number;
}

interface TournamentModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerName: string;
  playerCoins: number;
  tournamentsWon: number;
  state: TournamentState;
  onStartTournament: () => void;
  onPlayCurrentRound: () => void;
  onResetTournament: () => void;
}

export const TournamentModal: React.FC<TournamentModalProps> = ({
  isOpen,
  onClose,
  playerName,
  playerCoins,
  tournamentsWon,
  state,
  onStartTournament,
  onPlayCurrentRound,
  onResetTournament,
}) => {
  if (!isOpen) return null;

  const canAfford = playerCoins >= state.entryFee;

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
      <div className="w-full max-w-md bg-neutral-900 border-2 border-amber-500/40 rounded-[32px] p-5 text-neutral-100 shadow-2xl relative">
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
          <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5" /> 4-Player Knockout · {tournamentsWon} Cups Won
          </div>
          <h2 className="text-xl font-black text-amber-100 mt-0.5">Swarna Knockout Cup</h2>
          <p className="text-xs text-neutral-400">
            Win 2 back-to-back knockout matches to take home the 1,000 Coin Grand Prize!
          </p>
        </div>

        {/* Bracket View */}
        <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3 mb-4">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {/* Semifinal 1 */}
            <div className="p-2.5 rounded-xl bg-neutral-900 border border-amber-500/30 space-y-1">
              <div className="text-[10px] font-mono text-amber-400 uppercase font-bold">Semifinal 1</div>
              <div className="flex items-center justify-between font-bold text-neutral-100">
                <span className="truncate">{playerName}</span>
                {(state.round === 'FINAL' || state.round === 'CHAMPION') && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                )}
              </div>
              <div className="text-neutral-500 text-[11px] truncate">vs {state.semiOpponent}</div>
            </div>

            {/* Semifinal 2 */}
            <div className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 space-y-1">
              <div className="text-[10px] font-mono text-neutral-400 uppercase font-bold">Semifinal 2</div>
              <div className="font-bold text-neutral-200 truncate">{state.finalOpponent}</div>
              <div className="text-neutral-500 text-[11px] truncate">vs Arjun Pro</div>
            </div>
          </div>

          {/* Grand Final */}
          <div className="p-3 rounded-xl bg-gradient-to-r from-amber-950/50 via-neutral-900 to-amber-950/50 border border-amber-500/50 text-center">
            <div className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold flex items-center justify-center gap-1">
              <Crown className="w-3.5 h-3.5" /> Grand Final · Prize: {state.prizePool.toLocaleString()} Coins
            </div>
            <div className="text-sm font-black text-amber-100 mt-1">
              {state.round === 'CHAMPION'
                ? `${playerName} — Swarna Cup Champion!`
                : state.round === 'FINAL'
                ? `${playerName} vs ${state.finalOpponent}`
                : 'Winners of Semifinal 1 & 2'}
            </div>
          </div>
        </div>

        {/* Status & CTA */}
        {state.round === 'IDLE' && (
          <div className="space-y-2">
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => {
                sound.play('click');
                onStartTournament();
              }}
              className={`w-full py-3.5 rounded-2xl font-black text-xs flex items-center justify-center gap-2 transition ${
                canAfford
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-neutral-950 cursor-pointer shadow-lg'
                  : 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
              }`}
            >
              <Trophy className="w-4 h-4" /> Enter Cup ({state.entryFee} Coins) → Win {state.prizePool}
            </button>
            {!canAfford && (
              <p className="text-[11px] text-rose-400 text-center">
                Need {state.entryFee} coins to enter. Claim your Daily Streak or solve a Puzzle!
              </p>
            )}
          </div>
        )}

        {(state.round === 'SEMIFINAL' || state.round === 'FINAL') && (
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onPlayCurrentRound();
            }}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-neutral-950 font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg"
          >
            <Swords className="w-4 h-4" />
            {state.round === 'SEMIFINAL'
              ? `Play Semifinal vs ${state.semiOpponent}`
              : `Play Grand Final vs ${state.finalOpponent}`}
          </button>
        )}

        {(state.round === 'CHAMPION' || state.round === 'ELIMINATED') && (
          <div className="space-y-2.5 text-center">
            <div
              className={`p-3 rounded-xl text-xs font-bold ${
                state.round === 'CHAMPION'
                  ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-950/50 border border-rose-500/40 text-rose-300'
              }`}
            >
              {state.round === 'CHAMPION'
                ? `Champion! +${state.prizePool.toLocaleString()} Coins & Trophy awarded!`
                : 'Eliminated from this Cup! Enter a new bracket to bounce back stronger.'}
            </div>
            <button
              type="button"
              onClick={() => {
                sound.play('click');
                onResetTournament();
              }}
              className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-black text-xs cursor-pointer"
            >
              New Swarna Cup Bracket
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
