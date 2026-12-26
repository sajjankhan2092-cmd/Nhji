import { AIDifficulty, BoardNodePos, BoardState, Move, Role, StoreItem, PieceType, GamePhase, Winner } from '../types';
import {
  STORE_ITEMS,
  ALL_STORE_ITEMS,
  BOARD_SKINS,
  TIGER_SKINS,
  GOAT_SKINS,
  MOVE_EFFECTS,
  CAPTURE_EFFECTS,
  VICTORY_EFFECTS,
  PROFILE_FRAMES_LIST,
  PROFILE_BACKGROUNDS_LIST,
  PLAYER_TITLES_LIST,
  EMOTES_LIST,
  CHAT_THEMES_LIST,
  TIMER_SKINS_LIST,
  SOUND_PACKS_LIST,
  CRATES_LIST,
  COSMETIC_COLLECTIONS,
  SEASONAL_DEALS_LIST,
  getSkinById,
  LEGACY_SKIN_ALIASES,
  validateStoreItems,
} from '../data/cosmeticsData';
import {
  calculateAIMoveMaster,
  clearAITranspositionTable,
  evaluateTigerGrandmasterPosition,
  searchRootMove,
} from './aiEngine';

export {
  calculateAIMoveMaster,
  clearAITranspositionTable,
  evaluateTigerGrandmasterPosition,
  searchRootMove,
  STORE_ITEMS,
  ALL_STORE_ITEMS,
  BOARD_SKINS,
  TIGER_SKINS,
  GOAT_SKINS,
  MOVE_EFFECTS,
  CAPTURE_EFFECTS,
  VICTORY_EFFECTS,
  PROFILE_FRAMES_LIST,
  PROFILE_BACKGROUNDS_LIST,
  PLAYER_TITLES_LIST,
  EMOTES_LIST,
  CHAT_THEMES_LIST,
  TIMER_SKINS_LIST,
  SOUND_PACKS_LIST,
  CRATES_LIST,
  COSMETIC_COLLECTIONS,
  SEASONAL_DEALS_LIST,
  getSkinById,
  LEGACY_SKIN_ALIASES,
  validateStoreItems,
};

// Initialize Adjacency List for 5x5 board
export const ADJACENCY_LIST: number[][] = Array.from({ length: 25 }, () => []);

function addEdge(u: number, v: number) {
  if (!ADJACENCY_LIST[u].includes(v)) ADJACENCY_LIST[u].push(v);
  if (!ADJACENCY_LIST[v].includes(u)) ADJACENCY_LIST[v].push(u);
}

// Grid Edges (Horizontal and Vertical)
for (let r = 0; r < 5; r++) {
  for (let c = 0; c < 5; c++) {
    const u = r * 5 + c;
    if (c < 4) addEdge(u, r * 5 + (c + 1));
    if (r < 4) addEdge(u, (r + 1) * 5 + c);
  }
}

// Diagonals for Bagh Bakri
addEdge(0, 6); addEdge(6, 12); addEdge(2, 6); addEdge(6, 10);
addEdge(2, 8); addEdge(8, 14); addEdge(4, 8); addEdge(8, 12);
addEdge(10, 16); addEdge(16, 22); addEdge(12, 16); addEdge(16, 20);
addEdge(12, 18); addEdge(18, 24); addEdge(14, 18); addEdge(18, 22);

// Calculate 25 node coordinates dynamically given canvas/container width
export function calculateNodePositions(size: number): BoardNodePos[] {
  const padding = size * 0.1;
  const step = (size - 2 * padding) / 4;
  const res: BoardNodePos[] = [];

  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      res.push({
        id: r * 5 + c,
        row: r,
        col: c,
        x: padding + c * step,
        y: padding + r * step
      });
    }
  }
  return res;
}

export const TOTAL_GOATS = 20;
export const WIN_CAPTURED_GOATS = 6;

/**
 * Maximum times a Goat (Sheep) can make the same move before being compulsory to change.
 * User Rule:
 * 1. Tiger apni chal kitni bhi bar same chal sakta hai (Tiger has NO repetition limit)
 * 2. Sheep ko 3 same move ke baad apni chal badalna compalsary ho (Sheep must change its move after 3 same moves)
 */
export const MAX_GOAT_MOVE_REPETITIONS = 3;

/**
 * Counts how many times Goat has executed the move (from -> to) in the recent sequence
 * without this piece making a different move.
 */
