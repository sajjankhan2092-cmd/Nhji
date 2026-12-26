import { Role, GamePhase, BoardState, UserProfile } from '../types';
import { canPlaceGoat, placeGoat, canSelectPiece, getValidMoves, makeMove, checkWinConditions, calculateNodePositions, getBoardSignature, TOTAL_GOATS } from './gameLogic';

export const PROTOCOL_VERSION = 2;

export type NetworkMessageType =
  | 'HELLO'
  | 'MATCH_CONFIG'
  | 'PLAYER_READY'
  | 'MATCH_START'
  | 'MOVE'
  | 'SYNC_REQUEST'
  | 'SYNC_RESPONSE'
  | 'PING'
  | 'PONG'
  | 'EMOTE'
  | 'CHAT'
  | 'RESIGN'
  | 'REMATCH_REQUEST'
  | 'REMATCH_ACCEPT'
  | 'REMATCH_DECLINE'
  | 'DESYNC_ALERT'
  | 'DISCONNECT';

export interface BaseNetworkMessage {
  type: NetworkMessageType;
  id: string;
  senderPeerId: string;
  timestamp: number;
  protocolVersion?: number;
}

export interface HelloMessage extends BaseNetworkMessage {
  type: 'HELLO';
  profile: {
    name: string;
    avatarData: string | null;
    level: number;
    coins: number;
  };
}

export interface MatchConfigMessage extends BaseNetworkMessage {
  type: 'MATCH_CONFIG';
  matchId: string;
  hostRole: Role;
  guestRole: Role;
  bet: number;
  timerDuration: number;
  hostProfile: {
    name: string;
    avatarData: string | null;
    level: number;
    coins: number;
  };
}

export interface PlayerReadyMessage extends BaseNetworkMessage {
  type: 'PLAYER_READY';
  matchId: string;
  ready: boolean;
  guestProfile?: {
    name: string;
    avatarData: string | null;
    level: number;
    coins: number;
  };
}

export interface MatchStartMessage extends BaseNetworkMessage {
  type: 'MATCH_START';
  matchId: string;
  startTimestamp: number;
}

export interface MoveNetworkMessage extends BaseNetworkMessage {
  type: 'MOVE';
  seq: number;
  isPlacement: boolean;
  from: number;
  to: number;
  role: Role;
  expectedSignature: string;
  goatsPlaced?: number;
  capturedGoats?: number;
}

export interface SyncRequestMessage extends BaseNetworkMessage {
  type: 'SYNC_REQUEST';
  lastSeq: number;
  reason: string;
}

export interface SyncResponseMessage extends BaseNetworkMessage {
  type: 'SYNC_RESPONSE';
  board: BoardState;
  turn: Role;
  phase: GamePhase;
  goatsPlaced: number;
  capturedGoats: number;
  seq: number;
  signature: string;
}

export interface PingMessage extends BaseNetworkMessage {
  type: 'PING';
}

export interface PongMessage extends BaseNetworkMessage {
  type: 'PONG';
  originalTimestamp: number;
}

export interface EmoteMessage extends BaseNetworkMessage {
  type: 'EMOTE';
  emoji: string;
}

export interface ChatMessagePayload extends BaseNetworkMessage {
  type: 'CHAT';
  senderName: string;
  text: string;
}

export interface ResignMessage extends BaseNetworkMessage {
  type: 'RESIGN';
  resigningRole: Role;
  reason?: string;
}

export interface RematchRequestMessage extends BaseNetworkMessage {
  type: 'REMATCH_REQUEST';
  requestedByName: string;
}

export interface RematchAcceptMessage extends BaseNetworkMessage {
  type: 'REMATCH_ACCEPT';
  matchId: string;
  hostRole: Role;
  guestRole: Role;
}

export interface RematchDeclineMessage extends BaseNetworkMessage {
  type: 'REMATCH_DECLINE';
  reason?: string;
}

export interface DesyncAlertMessage extends BaseNetworkMessage {
  type: 'DESYNC_ALERT';
  localSignature: string;
  remoteSignature: string;
}

export interface DisconnectMessage extends BaseNetworkMessage {
  type: 'DISCONNECT';
  reason?: string;
}

