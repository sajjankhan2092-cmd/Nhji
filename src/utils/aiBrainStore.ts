import fs from 'fs';
import path from 'path';

export interface GlobalAIBrainData {
  totalGlobalMatches: number;
  totalMovesLearned: number;
  lastUpdated: number;
  
  // Master Opening Book: Key is board signature (e.g. 25 chars or sequence)
  // Value maps move keys (e.g. "0>1" or "-1>12") to win statistics
  masterOpeningBook: {
    [stateKey: string]: {
      nextMoves: {
        [moveKey: string]: {
          count: number;
          wins: number;
          role: 'GOAT' | 'TIGER';
          score: number;
        };
      };
      totalVisits: number;
    };
  };

  // Master Goat Placements by placement step index (0..19)
  masterGoatPlacements: {
    [placementIndex: number]: {
      [nodeId: number]: {
        count: number;
        wins: number;
      };
    };
  };

  // Strategic Trapping Nodes: where players successfully boxed in Tigers
  masterTrappingTactics: {
    [nodeId: number]: {
      count: number;
      effectiveness: number;
    };
  };

  // Tiger Jump vectors discovered by master players
  masterTigerJumpVectors: {
    [jumpKey: string]: {
      count: number;
      successCount: number;
    };
  };

  // Recent master tactics log
  recentMasterHighlights: Array<{
    id: string;
    description: string;
    role: 'GOAT' | 'TIGER';
    timestamp: number;
    moveStr: string;
  }>;
}

const BRAIN_DIR = path.join(process.cwd(), '.data');
const BRAIN_FILE = path.join(BRAIN_DIR, 'global_ai_brain.json');

// Default initial grandmaster knowledge base
const INITIAL_BRAIN: GlobalAIBrainData = {
  totalGlobalMatches: 120,
  totalMovesLearned: 2840,
  lastUpdated: Date.now(),
  masterOpeningBook: {
    // Initial standard board setup
    'T...T.....T...T..........': {
      nextMoves: {
        '-1>12': { count: 85, wins: 55, role: 'GOAT', score: 95 },
        '-1>6': { count: 42, wins: 28, role: 'GOAT', score: 80 },
        '-1>8': { count: 38, wins: 25, role: 'GOAT', score: 80 },
        '-1>16': { count: 35, wins: 23, role: 'GOAT', score: 75 },
        '-1>18': { count: 34, wins: 22, role: 'GOAT', score: 75 },
      },
      totalVisits: 234,
    },
    // Center goat placed (Node 12)
    'T...T.......G.T...T......': {
      nextMoves: {
        '0>1': { count: 60, wins: 38, role: 'TIGER', score: 85 },
        '0>5': { count: 52, wins: 32, role: 'TIGER', score: 82 },
        '4>3': { count: 58, wins: 36, role: 'TIGER', score: 84 },
        '4>9': { count: 48, wins: 30, role: 'TIGER', score: 80 },
        '20>15': { count: 45, wins: 29, role: 'TIGER', score: 78 },
        '24>19': { count: 46, wins: 30, role: 'TIGER', score: 79 },
      },
      totalVisits: 309,
    },
  },
  masterGoatPlacements: {
    0: { 12: { count: 90, wins: 62 }, 6: { count: 35, wins: 22 }, 8: { count: 30, wins: 19 } },
    1: { 6: { count: 55, wins: 38 }, 8: { count: 52, wins: 35 }, 16: { count: 45, wins: 30 }, 18: { count: 44, wins: 29 } },
    2: { 7: { count: 48, wins: 33 }, 11: { count: 46, wins: 31 }, 13: { count: 44, wins: 29 }, 17: { count: 42, wins: 28 } },
    3: { 1: { count: 40, wins: 27 }, 2: { count: 38, wins: 25 }, 3: { count: 39, wins: 26 } },
  },
  masterTrappingTactics: {
    0: { count: 42, effectiveness: 0.88 },
    4: { count: 40, effectiveness: 0.86 },
    20: { count: 39, effectiveness: 0.85 },
    24: { count: 41, effectiveness: 0.87 },
    12: { count: 65, effectiveness: 0.92 },
    6: { count: 50, effectiveness: 0.89 },
    8: { count: 48, effectiveness: 0.88 },
    16: { count: 47, effectiveness: 0.88 },
    18: { count: 49, effectiveness: 0.89 },
  },
  masterTigerJumpVectors: {
    '0>2': { count: 75, successCount: 68 },
    '0>10': { count: 65, successCount: 59 },
    '4>2': { count: 72, successCount: 65 },
    '4>14': { count: 63, successCount: 57 },
    '20>10': { count: 60, successCount: 54 },
    '20>22': { count: 70, successCount: 63 },
    '24>14': { count: 61, successCount: 55 },
    '24>22': { count: 71, successCount: 64 },
    '6>18': { count: 45, successCount: 40 },
    '8>16': { count: 44, successCount: 39 },
  },
  recentMasterHighlights: [
    {
      id: 'init-1',
      description: 'Grandmaster Triangle Goat Lock against Corner Tiger',
      role: 'GOAT',
      timestamp: Date.now() - 3600000,
      moveStr: 'Placements on 6, 7, 11 (Double Corner Pin)',
    },
    {
      id: 'init-2',
      description: 'Grandmaster Center Penetration Tiger Jump',
      role: 'TIGER',
      timestamp: Date.now() - 7200000,
      moveStr: 'Jump 0 -> 12 over single Goat',
    },
  ],
};