export function getGoatMoveRepetitionCount(
  from: number,
  to: number,
  goatMovesHistory?: Move[]
): number {
  if (!goatMovesHistory || goatMovesHistory.length === 0) return 0;

  let count = 0;
  const historySlice = goatMovesHistory.slice(-24);

  for (let i = historySlice.length - 1; i >= 0; i--) {
    const m = historySlice[i];
    if (m.isPlacement) continue;

    if (m.from === from && m.to === to) {
      count++;
    } else if (m.from === from && m.to !== to) {
      // The piece at 'from' made a different move to another node!
      // This breaks the repetitive loop for this piece from this spot.
      break;
    }
  }

  return count;
}

/**
 * Checks if a Goat move is restricted under the 3-repetition rule.
 * Returns true if this move has already been executed 3 times.
 */
export function isGoatMoveRestrictedByRepetition(
  from: number,
  to: number,
  goatMovesHistory?: Move[]
): boolean {
  if (!goatMovesHistory || goatMovesHistory.length === 0) return false;
  const count = getGoatMoveRepetitionCount(from, to, goatMovesHistory);
  return count >= MAX_GOAT_MOVE_REPETITIONS;
}

export function createInitialBoard(usePlacement: boolean = false): BoardState {
  const state: BoardState = Array(25).fill(null);
  
  // 4 Tigers at 4 Corners (0, 4, 20, 24)
  state[0] = ['T'];
  state[4] = ['T'];
  state[20] = ['T'];
  state[24] = ['T'];

  // Classic 4 Stacks of 5 Sheep each at the 4 Flower points (6, 8, 16, 18)
  state[6] = ['G', 'G', 'G', 'G', 'G'];
  state[8] = ['G', 'G', 'G', 'G', 'G'];
  state[16] = ['G', 'G', 'G', 'G', 'G'];
  state[18] = ['G', 'G', 'G', 'G', 'G'];

  return state;
}

export function getValidPlacementNodes(board: BoardState): number[] {
  const nodes: number[] = [];
  for (let i = 0; i < 25; i++) {
    if (board[i] === null) {
      nodes.push(i);
    }
  }
  return nodes;
}

export function canPlaceGoat(nodeId: number, board: BoardState, phase: GamePhase = 'PLACEMENT', turn: Role = 'GOAT'): boolean {
  return phase === 'PLACEMENT' && turn === 'GOAT' && nodeId >= 0 && nodeId < 25 && board[nodeId] === null;
}

export function canSelectPiece(nodeId: number, board: BoardState, phase: GamePhase = 'MOVEMENT', turn: Role = 'GOAT'): boolean {
  if (nodeId < 0 || nodeId >= 25) return false;
  const stack = board[nodeId];
  if (!stack || stack.length === 0) return false;
  const piece = stack[0];

  if (phase === 'PLACEMENT') {
    // In placement phase, goats cannot be moved by the goat player
    if (turn === 'GOAT') return false;
    return piece === 'T' && turn === 'TIGER';
  }

  if (turn === 'TIGER') return piece === 'T';
  if (turn === 'GOAT') return piece === 'G';
  return false;
}

export function placeGoat(
  targetNode: number,
  board: BoardState,
  currentGoatsPlaced: number
): {
  nextBoard: BoardState;
  newGoatsPlaced: number;
  nextPhase: GamePhase;
} {
  if (board[targetNode] !== null) {
    throw new Error(`Node ${targetNode} is already occupied`);
  }
  const nextBoard = cloneBoard(board);
  nextBoard[targetNode] = ['G'];
  const newGoatsPlaced = currentGoatsPlaced + 1;
  const nextPhase: GamePhase = newGoatsPlaced >= TOTAL_GOATS ? 'MOVEMENT' : 'PLACEMENT';
  return { nextBoard, newGoatsPlaced, nextPhase };
}

// Helper to find landing node in a straight line
export function getLinearDestination(startId: number, midId: number, nodePositions: BoardNodePos[]): number | null {
  const nodeStart = nodePositions[startId];
  const nodeMid = nodePositions[midId];
  if (!nodeStart || !nodeMid) return null;

  const r1 = nodeStart.row, c1 = nodeStart.col;
  const r2 = nodeMid.row, c2 = nodeMid.col;
  const r3 = r2 + (r2 - r1);
  const c3 = c2 + (c2 - c1);

  if (r3 >= 0 && r3 < 5 && c3 >= 0 && c3 < 5) {
    const destId = r3 * 5 + c3;
    if (ADJACENCY_LIST[midId].includes(destId)) {
      return destId;
    }
  }
  return null;
}

