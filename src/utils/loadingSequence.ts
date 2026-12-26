export interface LoadingStage {
  id: 'courtyard' | 'board' | 'pieces' | 'finalize' | 'ready';
  label: string;
  minProgress: number;
}

export const LOADING_DURATION_MS = 1400;
export const LOADING_EXIT_MS = 260;
export const LOADING_READY_HOLD_MS = 120;
export const LOADING_TIP_INTERVAL_MS = 2600;

export const LOADING_STAGES: readonly LoadingStage[] = [
  { id: 'courtyard', label: 'Durbar khul raha hai…', minProgress: 0 },
  { id: 'board', label: '5×5 board ban raha hai…', minProgress: 25 },
  { id: 'pieces', label: 'Bagh & Bakriyan taiyar…', minProgress: 55 },
  { id: 'finalize', label: 'Muqabla shuru hone wala…', minProgress: 85 },
  { id: 'ready', label: 'Arena taiyar hai', minProgress: 100 },
] as const;

export const LOADING_TIPS: readonly string[] = [
  'Goats jeetne ke liye 4 Tigers ko aise ghere ki unke paas koi chaal na bache.',
  'Tigers jeetne ke liye 6 Goats ke upar kood kar unhe pakadte hain.',
  'Goats ko jode (pair) mein rakhein taaki Tiger jump na kar sake.',
  'Board ka beech (center) sabse taqatwar jagah hoti hai.',
  'Pehle 20 Goats board par rakhi jaati hain, uske baad hi unhe chalaya jaata hai.',
] as const;

export const BOARD_GRID_SEGMENT_COUNT = 16;
export const BOARD_VANGUARD_GOAT_COUNT = 5;

/**
 * Computes a smooth, cinematic 0..100 progress curve with subtle milestone
 * easing so the loader feels alive and deliberate instead of linear.
 */
export function computeLoadingProgress(
  elapsedMs: number,
  durationMs: number = LOADING_DURATION_MS
): number {
  if (durationMs <= 0) return 100;
  const t = Math.max(0, Math.min(1, elapsedMs / durationMs));

  // Piecewise ease-out curve with gentle momentum through middle milestones
  let eased: number;
  if (t < 0.25) {
    // Swift initial lift: 0 -> 28%
    const local = t / 0.25;
    eased = 0.28 * (1 - Math.pow(1 - local, 2));
  } else if (t < 0.6) {
    // Steady board-building pace: 28% -> 68%
    const local = (t - 0.25) / 0.35;
    eased = 0.28 + 0.4 * (local * 0.85 + (1 - Math.cos(local * Math.PI)) * 0.075);
  } else if (t < 0.88) {
    // Piece placement build-up: 68% -> 92%
    const local = (t - 0.6) / 0.28;
    eased = 0.68 + 0.24 * Math.sin((local * Math.PI) / 2);
  } else {
    // Crisp final lock-in: 92% -> 100%
    const local = (t - 0.88) / 0.12;
    eased = 0.92 + 0.08 * (1 - Math.pow(1 - local, 3));
  }

  return Math.max(0, Math.min(100, Math.round(eased * 100)));
}

/**
 * Returns the active stage descriptor for a given 0..100 loading percentage.
 */
export function getLoadingStage(progress: number): LoadingStage {
  const clamped = Math.max(0, Math.min(100, progress));
  let current = LOADING_STAGES[0];
  for (const stage of LOADING_STAGES) {
    if (clamped >= stage.minProgress) {
      current = stage;
    }
  }
  return current;
}

/**
 * Computes deterministic miniature 5x5 Bagh Chal board formation state
 * synchronized to the current loading percentage.
 */
export function getBoardFormationState(
  progress: number,
  totalSegments: number = BOARD_GRID_SEGMENT_COUNT,
  totalGoats: number = BOARD_VANGUARD_GOAT_COUNT
): {
  visibleSegments: number;
  visibleGoats: number;
  tigerReady: boolean;
  tigerAdvanced: boolean;
  boardComplete: boolean;
} {
  const clamped = Math.max(0, Math.min(100, progress));
  const segmentRatio = Math.min(1, clamped / 68);
  const visibleSegments = Math.max(
    1,
    Math.min(totalSegments, Math.round(segmentRatio * totalSegments))
  );

  // Goats begin entering once the board lines are mostly drawn
  const goatProgress = clamped < 32 ? 0 : (clamped - 32) / 56;
  const visibleGoats = Math.max(
    0,
    Math.min(totalGoats, Math.floor(goatProgress * (totalGoats + 0.35)))
  );

  return {
    visibleSegments,
    visibleGoats,
    tigerReady: clamped >= 12,
    tigerAdvanced: clamped >= 72,
    boardComplete: clamped >= 68,
  };
}

/**
 * Parses URL search parameters to allow skipping straight to the lobby
 * with `?autostart=1` or `?skipSplash=1`.
 */
export function shouldSkipLoadingScreen(search: string): boolean {
  if (!search) return false;
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
    return params.get('autostart') === '1' || params.get('skipSplash') === '1';
  } catch {
    return false;
  }
}

/**
 * Cycles cleanly through tips based on elapsed time.
 */
export function getTipIndexForElapsed(
  elapsedMs: number,
  tipCount: number = LOADING_TIPS.length,
  startIndex: number = 0,
  intervalMs: number = LOADING_TIP_INTERVAL_MS
): number {
  if (tipCount <= 0) return 0;
  const safeStart = ((startIndex % tipCount) + tipCount) % tipCount;
  if (intervalMs <= 0 || elapsedMs <= 0) return safeStart;
  const step = Math.floor(elapsedMs / intervalMs);
  return (safeStart + step) % tipCount;
}
