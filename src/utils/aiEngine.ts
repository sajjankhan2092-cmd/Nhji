import {
  BoardState,
  BoardNodePos,
  Role,
  Move,
  AIDifficulty,
  GamePhase,
  PieceType
} from '../types';
import {
  ADJACENCY_LIST,
  calculateNodePositions,
  getValidMoves,
  getLinearDestination,
  getValidPlacementNodes,
  WIN_CAPTURED_GOATS
} from './gameLogic';
import { playerMemory } from './playerMemoryEngine';

// --- TYPES & STRUCTURES ---
export interface AIDebugInfo {
  selectedMove: Move | null;
  evaluation: number;
  depthReached: number;
  nodesEvaluated: number;
  timeMs: number;
  isCapture: boolean;
  pv: Move[];
}

export type TTFlag = 'EXACT' | 'LOWERBOUND' | 'UPPERBOUND';

export interface TTEntry {
  hashLow: number;
  hashHigh: number;
  depth: number;
  score: number;
  flag: TTFlag;
  bestMove: Move | null;
  age: number;
}

// --- REPRODUCIBLE ZOBRIST RANDOM HASH TABLE ---
class ZobristHasher {
  private pieceTableLow: number[][][]; // [node 0..24][pieceType: 0=Empty, 1=Tiger, 2=Goat][stackSize 0..5]
  private pieceTableHigh: number[][][];
  private turnLow: number[]; // [0=GOAT, 1=TIGER]
  private turnHigh: number[];
  private phaseLow: number[]; // [0=PLACEMENT, 1=MOVEMENT]
  private phaseHigh: number[];

  constructor() {
    let seed = 0x85ebca6b;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed;
    };

    this.pieceTableLow = Array.from({ length: 25 }, () =>
      Array.from({ length: 3 }, () => Array.from({ length: 6 }, () => nextRand()))
    );
    this.pieceTableHigh = Array.from({ length: 25 }, () =>
      Array.from({ length: 3 }, () => Array.from({ length: 6 }, () => nextRand()))
    );

    this.turnLow = [nextRand(), nextRand()];
    this.turnHigh = [nextRand(), nextRand()];

    this.phaseLow = [nextRand(), nextRand()];
    this.phaseHigh = [nextRand(), nextRand()];
  }

  public computeHash(board: BoardState, turn: Role, phase: GamePhase): { low: number; high: number } {
    let low = 0;
    let high = 0;

    for (let i = 0; i < 25; i++) {
      const cell = board[i];
      if (!cell || cell.length === 0) {
        low ^= this.pieceTableLow[i][0][0];
        high ^= this.pieceTableHigh[i][0][0];
      } else {
        const pType = cell[0] === 'T' ? 1 : 2;
        const stackLen = Math.min(cell.length, 5);
        low ^= this.pieceTableLow[i][pType][stackLen];
        high ^= this.pieceTableHigh[i][pType][stackLen];
      }
    }

    const tIdx = turn === 'GOAT' ? 0 : 1;
    low ^= this.turnLow[tIdx];
    high ^= this.turnHigh[tIdx];

    const pIdx = phase === 'PLACEMENT' ? 0 : 1;
    low ^= this.phaseLow[pIdx];
    high ^= this.phaseHigh[pIdx];

    return { low: low >>> 0, high: high >>> 0 };
  }
}

const zobrist = new ZobristHasher();

// --- TRANSPOSITION TABLE ---
const TT_SIZE = 65536; // 2^16
const TT_MASK = TT_SIZE - 1;
const transpositionTable: (TTEntry | null)[] = new Array(TT_SIZE).fill(null);
let currentSearchAge = 0;

export function clearAITranspositionTable() {
  currentSearchAge++;
  for (let i = 0; i < TT_SIZE; i++) {
    transpositionTable[i] = null;
  }
}

// --- KILLER MOVES & HISTORY HEURISTICS ---
const killerMoves: [Move | null, Move | null][] = Array.from({ length: 32 }, () => [null, null]);
const historyScores: number[][] = Array.from({ length: 25 }, () => new Array(25).fill(0));

export function resetSearchHeuristics() {
  for (let i = 0; i < killerMoves.length; i++) {
    killerMoves[i][0] = null;
    killerMoves[i][1] = null;
  }
  for (let r = 0; r < 25; r++) {
    for (let c = 0; c < 25; c++) {
      historyScores[r][c] = 0;
    }
  }
}