export function getValidMoves(
  fromId: number | null,
  board: BoardState,
  nodePositions: BoardNodePos[],
  phase: GamePhase = 'MOVEMENT',
  turn?: Role,
  goatMovesHistory?: Move[]
): number[] {
  if (fromId === null) {
    if (phase === 'PLACEMENT' && turn === 'GOAT') {
      return getValidPlacementNodes(board);
    }
    return [];
  }
  const stack = board[fromId];
  if (!stack || stack.length === 0) return [];

  // If piece is a Goat in PLACEMENT phase, goats cannot move
  if (stack[0] === 'G' && phase === 'PLACEMENT') {
    return [];
  }

  const moves: number[] = [];

  // Adjacent moves to empty space
  for (const v of ADJACENCY_LIST[fromId]) {
    if (board[v] === null) {
      // User rule:
      // "Tiger apni chal kitni bhi bar same chal sakta hai" (Tiger is NEVER restricted by repetition)
      // "Sheep ko 3 same move ke baad apni chal badalna compalsary ho" (Sheep restricted after 3 same moves)
      if (stack[0] === 'G' && goatMovesHistory && isGoatMoveRestrictedByRepetition(fromId, v, goatMovesHistory)) {
        continue;
      }
      moves.push(v);
    }
  }

  // Tiger Jump Moves
  if (stack[0] === 'T') {
    for (const middle of ADJACENCY_LIST[fromId]) {
      const midStack = board[middle];
      // Tiger jump capture: Cannot jump over full stack of 5 sheep (Protected Flower Stack)
      if (midStack && midStack[0] === 'G' && midStack.length < 5) {
        const landNode = getLinearDestination(fromId, middle, nodePositions);
        if (landNode !== null && board[landNode] === null) {
          moves.push(landNode);
        }
      }
    }
  }

  return moves;
}

// Helper to deeply clone the board state
function cloneBoard(board: BoardState): BoardState {
  return board.map(stack => (stack ? [...stack] : null));
}

