import React, { useEffect, useState } from 'react';
import { Check, Palette, X } from 'lucide-react';
import { UserProfile } from '../types';
import { sound } from '../utils/audio';
import {
  CURATED_THEME_SETS,
  CuratedThemeSet,
  getCuratedThemeByBoardId,
} from '../data/curatedThemes';
import { TigerEmblem, GoatEmblem } from './ThemePieceEmblem';

interface StoreModalProps {
  isOpen: boolean;
  user: UserProfile;
  onClose: () => void;
  onBuy: (id: string) => void;
  onEquip: (id: string) => void;
  onUpdateProfile?: (updater: (prev: UserProfile) => UserProfile) => void;
}

const DIAGONAL_PAIRS: readonly [number, number][] = [
  [0, 6], [6, 12], [2, 6], [6, 10],
  [2, 8], [8, 14], [4, 8], [8, 12],
  [10, 16], [16, 22], [12, 16], [16, 20],
  [12, 18], [18, 24], [14, 18], [18, 22],
];

const MiniPieceToken: React.FC<{
  theme: CuratedThemeSet;
  kind: 'tiger' | 'sheep';
  size?: number;
}> = ({ theme, kind, size = 30 }) => {
  const p = kind === 'tiger' ? theme.tiger : theme.sheep;
  const emblemSize = Math.round(size * 0.62);

  return (
    <div
      style={{
        width: size,
        height: size,
        background: p.bg,
        borderColor: p.border,
        boxShadow: `${p.shadow}, 0 0 0 1.5px ${p.ring}`,
      }}
      className="relative rounded-full border flex items-center justify-center shrink-0"
    >
      <div
        style={{
          borderColor: p.innerBorder,
          backgroundColor: p.innerBg,
        }}
        className="absolute inset-[2px] rounded-full border flex items-center justify-center"
      >
        {kind === 'tiger' ? (
          <TigerEmblem color={p.emblemColor} accent={p.emblemAccent} size={emblemSize} />
        ) : (
          <GoatEmblem color={p.emblemColor} accent={p.emblemAccent} size={emblemSize} />
        )}
      </div>
    </div>
  );
};

