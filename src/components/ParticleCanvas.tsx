import React, { useEffect, useRef } from 'react';

export interface ParticleEffectTrigger {
  id: number;
  x: number;
  y: number;
  color?: string;
  count?: number;
}

interface ParticleCanvasProps {
  effects: ParticleEffectTrigger[];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export const ParticleCanvas: React.FC<ParticleCanvasProps> = ({ effects }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);

  const isLoopRunningRef = useRef(false);

  useEffect(() => {
    if (effects.length === 0) return;
    const latest = effects[effects.length - 1];
    if (!latest) return;

    const count = latest.count || 24;
    const baseColor = latest.color || '#f59e0b'; // Amber glow default
    const colors = [baseColor, '#ef4444', '#f97316', '#facc15', '#ffffff'];

    const newParticles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 4.5;
      newParticles.push({
        x: latest.x,
        y: latest.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.5,
        size: 2.5 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        life: 0,
        maxLife: 25 + Math.random() * 20,
      });
    }

    particlesRef.current.push(...newParticles);

    if (!isLoopRunningRef.current) {
      startLoop();
    }
  }, [effects]);

  const startLoop = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    isLoopRunningRef.current = true;
    let animId: number;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (particlesRef.current.length === 0) {
        isLoopRunningRef.current = false;
        return;
      }

      const remaining: Particle[] = [];
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08; // gravity
        p.life += 1;
        p.alpha = Math.max(0, 1 - p.life / p.maxLife);

        if (p.life < p.maxLife) {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 8;
          ctx.shadowColor = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          remaining.push(p);
        }
      }

      particlesRef.current = remaining;
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
  };

  return (
    <canvas
      ref={canvasRef}
      width={400}
      height={400}
      className="absolute inset-0 pointer-events-none z-[45]"
    />
  );
};