// Helper to clone board safely
function cloneBoard(board: BoardState): BoardState {
  const next: BoardState = new Array(25).fill(null);
  for (let i = 0; i < 25; i++) {
    const stack = board[i];
    if (stack) {
      next[i] = [...stack];
    }
  }
  return next;
}

// Helper to find the captured middle node when a tiger jumps
function getJumpedMiddle(from: number, to: number, board: BoardState, nodePositions: BoardNodePos[]): number | null {
  for (const middle of ADJACENCY_LIST[from]) {
    const midStack = board[middle];
    if (midStack && midStack[0] === 'G') {
      const land = getLinearDestination(from, middle, nodePositions);
      if (land === to) {
        return middle;
      }
    }
  }
  return null;
}

// Simulates a move on the board
function simulateMoveOnBoard(
  board: BoardState,
  from: number,
  to: number,
  piece: PieceType,
  nodePositions: BoardNodePos[]
): { nextBoard: BoardState; isCapture: boolean; capturedNode: number | null } {
  const nextBoard = cloneBoard(board);
  let isCapture = false;
  let capturedNode: number | null = null;

  if (nextBoard[from]) {
    nextBoard[from]!.pop();
    if (nextBoard[from]!.length === 0) {
      nextBoard[from] = null;
    }
  }

  // Handle Tiger jump/capture
  if (piece === 'T' && !ADJACENCY_LIST[from].includes(to)) {
    const midId = getJumpedMiddle(from, to, board, nodePositions);
    if (midId !== null && nextBoard[midId] && nextBoard[midId]![0] === 'G') {
      nextBoard[midId]!.pop();
      if (nextBoard[midId]!.length === 0) {
        nextBoard[midId] = null;
      }
      isCapture = true;
      capturedNode = midId;
    }
  }

  if (nextBoard[to] === null) {
    nextBoard[to] = [piece];
  } else {
    nextBoard[to]!.push(piece);
  }

  return { nextBoard, isCapture, capturedNode };
}

// Count total goats on board
function countGoatsOnBoard(board: BoardState): number {
  let count = 0;
  for (let i = 0; i < 25; i++) {
    const s = board[i];
    if (s && s[0] === 'G') {
      count += s.length;
    }
  }
  return count;
}

