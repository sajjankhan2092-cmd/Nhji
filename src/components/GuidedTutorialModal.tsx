import React, { useState } from 'react';
import { X, CheckCircle2, Sparkles, ArrowRight, GraduationCap } from 'lucide-react';
import { ADJACENCY_LIST, calculateNodePositions } from '../utils/gameLogic';
import { sound } from '../utils/audio';

interface GuidedTutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  tutorialCompleted?: boolean;
  onCompleteTutorial: (rewardCoins: number) => void;
}

interface TutorialStep {
  title: string;
  instruction: string;
  hinglishTip: string;
  fromNode: number;
  toNode: number;
  tigers: number[];
  goats: number[];
  capturedNode?: number;
  actor: 'GOAT' | 'TIGER';
}

const STEPS: TutorialStep[] = [
  {
    title: 'Step 1: Move & Block as Goat',
    instruction: 'Tap the glowing Goat at node 7, then tap node 6 to block the Tiger.',
    hinglishTip: 'Bakri sirf ek kadam judi hui line par chal sakti hai.',
    fromNode: 7,
    toNode: 6,
    tigers: [0],
    goats: [1, 5, 7],
    actor: 'GOAT',
  },
  {
    title: 'Step 2: Capture Jump as Tiger',
    instruction: 'Tap the Tiger at node 6, then jump over the center Goat onto node 18!',
    hinglishTip: 'Baagh seedhi line mein ek Bakri ke upar se kood kar shikaar karta hai.',
    fromNode: 6,
    toNode: 18,
    tigers: [6],
    goats: [12, 2],
    capturedNode: 12,
    actor: 'TIGER',
  },
  {
    title: 'Step 3: Trap the Tiger to Win',
    instruction: 'Move the Goat from node 7 to node 6 to lock every escape of the corner Tiger!',
    hinglishTip: 'Jab saare Baagh hil na sakein, toh Bakriyan jeet jaati hain!',
    fromNode: 7,
    toNode: 6,
    tigers: [0],
    goats: [1, 2, 5, 7, 10, 12],
    actor: 'GOAT',
  },
];

export const GuidedTutorialModal: React.FC<GuidedTutorialModalProps> = ({
  isOpen,
  onClose,
  tutorialCompleted,
  onCompleteTutorial,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [stepDone, setStepDone] = useState(false);

  if (!isOpen) return null;

  const step = STEPS[stepIdx];
  const nodes = calculateNodePositions(240);

  const handleNodeTap = (nodeId: number) => {
    if (stepDone) return;
    if (nodeId === step.fromNode) {
      sound.play('click');
      setSelected(nodeId);
      return;
    }
    if (selected === step.fromNode && nodeId === step.toNode) {
      sound.play(step.capturedNode !== undefined ? 'capture' : 'move');
      setStepDone(true);
      setSelected(null);
      return;
    }
    sound.play('click');
  };

  const handleNext = () => {
    sound.play('click');
    if (stepIdx < STEPS.length - 1) {
      setStepIdx((i) => i + 1);
      setSelected(null);
      setStepDone(false);
    } else {
      sound.play('win');
      onCompleteTutorial(tutorialCompleted ? 0 : 300);
      setStepIdx(0);
      setSelected(null);
      setStepDone(false);
      onClose();
    }
  };

  // Compute rendered positions after step completion
  const activeTigers = step.tigers.map((t) =>
    stepDone && step.actor === 'TIGER' && t === step.fromNode ? step.toNode : t
  );
  const activeGoats = step.goats
    .filter((g) => !(stepDone && step.capturedNode === g))
    .map((g) => (stepDone && step.actor === 'GOAT' && g === step.fromNode ? step.toNode : g));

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

        <div className="mb-3">
          <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5" /> Interactive Training · {stepIdx + 1}/{STEPS.length}
          </div>
          <h2 className="text-lg font-black text-amber-100 mt-0.5">{step.title}</h2>
          <p className="text-xs text-neutral-300 mt-1">{step.instruction}</p>
          <p className="text-[11px] text-amber-300/90 mt-0.5 italic">{step.hinglishTip}</p>
        </div>

        {/* Interactive 5x5 Mini Board */}
        <div className="flex justify-center my-3">
          <div className="relative w-[240px] h-[240px] rounded-2xl bg-gradient-to-br from-stone-900 via-amber-950/40 to-stone-950 border-2 border-amber-600/50 shadow-inner">
            <svg viewBox="0 0 240 240" className="absolute inset-0 w-full h-full pointer-events-none">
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
              const isTiger = activeTigers.includes(n.id);
              const isGoat = activeGoats.includes(n.id);
              const isSource = !stepDone && n.id === step.fromNode;
              const isTarget = !stepDone && selected === step.fromNode && n.id === step.toNode;

              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleNodeTap(n.id)}
                  style={{ left: `${n.x}px`, top: `${n.y}px` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer ${
                    isTarget
                      ? 'bg-emerald-500/40 ring-2 ring-emerald-400 animate-pulse'
                      : isSource && selected === n.id
                      ? 'bg-amber-400/35 ring-2 ring-amber-300 scale-110'
                      : isSource
                      ? 'ring-2 ring-amber-400/90 animate-pulse bg-amber-500/20'
                      : 'hover:bg-white/5'
                  }`}
                >
                  {isTiger ? (
                    <span className="text-lg leading-none drop-shadow">🐅</span>
                  ) : isGoat ? (
                    <span className="text-base leading-none drop-shadow">🐐</span>
                  ) : (
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isTarget ? 'bg-emerald-300 w-3 h-3' : 'bg-amber-500/50'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step Status & Action */}
        {stepDone ? (
          <div className="space-y-2.5">
            <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>Shabaash! Perfect move executed!</span>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-neutral-950 font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              {stepIdx < STEPS.length - 1 ? (
                <>
                  Next Lesson <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {tutorialCompleted ? 'Finish Practice' : 'Claim 300 Coins & Play!'}
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="text-center text-[11px] text-neutral-400 py-1">
            {selected === step.fromNode
              ? 'Great! Now tap the glowing green destination node.'
              : 'Tap the highlighted piece to begin.'}
          </div>
        )}
      </div>
    </div>
  );
};
