export type ThemePatternKind = 'mandala' | 'jungle' | 'frost' | 'dragon' | 'artdeco';

export interface CuratedThemeSet {
  key: 'royal_durbar' | 'emerald_jungle' | 'sapphire_frost' | 'crimson_dragon' | 'obsidian_royal';
  name: string;
  subtitle: string;
  boardId: string;
  tigerId: string;
  sheepId: string;
  aliases: readonly string[];
  pattern: ThemePatternKind;
  board: {
    surfaceCenter: string;
    surfaceEdge: string;
    outerBorder: string;
    innerFrame: string;
    lineColor: string;
    lineGlow: string;
    flowerFill: string;
    flowerStroke: string;
    dotRim: string;
    dotCore: string;
    cornerColor: string;
    shadow: string;
    patternColor: string;
  };
  tiger: {
    bg: string;
    border: string;
    ring: string;
    innerBg: string;
    innerBorder: string;
    emblemColor: string;
    emblemAccent: string;
    shadow: string;
    trailColor: string;
  };
  sheep: {
    bg: string;
    border: string;
    ring: string;
    innerBg: string;
    innerBorder: string;
    emblemColor: string;
    emblemAccent: string;
    stackBg: string;
    stackBorder: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    shadow: string;
    trailColor: string;
  };
  arena: {
    bgFrom: string;
    bgTo: string;
    accent: string;
    ember: string;
    scrimOpacity: string;
  };
}