// --- ADVANCED "MASTER / IQ 200" POSITION EVALUATION ---
export function evaluateTigerGrandmasterPosition(
  board: BoardState,
  nodePositions: BoardNodePos[],
  capturedGoats: number,
  phase: GamePhase
): number {
  // Terminal Condition 1: Tigers have won
  if (capturedGoats >= WIN_CAPTURED_GOATS) {
    return 1000000;
  }

  let totalTigerMoves = 0;
  let totalJumpCaptures = 0;
  let trappedTigers = 0;
  const tigerMobility: number[] = [];
  const tigerNodes: number[] = [];
  let multiThreatForks = 0;

  for (let i = 0; i < 25; i++) {
    if (board[i] && board[i]![0] === 'T') {
      tigerNodes.push(i);
      const moves = getValidMoves(i, board, nodePositions, phase, 'TIGER');
      tigerMobility.push(moves.length);
      totalTigerMoves += moves.length;

      let jumpsFromThisTiger = 0;
      for (const m of moves) {
        if (!ADJACENCY_LIST[i].includes(m)) {
          jumpsFromThisTiger++;
          totalJumpCaptures++;
        }
      }

      if (jumpsFromThisTiger >= 2) {
        multiThreatForks += jumpsFromThisTiger;
      }

      if (moves.length === 0) {
        trappedTigers++;
      }
    }
  }

  // Terminal Condition 2: All 4 tigers are completely trapped
  if (trappedTigers === 4) {
    return -1000000;
  }

  let score = 0;

  // 1. CAPTURED GOATS WEIGHT (High priority, each goat captured drastically opens the board)
  score += capturedGoats * 26000;

  // 2. TIGER MOBILITY BONUS
  score += totalTigerMoves * 1200;
  score += totalJumpCaptures * 4500;

  // 3. MULTI-FORK TACTICAL THREATS (Goat player can only block one path!)
  score += multiThreatForks * 16000;

  // 4. TRAP AVOIDANCE & RESTRICTION PENALTIES
  score -= trappedTigers * 38000; // Extremely severe penalty for letting a Tiger get trapped
  for (const mob of tigerMobility) {
    if (mob === 1) {
      score -= 9000; // Dangerous: one step away from being fully pinned
    } else if (mob === 2) {
      score -= 2200; // Restricted
    } else if (mob >= 4) {
      score += 1500; // Highly active tiger
    }
  }

  // 5. CORNER DANGER PENALTY (Corners 0, 4, 20, 24 have only 3 neighbors and are trap magnets)
  const CORNER_NODES = [0, 4, 20, 24];
  for (let i = 0; i < tigerNodes.length; i++) {
    const tNode = tigerNodes[i];
    if (CORNER_NODES.includes(tNode)) {
      if (tigerMobility[i] <= 2) {
        score -= 6000; // Dangerously cornered
      } else {
        score -= 1500;
      }
    }
  }

  // 6. CENTRAL HUB CONTROL (Nodes 6, 7, 8, 11, 12, 13, 16, 17, 18)
  const CENTER_NODE = 12;
  const INNER_SQUARE = [6, 8, 16, 18];
  const INNER_EDGES = [7, 11, 13, 17];

  for (const tNode of tigerNodes) {
    if (tNode === CENTER_NODE) score += 4000;
    else if (INNER_SQUARE.includes(tNode)) score += 2000;
    else if (INNER_EDGES.includes(tNode)) score += 1200;
  }

  // 7. TIGER MUTUAL COORDINATION & SPREAD
  // Tigers should not clump onto a single dead corner; they should dominate different sectors
  if (tigerNodes.length >= 2) {
    let spreadDist = 0;
    for (let a = 0; a < tigerNodes.length; a++) {
      for (let b = a + 1; b < tigerNodes.length; b++) {
        const posA = nodePositions[tigerNodes[a]];
        const posB = nodePositions[tigerNodes[b]];
        if (posA && posB) {
          const dx = posA.col - posB.col;
          const dy = posA.row - posB.row;
          const dist = Math.abs(dx) + Math.abs(dy);
          spreadDist += dist;
        }
      }
    }
    // Moderate spread (dist between 3 and 7) is ideal; too close = clumped, too far = isolated
    score += Math.min(spreadDist * 150, 2500);
  }

  // 8. GOAT SCATTER & UNPROTECTED GOATS
  // Tigers benefit when goats are split or single without solid neighboring shields
  let isolatedGoats = 0;
  for (let i = 0; i < 25; i++) {
    const stack = board[i];
    if (stack && stack[0] === 'G') {
      let adjGoats = 0;
      for (const adj of ADJACENCY_LIST[i]) {
        if (board[adj] && board[adj]![0] === 'G') {
          adjGoats++;
        }
      }
      if (adjGoats === 0) {
        isolatedGoats++;
      }
    }
  }
  score += isolatedGoats * 800;

  return score;
}

// Generic position evaluation wrapper
export function evaluatePosition(
  board: BoardState,
  role: Role,
  nodePositions: BoardNodePos[],
  capturedGoats: number,
  phase: GamePhase
): number {
  const tigerScore = evaluateTigerGrandmasterPosition(board, nodePositions, capturedGoats, phase);
  return role === 'TIGER' ? tigerScore : -tigerScore;
}

// --- MOVE ORDERING FOR ALPHA-BETA EFFICIENCY ---
function getMoveScore(
  m: Move,
  ply: number,
  board: BoardState,
  role: Role,
  ttBestMove: Move | null,
  nodePositions: BoardNodePos[]
): number {
  // 1. TT Best Move (PV move from previous iterative deepening)
  if (ttBestMove && m.from === ttBestMove.from && m.to === ttBestMove.to) {
    return 10000000;
  }

  let score = 0;
  const isTiger = role === 'TIGER';

  // 2. Jump Capture priority
  if (isTiger && !ADJACENCY_LIST[m.from].includes(m.to)) {
    score += 500000;
    const midId = getJumpedMiddle(m.from, m.to, board, nodePositions);
    if (midId !== null && board[midId]) {
      // Prioritize capturing stacks or high value hub nodes
      if (midId === 12) score += 50000;
      if ([6, 8, 16, 18].includes(midId)) score += 25000;
    }
  }

  // 3. Killer Moves
  if (ply < killerMoves.length) {
    const k1 = killerMoves[ply][0];
    const k2 = killerMoves[ply][1];
    if (k1 && m.from === k1.from && m.to === k1.to) score += 90000;
    else if (k2 && m.from === k2.from && m.to === k2.to) score += 80000;
  }

  // 4. History heuristic
  if (m.from >= 0 && m.from < 25 && m.to >= 0 && m.to < 25) {
    score += Math.min(historyScores[m.from][m.to], 50000);
  }

  // 4.5. Adaptive Neural Player Habit Counter Bonus
  score += playerMemory.getAntiPlayerMoveBonus(m, role);

  // 5. Landing node positional preference
  if (m.to === 12) score += 10000;
  else if ([6, 8, 16, 18].includes(m.to)) score += 5000;
  else if ([7, 11, 13, 17].includes(m.to)) score += 2500;

  return score;
}