let inMemoryBrain: GlobalAIBrainData | null = null;

export function loadGlobalAIBrain(): GlobalAIBrainData {
  if (inMemoryBrain) {
    return inMemoryBrain;
  }

  try {
    if (!fs.existsSync(BRAIN_DIR)) {
      fs.mkdirSync(BRAIN_DIR, { recursive: true });
    }

    if (fs.existsSync(BRAIN_FILE)) {
      const content = fs.readFileSync(BRAIN_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      inMemoryBrain = {
        ...INITIAL_BRAIN,
        ...parsed,
        masterOpeningBook: parsed.masterOpeningBook || INITIAL_BRAIN.masterOpeningBook,
        masterGoatPlacements: parsed.masterGoatPlacements || INITIAL_BRAIN.masterGoatPlacements,
        masterTrappingTactics: parsed.masterTrappingTactics || INITIAL_BRAIN.masterTrappingTactics,
        masterTigerJumpVectors: parsed.masterTigerJumpVectors || INITIAL_BRAIN.masterTigerJumpVectors,
        recentMasterHighlights: parsed.recentMasterHighlights || INITIAL_BRAIN.recentMasterHighlights,
      };
      return inMemoryBrain!;
    }
  } catch (err) {
    console.error('Failed to read global AI brain file, using default in-memory brain:', err);
  }

  inMemoryBrain = JSON.parse(JSON.stringify(INITIAL_BRAIN));
  saveGlobalAIBrain(inMemoryBrain!);
  return inMemoryBrain!;
}

export function saveGlobalAIBrain(brain: GlobalAIBrainData) {
  try {
    if (!fs.existsSync(BRAIN_DIR)) {
      fs.mkdirSync(BRAIN_DIR, { recursive: true });
    }
    brain.lastUpdated = Date.now();
    inMemoryBrain = brain;
    fs.writeFileSync(BRAIN_FILE, JSON.stringify(brain, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save global AI brain file:', err);
  }
}

export interface LearnGamePayload {
  playerRole: 'GOAT' | 'TIGER';
  winner: 'GOAT' | 'TIGER';
  moves: Array<{
    role: 'GOAT' | 'TIGER';
    move: { from: number; to: number; isPlacement?: boolean };
    boardSignature: string;
  }>;
  goatPlacements?: number[];
  trappedTigerNodes?: number[];
  jumpMoves?: Array<{ from: number; to: number }>;
}

export function ingestGameLearning(payload: LearnGamePayload): GlobalAIBrainData {
  const brain = loadGlobalAIBrain();
  brain.totalGlobalMatches++;
  const isGoatWin = payload.winner === 'GOAT';
  const isTigerWin = payload.winner === 'TIGER';

  // 1. Ingest moves into Master Opening Book (first 14 plies of match)
  const openingMoves = payload.moves.slice(0, 14);
  for (const m of openingMoves) {
    brain.totalMovesLearned++;
    const stateKey = m.boardSignature;
    const moveKey = `${m.move.from}>${m.move.to}`;
    const moveRole = m.role;
    const isWinnerMove = (moveRole === 'GOAT' && isGoatWin) || (moveRole === 'TIGER' && isTigerWin);

    if (!brain.masterOpeningBook[stateKey]) {
      brain.masterOpeningBook[stateKey] = {
        nextMoves: {},
        totalVisits: 0,
      };
    }

    const stateEntry = brain.masterOpeningBook[stateKey];
    stateEntry.totalVisits++;

    if (!stateEntry.nextMoves[moveKey]) {
      stateEntry.nextMoves[moveKey] = {
        count: 0,
        wins: 0,
        role: moveRole,
        score: 50,
      };
    }

    const moveEntry = stateEntry.nextMoves[moveKey];
    moveEntry.count++;
    if (isWinnerMove) {
      moveEntry.wins++;
    }

    // Win-rate based score
    const winRate = moveEntry.wins / Math.max(1, moveEntry.count);
    moveEntry.score = Math.round(winRate * 100);
  }

  // 2. Ingest Goat Placements
  if (payload.goatPlacements && payload.goatPlacements.length > 0) {
    payload.goatPlacements.forEach((nodeId, idx) => {
      if (!brain.masterGoatPlacements[idx]) {
        brain.masterGoatPlacements[idx] = {};
      }
      if (!brain.masterGoatPlacements[idx][nodeId]) {
        brain.masterGoatPlacements[idx][nodeId] = { count: 0, wins: 0 };
      }
      brain.masterGoatPlacements[idx][nodeId].count++;
      if (isGoatWin) {
        brain.masterGoatPlacements[idx][nodeId].wins++;
      }
    });
  }

  // 3. Ingest Trapped Tiger Nodes
  if (payload.trappedTigerNodes && payload.trappedTigerNodes.length > 0) {
    for (const node of payload.trappedTigerNodes) {
      if (!brain.masterTrappingTactics[node]) {
        brain.masterTrappingTactics[node] = { count: 0, effectiveness: 0.8 };
      }
      brain.masterTrappingTactics[node].count++;
      brain.masterTrappingTactics[node].effectiveness = Math.min(
        0.98,
        brain.masterTrappingTactics[node].effectiveness + 0.02
      );
    }
  }

  // 4. Ingest Tiger Jumps
  if (payload.jumpMoves && payload.jumpMoves.length > 0) {
    for (const j of payload.jumpMoves) {
      const jKey = `${j.from}>${j.to}`;
      if (!brain.masterTigerJumpVectors[jKey]) {
        brain.masterTigerJumpVectors[jKey] = { count: 0, successCount: 0 };
      }
      brain.masterTigerJumpVectors[jKey].count++;
      if (isTigerWin) {
        brain.masterTigerJumpVectors[jKey].successCount++;
      }
    }
  }

  // 5. Add highlight if game had impressive tactics
  if (payload.moves.length > 4) {
    const lastWinningMove = payload.moves[payload.moves.length - 1];
    const highlightDesc =
      payload.winner === 'GOAT'
        ? `Collective Goat Lockdown Victory (${payload.moves.length} moves)`
        : `Lethal Tiger Hunting Mastery Victory (${payload.moves.length} moves)`;

    brain.recentMasterHighlights.unshift({
      id: 'hl-' + Date.now(),
      description: highlightDesc,
      role: payload.winner,
      timestamp: Date.now(),
      moveStr: `Key finishing sequence: ${lastWinningMove.move.from} -> ${lastWinningMove.move.to}`,
    });

    if (brain.recentMasterHighlights.length > 15) {
      brain.recentMasterHighlights.pop();
    }
  }

  saveGlobalAIBrain(brain);
  return brain;
}
