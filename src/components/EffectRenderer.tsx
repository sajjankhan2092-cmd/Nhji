import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BoardNodePos, LastMoveInfo, Role } from '../types';
import { getSkinById } from '../data/cosmeticsData';
import { renderCaptureSvgShape } from '../utils/effectHelpers';

export interface EffectRendererProps {
  lastMove?: LastMoveInfo | null;
  nodePositions: BoardNodePos[];
  equippedMoveEffect?: string;
  equippedCaptureEffect?: string;
  equippedVictoryEffect?: string;
  winnerRole?: Role | null;
  isIWinner?: boolean;
  reducedMotion?: boolean;
}

export const EffectRenderer: React.FC<EffectRendererProps> = ({
  lastMove,
  nodePositions,
  equippedMoveEffect,
  equippedCaptureEffect,
  equippedVictoryEffect,
  winnerRole,
  reducedMotion = false,
}) => {
  const moveSkin = equippedMoveEffect ? getSkinById(equippedMoveEffect) : null;
  const captureSkin = equippedCaptureEffect ? getSkinById(equippedCaptureEffect) : null;
  const victorySkin = equippedVictoryEffect ? getSkinById(equippedVictoryEffect) : null;

  const fromPos = lastMove && nodePositions[lastMove.from] ? nodePositions[lastMove.from] : null;
  const toPos = lastMove && nodePositions[lastMove.to] ? nodePositions[lastMove.to] : null;
  const capturedPos =
    lastMove &&
    lastMove.capturedNode !== null &&
    lastMove.capturedNode !== undefined &&
    nodePositions[lastMove.capturedNode]
      ? nodePositions[lastMove.capturedNode]
      : null;

  const hasCustomMoveFx = Boolean(moveSkin && !moveSkin.isDefault);
  const moveTrailColor = moveSkin?.effectColor || '#d97706';
  const moveTrailEmoji = moveSkin?.emoji || '✨';

  const captureColor = captureSkin?.effectColor || '#e11d48';
  const captureEmoji = captureSkin?.emoji || '💥';
  const burstType = captureSkin?.burstType || 'gold_coins';

  const getBurstParticle = (bt: string, emoji: string) => {
    switch (bt) {
      case 'gold_coins': return '🪙';
      case 'fire_blast': return '🔥';
      case 'ice_shards': return '❄️';
      case 'thunderbolt': return '⚡';
      case 'dark_nova': return '🌑';
      case 'crystal_nova': return '💠';
      case 'emerald_blast': return '🍃';
      case 'sapphire_waves': return '🔷';
      case 'ruby_laser': return '🔴';
      case 'galaxy_spiral': return '🌌';
      case 'cosmic_rings': return '🪐';
      case 'cyber_glitch': return '🟩';
      case 'smoke_cloud': return '💨';
      case 'thunder_crater': return '🌋';
      case 'solar_flare': return '☀️';
      case 'lunar_eclipse': return '🌙';
      case 'phoenix_wings': return '🪶';
      case 'dragon_claw': return '🐉';
      case 'portal_vortex': return '🌀';
      case 'void_rupture': return '🕳️';
      case 'hypernova': return '⭐';
      case 'royal_confetti': return '👑';
      case 'diamond_glass': return '💎';
      case 'celestial_beam': return '🌠';
      case 'mythic_omega': return '🔮';
      default: return emoji || '✨';
    }
  };

  const victoryColor = victorySkin?.effectColor || '#d97706';
  const victoryEmoji = victorySkin?.emoji || '👑';

  return (
    <div className="absolute inset-0 pointer-events-none z-35 overflow-hidden">
      {/* 1. Crisp Move Arrival Ripple (Zero SVG Blur Filters) */}
      <AnimatePresence>
        {lastMove && fromPos && toPos && (
          <motion.div
            key={`move-fx-${lastMove.timestamp}`}
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.15 : 0.35, ease: 'easeOut' }}
            className="absolute inset-0 pointer-events-none"
          >
            {hasCustomMoveFx && lastMove.from !== lastMove.to && (
              <svg className="absolute inset-0 w-full h-full">
                <line
                  x1={fromPos.x}
                  y1={fromPos.y}
                  x2={toPos.x}
                  y2={toPos.y}
                  stroke={moveTrailColor}
                  strokeWidth={3}
                  strokeLinecap="round"
                  opacity={0.75}
                />
              </svg>
            )}

            {hasCustomMoveFx && !reducedMotion && lastMove.from !== lastMove.to && (
              <motion.span
                initial={{ scale: 0.5, opacity: 1 }}
                animate={{ scale: 1.15, opacity: 0 }}
                transition={{ duration: 0.28 }}
                style={{
                  left: `${(fromPos.x + toPos.x) / 2}px`,
                  top: `${(fromPos.y + toPos.y) / 2}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 text-xs pointer-events-none select-none"
              >
                {moveTrailEmoji}
              </motion.span>
            )}

            <motion.div
              initial={{ scale: 0.55, opacity: 0.85 }}
              animate={{ scale: reducedMotion ? 1.1 : 1.55, opacity: 0 }}
              transition={{ duration: reducedMotion ? 0.15 : 0.26, ease: 'easeOut' }}
              style={{
                left: `${toPos.x}px`,
                top: `${toPos.y}px`,
                borderColor: moveTrailColor,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full border-2 pointer-events-none"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Fast GPU Capture Burst */}
      <AnimatePresence>
        {capturedPos && (
          <motion.div
            key={`capture-fx-${lastMove?.timestamp}`}
            initial={{ opacity: 1 }}
            animate={{ opacity: [1, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.2 : 0.48, times: [0, 0.55, 1], ease: 'easeOut' }}
            style={{
              left: `${capturedPos.x}px`,
              top: `${capturedPos.y}px`,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center z-40"
          >
            <motion.div
              initial={{ scale: 0.4, opacity: 0.95 }}
              animate={{ scale: reducedMotion ? 1.2 : 1.9, opacity: 0 }}
              transition={{ duration: reducedMotion ? 0.2 : 0.42, ease: 'easeOut' }}
              style={{ borderColor: captureColor }}
              className="absolute w-12 h-12 rounded-full border-2 pointer-events-none"
            />

            {!reducedMotion && (
              <motion.div
                initial={{ rotate: -20, scale: 0.5, opacity: 0 }}
                animate={{ rotate: 10, scale: 1.25, opacity: [0, 0.9, 0] }}
                transition={{ duration: 0.42 }}
                className="absolute w-20 h-20 pointer-events-none flex items-center justify-center"
              >
                {renderCaptureSvgShape(burstType, captureColor)}
              </motion.div>
            )}

            {!reducedMotion &&
              [0, 72, 144, 216, 288].map((deg, i) => {
                const rad = (deg * Math.PI) / 180;
                const dist = 28;
                return (
                  <motion.span
                    key={`burst-p-${i}`}
                    initial={{ x: 0, y: 0, scale: 0.8, opacity: 1 }}
                    animate={{ x: Math.cos(rad) * dist, y: Math.sin(rad) * dist, scale: 0.2, opacity: 0 }}
                    transition={{ duration: 0.36, ease: 'easeOut' }}
                    className="absolute text-xs select-none"
                  >
                    {getBurstParticle(burstType, captureEmoji)}
                  </motion.span>
                );
              })}

            <motion.span
              initial={{ y: 0, opacity: 1, scale: 0.8 }}
              animate={{ y: reducedMotion ? -14 : -24, opacity: [1, 1, 0], scale: 1 }}
              transition={{ duration: reducedMotion ? 0.25 : 0.5, ease: 'easeOut' }}
              className="absolute text-amber-950 font-black text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#fbf7ef] border border-rose-500 whitespace-nowrap shadow-md select-none"
            >
              🐯 CAPTURED!
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Clean Victory Herald */}
      <AnimatePresence>
        {winnerRole && (
          <motion.div
            key={`victory-fx-${winnerRole}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.2 : 0.35 }}
            className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center bg-[#fbf7ef]/25"
          >
            <motion.div
              initial={{ y: reducedMotion ? 0 : -24, scale: 0.75, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex flex-col items-center"
            >
              <div
                style={{ borderColor: victoryColor }}
                className="w-14 h-14 rounded-2xl border-2 bg-[#fbf7ef] flex items-center justify-center text-3xl mb-1.5 shadow-md"
              >
                <span>{victoryEmoji}</span>
              </div>
              <div
                style={{ borderColor: victoryColor }}
                className="px-3.5 py-1 bg-[#fbf7ef] border-2 rounded-full text-xs font-black uppercase tracking-widest text-[#1c1712] shadow-md flex items-center gap-1.5"
              >
                <span>{victorySkin?.name || 'VICTORY'}</span>
                <span>{winnerRole === 'TIGER' ? '🐯' : '🐑'}</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