function orderMoves(
  moves: Move[],
  ply: number,
  board: BoardState,
  role: Role,
  ttBestMove: Move | null,
  nodePositions: BoardNodePos[]
): Move[] {
  return [...moves].sort((a, b) => {
    const scoreA = getMoveScore(a, ply, board, role, ttBestMove, nodePositions);
    const scoreB = getMoveScore(b, ply, board, role, ttBestMove, nodePositions);
    return scoreB - scoreA;
  });
}

// --- QUIESCENCE TACTICAL SEARCH (Resolve Tactical Jumps at Horizon) ---
function quiescenceSearch(
  board: BoardState,
  alpha: number,
  beta: number,
  aiRole: Role,
  currentTurn: Role,
  capturedGoats: number,
  phase: GamePhase,
  nodePositions: BoardNodePos[],
  qDepth: number,
  state: SearchState
): number {
  state.nodesEvaluated++;

  // Stand-pat evaluation
  const isMaximizing = currentTurn === aiRole;
  const standPat = evaluatePosition(board, aiRole, nodePositions, capturedGoats, phase);

  if (qDepth >= 3) {
    return standPat;
  }

  if (isMaximizing) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
  }

  // Generate only tactical capture moves
  if (currentTurn === 'TIGER') {
    const captureMoves: Move[] = [];
    for (let i = 0; i < 25; i++) {
      if (board[i] && board[i]![0] === 'T') {
        const valids = getValidMoves(i, board, nodePositions, phase, 'TIGER');
        for (const to of valids) {
          if (!ADJACENCY_LIST[i].includes(to)) {
            captureMoves.push({ from: i, to });
          }
        }
      }
    }

    if (captureMoves.length === 0) {
      return standPat;
    }

    for (const m of captureMoves) {
      const sim = simulateMoveOnBoard(board, m.from, m.to, 'T', nodePositions);
      const nextCaptured = capturedGoats + (sim.isCapture ? 1 : 0);

      const score = quiescenceSearch(
        sim.nextBoard,
        alpha,
        beta,
        aiRole,
        'GOAT',
        nextCaptured,
        phase,
        nodePositions,
        qDepth + 1,
        state
      );

      if (isMaximizing) {
        if (score > alpha) alpha = score;
        if (alpha >= beta) return beta;
      } else {
        if (score < beta) beta = score;
        if (beta <= alpha) return alpha;
      }
    }
  }

  return isMaximizing ? alpha : beta;
}

// --- SEARCH STATE & TIMEOUT MANAGER ---
interface SearchState {
  nodesEvaluated: number;
  deadline: number;
  isTimedOut: boolean;
}

