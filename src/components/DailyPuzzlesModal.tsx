import React, { useState } from 'react';
import { X, Lightbulb, RotateCcw, CheckCircle2, Puzzle, Sparkles } from 'lucide-react';
import { TACTICAL_PUZZLES, TacticalPuzzle } from '../utils/eloAndProgression';
import { ADJACENCY_LIST, calculateNodePositions, getValidMoves } from '../utils/gameLogic';
import { BoardState } from '../types';
import { sound } from '../utils/audio';

interface DailyPuzzlesModalProps {
  isOpen: boolean;
  onClose: () => void;
  solvedPuzzleIds: string[];
  onSolvePuzzle: (puzzleId: string, rewardCoins: number) => void;
}

export const DailyPuzzlesModal: React.FC<DailyPuzzlesModalProps> = ({
  isOpen,
  onClose,
  solvedPuzzleIds,
  onSolvePuzzle,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedNode, setSelectedNode] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [status, setStatus] = useState<'PLAYING' | 'WRONG' | 'SOLVED'>('PLAYING');
  const [boardOverride, setBoardOverride] = useState<BoardState | null>(null);

  if (!isOpen) return null;

  const puzzle: TacticalPuzzle = TACTICAL_PUZZLES[activeIndex];
  const currentBoard = boardOverride || puzzle.board;
  const nodes = calculateNodePositions(250);
  const alreadyClaimed = solvedPuzzleIds.includes(puzzle.id);

  const validTargets =
    selectedNode !== null
      ? getValidMoves(selectedNode, currentBoard, nodes, 'MOVEMENT', puzzle.playerRole)
      : [];

  const selectPuzzle = (idx: number) => {
    sound.play('click');
    setActiveIndex(idx);
    setSelectedNode(null);
    setShowHint(false);
    setStatus('PLAYING');
    setBoardOverride(null);
  };

  const handleReset = () => {
    sound.play('click');
    setSelectedNode(null);
    setStatus('PLAYING');
    setBoardOverride(null);
  };

  const handleNodeTap = (nodeId: number) => {
    if (status === 'SOLVED') return;
    const cell = currentBoard[nodeId];
    const isMyPiece =
      cell && cell.length > 0 && ((puzzle.playerRole === 'TIGER' && cell[0] === 'T') || (puzzle.playerRole === 'GOAT' && cell[0] === 'G'));

    if (isMyPiece) {
      sound.play('click');
      setSelectedNode(nodeId);
      setStatus('PLAYING');
      return;
    }

    if (selectedNode !== null && validTargets.includes(nodeId)) {
      if (selectedNode === puzzle.solutionFrom && nodeId === puzzle.solutionTo) {
        // Apply winning move on preview board
        const nextBoard = currentBoard.map((c) => (c ? [...c] : null));
        nextBoard[nodeId] = nextBoard[selectedNode];
        nextBoard[selectedNode] = null;
        // Remove jumped goat if jump
        const r1 = Math.floor(selectedNode / 5);
        const c1 = selectedNode % 5;
        const r2 = Math.floor(nodeId / 5);
        const c2 = nodeId % 5;
        if (Math.abs(r2 - r1) === 2 || Math.abs(c2 - c1) === 2) {
          const mid = ((r1 + r2) / 2) * 5 + (c1 + c2) / 2;
          nextBoard[mid] = null;
          sound.play('capture');
        } else {
          sound.play('move');
        }
        setBoardOverride(nextBoard);
        setSelectedNode(null);
        setStatus('SOLVED');
        sound.play('win');
        onSolvePuzzle(puzzle.id, alreadyClaimed ? 0 : puzzle.rewardCoins);
      } else {
        sound.play('click');
        setStatus('WRONG');
        setSelectedNode(null);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[135] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 select-none overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.play('click');
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md bg-neutral-900 border-2 border-amber-500/40 rounded-[32px] p-5 text-neutral-100 shadow-2xl relative my-auto">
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

        {/* Header */}
        <div className="mb-3 pr-8">
          <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
            <Puzzle className="w-3.5 h-3.5" /> Daily Tactical Puzzles · {solvedPuzzleIds.length}/{TACTICAL_PUZZLES.length} Solved
          </div>
          <h2 className="text-lg font-black text-amber-100 mt-0.5">{puzzle.title}</h2>
          <p className="text-xs text-neutral-400">
            Play as <strong className="text-amber-300">{puzzle.playerRole === 'TIGER' ? 'Tiger 🐅' : 'Goat 🐐'}</strong> · {puzzle.subtitle}
          </p>
        </div>

        {/* Puzzle Selector Strip */}
        <div className="flex gap-1.5 overflow-x-auto pb-2 mb-2">
          {TACTICAL_PUZZLES.map((pz, idx) => {
            const isSolved = solvedPuzzleIds.includes(pz.id);
            return (
              <button
                key={pz.id}
                type="button"
                onClick={() => selectPuzzle(idx)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold shrink-0 flex items-center gap-1 cursor-pointer transition ${
                  activeIndex === idx
                    ? 'bg-amber-400 text-neutral-950'
                    : isSolved
                    ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300'
                    : 'bg-neutral-950 border border-neutral-800 text-neutral-400 hover:text-white'
                }`}
              >
                <span>#{idx + 1}</span>
                {isSolved && <CheckCircle2 className="w-3 h-3" />}
              </button>
            );
          })}
        </div>

        {/* Playable Tactical 5x5 Board */}
        <div className="flex justify-center my-2">
          <div className="relative w-[250px] h-[250px] rounded-2xl bg-gradient-to-br from-stone-900 via-amber-950/40 to-stone-950 border-2 border-amber-600/50 shadow-inner">
            <svg viewBox="0 0 250 250" className="absolute inset-0 w-full h-full pointer-events-none">
              {ADJACENCY_LIST.map((neighbors, u) =>
                neighbors
                  .filter((v) => v > u)
                  .map((v) => (
                    <line
                      key={`${u}-${v}`}
                      x1={nodes[u].x}
                      y1={nodes[u].y}
                      x2={nodes[v].x}
                      y2={nodes[v].y}
                      stroke="#b45309"
                      strokeOpacity="0.45"
                      strokeWidth="1.5"
                    />
                  ))
              )}
            </svg>

            {nodes.map((n) => {
              const cell = currentBoard[n.id];
              const isTiger = cell && cell[0] === 'T';
              const isGoat = cell && cell[0] === 'G';
              const isSelected = selectedNode === n.id;
              const isTarget = validTargets.includes(n.id);

              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleNodeTap(n.id)}
                  style={{ left: `${n.x}px`, top: `${n.y}px` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400/35 ring-2 ring-amber-300 scale-110'
                      : isTarget
                      ? 'bg-emerald-500/35 ring-2 ring-emerald-400'
                      : 'hover:bg-white/5'
                  }`}
                >
                  {isTiger ? (
                    <span className="text-lg leading-none">🐅</span>
                  ) : isGoat ? (
                    <span className="text-base leading-none">🐐</span>
                  ) : (
                    <span className={`rounded-full ${isTarget ? 'w-3 h-3 bg-emerald-300' : 'w-2 h-2 bg-amber-500/50'}`} />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Status Feedback */}
        {status === 'WRONG' && (
          <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs font-semibold text-center mb-2">
            Not the winning tactic! Try again or use a Hint.
          </div>
        )}

        {status === 'SOLVED' && (
          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs text-center mb-2 space-y-1">
            <div className="font-black text-emerald-300 flex items-center justify-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              Puzzle Solved! {alreadyClaimed ? '(Completed)' : `+${puzzle.rewardCoins} Coins`}
            </div>
            <p className="text-[11px] text-emerald-100/90">{puzzle.successNote}</p>
          </div>
        )}

        {showHint && status !== 'SOLVED' && (
          <div className="p-2.5 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-[11px] mb-2">
            <strong>Hint:</strong> {puzzle.hint}
          </div>
        )}

        {/* Controls */}
        <div className="flex gap-2 mt-2">
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              setShowHint((h) => !h);
            }}
            className="flex-1 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Lightbulb className="w-3.5 h-3.5" /> Hint
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="flex-1 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          {activeIndex < TACTICAL_PUZZLES.length - 1 && (
            <button
              type="button"
              onClick={() => selectPuzzle(activeIndex + 1)}
              className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-black cursor-pointer"
            >
              Next →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
