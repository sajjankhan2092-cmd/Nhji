import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import {
  LOADING_DURATION_MS,
  LOADING_EXIT_MS,
  LOADING_READY_HOLD_MS,
  computeLoadingProgress,
} from '../utils/loadingSequence';
import courtyardBackdrop from '../assets/images/loading_royal_courtyard_1797786085857.jpg';
import royalEmblem from '../assets/images/emblem_tiger_goat_1796982452394.jpg';
import lobbyDurbarBackdrop from '../assets/images/lobby_durbar_bg_1796982451615.jpg';

interface SplashScreenProps {
  onFinish?: () => void;
  onComplete?: () => void;
}

// Circular progress halo geometry (viewBox 220x220)
const RING_RADIUS = 101;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish, onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [backdropError, setBackdropError] = useState(false);
  const [emblemError, setEmblemError] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const hasTriggeredExitRef = useRef(false);
  const hasCompletedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);

  const embers = useMemo(
    () =>
      Array.from({ length: 16 }).map((_, i) => ({
        id: i,
        left: 6 + ((i * 29) % 88),
        bottom: 4 + ((i * 19) % 48),
        size: 2 + (i % 3),
        dx: ((i % 5) - 2) * 14,
        dur: 6.2 + (i % 4) * 1.35,
        delay: (i % 6) * 0.55,
      })),
    []
  );

  // Subtle decorative compass ticks around the medallion halo
  const compassTicks = useMemo(
    () =>
      Array.from({ length: 24 }).map((_, i) => {
        const angle = (i * 15 * Math.PI) / 180;
        const isCardinal = i % 6 === 0;
        const inner = isCardinal ? 89 : 92;
        const outer = 95;
        return {
          x1: 110 + Math.cos(angle) * inner,
          y1: 110 + Math.sin(angle) * inner,
          x2: 110 + Math.cos(angle) * outer,
          y2: 110 + Math.sin(angle) * outer,
          isCardinal,
        };
      }),
    []
  );

  const completeTransition = useCallback(() => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    if (onComplete) onComplete();
    else if (onFinish) onFinish();
  }, [onComplete, onFinish]);

  const startAutoExit = useCallback(() => {
    if (hasTriggeredExitRef.current) return;
    hasTriggeredExitRef.current = true;

    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    setProgress(100);
    setIsLoaded(true);
    setIsExiting(true);

    exitTimerRef.current = window.setTimeout(() => {
      completeTransition();
    }, LOADING_EXIT_MS);
  }, [completeTransition]);

  // Preload the lobby backdrop silently while the loading screen plays
  useEffect(() => {
    const img = new Image();
    img.src = lobbyDurbarBackdrop;
  }, []);

  // Expose state to body dataset for clean state tracking
  useEffect(() => {
    document.body.dataset.state = 'loading';
    return () => {
      if (document.body.dataset.state === 'loading') {
        document.body.dataset.state = 'lobby';
      }
    };
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  // Subtle pointer parallax on desktop pointers
  useEffect(() => {
    let rafId = 0;
    const handlePointerMove = (e: MouseEvent) => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        const cx = window.innerWidth / 2 || 1;
        const cy = window.innerHeight / 2 || 1;
        setParallax({
          x: ((e.clientX - cx) / cx) * 8,
          y: ((e.clientY - cy) / cy) * 6,
        });
      });
    };
    window.addEventListener('mousemove', handlePointerMove, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handlePointerMove);
    };
  }, []);

  // 60fps smooth loading progression that auto-opens the lobby once finished
  useEffect(() => {
    let rafId = 0;
    const startTime = performance.now();
    let lastReportedProgress = -1;
    let reachedHundred = false;

    const finalizeLoad = () => {
      if (reachedHundred || hasTriggeredExitRef.current) return;
      reachedHundred = true;
      setProgress(100);
      setIsLoaded(true);
      holdTimerRef.current = window.setTimeout(() => {
        startAutoExit();
      }, LOADING_READY_HOLD_MS);
    };

    const tick = (now: number) => {
      if (hasTriggeredExitRef.current || reachedHundred) return;
      const elapsed = now - startTime;
      const nextProgress = computeLoadingProgress(elapsed, LOADING_DURATION_MS);

      if (nextProgress !== lastReportedProgress) {
        lastReportedProgress = nextProgress;
        setProgress(nextProgress);
      }

      if (nextProgress >= 100) {
        finalizeLoad();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    const safetyTimer = window.setTimeout(finalizeLoad, LOADING_DURATION_MS + 180);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(safetyTimer);
    };
  }, [startAutoExit]);

  const ringOffset = RING_CIRCUMFERENCE * (1 - progress / 100);

  return (
    <div
      data-testid="loading-screen"
      data-loaded={isLoaded ? 'true' : 'false'}
      data-progress={progress}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#1a110a] text-[#fbf3e2] select-none overflow-hidden transition-[opacity,transform] duration-[260ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isExiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Full-Bleed Golden-Hour Himalayan Palace Courtyard Backdrop */}
      <div
        className="absolute -inset-5 pointer-events-none transition-transform duration-300 ease-out will-change-transform"
        style={{
          transform: `translate3d(${-parallax.x}px, ${-parallax.y}px, 0)`,
        }}
      >
        {!backdropError ? (
          <img
            src={courtyardBackdrop}
            alt="Royal Himalayan sandstone palace courtyard at golden hour"
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            fetchPriority="high"
            onError={() => setBackdropError(true)}
            className="w-full h-full object-cover object-center animate-loading-kenburns"
          />
        ) : (
          <div className="w-full h-full bg-[radial-gradient(ellipse_at_top,#6b421c_0%,#2b1a0e_52%,#140c07_100%)]" />
        )}
      </div>

      {/* Measured Contrast Scrims */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-[#170f09]/65 via-[#1c120b]/28 to-[#120b06]/92" />
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_45%,rgba(245,180,68,0.14)_0%,rgba(18,11,6,0.48)_55%,rgba(12,7,4,0.82)_100%)]" />

      {/* Warm Temple-Lamp Golden Motes */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {embers.map((m) => (
          <span
            key={m.id}
            style={
              {
                left: `${m.left}%`,
                bottom: `${m.bottom}%`,
                width: `${m.size}px`,
                height: `${m.size}px`,
                '--ember-dx': `${m.dx}px`,
                '--ember-dur': `${m.dur}s`,
                '--ember-delay': `${m.delay}s`,
              } as React.CSSProperties
            }
            className="absolute rounded-full bg-[#ffd27d]/80 shadow-[0_0_8px_rgba(245,176,65,0.7)] animate-ember-rise"
          />
        ))}
      </div>

      {/* Subtle Framed Heritage Border */}
      <div className="absolute inset-3 sm:inset-5 pointer-events-none border border-[#d8a74a]/20 rounded-xl" />

      {/* Minimal Centerpiece: Medallion + Circular Progress Halo + Title + Pure Gold Progress Bar */}
      <main className="relative z-10 px-6 flex flex-col items-center text-center max-w-lg w-full">
        <div className="relative w-44 h-44 sm:w-52 sm:h-52 mb-6 sm:mb-7 flex items-center justify-center animate-loading-medallion">
          {/* Soft Feathered Amber Halo */}
          <div className="absolute -inset-10 rounded-full bg-[radial-gradient(circle,rgba(245,176,65,0.22)_0%,rgba(217,119,6,0.06)_48%,transparent_72%)] animate-loading-halo pointer-events-none" />

          {/* Counter-Rotating Outer Sacred Geometry Ring */}
          <svg
            viewBox="0 0 220 220"
            aria-hidden="true"
            className="absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)] pointer-events-none animate-loading-orbit-reverse opacity-55"
          >
            <circle
              cx="110"
              cy="110"
              r="108"
              fill="none"
              stroke="#e5b95c"
              strokeWidth="0.9"
              strokeDasharray="3 9"
            />
          </svg>

          {/* Live Progress Arc & Compass Ticks */}
          <svg
            viewBox="0 0 220 220"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none -rotate-90 drop-shadow-[0_0_10px_rgba(245,176,65,0.45)]"
          >
            <defs>
              <linearGradient id="bb-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="50%" stopColor="#f5b041" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>

            <circle
              cx="110"
              cy="110"
              r={RING_RADIUS}
              fill="none"
              stroke="rgba(242, 212, 154, 0.2)"
              strokeWidth="3.5"
            />

            {compassTicks.map((t, idx) => (
              <line
                key={idx}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={t.isCardinal ? 'rgba(253,224,71,0.75)' : 'rgba(229,185,92,0.35)'}
                strokeWidth={t.isCardinal ? '1.8' : '1'}
                strokeLinecap="round"
              />
            ))}

            <circle
              cx="110"
              cy="110"
              r={RING_RADIUS}
              fill="none"
              stroke="url(#bb-ring-grad)"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={ringOffset}
            />
          </svg>

          {/* Engraved Brass Tiger vs Goat Medallion */}
          <div className="relative w-[78%] h-[78%] rounded-full p-[5px] bg-gradient-to-b from-[#fae08c] via-[#b8860b] to-[#5e3c06] shadow-[0_22px_50px_rgba(0,0,0,0.68),0_0_24px_rgba(245,176,65,0.28)]">
            <div className="relative w-full h-full rounded-full overflow-hidden bg-[#1b120a] ring-1 ring-[#fff0c2]/60">
              {!emblemError ? (
                <img
                  src={royalEmblem}
                  alt="Bagh Bakri emblem"
                  referrerPolicy="no-referrer"
                  onError={() => setEmblemError(true)}
                  className="w-full h-full object-cover scale-[1.18]"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[radial-gradient(circle,#7c4d12_0%,#26160a_100%)] text-[#f5d27a] font-royal text-3xl font-black">
                  BB
                </div>
              )}

              {/* Sweeping Metallic Gold Specular Highlight */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-full">
                <div className="w-1/3 h-full bg-gradient-to-r from-transparent via-[#fff6d6]/40 to-transparent animate-gold-shimmer" />
              </div>
            </div>
          </div>
        </div>

        {/* Clean Title Only */}
        <h1
          className="font-royal text-[2.45rem] sm:text-[3.5rem] leading-[1.04] font-black tracking-[0.12em] text-[#fdf2d4] drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)] animate-loading-rise"
          style={{ animationDelay: '90ms' }}
        >
          BAGH BAKRI
        </h1>

        {/* Pure Gold Progress Bar (No Extra Text) */}
        <div
          role="progressbar"
          aria-label="Loading"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="relative w-60 sm:w-72 h-2 mt-7 bg-[#0f0905]/85 rounded-full overflow-hidden border border-[#d8a74a]/40 shadow-[0_8px_24px_rgba(0,0,0,0.5)] animate-loading-rise"
          style={{ animationDelay: '160ms' }}
        >
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-[#b45309] via-[#e69a1f] to-[#fde08d] rounded-full will-change-transform"
            style={{
              transform: `scaleX(${progress / 100})`,
            }}
          />
          {!isLoaded && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="w-1/3 h-full bg-gradient-to-r from-transparent via-white/45 to-transparent animate-loading-sheen" />
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