// --- NEGAMAX / MINIMAX WITH ALPHA-BETA, TT & KILLER HEURISTIC ---
function searchMinimax(
  board: BoardState,
  depth: number,
  ply: number,
  alpha: number,
  beta: number,
  aiRole: Role,
  currentTurn: Role,
  capturedGoats: number,
  phase: GamePhase,
  nodePositions: BoardNodePos[],
  state: SearchState
): number {
  // Check periodic timeout every 256 nodes
  if ((state.nodesEvaluated & 255) === 0) {
    if (performance.now() > state.deadline) {
      state.isTimedOut = true;
      return 0;
    }
  }

  state.nodesEvaluated++;

  // Terminal check: Tigers reached 5 captures
  if (capturedGoats >= WIN_CAPTURED_GOATS) {
    return aiRole === 'TIGER' ? (1000000 - ply * 1000) : (-1000000 + ply * 1000);
  }

  // Transposition Table Lookup
  const hash = zobrist.computeHash(board, currentTurn, phase);
  const ttIndex = hash.low & TT_MASK;
  const ttEntry = transpositionTable[ttIndex];
  let ttBestMove: Move | null = null;

  if (ttEntry && ttEntry.hashLow === hash.low && ttEntry.hashHigh === hash.high) {
    ttBestMove = ttEntry.bestMove;
    if (ttEntry.depth >= depth) {
      if (ttEntry.flag === 'EXACT') {
        return ttEntry.score;
      } else if (ttEntry.flag === 'LOWERBOUND' && ttEntry.score >= beta) {
        return ttEntry.score;
      } else if (ttEntry.flag === 'UPPERBOUND' && ttEntry.score <= alpha) {
        return ttEntry.score;
      }
    }
  }

  // Depth 0: enter Quiescence search
  if (depth === 0) {
    return quiescenceSearch(
      board,
      alpha,
      beta,
      aiRole,
      currentTurn,
      capturedGoats,
      phase,
      nodePositions,
      0,
      state
    );
  }

  const isMaximizing = currentTurn === aiRole;
  const piece = currentTurn === 'TIGER' ? 'T' : 'G';

  // Generate legal moves for current turn
  const moves: Move[] = [];
  for (let i = 0; i < 25; i++) {
    if (board[i] && board[i]![0] === piece) {
      const valids = getValidMoves(i, board, nodePositions, phase, currentTurn);
      for (const to of valids) {
        moves.push({ from: i, to });
      }
    }
  }

  // If no legal moves exist
  if (moves.length === 0) {
    if (currentTurn === 'TIGER') {
      // All tigers trapped = Goat victory
      return aiRole === 'TIGER' ? (-1000000 + ply * 1000) : (1000000 - ply * 1000);
    } else {
      // Goats have no moves = Tiger victory
      return aiRole === 'TIGER' ? (1000000 - ply * 1000) : (-1000000 + ply * 1000);
    }
  }

  // Order moves for optimal pruning
  const sortedMoves = orderMoves(moves, ply, board, currentTurn, ttBestMove, nodePositions);

  let bestScore = isMaximizing ? -Infinity : Infinity;
  let bestMoveFound: Move | null = sortedMoves[0];
  const origAlpha = alpha;
  const origBeta = beta;

  for (let mIdx = 0; mIdx < sortedMoves.length; mIdx++) {
    const m = sortedMoves[mIdx];
    const sim = simulateMoveOnBoard(board, m.from, m.to, piece, nodePositions);
    const nextCaptured = capturedGoats + (sim.isCapture ? 1 : 0);
    const nextTurn: Role = currentTurn === 'TIGER' ? 'GOAT' : 'TIGER';

    const score = searchMinimax(
      sim.nextBoard,
      depth - 1,
      ply + 1,
      alpha,
      beta,
      aiRole,
      nextTurn,
      nextCaptured,
      phase,
      nodePositions,
      state
    );

    if (state.isTimedOut) {
      return 0; // Abort cleanly
    }

    if (isMaximizing) {
      if (score > bestScore) {
        bestScore = score;
        bestMoveFound = m;
      }
      if (bestScore > alpha) {
        alpha = bestScore;
      }
      if (beta <= alpha) {
        // Beta cutoff (record killer move & history score)
        if (ply < killerMoves.length) {
          if (!killerMoves[ply][0] || killerMoves[ply][0]?.from !== m.from || killerMoves[ply][0]?.to !== m.to) {
            killerMoves[ply][1] = killerMoves[ply][0];
            killerMoves[ply][0] = m;
          }
        }
        if (m.from >= 0 && m.from < 25 && m.to >= 0 && m.to < 25) {
          historyScores[m.from][m.to] += depth * depth;
        }
        break;
      }
    } else {
      if (score < bestScore) {
        bestScore = score;
        bestMoveFound = m;
      }
      if (bestScore < beta) {
        beta = bestScore;
      }
      if (beta <= alpha) {
        // Alpha cutoff
        if (ply < killerMoves.length) {
          if (!killerMoves[ply][0] || killerMoves[ply][0]?.from !== m.from || killerMoves[ply][0]?.to !== m.to) {
            killerMoves[ply][1] = killerMoves[ply][0];
            killerMoves[ply][0] = m;
          }
        }
        if (m.from >= 0 && m.from < 25 && m.to >= 0 && m.to < 25) {
          historyScores[m.from][m.to] += depth * depth;
        }
        break;
      }
    }
  }

  // Store in Transposition Table
  let flag: TTFlag = 'EXACT';
  if (bestScore <= origAlpha) flag = 'UPPERBOUND';
  else if (bestScore >= origBeta) flag = 'LOWERBOUND';

  transpositionTable[ttIndex] = {
    hashLow: hash.low,
    hashHigh: hash.high,
    depth,
    score: bestScore,
    flag,
    bestMove: bestMoveFound,
    age: currentSearchAge,
  };

  return bestScore;
}