// Evaluation function for Minimax and Heuristics
function evaluateBoard(
  board: BoardState,
  aiRole: Role,
  nodePositions: BoardNodePos[]
): number {
  let goatsOnBoard = 0;
  let totalTigerMoves = 0;
  let trappedTigers = 0;
  const tigerMoves: { [tigerNode: number]: number } = {};

  for (let i = 0; i < 25; i++) {
    const stack = board[i];
    if (stack && stack.length > 0) {
      if (stack[0] === 'G') {
        goatsOnBoard += stack.length;
      } else if (stack[0] === 'T') {
        const moves = getValidMoves(i, board, nodePositions);
        totalTigerMoves += moves.length;
        tigerMoves[i] = moves.length;
        if (moves.length === 0) {
          trappedTigers++;
        }
      }
    }
  }

  const simulatedCaptured = 20 - goatsOnBoard;

  // Immediate game-over conditions (with heavy weights)
  if (simulatedCaptured >= WIN_CAPTURED_GOATS) {
    return aiRole === 'TIGER' ? 1000000 : -1000000;
  }
  if (trappedTigers === 4) {
    return aiRole === 'GOAT' ? 1000000 : -1000000;
  }

  let score = 0;

  if (aiRole === 'TIGER') {
    // Tigers want to maximize captured sheep
    score += simulatedCaptured * 12000;
    
    // Tigers want high mobility (avoid getting trapped)
    score += totalTigerMoves * 350;
    
    // Severe penalty for trapped tigers
    score -= trappedTigers * 20000;

    // Tigers want to avoid getting closed in (penalize if only 1 or 2 moves left)
    for (const tNode in tigerMoves) {
      const movesCount = tigerMoves[tNode];
      if (movesCount === 1) {
        score -= 6000;
      } else if (movesCount === 2) {
        score -= 2000;
      }
    }

    // Penalize Tigers for being adjacent to each other (they block each other)
    let tigerAdjacencies = 0;
    for (let i = 0; i < 25; i++) {
      if (board[i] && board[i]![0] === 'T') {
        for (const adj of ADJACENCY_LIST[i]) {
          if (board[adj] && board[adj]![0] === 'T') {
            tigerAdjacencies++;
          }
        }
      }
    }
    score -= (tigerAdjacencies / 2) * 1000;

    // Penalize corner Tigers with low mobility (easy to box in)
    for (const corner of [0, 4, 20, 24]) {
      if (board[corner] && board[corner]![0] === 'T') {
        const movesCount = tigerMoves[corner] || 0;
        if (movesCount <= 1) {
          score -= 5000;
        } else if (movesCount === 2) {
          score -= 1500;
        }
      }
    }

    // Tigers want to control central corridors and key intersection hubs
    for (let i = 0; i < 25; i++) {
      if (board[i] && board[i]![0] === 'T') {
        if ([6, 7, 8, 11, 12, 13, 16, 17, 18].includes(i)) {
          score += 800;
        }
        if ([6, 8, 16, 18].includes(i)) {
          score += 600; // 8-way diagonal hub bonus
        }
        if (i === 12) {
          score += 2000; // Ultimate center hub
        }
      }
    }

    // Reward setup for direct jump threats
    let jumpThreatsCount = 0;
    for (let i = 0; i < 25; i++) {
      if (board[i] && board[i]![0] === 'T') {
        for (const adj of ADJACENCY_LIST[i]) {
          const adjStack = board[adj];
          if (adjStack && adjStack[0] === 'G') {
            const land = getLinearDestination(i, adj, nodePositions);
            if (land !== null && board[land] === null) {
              jumpThreatsCount++;
            }
          }
        }
      }
    }
    score += jumpThreatsCount * 4500;

    // Bonus for threatening multiple jumps simultaneously (fork attack)
    if (jumpThreatsCount > 1) {
      score += 7000;
    }

  } else {
    // Goats want to prevent sheep from being captured
    score -= simulatedCaptured * 10000;
    
    // Goats want to restrict tiger mobility
    score -= totalTigerMoves * 300;
    
    // Goats want to trap tigers completely
    score += trappedTigers * 15000;

    // Reward partial traps on tigers
    for (const tNode in tigerMoves) {
      const movesCount = tigerMoves[tNode];
      if (movesCount === 1) {
        score += 5000;
      } else if (movesCount === 2) {
        score += 1500;
      }
    }

    // Penalty if any tiger has a valid jump/capture threat (Goat failed to block safely)
    let jumpThreatsCount = 0;
    for (let i = 0; i < 25; i++) {
      if (board[i] && board[i]![0] === 'T') {
        for (const adj of ADJACENCY_LIST[i]) {
          const adjStack = board[adj];
          if (adjStack && adjStack[0] === 'G') {
            const land = getLinearDestination(i, adj, nodePositions);
            if (land !== null && board[land] === null) {
              jumpThreatsCount++;
            }
          }
        }
      }
    }
    score -= jumpThreatsCount * 9000;

    // Goats want to form unified barriers (be adjacent to each other)
    let adjGoatCount = 0;
    for (let i = 0; i < 25; i++) {
      const stack = board[i];
      if (stack && stack[0] === 'G') {
        for (const adj of ADJACENCY_LIST[i]) {
          if (board[adj] && board[adj]![0] === 'G') {
            adjGoatCount++;
          }
        }
      }
    }
    score += (adjGoatCount / 2) * 150;

    // Goats want center control to block corridors
    for (let i = 0; i < 25; i++) {
      if (board[i] && board[i]![0] === 'G') {
        if ([6, 7, 8, 11, 12, 13, 16, 17, 18].includes(i)) {
          score += 300;
        }
      }
    }
  }

  return score;
}

// Helper to find the captured middle node when a tiger jumps
export function getJumpedMiddleNode(from: number, to: number, board: BoardState, nodePositions: BoardNodePos[]): number | null {
  for (const middle of ADJACENCY_LIST[from]) {
    const midStack = board[middle];
    if (midStack && midStack[0] === 'G' && midStack.length < 5) {
      const land = getLinearDestination(from, middle, nodePositions);
      if (land === to) {
        return middle;
      }
    }
  }
  return null;
}

