import React from 'react';

interface PieceEmblemProps {
  color: string;
  accent: string;
  size?: number;
  className?: string;
}

/** Crisp sculpted royal Tiger head crest emblem */
export const TigerEmblem: React.FC<PieceEmblemProps> = ({
  color,
  accent,
  size = 24,
  className = '',
}) => (
  <svg
    viewBox="0 0 64 64"
    width={size}
    height={size}
    className={`select-none pointer-events-none ${className}`}
    aria-hidden="true"
  >
    {/* Ears */}
    <path d="M12 24 C10 12, 20 8, 25 17 Z" fill={color} stroke={accent} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M52 24 C54 12, 44 8, 39 17 Z" fill={color} stroke={accent} strokeWidth="2.4" strokeLinejoin="round" />
    {/* Head shield with cheek ruffs */}
    <path
      d="M17 20 C23 14, 41 14, 47 20 C52 26, 56 32, 51 39 C47 45, 43 52, 32 54 C21 52, 17 45, 13 39 C8 32, 12 26, 17 20 Z"
      fill={color}
      stroke={accent}
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    {/* Royal forehead stripes */}
    <path d="M32 16 L32 25" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
    <path d="M24 19 L27.5 26" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
    <path d="M40 19 L36.5 26" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
    {/* Side cheek stripes */}
    <path d="M14 34 L21 35" stroke={accent} strokeWidth="2.3" strokeLinecap="round" />
    <path d="M50 34 L43 35" stroke={accent} strokeWidth="2.3" strokeLinecap="round" />
    {/* Fierce eyes */}
    <path d="M21 31 L27 33" stroke={accent} strokeWidth="3.2" strokeLinecap="round" />
    <path d="M43 31 L37 33" stroke={accent} strokeWidth="3.2" strokeLinecap="round" />
    {/* Nose & mouth */}
    <path d="M28 40 L36 40 L32 45 Z" fill={accent} />
    <path d="M32 45 L32 48.5 M32 48.5 Q27 50 25 47.5 M32 48.5 Q37 50 39 47.5" fill="none" stroke={accent} strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

/** Crisp sculpted Himalayan Goat / Ram crest emblem */
export const GoatEmblem: React.FC<PieceEmblemProps> = ({
  color,
  accent,
  size = 24,
  className = '',
}) => (
  <svg
    viewBox="0 0 64 64"
    width={size}
    height={size}
    className={`select-none pointer-events-none ${className}`}
    aria-hidden="true"
  >
    {/* Sweeping curved royal horns */}
    <path
      d="M25 22 C21 10, 9 9, 10 21 C10.6 25, 13.5 26, 15 24 C14.5 18, 19.5 17, 22 25"
      fill={accent}
      stroke={color}
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path
      d="M39 22 C43 10, 55 9, 54 21 C53.4 25, 50.5 26, 49 24 C49.5 18, 44.5 17, 42 25"
      fill={accent}
      stroke={color}
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    {/* Ears */}
    <path d="M20 27 L9 30 L17 36 Z" fill={color} />
    <path d="M44 27 L55 30 L47 36 Z" fill={color} />
    {/* Noble face silhouette */}
    <path
      d="M22 22 C26 19, 38 19, 42 22 C45 27, 45 36, 40 44 C37 49, 34.5 53, 32 54 C29.5 53, 27 49, 24 44 C19 36, 19 27, 22 22 Z"
      fill={color}
    />
    {/* Crown diamond forehead mark */}
    <polygon points="32,23 35.5,27 32,31 28.5,27" fill={accent} opacity="0.92" />
    {/* Eyes */}
    <circle cx="26" cy="34" r="2.2" fill={accent} />
    <circle cx="38" cy="34" r="2.2" fill={accent} />
    {/* Muzzle chevron */}
    <path d="M28.5 44 L32 47 L35.5 44" fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