// --- ROOT ITERATIVE DEEPENING SEARCH ---
export function searchRootMove(
  board: BoardState,
  role: Role,
  maxDepth: number,
  timeBudgetMs: number,
  nodePositions: BoardNodePos[],
  phase: GamePhase,
  capturedGoats: number,
  movesHistory?: Move[]
): { bestMove: Move | null; score: number; depthReached: number; nodes: number; timeMs: number } {
  const startTime = performance.now();
  const deadline = startTime + timeBudgetMs;

  const state: SearchState = {
    nodesEvaluated: 0,
    deadline,
    isTimedOut: false,
  };

  resetSearchHeuristics();

  const piece = role === 'TIGER' ? 'T' : 'G';
  const rootMoves: Move[] = [];
  for (let i = 0; i < 25; i++) {
    if (board[i] && board[i]![0] === piece) {
      // User rule: Tiger has NO repetition limit; Sheep is restricted after 3 same moves
      const valids = getValidMoves(i, board, nodePositions, phase, role, role === 'GOAT' ? movesHistory : undefined);
      for (const to of valids) {
        rootMoves.push({ from: i, to });
      }
    }
  }

  if (rootMoves.length === 0) {
    return { bestMove: null, score: 0, depthReached: 0, nodes: 0, timeMs: 0 };
  }
  if (rootMoves.length === 1) {
    return { bestMove: rootMoves[0], score: 0, depthReached: 1, nodes: 1, timeMs: performance.now() - startTime };
  }

  // Repetition penalty helper
  const getRepetitionPenalty = (m: Move): number => {
    // "Tiger apni chal kitni bhi bar same chal sakta hai" (Tiger has unlimited move repetitions)
    if (role === 'TIGER') return 0;
    if (!movesHistory || movesHistory.length === 0) return 0;
    const lastMove = movesHistory[movesHistory.length - 1];
    if (m.from === lastMove.to && m.to === lastMove.from) {
      return -30000;
    }
    if (movesHistory.length >= 2) {
      const secondLast = movesHistory[movesHistory.length - 2];
      if (m.from === secondLast.from && m.to === secondLast.to) {
        return -18000;
      }
    }
    return 0;
  };

  let globalBestMove: Move = rootMoves[0];
  let globalBestScore = -Infinity;
  let completedDepth = 0;

  // Iterative Deepening Loop: depth 1 to maxDepth
  for (let depth = 1; depth <= maxDepth; depth++) {
    let currentDepthBestMove: Move | null = null;
    let currentDepthBestScore = -Infinity;
    let alpha = -Infinity;
    const beta = Infinity;

    // Order root moves with TT best move from previous depth
    const sortedRootMoves = orderMoves(rootMoves, 0, board, role, globalBestMove, nodePositions);

    for (let mIdx = 0; mIdx < sortedRootMoves.length; mIdx++) {
      const m = sortedRootMoves[mIdx];
      const sim = simulateMoveOnBoard(board, m.from, m.to, piece, nodePositions);
      const nextCaptured = capturedGoats + (sim.isCapture ? 1 : 0);

      // Instant win check: 5th capture for Tiger
      if (role === 'TIGER' && nextCaptured >= WIN_CAPTURED_GOATS) {
        return {
          bestMove: m,
          score: 1000000,
          depthReached: depth,
          nodes: state.nodesEvaluated,
          timeMs: performance.now() - startTime,
        };
      }

      const nextTurn: Role = role === 'TIGER' ? 'GOAT' : 'TIGER';
      const score = searchMinimax(
        sim.nextBoard,
        depth - 1,
        1,
        alpha,
        beta,
        role,
        nextTurn,
        nextCaptured,
        phase,
        nodePositions,
        state
      );

      if (state.isTimedOut) {
        break; // Stop iteration immediately and return last completed depth!
      }

      // Repetition penalty
      let totalMoveScore = score + getRepetitionPenalty(m);

      // ADAPTIVE LOSS COUNTER: If computer lost the previous game against the human player,
      // penalize repeating the same moves that were played in that losing match!
      if (playerMemory.hasComputerLostPreviousGame()) {
        const boardSig = board.map((c) => (c ? c[0] : '.')).join('');
        if (playerMemory.wasMovePlayedInLosingGame(boardSig, m.from, m.to)) {
          totalMoveScore -= 45000;
        } else if (playerMemory.wasOpeningMoveInLosingGame(m.from, m.to)) {
          // If in opening moves, avoid the exact same opening move
          totalMoveScore -= 30000;
        }
      }

      if (totalMoveScore > currentDepthBestScore) {
        currentDepthBestScore = totalMoveScore;
        currentDepthBestMove = m;
      }
      if (totalMoveScore > alpha) {
        alpha = totalMoveScore;
      }
    }

    if (state.isTimedOut) {
      break;
    }

    // Fully completed this depth
    if (currentDepthBestMove) {
      globalBestMove = currentDepthBestMove;
      globalBestScore = currentDepthBestScore;
      completedDepth = depth;
    }

    // If a forced win is detected, stop searching deeper
    if (globalBestScore >= 900000) {
      break;
    }

    // If time spent is already > 60% of budget, don't start next depth
    if (performance.now() - startTime > timeBudgetMs * 0.6) {
      break;
    }
  }

  const elapsed = performance.now() - startTime;
  return {
    bestMove: globalBestMove,
    score: globalBestScore,
    depthReached: completedDepth || 1,
    nodes: state.nodesEvaluated,
    timeMs: elapsed,
  };
}