// Simulates a move and returns a new board state
function simulateMove(board: BoardState, from: number, to: number, piece: PieceType, nodePositions?: BoardNodePos[]): BoardState {
  const nextBoard = cloneBoard(board);
  
  if (nextBoard[from]) {
    nextBoard[from]!.pop();
    if (nextBoard[from]!.length === 0) {
      nextBoard[from] = null;
    }
  }

  // Handle Tiger jump/capture
  if (piece === 'T' && !ADJACENCY_LIST[from].includes(to)) {
    const pos = nodePositions || calculateNodePositions(320);
    const midId = getJumpedMiddleNode(from, to, board, pos);
    if (midId !== null && nextBoard[midId] && nextBoard[midId]![0] === 'G') {
      nextBoard[midId]!.pop();
      if (nextBoard[midId]!.length === 0) {
        nextBoard[midId] = null;
      }
    }
  }

  if (nextBoard[to] === null) {
    nextBoard[to] = [piece];
  } else {
    nextBoard[to]!.push(piece);
  }

  return nextBoard;
}

// Sorts moves to optimize Alpha-Beta pruning performance
function sortMoves(moves: Move[], board: BoardState, piece: PieceType): Move[] {
  return [...moves].sort((a, b) => {
    let scoreA = 0;
    let scoreB = 0;

    if (piece === 'T') {
      // Direct jump captures are super high priority
      const isCapA = !ADJACENCY_LIST[a.from].includes(a.to);
      const isCapB = !ADJACENCY_LIST[b.from].includes(b.to);
      if (isCapA) scoreA += 5000;
      if (isCapB) scoreB += 5000;
    }

    // Prefer moves that land on central coordinates
    if (a.to === 12) scoreA += 100;
    if (b.to === 12) scoreB += 100;
    if ([6, 7, 8, 11, 13, 16, 17, 18].includes(a.to)) scoreA += 30;
    if ([6, 7, 8, 11, 13, 16, 17, 18].includes(b.to)) scoreB += 30;

    return scoreB - scoreA;
  });
}

// Minimax with Alpha-Beta Pruning & Transposition Table
function minimax(
  board: BoardState,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizing: boolean,
  aiRole: Role,
  nodePositions: BoardNodePos[],
  memoTable?: Map<string, number>
): number {
  // Check game over or depth limit
  let goatsOnBoard = 0;
  for (let i = 0; i < 25; i++) {
    const stack = board[i];
    if (stack && stack.length > 0 && stack[0] === 'G') {
      goatsOnBoard += stack.length;
    }
  }

  const simulatedCaptured = 20 - goatsOnBoard;
  if (simulatedCaptured >= WIN_CAPTURED_GOATS) {
    return aiRole === 'TIGER' ? (1000000 + depth * 1000) : (-1000000 - depth * 1000);
  }

  if (depth === 0) {
    return evaluateBoard(board, aiRole, nodePositions);
  }

  // Memoization cache key
  const memo = memoTable;
  let boardKey = '';
  if (memo) {
    boardKey = (isMaximizing ? 'M:' : 'N:') + depth + ':';
    for (let i = 0; i < 25; i++) {
      const cell = board[i];
      boardKey += cell ? (cell[0] + cell.length) : '.';
    }
    if (memo.has(boardKey)) {
      return memo.get(boardKey)!;
    }
  }

  const turnRole: Role = isMaximizing ? aiRole : (aiRole === 'TIGER' ? 'GOAT' : 'TIGER');
  const turnPiece = turnRole === 'TIGER' ? 'T' : 'G';

  const moves: Move[] = [];
  for (let i = 0; i < 25; i++) {
    if (board[i] && board[i]![0] === turnPiece) {
      const valid = getValidMoves(i, board, nodePositions);
      for (let v = 0; v < valid.length; v++) {
        moves.push({ from: i, to: valid[v] });
      }
    }
  }

  if (moves.length === 0) {
    const score = evaluateBoard(board, aiRole, nodePositions);
    if (memo && boardKey) memo.set(boardKey, score);
    return score;
  }

  const sortedMoves = sortMoves(moves, board, turnPiece);

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (let mIdx = 0; mIdx < sortedMoves.length; mIdx++) {
      const m = sortedMoves[mIdx];
      const nextBoard = simulateMove(board, m.from, m.to, turnPiece);
      const score = minimax(nextBoard, depth - 1, alpha, beta, false, aiRole, nodePositions, memo);
      if (score > maxEval) maxEval = score;
      if (score > alpha) alpha = score;
      if (beta <= alpha) {
        break; // Alpha-beta pruning
      }
    }
    if (memo && boardKey) memo.set(boardKey, maxEval);
    return maxEval;
  } else {
    let minEval = Infinity;
    for (let mIdx = 0; mIdx < sortedMoves.length; mIdx++) {
      const m = sortedMoves[mIdx];
      const nextBoard = simulateMove(board, m.from, m.to, turnPiece);
      const score = minimax(nextBoard, depth - 1, alpha, beta, true, aiRole, nodePositions, memo);
      if (score < minEval) minEval = score;
      if (score < beta) beta = score;
      if (beta <= alpha) {
        break; // Alpha-beta pruning
      }
    }
    if (memo && boardKey) memo.set(boardKey, minEval);
    return minEval;
  }
}

