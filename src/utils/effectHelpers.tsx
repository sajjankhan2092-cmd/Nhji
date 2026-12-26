import React from 'react';

export const renderCaptureSvgShape = (burstType: string, color: string) => {
  if (burstType?.includes('thunder') || burstType === 'thunderbolt' || burstType === 'thunder_crater') {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M 50 10 L 30 50 L 60 55 L 40 90 L 75 45 L 45 40 Z" stroke={color} strokeWidth="5" fill={color} fillOpacity="0.3" strokeLinecap="round" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 12px ${color})` }} />
        <path d="M 20 30 L 40 50 M 80 70 L 60 55" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }
  if (burstType?.includes('ice') || burstType?.includes('crystal') || burstType?.includes('glass')) {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M 50 10 L 60 38 L 90 40 L 65 60 L 75 90 L 50 70 L 25 90 L 35 60 L 10 40 L 40 38 Z" stroke={color} strokeWidth="5" fill="#22d3ee" fillOpacity="0.25" strokeLinecap="round" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 10px ${color})` }} />
        <circle cx="50" cy="50" r="15" stroke="#ffffff" strokeWidth="3" fill="none" />
      </svg>
    );
  }
  if (burstType?.includes('portal') || burstType?.includes('void') || burstType?.includes('galaxy') || burstType?.includes('cosmic') || burstType?.includes('omega')) {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <ellipse cx="50" cy="50" rx="40" ry="18" transform="rotate(-30 50 50)" stroke={color} strokeWidth="6" fill="none" style={{ filter: `drop-shadow(0 0 10px ${color})` }} />
        <ellipse cx="50" cy="50" rx="35" ry="14" transform="rotate(45 50 50)" stroke="#ffffff" strokeWidth="4" fill="none" />
        <circle cx="50" cy="50" r="8" fill={color} style={{ filter: `drop-shadow(0 0 8px ${color})` }} />
      </svg>
    );
  }
  if (burstType?.includes('solar') || burstType?.includes('hypernova') || burstType?.includes('celestial') || burstType?.includes('star')) {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M 50 5 L 58 35 L 88 38 L 64 58 L 72 88 L 50 72 L 28 88 L 36 58 L 12 38 L 42 35 Z" stroke={color} strokeWidth="5" fill={color} fillOpacity="0.4" style={{ filter: `drop-shadow(0 0 14px ${color})` }} />
        <circle cx="50" cy="50" r="16" stroke="#ffffff" strokeWidth="4" fill="none" />
      </svg>
    );
  }
  if (burstType?.includes('fire') || burstType?.includes('dragon') || burstType?.includes('ruby') || burstType?.includes('phoenix')) {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M 50 15 Q 70 40 60 70 Q 80 50 75 90 Q 50 75 25 90 Q 20 50 40 70 Q 30 40 50 15 Z" stroke={color} strokeWidth="5" fill="#ea580c" fillOpacity="0.35" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 12px ${color})` }} />
        <path d="M 50 30 Q 60 50 55 75 Q 50 65 45 75 Q 40 50 50 30 Z" stroke="#ffffff" strokeWidth="3" fill="#fbbf24" fillOpacity="0.6" />
      </svg>
    );
  }
  // Default 3-claw slash
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <path d="M 15 20 Q 50 50 85 80" stroke={color} strokeWidth="6" strokeLinecap="round" fill="none" style={{ filter: `drop-shadow(0 0 8px ${color})` }} />
      <path d="M 28 12 Q 58 45 88 72" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" fill="none" style={{ filter: `drop-shadow(0 0 12px ${color})` }} />
      <path d="M 10 38 Q 45 62 76 92" stroke={color} strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  );
};

export const getBurstParticle = (bt?: string, emoji?: string) => {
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