const FullThemeBoardPreview: React.FC<{ theme: CuratedThemeSet }> = ({ theme }) => {
  const pad = 16;
  const step = (100 - pad * 2) / 4;
  const coord = (index: number) => ({
    x: pad + (index % 5) * step,
    y: pad + Math.floor(index / 5) * step,
  });

  const b = theme.board;
  const corners = [0, 4, 20, 24];
  const goats = [6, 8, 16, 18];

  return (
    <div
      className="relative w-full aspect-square rounded-2xl overflow-hidden border-[3px] flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.03]"
      style={{
        background: `radial-gradient(circle at 50% 42%, ${b.surfaceCenter} 0%, ${b.surfaceEdge} 100%)`,
        borderColor: b.outerBorder,
        boxShadow: b.shadow,
      }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
        {/* Double inner hairline frame */}
        <rect
          x="5"
          y="5"
          width="90"
          height="90"
          rx="6"
          fill="none"
          stroke={b.innerFrame}
          strokeWidth="1"
        />

        {/* Subtle theme watermark center ring */}
        <circle
          cx="50"
          cy="50"
          r="26"
          fill="none"
          stroke={b.patternColor}
          strokeWidth="1.2"
        />
        {theme.pattern === 'frost' && (
          <>
            <line x1="50" y1="12" x2="50" y2="88" stroke={b.patternColor} strokeWidth="1" />
            <line x1="12" y1="50" x2="88" y2="50" stroke={b.patternColor} strokeWidth="1" />
          </>
        )}
        {(theme.pattern === 'jungle' || theme.pattern === 'dragon') && (
          <polygon
            points="50,10 90,50 50,90 10,50"
            fill="none"
            stroke={b.patternColor}
            strokeWidth="1.1"
          />
        )}
        {theme.pattern === 'artdeco' && (
          <rect
            x="9"
            y="9"
            width="82"
            height="82"
            rx="4"
            fill="none"
            stroke={b.patternColor}
            strokeWidth="1"
          />
        )}

        {/* Corner brackets */}
        <path d="M6 17 V6 H17 M83 6 H94 V17 M6 83 V94 H17 M83 94 H94 V83" fill="none" stroke={b.cornerColor} strokeWidth="2" strokeLinecap="round" />

        {/* Soft luminous line glow */}
        {Array.from({ length: 5 }).map((_, i) => (
          <g key={`glow-${i}`}>
            <line x1={pad} y1={pad + i * step} x2={100 - pad} y2={pad + i * step} stroke={b.lineGlow} strokeWidth="3.2" strokeLinecap="round" />
            <line x1={pad + i * step} y1={pad} x2={pad + i * step} y2={100 - pad} stroke={b.lineGlow} strokeWidth="3.2" strokeLinecap="round" />
          </g>
        ))}

        {/* Crisp grid lines */}
        {Array.from({ length: 5 }).map((_, i) => (
          <g key={i}>
            <line x1={pad} y1={pad + i * step} x2={100 - pad} y2={pad + i * step} stroke={b.lineColor} strokeWidth="1.7" strokeLinecap="round" />
            <line x1={pad + i * step} y1={pad} x2={pad + i * step} y2={100 - pad} stroke={b.lineColor} strokeWidth="1.7" strokeLinecap="round" />
          </g>
        ))}

        {/* Diagonals */}
        {DIAGONAL_PAIRS.map(([a1, a2]) => {
          const p1 = coord(a1);
          const p2 = coord(a2);
          return (
            <line
              key={`${a1}-${a2}`}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={b.lineColor}
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          );
        })}

        {/* Sacred flower rings */}
        {goats.map((idx) => {
          const p = coord(idx);
          return (
            <circle
              key={`f-${idx}`}
              cx={p.x}
              cy={p.y}
              r="7.2"
              fill={b.flowerFill}
              stroke={b.flowerStroke}
              strokeWidth="0.9"
            />
          );
        })}

        {/* Empty intersection studs */}
        {Array.from({ length: 25 }).map((_, idx) => {
          if (corners.includes(idx) || goats.includes(idx)) return null;
          const p = coord(idx);
          return (
            <g key={`dot-${idx}`}>
              <circle cx={p.x} cy={p.y} r="2.2" fill={b.dotRim} />
              <circle cx={p.x} cy={p.y} r="1.2" fill={b.dotCore} />
            </g>
          );
        })}
      </svg>

      {/* Live Scaled Tiger Got at 4 Corners */}
      {corners.map((idx) => {
        const leftPct = 16 + (idx % 5) * 17;
        const topPct = 16 + Math.floor(idx / 5) * 17;
        return (
          <div
            key={`t-${idx}`}
            style={{ left: `${leftPct}%`, top: `${topPct}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          >
            <MiniPieceToken theme={theme} kind="tiger" size={20} />
          </div>
        );
      })}

      {/* Live Scaled Goat Got at 4 Flower Nodes */}
      {goats.map((idx) => {
        const leftPct = 16 + (idx % 5) * 17;
        const topPct = 16 + Math.floor(idx / 5) * 17;
        return (
          <div
            key={`g-${idx}`}
            style={{ left: `${leftPct}%`, top: `${topPct}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          >
            <MiniPieceToken theme={theme} kind="sheep" size={18} />
          </div>
        );
      })}
    </div>
  );
};

export const StoreModal: React.FC<StoreModalProps> = ({
  isOpen,
  user,
  onClose,
  onEquip,
  onUpdateProfile,
}) => {
  const [appliedToast, setAppliedToast] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.play('click');
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!appliedToast) return;
    const t = window.setTimeout(() => setAppliedToast(null), 1900);
    return () => window.clearTimeout(t);
  }, [appliedToast]);

  if (!isOpen) return null;

  const activeTheme = getCuratedThemeByBoardId(user.equipped?.board);

  const handleSelectTheme = (theme: CuratedThemeSet) => {
    sound.play('click');
    if (onUpdateProfile) {
      onUpdateProfile((prev) => {
        const existingInv = Array.isArray(prev.inventory) ? prev.inventory : [];
        const nextInv = Array.from(
          new Set([...existingInv, theme.boardId, theme.tigerId, theme.sheepId])
        ).slice(-100);
        return {
          ...prev,
          inventory: nextInv,
          activeTheme: theme.boardId,
          activeSkin: theme.tigerId,
          equipped: {
            ...prev.equipped,
            board: theme.boardId,
            tiger: theme.tigerId,
            sheep: theme.sheepId,
          },
        };
      });
    } else {
      onEquip(theme.boardId);
      onEquip(theme.tigerId);
      onEquip(theme.sheepId);
    }
    setAppliedToast(`${theme.name} — board, tiger & goat updated`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4 select-none"
      onClick={() => {
        sound.play('click');
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="themes-modal-title"
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl bg-[#171225] border border-[#e8941e]/45 shadow-[0_28px_70px_rgba(0,0,0,0.72)] text-white p-4 sm:p-6 relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-b from-amber-300 to-amber-600 text-[#1b1206] shadow-[0_6px_16px_rgba(245,158,11,0.35)] flex items-center justify-center shrink-0">
              <Palette className="w-5 h-5" />
            </span>
            <div>
              <h2
                id="themes-modal-title"
                className="font-royal text-lg sm:text-xl font-bold tracking-wide text-[#fdf2d4] leading-tight"
              >
                Royal Themes
              </h2>
              <p className="text-[11px] sm:text-xs text-stone-300">
                Each theme transforms the board, Tiger pieces, Goat pieces &amp; arena
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onClose();
            }}
            aria-label="Close Themes"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-stone-200 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 5 Complete Theme Showcase Cards */}
        <div className="flex-1 overflow-y-auto py-4 sm:py-5">
          <div className="flex flex-wrap justify-center gap-3 sm:gap-3.5">
            {CURATED_THEME_SETS.map((theme) => {
              const active = activeTheme.key === theme.key;
              return (
                <button
                  key={theme.key}
                  type="button"
                  data-theme-id={theme.boardId}
                  data-active={active ? 'true' : 'false'}
                  onClick={() => handleSelectTheme(theme)}
                  className={`group w-[calc(50%-0.375rem)] sm:w-[172px] rounded-2xl p-2.5 sm:p-3 border-2 text-left flex flex-col gap-2.5 transition-[transform,border-color,background-color,box-shadow] duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd266] ${
                    active
                      ? 'bg-[#2a2140] border-[#f5a123] shadow-[0_12px_28px_rgba(245,161,35,0.25)] ring-2 ring-[#f5a123]/30'
                      : 'bg-[#120e1c] border-white/10 hover:border-[#e8941e]/60 hover:-translate-y-0.5'
                  }`}
                >
                  {/* Full Live Mini Board with Corner Tigers & Center Goats */}
                  <FullThemeBoardPreview theme={theme} />

                  {/* Theme Name & Material Subtitle */}
                  <div className="min-w-0 px-0.5">
                    <div className="text-xs sm:text-[13px] font-extrabold text-[#fdf2d4] truncate">
                      {theme.name}
                    </div>
                    <div className="text-[10px] text-stone-400 truncate mt-0.5">
                      {theme.subtitle}
                    </div>
                  </div>

                  {/* Paired Tiger & Goat Piece Preview Row */}
                  <div className="flex items-center justify-around gap-2 py-2 px-2 rounded-xl bg-black/25 border border-white/10">
                    <div className="flex flex-col items-center gap-1">
                      <MiniPieceToken theme={theme} kind="tiger" size={28} />
                      <span className="text-[9px] font-bold tracking-wider uppercase text-stone-300">
                        Tiger
                      </span>
                    </div>
                    <div className="w-px h-7 bg-white/10" aria-hidden="true" />
                    <div className="flex flex-col items-center gap-1">
                      <MiniPieceToken theme={theme} kind="sheep" size={26} />
                      <span className="text-[9px] font-bold tracking-wider uppercase text-stone-300">
                        Goat
                      </span>
                    </div>
                  </div>

                  {/* Apply / Active Button */}
                  <div
                    className={`w-full py-1.5 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 transition-colors ${
                      active
                        ? 'bg-gradient-to-b from-[#f9a825] to-[#e07b08] text-white shadow-[0_2px_0_#9b5106]'
                        : 'bg-white/10 group-hover:bg-white/15 text-stone-200'
                    }`}
                  >
                    {active ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Active Set</span>
                      </>
                    ) : (
                      <span>Apply Set</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3 shrink-0">
          <p className="text-xs font-semibold text-[#ffd266] min-h-[1rem]">
            {appliedToast || ''}
          </p>
          <button
            type="button"
            onClick={() => {
              sound.play('click');
              onClose();
            }}
            className="px-6 py-2.5 rounded-2xl bg-gradient-to-b from-[#f9a825] to-[#e07b08] hover:from-[#fbbf24] hover:to-[#f59e0b] text-white font-extrabold text-sm shadow-[0_4px_14px_rgba(224,123,8,0.3),0_2px_0_#9b5106] active:translate-y-[1px] transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