// Helper to get a unique string signature of a board state for loop detection
export function getBoardSignature(board: BoardState): string {
  return board.map(cell => cell ? cell.join('') : '.').join('|');
}

// AI Move Generator (Grandmaster Engine)
export function calculateAIMove(
  board: BoardState,
  role: Role,
  difficulty: AIDifficulty,
  nodePositions: BoardNodePos[],
  movesHistory?: Move[],
  phase: GamePhase = 'MOVEMENT',
  goatsPlaced?: number
): Move | null {
  return calculateAIMoveMaster(
    board,
    role,
    difficulty,
    nodePositions,
    movesHistory,
    phase,
    goatsPlaced ?? 20
  );
}

export function getAllPossibleMoves(board: BoardState, myPiece: 'T' | 'G', nodePositions: BoardNodePos[]): Move[] {
  const moves: Move[] = [];
  for (let i = 0; i < 25; i++) {
    if (board[i] && board[i]![0] === myPiece) {
      const valid = getValidMoves(i, board, nodePositions);
      valid.forEach(to => moves.push({ from: i, to }));
    }
  }
  return moves;
}

// --- TACTICAL RADAR THREAT CALCULATOR ---
export function calculateTacticalRadar(board: BoardState, nodePositions: BoardNodePos[]): {
  threatenedNodes: number[];
  dangerLandingNodes: number[];
  tigerTrapNodes: number[];
} {
  const threatenedNodes: number[] = [];
  const dangerLandingNodes: number[] = [];
  const tigerTrapNodes: number[] = [];

  // Check Tiger jump threats
  for (let i = 0; i < 25; i++) {
    if (board[i] && board[i]![0] === 'T') {
      const moves = getValidMoves(i, board, nodePositions);
      for (const to of moves) {
        if (!ADJACENCY_LIST[i].includes(to)) {
          const midId = Math.round((i + to) / 2);
          if (board[midId] && board[midId]![0] === 'G') {
            if (!threatenedNodes.includes(midId)) {
              threatenedNodes.push(midId);
            }
            if (!dangerLandingNodes.includes(to)) {
              dangerLandingNodes.push(to);
            }
          }
        }
      }

      // Check if Tiger is trapped (0 moves)
      if (moves.length === 0) {
        tigerTrapNodes.push(i);
      }
    }
  }

  return { threatenedNodes, dangerLandingNodes, tigerTrapNodes };
}


export type MoveQualityType = 'EXCELLENT' | 'GOOD' | 'INACCURATE' | 'BLUNDER';

export interface MoveQualityFeedback {
  quality: MoveQualityType;
  label: string;
  badge: string;
  colorClass: string;
  scoreDiff: number;
}

