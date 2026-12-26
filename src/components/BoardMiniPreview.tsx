import React from 'react';
import { StoreItem } from '../types';

interface BoardMiniPreviewProps {
  item: StoreItem;
  size?: number;
  showPieces?: boolean;
  tigerEmoji?: string;
  goatEmoji?: string;
}

export const BoardMiniPreview: React.FC<BoardMiniPreviewProps> = ({
  item,
  size = 120,
  showPieces = true,
  tigerEmoji = '🐯',
  goatEmoji = '🐐',
}) => {
  const bg = item.style || '#1e392a';
  const lineColor = item.line || '#f1c40f';
  const dotColor = item.nodeDot || '#dc2626';
  const accentColor = item.accentColor || '#ffffff';

  // 5x5 Grid math inside a 100x100 SVG viewbox
  const pad = 12;
  const step = (100 - 2 * pad) / 4; // 19
  const getCoords = (r: number, c: number) => ({
    x: pad + c * step,
    y: pad + r * step,
  });

  // Diagonals for Bagh Bakri
  const diagonals = [
    [0, 6], [6, 12], [2, 6], [6, 10],
    [2, 8], [8, 14], [4, 8], [8, 12],
    [10, 16], [16, 22], [12, 16], [16, 20],
    [12, 18], [18, 24], [14, 18], [18, 22],
  ];

  const isAnimated = item.isAnimated || item.rarity === 'MYTHIC' || item.rarity === 'LEGENDARY';

  const getBorderClass = () => {
    if (item.rarity === 'MYTHIC') {
      return 'animate-golden-glow border-2 ring-2 ring-yellow-400/80 shadow-[0_0_20px_rgba(251,191,36,0.8)]';
    }
    if (item.rarity === 'LEGENDARY') {
      return 'animate-inferno-glow border-2 ring-2 ring-amber-500/80 shadow-[0_0_16px_rgba(245,158,11,0.6)]';
    }
    if (item.rarity === 'EPIC') {
      return 'border-2 border-purple-500/60 ring-1 ring-purple-500/30 shadow-[0_0_12px_rgba(168,85,247,0.4)]';
    }
    if (item.rarity === 'RARE') {
      return 'border-2 border-blue-500/50 ring-1 ring-blue-500/20 shadow-[0_0_10px_rgba(59,130,246,0.3)]';
    }
    return 'border-2 border-amber-500/30 shadow-[0_6px_16px_rgba(0,0,0,0.6)] hover:border-amber-400';
  };

  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: bg,
        perspective: '400px',
      }}
      className={`relative rounded-2xl overflow-hidden shrink-0 flex items-center justify-center transition-all duration-300 hover:scale-105 group ${getBorderClass()}`}
    >
      {/* Corner Glow Bulbs for high rarity */}
      {isAnimated && (
        <>
          <div className="absolute top-1 left-1.5 w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_#fbbf24] animate-pulse z-20" />
          <div className="absolute top-1 right-1.5 w-1.5 h-1.5 rounded-full bg-amber-300 shadow-[0_0_6px_#f59e0b] animate-pulse z-20" style={{ animationDelay: '0.3s' }} />
          <div className="absolute bottom-1 left-1.5 w-1.5 h-1.5 rounded-full bg-yellow-400 shadow-[0_0_6px_#d97706] animate-pulse z-20" style={{ animationDelay: '0.6s' }} />
          <div className="absolute bottom-1 right-1.5 w-1.5 h-1.5 rounded-full bg-orange-400 shadow-[0_0_6px_#ea580c] animate-pulse z-20" style={{ animationDelay: '0.9s' }} />
        </>
      )}

      <div className="w-full h-full relative transition-transform duration-300 group-hover:rotate-x-12" style={{ transform: 'rotateX(15deg) scale(0.95)' }}>
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full p-1 drop-shadow-md"
        >
          {/* Outer board border line */}
          <rect
            x={pad - 2}
            y={pad - 2}
            width={100 - 2 * pad + 4}
            height={100 - 2 * pad + 4}
            fill="none"
            stroke={item.borderColor || lineColor}
            strokeWidth="1.5"
            rx="3"
            opacity="0.8"
          />

          {/* Grid lines */}
          {Array.from({ length: 5 }).map((_, i) => {
            const startH = getCoords(i, 0);
            const endH = getCoords(i, 4);
            const startV = getCoords(0, i);
            const endV = getCoords(4, i);
            return (
              <g key={i}>
                <line
                  x1={startH.x}
                  y1={startH.y}
                  x2={endH.x}
                  y2={endH.y}
                  stroke={lineColor}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <line
                  x1={startV.x}
                  y1={startV.y}
                  x2={endV.x}
                  y2={endV.y}
                  stroke={lineColor}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Diagonals */}
          {diagonals.map(([u, v], idx) => {
            const r1 = Math.floor(u / 5), c1 = u % 5;
            const r2 = Math.floor(v / 5), c2 = v % 5;
            const p1 = getCoords(r1, c1);
            const p2 = getCoords(r2, c2);
            return (
              <line
                key={`diag-${idx}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={lineColor}
                strokeWidth="1.2"
                strokeDasharray="none"
                opacity="0.9"
              />
            );
          })}

          {/* Intersections Dots */}
          {Array.from({ length: 25 }).map((_, id) => {
            const r = Math.floor(id / 5);
            const c = id % 5;
            const p = getCoords(r, c);
            return (
              <circle
                key={`dot-${id}`}
                cx={p.x}
                cy={p.y}
                r="2.2"
                fill={dotColor}
                stroke={accentColor}
                strokeWidth="0.5"
              />
            );
          })}

          {/* Sample Pieces preview */}
          {showPieces && (
            <>
              {/* 4 Tigers at 4 Corners */}
              {[0, 4, 20, 24].map((id) => {
                const r = Math.floor(id / 5);
                const c = id % 5;
                const p = getCoords(r, c);
                return (
                  <text
                    key={`tiger-${id}`}
                    x={p.x}
                    y={p.y + 2.5}
                    fontSize="7.5"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {tigerEmoji}
                  </text>
                );
              })}

              {/* 4 Goat Stacks at center nodes 6, 8, 16, 18 */}
              {[6, 8, 16, 18].map((id) => {
                const r = Math.floor(id / 5);
                const c = id % 5;
                const p = getCoords(r, c);
                return (
                  <g key={`goat-${id}`}>
                    <circle cx={p.x} cy={p.y} r="3.8" fill="#facc15" fillOpacity="0.3" stroke="#f59e0b" strokeWidth="0.8" />
                    <text
                      x={p.x}
                      y={p.y + 1.8}
                      fontSize="5"
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {goatEmoji}
                    </text>
                  </g>
                );
              })}
            </>
          )}
        </svg>
      </div>
      <div className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-black/80 text-[8px] font-mono font-bold text-amber-300 backdrop-blur-xs border border-amber-500/30">
        {item.rarity || '5x5'}
      </div>
    </div>
  );
};