export type NetworkEnvelope =
  | HelloMessage
  | MatchConfigMessage
  | PlayerReadyMessage
  | MatchStartMessage
  | MoveNetworkMessage
  | SyncRequestMessage
  | SyncResponseMessage
  | PingMessage
  | PongMessage
  | EmoteMessage
  | ChatMessagePayload
  | ResignMessage
  | RematchRequestMessage
  | RematchAcceptMessage
  | RematchDeclineMessage
  | DesyncAlertMessage
  | DisconnectMessage
  | { [key: string]: any };

/**
 * Generates a unique message ID.
 */
export function createMessageId(prefix = 'msg'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

/**
 * Sanitizes user chat messages (strips HTML and tags, trims, caps length to 150 chars).
 */
export function sanitizeChatMessage(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const stripped = raw
    .replace(/<[^>]*>?/gm, '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim();
  return stripped.slice(0, 150);
}

/**
 * Validates whether an incoming remote move is legal according to game rules.
 */
export interface MoveValidationResult {
  valid: boolean;
  reason?: string;
  resultingBoard?: BoardState;
  resultingGoatsPlaced?: number;
  resultingPhase?: GamePhase;
  resultingTurn?: Role;
  resultingCaptured?: number;
  resultingSignature?: string;
  winner?: Role | null;
}

export function validateAndApplyRemoteMove(
  move: MoveNetworkMessage,
  currentBoard: BoardState,
  currentTurn: Role,
  currentPhase: GamePhase,
  currentGoatsPlaced: number,
  currentCapturedGoats: number
): MoveValidationResult {
  // 1. Role validation
  if (move.role !== currentTurn) {
    return { valid: false, reason: `Move out of turn. Expected turn: ${currentTurn}, received: ${move.role}` };
  }

  const nodePositions = calculateNodePositions(320);

  // 2. Placement phase validation
  if (move.isPlacement) {
    if (currentPhase !== 'PLACEMENT' || currentTurn !== 'GOAT') {
      return { valid: false, reason: 'Goat placement received outside placement phase' };
    }
    if (!canPlaceGoat(move.to, currentBoard)) {
      return { valid: false, reason: `Node ${move.to} is occupied or invalid for placement` };
    }

    const placeRes = placeGoat(move.to, currentBoard, currentGoatsPlaced);
    const signature = getBoardSignature(placeRes.nextBoard);
    const win = checkWinConditions(placeRes.nextBoard, currentCapturedGoats, nodePositions);

    return {
      valid: true,
      resultingBoard: placeRes.nextBoard,
      resultingGoatsPlaced: placeRes.newGoatsPlaced,
      resultingPhase: placeRes.nextPhase,
      resultingTurn: 'TIGER',
      resultingCaptured: currentCapturedGoats,
      resultingSignature: signature,
      winner: win === 'TIGER' || win === 'GOAT' ? win : null,
    };
  }

  // 3. Movement phase validation
  if (!canSelectPiece(move.from, currentBoard, currentPhase, currentTurn)) {
    return { valid: false, reason: `Cannot move piece at node ${move.from}` };
  }

  const validMoves = getValidMoves(move.from, currentBoard, nodePositions, currentPhase, currentTurn);
  if (!validMoves.includes(move.to)) {
    return { valid: false, reason: `Invalid move from ${move.from} to ${move.to}` };
  }

  const moveRes = makeMove(
    move.from,
    move.to,
    currentBoard,
    nodePositions
  );

  const newCaptured = currentCapturedGoats + (moveRes.isCapture ? 1 : 0);
  const nextTurn: Role = currentTurn === 'TIGER' ? 'GOAT' : 'TIGER';
  const signature = getBoardSignature(moveRes.nextBoard);
  const win = checkWinConditions(moveRes.nextBoard, newCaptured, nodePositions);

  return {
    valid: true,
    resultingBoard: moveRes.nextBoard,
    resultingGoatsPlaced: currentGoatsPlaced,
    resultingPhase: currentPhase,
    resultingTurn: nextTurn,
    resultingCaptured: newCaptured,
    resultingSignature: signature,
    winner: win === 'TIGER' || win === 'GOAT' ? win : null,
  };
}

/**
 * Rate Limiter to prevent chat/emote flooding
 */
export class RateLimiter {
  private lastActionTime = 0;
  private minIntervalMs: number;

  constructor(minIntervalMs = 400) {
    this.minIntervalMs = minIntervalMs;
  }

  canProceed(): boolean {
    const now = Date.now();
    if (now - this.lastActionTime < this.minIntervalMs) {
      return false;
    }
    this.lastActionTime = now;
    return true;
  }
}