// --- REAL-TIME MOVE QUALITY EVALUATOR ---
export function evaluateMoveQuality(
  prevBoard: BoardState,
  move: Move,
  role: Role,
  nodePositions: BoardNodePos[]
): MoveQualityFeedback {
  const myPiece = role === 'TIGER' ? 'T' : 'G';
  const allMoves = getAllPossibleMoves(prevBoard, myPiece, nodePositions);
  if (allMoves.length === 0) {
    return { quality: 'GOOD', label: 'Solid Move', badge: '👍 GOOD', colorClass: 'text-emerald-400 bg-emerald-950/80 border-emerald-500/40', scoreDiff: 0 };
  }

  // 1. Evaluate best move score
  let bestScore = -Infinity;
  let playedScore = -Infinity;

  for (const m of allMoves) {
    const nextBoard = simulateMove(prevBoard, m.from, m.to, myPiece);
    const score = minimax(nextBoard, 2, -Infinity, Infinity, false, role, nodePositions);
    if (score > bestScore) bestScore = score;
    if (m.from === move.from && m.to === move.to) playedScore = score;
  }

  const diff = bestScore - playedScore;

  if (diff <= 150) {
    return { quality: 'EXCELLENT', label: 'Brilliant Move!', badge: '🔥 EXCELLENT', colorClass: 'text-amber-300 bg-amber-950/90 border-amber-500/60 shadow-[0_0_12px_#f59e0b]', scoreDiff: diff };
  } else if (diff <= 800) {
    return { quality: 'GOOD', label: 'Strong Play', badge: '👍 GOOD', colorClass: 'text-emerald-400 bg-emerald-950/80 border-emerald-500/40', scoreDiff: diff };
  } else if (diff <= 2500) {
    return { quality: 'INACCURATE', label: 'Inaccurate Move', badge: '⚠️ INACCURATE', colorClass: 'text-yellow-300 bg-yellow-950/80 border-yellow-500/40', scoreDiff: diff };
  } else {
    return { quality: 'BLUNDER', label: 'Critical Blunder!', badge: '❌ BLUNDER', colorClass: 'text-rose-400 bg-rose-950/90 border-rose-500/60 shadow-[0_0_12px_#f43f5e]', scoreDiff: diff };
  }
}

// --- WIN CONDITION CHECKER ---
export function checkWinConditions(
  currentBoard: BoardState,
  currentCaptured: number,
  nodePositions?: BoardNodePos[],
  phase: GamePhase = 'MOVEMENT',
  turn?: Role,
  goatMovesHistory?: Move[]
): Winner {
  // Tigers win if captured goats >= 5 (or configured WIN_CAPTURED_GOATS)
  if (currentCaptured >= WIN_CAPTURED_GOATS) {
    return 'TIGER';
  }

  const nodePos = nodePositions || calculateNodePositions(320);
  let tigerCanMove = false;
  for (let i = 0; i < 25; i++) {
    if (currentBoard[i] && currentBoard[i]![0] === 'T') {
      const moves = getValidMoves(i, currentBoard, nodePos, 'MOVEMENT', 'TIGER');
      if (moves.length > 0) {
        tigerCanMove = true;
        break;
      }
    }
  }

  // Goats win if all Tigers are completely trapped and have 0 legal moves
  if (!tigerCanMove) {
    return 'GOAT';
  }

  // If in MOVEMENT phase and it's GOAT's turn, check if Goats have any legal moves
  if (phase === 'MOVEMENT' && turn === 'GOAT') {
    let goatCanMove = false;
    for (let i = 0; i < 25; i++) {
      if (currentBoard[i] && currentBoard[i]![0] === 'G') {
        const moves = getValidMoves(i, currentBoard, nodePos, 'MOVEMENT', 'GOAT', goatMovesHistory);
        if (moves.length > 0) {
          goatCanMove = true;
          break;
        }
      }
    }
    if (!goatCanMove) {
      return 'TIGER';
    }
  }

  return null;
}

// --- MOVE EXECUTOR ---
export function makeMove(
  from: number,
  to: number,
  board: BoardState,
  nodePositions: BoardNodePos[]
): {
  nextBoard: BoardState;
  isCapture: boolean;
  capturedNode: number | null;
  movedPiece: PieceType;
} {
  const nextBoard = cloneBoard(board);
  const stack = nextBoard[from];
  if (!stack || stack.length === 0) {
    throw new Error(`No piece at node ${from}`);
  }
  const piece = stack.pop()!;
  if (stack.length === 0) {
    nextBoard[from] = null;
  }

  let isCapture = false;
  let capturedNode: number | null = null;

  // Tiger jump capture
  if (piece === 'T' && !ADJACENCY_LIST[from].includes(to)) {
    capturedNode = getJumpedMiddleNode(from, to, board, nodePositions);
    if (capturedNode !== null && nextBoard[capturedNode] && nextBoard[capturedNode]![0] === 'G') {
      nextBoard[capturedNode]!.pop();
      if (nextBoard[capturedNode]!.length === 0) {
        nextBoard[capturedNode] = null;
      }
      isCapture = true;
    }
  }

  if (nextBoard[to] === null) {
    nextBoard[to] = [piece];
  } else {
    nextBoard[to]!.push(piece);
  }

  return { nextBoard, isCapture, capturedNode, movedPiece: piece };
}