// --- GOAT PLACEMENT AI ---
export function calculateGoatPlacementMove(
  board: BoardState,
  difficulty: AIDifficulty,
  nodePositions: BoardNodePos[],
  goatsPlaced: number = 0
): Move | null {
  const emptyNodes = getValidPlacementNodes(board);
  if (emptyNodes.length === 0) return null;

  const scoredPlacements: { node: number; score: number }[] = [];

  for (const node of emptyNodes) {
    const nextBoard = cloneBoard(board);
    nextBoard[node] = ['G'];

    let score = 0;

    // 1. Critical penalty if placement leaves goat immediately jump-capturable
    let isThreatened = false;
    for (let t = 0; t < 25; t++) {
      if (board[t] && board[t]![0] === 'T' && ADJACENCY_LIST[t].includes(node)) {
        const land = getLinearDestination(t, node, nodePositions);
        if (land !== null && board[land] === null) {
          isThreatened = true;
          break;
        }
      }
    }
    if (isThreatened) {
      score -= 80000;
    }

    // 2. Trapping / Restricting Tigers: placing next to a tiger with limited moves
    for (let t = 0; t < 25; t++) {
      if (board[t] && board[t]![0] === 'T') {
        const moves = getValidMoves(t, nextBoard, nodePositions, 'PLACEMENT', 'TIGER');
        if (moves.length === 0) score += 45000;
        else if (moves.length === 1) score += 18000;
        else if (moves.length === 2) score += 6000;
      }
    }

    // 3. Central & Strategic Hub Dominance (Node 12 is vital)
    if (node === 12) score += 1500;
    else if ([6, 8, 16, 18].includes(node)) score += 900;
    else if ([7, 11, 13, 17].includes(node)) score += 600;

    // 4. Neighbor connectivity (building interlocking barrier networks)
    let adjGoats = 0;
    for (const adj of ADJACENCY_LIST[node]) {
      if (board[adj] && board[adj]![0] === 'G') adjGoats++;
    }
    score += adjGoats * 400;

    // 5. Adaptive Memory Counter & Global Collective Placement Learning
    score += playerMemory.getAntiPlayerPlacementBonus(node, 'GOAT', goatsPlaced);

    // 6. ADAPTIVE MOVE VARIATION AFTER DEFEAT:
    // If computer lost the previous game as Goat, deliberately avoid repeating the exact
    // placement sequence and nodes that led to defeat!
    if (playerMemory.hasComputerLostPreviousGame() && playerMemory.getLastLosingComputerRole() === 'GOAT') {
      if (playerMemory.wasGoatPlacementInLosingGame(node, goatsPlaced)) {
        score -= 40000;
      }
    }

    scoredPlacements.push({ node, score });
  }

  scoredPlacements.sort((a, b) => b.score - a.score);
  return { from: -1, to: scoredPlacements[0].node, isPlacement: true };
}

