import React, { useState, useEffect } from 'react';
import {
  Zap,
  AlertTriangle,
  XCircle,
  Award,
  RotateCcw,
  CheckCircle2,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  History,
} from 'lucide-react';
import { BoardState, MoveHistory, Role } from '../types';
import { ADJACENCY_LIST, calculateNodePositions } from '../utils/gameLogic';
import { sound } from '../utils/audio';

export interface GameAnalysisData {
  role: Role;
  totalMoves: number;
  brilliantMoves: number;
  goodMoves: number;
  inaccuracies: number;
  blunders: number;
  accuracyPercent: number;
  grade: 'S+' | 'S' | 'A' | 'B' | 'C';
  winner: Role;
  capturedCount: number;
}

interface GameAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  analysis: GameAnalysisData | null;
  replayHistory?: MoveHistory[];
  finalBoard?: BoardState;
  onPlayAgain?: () => void;
}

export const GameAnalysisModal: React.FC<GameAnalysisModalProps> = ({
  isOpen,
  onClose,
  analysis,
  replayHistory = [],
  finalBoard,
  onPlayAgain,
}) => {
  const [view, setView] = useState<'REPORT' | 'REPLAY'>('REPORT');
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const frames: { board: BoardState; captured: number; turn: Role }[] = React.useMemo(() => {
    const list = replayHistory.map((h) => ({
      board: h.board,
      captured: h.captured,
      turn: h.turn,
    }));
    if (finalBoard) {
      list.push({
        board: finalBoard,
        captured: analysis?.capturedCount || 0,
        turn: analysis?.winner || 'GOAT',
      });
    }
    return list;
  }, [replayHistory, finalBoard, analysis]);

  useEffect(() => {
    if (isOpen) {
      setView('REPORT');
      setFrameIndex(0);
      setIsPlaying(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isPlaying || view !== 'REPLAY') return;
    if (frameIndex >= frames.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setFrameIndex((f) => Math.min(frames.length - 1, f + 1));
    }, 850);
    return () => clearTimeout(timer);
  }, [isPlaying, view, frameIndex, frames.length]);

  if (!isOpen || !analysis) return null;

  const isWin = analysis.winner === analysis.role;
  const nodes = calculateNodePositions(220);
  const activeFrame = frames[frameIndex] || frames[0];

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 select-none">
      <div className="relative w-full max-w-md bg-neutral-900/95 border border-amber-500/30 rounded-3xl p-5 shadow-2xl text-white overflow-hidden">
        {/* Top Header */}
        <div className="text-center mb-4">
          <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-400 flex items-center justify-center gap-1.5 mb-1">
            <Award className="w-3.5 h-3.5" /> Grandmaster Tactical Analysis
          </div>
          <h2 className="text-xl font-black tracking-tight text-amber-100">
            {isWin ? 'Glorious Match Report' : 'Tactical Game Report'}
          </h2>
        </div>

        {/* Segmented Tab Switch (Report vs Interactive Replay) */}
        {frames.length > 1 && (
          <div className="flex gap-1 p-1 bg-neutral-950 rounded-2xl border border-neutral-800 mb-4">
            <button
              type="button"
              onClick={() => {
                sound.play('click');
                setView('REPORT');
                setIsPlaying(false);
              }}
              className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                view === 'REPORT' ? 'bg-amber-400 text-neutral-950' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Coach Report
            </button>
            <button
              type="button"
              onClick={() => {
                sound.play('click');
                setView('REPLAY');
              }}
              className={`flex-1 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                view === 'REPLAY' ? 'bg-amber-400 text-neutral-950' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" /> Move Replay ({frames.length})
            </button>
          </div>
        )}

        {view === 'REPORT' ? (
          <>
            {/* Grade & Accuracy Overview */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-neutral-950/80 border border-neutral-800 rounded-2xl p-3.5 text-center">
                <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block mb-1">
                  Performance Grade
                </span>
                <div className="text-4xl font-black bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 bg-clip-text text-transparent">
                  {analysis.grade}
                </div>
              </div>

              <div className="bg-neutral-950/80 border border-neutral-800 rounded-2xl p-3.5 text-center">
                <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block mb-1">
                  Move Accuracy
                </span>
                <div className="text-4xl font-black text-emerald-400">
                  {analysis.accuracyPercent}%
                </div>
              </div>
            </div>

            {/* Move Quality Breakdown */}
            <div className="space-y-2 bg-neutral-950/60 border border-neutral-800/80 rounded-2xl p-3 mb-4 text-xs font-semibold">
              <div className="flex items-center justify-between p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300">
                <span className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" /> Brilliant Moves
                </span>
                <span className="font-black text-sm">{analysis.brilliantMoves}</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Solid &amp; Good Moves
                </span>
                <span className="font-black text-sm">{analysis.goodMoves}</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-300">
                <span className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-400" /> Inaccuracies
                </span>
                <span className="font-black text-sm">{analysis.inaccuracies}</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300">
                <span className="flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-rose-400" /> Blunders
                </span>
                <span className="font-black text-sm">{analysis.blunders}</span>
              </div>
            </div>

            {/* Match Key Takeaway */}
            <div className="p-3 bg-neutral-950 border border-amber-500/30 rounded-2xl text-center mb-5">
              <span className="text-[11px] text-amber-300 font-medium">
                {analysis.accuracyPercent >= 80
                  ? 'Outstanding precision! You controlled key diagonal hubs and corridors flawlessly.'
                  : 'Coach Tip: Keep Goats paired on diagonal lines so Tigers cannot jump over single Goats!'}
              </span>
            </div>
          </>
        ) : (
          /* INTERACTIVE MOVE-BY-MOVE REPLAY SCRUBBER */
          <div className="space-y-3 mb-5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono px-1">
              <span>
                Move {frameIndex} / {Math.max(0, frames.length - 1)}
              </span>
              <span>Captured Goats: {activeFrame?.captured ?? 0}</span>
            </div>

            <div className="flex justify-center">
              <div className="relative w-[220px] h-[220px] rounded-2xl bg-gradient-to-br from-stone-900 via-amber-950/40 to-stone-950 border-2 border-amber-600/50">
                <svg viewBox="0 0 220 220" className="absolute inset-0 w-full h-full pointer-events-none">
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
                {activeFrame &&
                  nodes.map((n) => {
                    const cell = activeFrame.board[n.id];
                    const isTiger = cell && cell[0] === 'T';
                    const isGoat = cell && cell[0] === 'G';
                    return (
                      <div
                        key={n.id}
                        style={{ left: `${n.x}px`, top: `${n.y}px` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center"
                      >
                        {isTiger ? (
                          <span className="text-base leading-none">🐅</span>
                        ) : isGoat ? (
                          <div className="relative flex items-center justify-center">
                            <span className="text-sm leading-none">🐐</span>
                            {cell.length > 1 && (
                              <span className="absolute -top-1.5 -right-2 text-[9px] font-black text-amber-300 bg-neutral-950 px-1 rounded">
                                {cell.length}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500/40" />
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Scrubber Slider */}
            <input
              type="range"
              min={0}
              max={Math.max(0, frames.length - 1)}
              value={frameIndex}
              onChange={(e) => {
                setIsPlaying(false);
                setFrameIndex(Number(e.target.value));
              }}
              className="w-full accent-amber-400 cursor-pointer"
            />

            {/* Replay Controls */}
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setFrameIndex((f) => Math.max(0, f - 1));
                }}
                className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 cursor-pointer"
                aria-label="Previous move"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (frameIndex >= frames.length - 1) setFrameIndex(0);
                  setIsPlaying((p) => !p);
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pause' : 'Play Replay'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setFrameIndex((f) => Math.min(frames.length - 1, f + 1));
                }}
                className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 cursor-pointer"
                aria-label="Next move"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold rounded-2xl transition text-xs cursor-pointer"
          >
            Close Report
          </button>
          {onPlayAgain && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onPlayAgain();
              }}
              className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-neutral-950 font-black rounded-2xl shadow-lg transition text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Rematch
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