export const CURATED_THEME_SETS: readonly CuratedThemeSet[] = [
  {
    key: 'royal_durbar',
    name: 'Royal Durbar',
    subtitle: 'Sandstone · Burnished Gold',
    boardId: 'board_royal_gold',
    tigerId: 'tiger_royal',
    sheepId: 'sheep_royal',
    aliases: ['board_default', 'board_artisan_inlay'],
    pattern: 'mandala',
    board: {
      surfaceCenter: '#f8eed9',
      surfaceEdge: '#dec394',
      outerBorder: '#9b6e2f',
      innerFrame: 'rgba(130, 88, 32, 0.34)',
      lineColor: '#7a521f',
      lineGlow: 'rgba(255, 240, 200, 0.45)',
      flowerFill: 'rgba(194, 120, 3, 0.14)',
      flowerStroke: '#b45309',
      dotRim: '#6e471a',
      dotCore: '#fff8e8',
      cornerColor: '#b7791f',
      shadow: '0 18px 40px rgba(74, 48, 16, 0.30)',
      patternColor: 'rgba(146, 98, 30, 0.11)',
    },
    tiger: {
      bg: 'radial-gradient(circle at 32% 28%, #fde68a 0%, #d97706 48%, #78350f 100%)',
      border: '#fef3c7',
      ring: '#78350f',
      innerBg: 'rgba(120, 53, 15, 0.22)',
      innerBorder: 'rgba(254, 243, 199, 0.55)',
      emblemColor: '#fffbeb',
      emblemAccent: '#451a03',
      shadow: '0 5px 12px rgba(92, 42, 8, 0.45)',
      trailColor: '#b45309',
    },
    sheep: {
      bg: 'radial-gradient(circle at 32% 28%, #ffffff 0%, #e7f6ef 56%, #a7f3d0 100%)',
      border: '#047857',
      ring: '#065f46',
      innerBg: 'rgba(5, 150, 105, 0.10)',
      innerBorder: 'rgba(4, 120, 87, 0.35)',
      emblemColor: '#065f46',
      emblemAccent: '#d97706',
      stackBg: '#065f46',
      stackBorder: '#022c22',
      badgeBg: '#065f46',
      badgeText: '#fefce8',
      badgeBorder: '#a7f3d0',
      shadow: '0 4px 10px rgba(6, 78, 59, 0.30)',
      trailColor: '#059669',
    },
    arena: {
      bgFrom: '#f7efe0',
      bgTo: '#e5d3b3',
      accent: '#c27803',
      ember: '#f59e0b',
      scrimOpacity: '0.72',
    },
  },
  {
    key: 'emerald_jungle',
    name: 'Emerald Temple',
    subtitle: 'Deep Jade · Molten Bronze',
    boardId: 'board_emerald_forest',
    tigerId: 'tiger_emerald',
    sheepId: 'sheep_emerald',
    aliases: [],
    pattern: 'jungle',
    board: {
      surfaceCenter: '#0d4e36',
      surfaceEdge: '#041f15',
      outerBorder: '#d9a441',
      innerFrame: 'rgba(110, 231, 183, 0.28)',
      lineColor: '#34d399',
      lineGlow: 'rgba(16, 185, 129, 0.35)',
      flowerFill: 'rgba(217, 164, 65, 0.18)',
      flowerStroke: '#fbbf24',
      dotRim: '#fbbf24',
      dotCore: '#ecfdf5',
      cornerColor: '#f5c45e',
      shadow: '0 18px 42px rgba(2, 32, 22, 0.50)',
      patternColor: 'rgba(110, 231, 183, 0.10)',
    },
    tiger: {
      bg: 'radial-gradient(circle at 30% 25%, #fed7aa 0%, #ea580c 46%, #7c2d12 100%)',
      border: '#fde68a',
      ring: '#431407',
      innerBg: 'rgba(67, 20, 7, 0.28)',
      innerBorder: 'rgba(254, 215, 170, 0.55)',
      emblemColor: '#fff7ed',
      emblemAccent: '#431407',
      shadow: '0 6px 14px rgba(0, 0, 0, 0.55)',
      trailColor: '#f97316',
    },
    sheep: {
      bg: 'radial-gradient(circle at 30% 25%, #ffffff 0%, #d1fae5 50%, #34d399 100%)',
      border: '#fef9c3',
      ring: '#064e3b',
      innerBg: 'rgba(6, 78, 59, 0.12)',
      innerBorder: 'rgba(6, 95, 70, 0.38)',
      emblemColor: '#064e3b',
      emblemAccent: '#d97706',
      stackBg: '#047857',
      stackBorder: '#022c22',
      badgeBg: '#fbbf24',
      badgeText: '#1c1712',
      badgeBorder: '#fef9c3',
      shadow: '0 5px 12px rgba(0, 0, 0, 0.42)',
      trailColor: '#34d399',
    },
    arena: {
      bgFrom: '#e6f5ee',
      bgTo: '#c2e3d3',
      accent: '#059669',
      ember: '#10b981',
      scrimOpacity: '0.78',
    },
  },
  {
    key: 'sapphire_frost',
    name: 'Sapphire Frost',
    subtitle: 'Glacier Blue · Solar Gold',
    boardId: 'board_sapphire',
    tigerId: 'tiger_sapphire',
    sheepId: 'sheep_ice',
    aliases: [],
    pattern: 'frost',
    board: {
      surfaceCenter: '#103c7d',
      surfaceEdge: '#041430',
      outerBorder: '#93c5fd',
      innerFrame: 'rgba(186, 230, 253, 0.32)',
      lineColor: '#7dd3fc',
      lineGlow: 'rgba(56, 189, 248, 0.42)',
      flowerFill: 'rgba(186, 230, 253, 0.16)',
      flowerStroke: '#e0f2fe',
      dotRim: '#e0f2fe',
      dotCore: '#0284c7',
      cornerColor: '#bae6fd',
      shadow: '0 18px 42px rgba(3, 19, 46, 0.55)',
      patternColor: 'rgba(186, 230, 253, 0.11)',
    },
    tiger: {
      bg: 'radial-gradient(circle at 30% 25%, #fef08a 0%, #f59e0b 48%, #9a3412 100%)',
      border: '#fffbeb',
      ring: '#7c2d12',
      innerBg: 'rgba(124, 45, 18, 0.25)',
      innerBorder: 'rgba(254, 249, 195, 0.60)',
      emblemColor: '#fffbeb',
      emblemAccent: '#451a03',
      shadow: '0 6px 14px rgba(0, 0, 0, 0.50)',
      trailColor: '#fbbf24',
    },
    sheep: {
      bg: 'radial-gradient(circle at 30% 25%, #ffffff 0%, #e0f2fe 54%, #7dd3fc 100%)',
      border: '#f0f9ff',
      ring: '#0369a1',
      innerBg: 'rgba(3, 105, 161, 0.10)',
      innerBorder: 'rgba(2, 132, 199, 0.35)',
      emblemColor: '#0c4a6e',
      emblemAccent: '#0ea5e9',
      stackBg: '#0284c7',
      stackBorder: '#082f49',
      badgeBg: '#e0f2fe',
      badgeText: '#082f49',
      badgeBorder: '#0284c7',
      shadow: '0 5px 12px rgba(0, 0, 0, 0.38)',
      trailColor: '#38bdf8',
    },
    arena: {
      bgFrom: '#e6f1fc',
      bgTo: '#c4dbf5',
      accent: '#2563eb',
      ember: '#38bdf8',
      scrimOpacity: '0.78',
    },
  },
  {
    key: 'crimson_dragon',
    name: 'Crimson Dragon',
    subtitle: 'Imperial Ruby · Pearl Silver',
    boardId: 'board_crimson_dragon',
    tigerId: 'tiger_crimson',
    sheepId: 'sheep_snow',
    aliases: [],
    pattern: 'dragon',
    board: {
      surfaceCenter: '#5c0e1f',
      surfaceEdge: '#1e0309',
      outerBorder: '#f0b651',
      innerFrame: 'rgba(253, 186, 116, 0.30)',
      lineColor: '#fbbf24',
      lineGlow: 'rgba(244, 63, 94, 0.38)',
      flowerFill: 'rgba(251, 191, 36, 0.16)',
      flowerStroke: '#fda4af',
      dotRim: '#fde68a',
      dotCore: '#be123c',
      cornerColor: '#fbbf24',
      shadow: '0 18px 42px rgba(45, 5, 15, 0.55)',
      patternColor: 'rgba(253, 164, 175, 0.10)',
    },
    tiger: {
      bg: 'radial-gradient(circle at 30% 25%, #fff7ed 0%, #f59e0b 40%, #b91c1c 100%)',
      border: '#fef08a',
      ring: '#7f1d1d',
      innerBg: 'rgba(127, 29, 29, 0.25)',
      innerBorder: 'rgba(254, 240, 138, 0.58)',
      emblemColor: '#fffbeb',
      emblemAccent: '#450a0a',
      shadow: '0 6px 14px rgba(0, 0, 0, 0.55)',
      trailColor: '#fb7185',
    },
    sheep: {
      bg: 'radial-gradient(circle at 30% 25%, #ffffff 0%, #f1f5f9 58%, #cbd5e1 100%)',
      border: '#fde68a',
      ring: '#475569',
      innerBg: 'rgba(15, 23, 42, 0.08)',
      innerBorder: 'rgba(100, 116, 139, 0.32)',
      emblemColor: '#881337',
      emblemAccent: '#d97706',
      stackBg: '#475569',
      stackBorder: '#1e293b',
      badgeBg: '#fef08a',
      badgeText: '#450a0a',
      badgeBorder: '#b91c1c',
      shadow: '0 5px 12px rgba(0, 0, 0, 0.42)',
      trailColor: '#e2e8f0',
    },
    arena: {
      bgFrom: '#fae9ec',
      bgTo: '#e8c4cc',
      accent: '#be123c',
      ember: '#f43f5e',
      scrimOpacity: '0.78',
    },
  },
  {
    key: 'obsidian_royal',
    name: 'Obsidian Gold',
    subtitle: 'Black Marble · 24K Platinum',
    boardId: 'board_black_gold',
    tigerId: 'tiger_obsidian',
    sheepId: 'sheep_white',
    aliases: [],
    pattern: 'artdeco',
    board: {
      surfaceCenter: '#26232e',
      surfaceEdge: '#0b0a0e',
      outerBorder: '#d4a644',
      innerFrame: 'rgba(234, 179, 8, 0.32)',
      lineColor: '#eab308',
      lineGlow: 'rgba(250, 204, 21, 0.35)',
      flowerFill: 'rgba(234, 179, 8, 0.14)',
      flowerStroke: '#fde047',
      dotRim: '#facc15',
      dotCore: '#18181b',
      cornerColor: '#facc15',
      shadow: '0 18px 44px rgba(0, 0, 0, 0.65)',
      patternColor: 'rgba(250, 204, 21, 0.09)',
    },
    tiger: {
      bg: 'radial-gradient(circle at 30% 25%, #fef9c3 0%, #ca8a04 48%, #422006 100%)',
      border: '#fef08a',
      ring: '#1c1917',
      innerBg: 'rgba(28, 25, 23, 0.32)',
      innerBorder: 'rgba(254, 240, 138, 0.62)',
      emblemColor: '#fffbeb',
      emblemAccent: '#1c1917',
      shadow: '0 6px 14px rgba(0, 0, 0, 0.65)',
      trailColor: '#eab308',
    },
    sheep: {
      bg: 'radial-gradient(circle at 30% 25%, #ffffff 0%, #f5f5f4 55%, #d6d3d1 100%)',
      border: '#eab308',
      ring: '#292524',
      innerBg: 'rgba(41, 37, 36, 0.08)',
      innerBorder: 'rgba(161, 98, 7, 0.35)',
      emblemColor: '#1c1917',
      emblemAccent: '#ca8a04',
      stackBg: '#292524',
      stackBorder: '#0c0a09',
      badgeBg: '#facc15',
      badgeText: '#1c1917',
      badgeBorder: '#713f12',
      shadow: '0 5px 12px rgba(0, 0, 0, 0.50)',
      trailColor: '#f5f5f4',
    },
    arena: {
      bgFrom: '#eae7e1',
      bgTo: '#cfc9be',
      accent: '#a16207',
      ember: '#eab308',
      scrimOpacity: '0.78',
    },
  },
] as const;

export const DEFAULT_CURATED_THEME = CURATED_THEME_SETS[0];

export function getCuratedThemeByBoardId(boardId?: string): CuratedThemeSet {
  if (!boardId) return DEFAULT_CURATED_THEME;
  return (
    CURATED_THEME_SETS.find(
      (t) => t.boardId === boardId || t.aliases.includes(boardId)
    ) || DEFAULT_CURATED_THEME
  );
}

export const CURATED_THEME_FREE_IDS: readonly string[] = CURATED_THEME_SETS.flatMap((t) => [
  t.boardId,
  t.tigerId,
  t.sheepId,
  ...t.aliases,
]);