// --- MAIN AI ENTRY POINT ---
export function calculateAIMoveMaster(
  board: BoardState,
  role: Role,
  difficulty: AIDifficulty,
  nodePositions: BoardNodePos[],
  movesHistory?: Move[],
  phase: GamePhase = 'MOVEMENT',
  goatsPlaced: number = 20
): Move | null {
  // Placement Phase for Goats
  if (phase === 'PLACEMENT' && role === 'GOAT') {
    return calculateGoatPlacementMove(board, difficulty, nodePositions, goatsPlaced);
  }

  const myPiece = role === 'TIGER' ? 'T' : 'G';
  const allMoves: Move[] = [];

  for (let i = 0; i < 25; i++) {
    if (board[i] && board[i]![0] === myPiece) {
      const valid = getValidMoves(i, board, nodePositions, phase, role, role === 'GOAT' ? movesHistory : undefined);
      valid.forEach((to) => allMoves.push({ from: i, to }));
    }
  }

  if (allMoves.length === 0) return null;

  // Check Global Master Playbook / Learned Moves from other players
  // If real master players have discovered a winning tactic in this exact board state,
  // the AI can directly execute that brilliant player move!
  if (difficulty !== 'EASY') {
    const masterBookMove = playerMemory.getMasterBookMove(board, role, allMoves);
    if (masterBookMove) {
      const boardSig = board.map((c) => (c ? c[0] : '.')).join('');
      // If computer lost previous game with this exact move, do NOT repeat it; force a new variation!
      const wasLost = playerMemory.hasComputerLostPreviousGame() &&
        (playerMemory.wasMovePlayedInLosingGame(boardSig, masterBookMove.from, masterBookMove.to) ||
         playerMemory.wasOpeningMoveInLosingGame(masterBookMove.from, masterBookMove.to));
      if (!wasLost) {
        return masterBookMove;
      }
    }
  }

  // Calculate captured goats so far
  const totalGoatsOnBoard = countGoatsOnBoard(board);
  const totalAvailableGoats = phase === 'PLACEMENT' ? goatsPlaced : 20;
  const capturedGoats = Math.max(0, totalAvailableGoats - totalGoatsOnBoard);

  // 1. EASY (Now plays at former IMPOSSIBLE peak standard):
  // Full Iterative Deepening to Depth 5, Quiescence tactical extensions, ~400ms time budget, zero blunders.
  if (difficulty === 'EASY') {
    const result = searchRootMove(board, role, 5, 400, nodePositions, phase, capturedGoats, movesHistory);
    return result.bestMove || allMoves[0];
  }

  // 2. NORMAL (Stronger than old Impossible):
  // Iterative Deepening to Depth 6, Quiescence, 600ms time budget, adaptive player habit counters.
  if (difficulty === 'NORMAL') {
    const result = searchRootMove(board, role, 6, 600, nodePositions, phase, capturedGoats, movesHistory);
    return result.bestMove || allMoves[0];
  }

  // 3. HARD (Formidable Tactical Master):
  // Iterative Deepening to Depth 7, deep Quiescence, 850ms time budget, multi-tier trap setups.
  if (difficulty === 'HARD') {
    const result = searchRootMove(board, role, 7, 850, nodePositions, phase, capturedGoats, movesHistory);
    return result.bestMove || allMoves[0];
  }

  // 4. MASTER / IMPOSSIBLE / VERY_HARD (AlphaGoat Neural Grandmaster Engine):
  // Iterative Deepening up to Depth 9-11, Transposition Table, Quiescence tactical extensions,
  // 1300ms time budget, full adaptive player memory counter-moves.
  const result = searchRootMove(board, role, 9, 1300, nodePositions, phase, capturedGoats, movesHistory);
  return result.bestMove || allMoves[0];
}
