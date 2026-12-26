import React, { useMemo } from 'react';

interface Particle {
  id: number;
  x: number; // angle in deg or offset x
  y: number; // offset y
  size: number;
  color: string;
  tx: number; // target x distance
  ty: number; // target y distance
  rot: number; // rotation in deg
  delay: number; // seconds
  duration: number; // seconds
  shape: 'circle' | 'square' | 'star' | 'ribbon';
}

interface ConfettiExplosionProps {
  particleCount?: number;
  mode?: 'burst' | 'rain' | 'full';
  className?: string;
}

const COLORS = [
  '#f59e0b', // amber
  '#ef4444', // red
  '#10b981', // emerald
  '#3b82f6', // blue
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#facc15', // yellow
  '#38bdf8', // sky
];

export const ConfettiExplosion: React.FC<ConfettiExplosionProps> = ({
  particleCount = 50,
  mode = 'full',
  className = '',
}) => {
  const burstParticles = useMemo(() => {
    const items: Particle[] = [];
    const count = mode === 'full' ? Math.floor(particleCount * 0.6) : particleCount;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * 360 + (Math.random() * 20 - 10);
      const distance = 80 + Math.random() * 180;
      const rad = (angle * Math.PI) / 180;
      const tx = Math.cos(rad) * distance;
      const ty = Math.sin(rad) * distance;

      items.push({
        id: i,
        x: 0,
        y: 0,
        size: Math.floor(Math.random() * 8) + 6,
        color: COLORS[i % COLORS.length],
        tx,
        ty,
        rot: Math.floor(Math.random() * 720) - 360,
        delay: Math.random() * 0.25,
        duration: 0.8 + Math.random() * 0.8,
        shape: ['circle', 'square', 'star', 'ribbon'][i % 4] as any,
      });
    }
    return items;
  }, [particleCount, mode]);

  const rainParticles = useMemo(() => {
    if (mode === 'burst') return [];
    const items: Particle[] = [];
    const count = mode === 'full' ? Math.floor(particleCount * 0.5) : particleCount;

    for (let i = 0; i < count; i++) {
      items.push({
        id: i,
        x: Math.random() * 100, // percentage left
        y: -10,
        size: Math.floor(Math.random() * 10) + 6,
        color: COLORS[i % COLORS.length],
        tx: Math.random() * 40 - 20,
        ty: 0,
        rot: Math.floor(Math.random() * 360),
        delay: Math.random() * 2,
        duration: 2.5 + Math.random() * 2,
        shape: ['circle', 'square', 'star', 'ribbon'][i % 4] as any,
      });
    }
    return items;
  }, [particleCount, mode]);

  return (
    <div className={`absolute inset-0 pointer-events-none overflow-hidden z-30 ${className}`}>
      {/* 360 Explosion Burst Particles */}
      {(mode === 'burst' || mode === 'full') && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-0 h-0">
          {burstParticles.map((p) => (
            <div
              key={`burst-${p.id}`}
              className="absolute animate-particle-burst"
              style={
                {
                  '--tw-tx': `${p.tx}px`,
                  '--tw-ty': `${p.ty}px`,
                  '--tw-rot': `${p.rot}deg`,
                  '--burst-duration': `${p.duration}s`,
                  animationDelay: `${p.delay}s`,
                  width: `${p.size}px`,
                  height: `${p.shape === 'ribbon' ? p.size * 2 : p.size}px`,
                  backgroundColor: p.color,
                  borderRadius: p.shape === 'circle' ? '50%' : p.shape === 'ribbon' ? '2px' : '3px',
                  boxShadow: `0 0 10px ${p.color}`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Confetti Rain Stream */}
      {(mode === 'rain' || mode === 'full') &&
        rainParticles.map((p) => (
          <div
            key={`rain-${p.id}`}
            className="absolute animate-confetti-fall"
            style={
              {
                left: `${p.x}%`,
                top: `${p.y}%`,
                '--fall-duration': `${p.duration}s`,
                animationDelay: `${p.delay}s`,
                width: `${p.size}px`,
                height: `${p.shape === 'ribbon' ? p.size * 2.5 : p.size}px`,
                backgroundColor: p.color,
                borderRadius: p.shape === 'circle' ? '50%' : '2px',
                boxShadow: `0 0 8px ${p.color}`,
              } as React.CSSProperties
            }
          />
        ))}
    </div>
  );
};
