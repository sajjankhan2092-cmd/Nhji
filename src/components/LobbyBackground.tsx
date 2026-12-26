import React, { useEffect, useState, useMemo } from 'react';
import { getCuratedThemeByBoardId } from '../data/curatedThemes';
import durbarBackdrop from '../assets/images/lobby_durbar_bg_1796982451615.jpg';

interface LobbyBackgroundProps {
  equippedBoardId?: string;
  variant?: 'menu' | 'game';
}

interface EmberSpec {
  id: number;
  left: number;
  bottom: number;
  size: number;
  dx: number;
  dur: number;
  delay: number;
}

export const LobbyBackground: React.FC<LobbyBackgroundProps> = ({
  equippedBoardId,
  variant = 'game',
}) => {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [imgFailed, setImgFailed] = useState(false);

  // Derive atmospheric arena mood from the player's currently equipped Theme Set
  const activeTheme = useMemo(
    () => getCuratedThemeByBoardId(equippedBoardId),
    [equippedBoardId]
  );
  const themeAccent = activeTheme.arena.accent;

  useEffect(() => {
    let rafId = 0;
    const handleMouseMove = (e: MouseEvent) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const offsetX = ((e.clientX - cx) / cx) * 10;
        const offsetY = ((e.clientY - cy) / cy) * 8;
        setParallax({ x: offsetX, y: offsetY });
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  // Gentle, low-overhead rising embers (compositor-only CSS keyframes)
  const embers = useMemo<EmberSpec[]>(
    () =>
      Array.from({ length: 14 }).map((_, i) => ({
        id: i,
        left: 6 + ((i * 29) % 88),
        bottom: 4 + ((i * 17) % 45),
        size: 2 + (i % 2),
        dx: ((i % 5) - 2) * 12,
        dur: 6.5 + (i % 4) * 1.6,
        delay: (i % 5) * 0.9,
      })),
    []
  );

  if (variant === 'menu') {
    return (
      <div className="fixed inset-0 pointer-events-none overflow-hidden select-none z-0 bg-gradient-to-b from-[#171323] via-[#211b33] to-[#1a1528]">
        {/* Subtle Durbar Hall Depth */}
        {!imgFailed && (
          <img
            src={durbarBackdrop}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center opacity-[0.07] mix-blend-luminosity"
          />
        )}
        {/* Gentle Warm Top Accent Vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_18%,rgba(245,158,11,0.08)_0%,transparent_58%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(10,8,18,0.55)_100%)]" />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden select-none z-0 bg-[#f5f0e6] dark:bg-[#0b0a09] transition-colors duration-300">
      {/* Illustrated Royal Durbar Hall Backdrop with Subtle Parallax */}
      <div
        className="absolute -inset-6 transition-transform duration-300 ease-out will-change-transform"
        style={{
          transform: `translate3d(${-parallax.x}px, ${-parallax.y}px, 0) scale(1.06)`,
        }}
      >
        {!imgFailed ? (
          <img
            src={durbarBackdrop}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center opacity-[0.14] dark:opacity-50 transition-opacity duration-300"
          />
        ) : (
          <div className="w-full h-full bg-[radial-gradient(ellipse_at_top,#e8dcc6_0%,#f5f0e6_75%)] dark:bg-[radial-gradient(ellipse_at_top,#261c12_0%,#0b0a09_75%)]" />
        )}
      </div>

      {/* Skin-Synced Ambient Overhead Glow */}
      <div
        className="absolute -top-32 left-1/2 -translate-x-1/2 w-[560px] h-[340px] rounded-full blur-3xl opacity-25 dark:opacity-20 transition-colors duration-700"
        style={{
          background: `radial-gradient(circle, ${themeAccent} 0%, transparent 70%)`,
        }}
      />

      {/* Theme-Synced Arena Gradient Scrim */}
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          background: `linear-gradient(180deg, ${activeTheme.arena.bgFrom}cc 0%, ${activeTheme.arena.bgFrom}b8 48%, ${activeTheme.arena.bgTo}ee 100%)`,
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at center, transparent 28%, ${activeTheme.arena.bgTo}b8 100%)`,
        }}
      />

      {/* Subtle Rotating 5x5 Bagh Chal Sacred Geometry Accent */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[460px] h-[460px] sm:w-[580px] sm:h-[580px] opacity-[0.12] dark:opacity-[0.07]">
        <svg viewBox="0 0 200 200" className="w-full h-full animate-mandala-slow">
          <rect x="28" y="28" width="144" height="144" fill="none" stroke={themeAccent} strokeWidth="1" />
          <line x1="28" y1="64" x2="172" y2="64" stroke={themeAccent} strokeWidth="0.8" />
          <line x1="28" y1="100" x2="172" y2="100" stroke={themeAccent} strokeWidth="0.8" />
          <line x1="28" y1="136" x2="172" y2="136" stroke={themeAccent} strokeWidth="0.8" />
          <line x1="64" y1="28" x2="64" y2="172" stroke={themeAccent} strokeWidth="0.8" />
          <line x1="100" y1="28" x2="100" y2="172" stroke={themeAccent} strokeWidth="0.8" />
          <line x1="136" y1="28" x2="136" y2="172" stroke={themeAccent} strokeWidth="0.8" />
          <line x1="28" y1="28" x2="172" y2="172" stroke={themeAccent} strokeWidth="0.9" />
          <line x1="172" y1="28" x2="28" y2="172" stroke={themeAccent} strokeWidth="0.9" />
          <polygon points="100,28 172,100 100,172 28,100" fill="none" stroke={themeAccent} strokeWidth="1" />
          <circle cx="100" cy="100" r="88" fill="none" stroke={themeAccent} strokeWidth="0.7" strokeDasharray="3 5" />
        </svg>
      </div>

      {/* Subtle Theme-Synced Floating Embers */}
      <div className="absolute inset-0 overflow-hidden">
        {embers.map((e) => (
          <span
            key={e.id}
            style={
              {
                left: `${e.left}%`,
                bottom: `${e.bottom}%`,
                width: `${e.size}px`,
                height: `${e.size}px`,
                backgroundColor: themeAccent,
                boxShadow: `0 0 8px ${themeAccent}`,
                '--ember-dx': `${e.dx}px`,
                '--ember-dur': `${e.dur}s`,
                '--ember-delay': `${e.delay}s`,
              } as React.CSSProperties
            }
            className="absolute rounded-full animate-ember-rise"
          />
        ))}
      </div>
    </div>
  );
};
