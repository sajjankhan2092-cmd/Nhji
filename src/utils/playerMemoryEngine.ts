/**
 * Player Memory & Adaptive Learning Engine for Puli-Jodam (Aadu Puli Aatam / Bagh-Chal)
 * 1. Learns from the local player's games (stored in localStorage).
 * 2. Continuously synchronizes with the Global Collective AI Brain (Cloud Knowledge Base).
 *    Whenever any player in the world plays an ingenious opening, trap, or winning tactic,
 *    the AI learns that move and can play it against other players in Computer Mode!
 */

import { BoardState, Move, Role, GamePhase } from '../types';
import { ADJACENCY_LIST } from './gameLogic';
import { GlobalAIBrainData } from './aiBrainStore';

export interface PlayerGameplayProfile {
  totalGamesRecorded: number;
  playerWins: number;
  aiWins: number;
  lastUpdated: number;
  
  // Placement phase habits (Goat player)
  goatPlacementFrequency: { [node: number]: number };
  first3Placements: { [sequenceKey: string]: number };
  
  // Movement habits
  openingMoveSequences: { [sequenceKey: string]: { nextMoves: { [moveKey: string]: number }; count: number } };
  
  // Tactical habits
  playerTigerFavoriteTargets: { [node: number]: number }; // Nodes player as Tiger frequently targets/jumps to
  playerGoatDefenseHubs: { [node: number]: number }; // Nodes player frequently reinforces with Goats
  playerTrappingNodes: { [node: number]: number }; // Nodes player uses to trap AI Tigers
  playerBlunderLossNodes: { [node: number]: number }; // Nodes where player frequently leaves Goats vulnerable
}

export interface LosingGameRecord {
  computerRole: Role;
  timestamp: number;
  computerMoves: { from: number; to: number; isPlacement?: boolean; boardSignature?: string; plyIndex: number }[];
  firstMoves: { from: number; to: number; isPlacement?: boolean }[];
  goatPlacements: number[];
}

const STORAGE_KEY = 'PULI_JODAM_AI_PLAYER_ADAPTIVE_MEMORY_V3';
const GLOBAL_BRAIN_CACHE_KEY = 'PULI_JODAM_GLOBAL_BRAIN_CACHE_V3';
const LAST_COMP_LOSS_KEY = 'PULI_JODAM_LAST_COMP_LOSS_V1';

const DEFAULT_PROFILE: PlayerGameplayProfile = {
  totalGamesRecorded: 0,
  playerWins: 0,
  aiWins: 0,
  lastUpdated: Date.now(),
  goatPlacementFrequency: {},
  first3Placements: {},
  openingMoveSequences: {},
  playerTigerFavoriteTargets: {},
  playerGoatDefenseHubs: {},
  playerTrappingNodes: {},
  playerBlunderLossNodes: {},
};

class PlayerMemoryEngine {
  private profile: PlayerGameplayProfile;
  private globalBrain: GlobalAIBrainData | null = null;
  private currentGameMoves: { role: Role; move: Move; boardSignature: string }[] = [];
  private playerGoatPlacementsInCurrentGame: number[] = [];
  private trappedTigersInCurrentGame: number[] = [];
  private tigerJumpsInCurrentGame: { from: number; to: number }[] = [];
  private isSyncing: boolean = false;
  private hasCompLostLastGame: boolean = false;
  private lastLosingGame: LosingGameRecord | null = null;

  constructor() {
    this.profile = this.loadProfile();
    this.loadCachedGlobalBrain();
    this.loadLosingGame();
    this.fetchGlobalBrainFromServer();
  }

  private loadLosingGame() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const item = localStorage.getItem(LAST_COMP_LOSS_KEY);
        if (item) {
          const parsed = JSON.parse(item);
          this.hasCompLostLastGame = !!parsed.hasCompLostLastGame;
          this.lastLosingGame = parsed.lastLosingGame || null;
        }
      }
    } catch {
      // Ignore parse error
    }
  }

  private saveLosingGame() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(
          LAST_COMP_LOSS_KEY,
          JSON.stringify({
            hasCompLostLastGame: this.hasCompLostLastGame,
            lastLosingGame: this.lastLosingGame,
          })
        );
      }
    } catch {
      // Ignore storage error
    }
  }

  private loadProfile(): PlayerGameplayProfile {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const data = localStorage.getItem(STORAGE_KEY);
        if (data) {
          const parsed = JSON.parse(data);
          return {
            ...DEFAULT_PROFILE,
            ...parsed,
            goatPlacementFrequency: parsed.goatPlacementFrequency || {},
            first3Placements: parsed.first3Placements || {},
            openingMoveSequences: parsed.openingMoveSequences || {},
            playerTigerFavoriteTargets: parsed.playerTigerFavoriteTargets || {},
            playerGoatDefenseHubs: parsed.playerGoatDefenseHubs || {},
            playerTrappingNodes: parsed.playerTrappingNodes || {},
            playerBlunderLossNodes: parsed.playerBlunderLossNodes || {},
          };
        }
      }
    } catch {
      // Ignore parse error
    }
    return { ...DEFAULT_PROFILE };
  }

  private loadCachedGlobalBrain() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const data = localStorage.getItem(GLOBAL_BRAIN_CACHE_KEY);
        if (data) {
          this.globalBrain = JSON.parse(data);
        }
      }
    } catch {
      // Ignore cache error
    }
  }

  public async fetchGlobalBrainFromServer() {
    if (typeof window === 'undefined') return;
    if (this.isSyncing) return;
    this.isSyncing = true;
    try {
      const res = await fetch('/api/ai/brain');
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.brain) {
          this.globalBrain = data.brain;
          if (typeof window !== 'undefined' && window.localStorage) {
            localStorage.setItem(GLOBAL_BRAIN_CACHE_KEY, JSON.stringify(data.brain));
          }
        }
      }
    } catch (err) {
      console.warn('Could not sync with server AI brain, using local/cached book:', err);
    } finally {
      this.isSyncing = false;
    }
  }

  public saveProfile() {
    try {
      this.profile.lastUpdated = Date.now();
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.profile));
      }
    } catch {
      // Ignore storage errors
    }
  }

  public getProfile(): Readonly<PlayerGameplayProfile> {
    return this.profile;
  }

  public getGlobalBrain(): Readonly<GlobalAIBrainData | null> {
    return this.globalBrain;
  }

  public resetCurrentGame() {
    this.currentGameMoves = [];
    this.playerGoatPlacementsInCurrentGame = [];
    this.trappedTigersInCurrentGame = [];
    this.tigerJumpsInCurrentGame = [];
  }

  /**
   * Called whenever ANY player or move is executed (human or bot).
   */
  public recordPlayerAction(move: Move, playerRole: Role, board: BoardState) {
    const signature = board.map((c) => (c ? c[0] : '.')).join('');
    this.currentGameMoves.push({ role: playerRole, move, boardSignature: signature });

    if (playerRole === 'GOAT') {
      if (move.isPlacement) {
        this.playerGoatPlacementsInCurrentGame.push(move.to);
        const freq = this.profile.goatPlacementFrequency[move.to] || 0;
        this.profile.goatPlacementFrequency[move.to] = freq + 1;

        if (this.playerGoatPlacementsInCurrentGame.length <= 3) {
          const seqKey = this.playerGoatPlacementsInCurrentGame.join('-');
          this.profile.first3Placements[seqKey] = (this.profile.first3Placements[seqKey] || 0) + 1;
        }

        let adjCount = 0;
        for (const adj of ADJACENCY_LIST[move.to] || []) {
          if (board[adj] && board[adj]![0] === 'G') adjCount++;
        }
        if (adjCount >= 2) {
          this.profile.playerGoatDefenseHubs[move.to] = (this.profile.playerGoatDefenseHubs[move.to] || 0) + 1;
        }
      } else {
        this.recordMoveSequenceHabit(move);
      }
    } else if (playerRole === 'TIGER') {
      const isJump = move.from >= 0 && move.to >= 0 && !ADJACENCY_LIST[move.from]?.includes(move.to);
      if (isJump) {
        this.tigerJumpsInCurrentGame.push({ from: move.from, to: move.to });
        this.profile.playerTigerFavoriteTargets[move.to] = (this.profile.playerTigerFavoriteTargets[move.to] || 0) + 1;
      }
      this.recordMoveSequenceHabit(move);
    }

    this.saveProfile();
  }

  private recordMoveSequenceHabit(move: Move) {
    const pastPlies = this.currentGameMoves.slice(-4, -1);
    if (pastPlies.length > 0) {
      const historyKey = pastPlies.map((p) => `${p.move.from}>${p.move.to}`).join('|');
      const moveKey = `${move.from}>${move.to}`;

      if (!this.profile.openingMoveSequences[historyKey]) {
        this.profile.openingMoveSequences[historyKey] = { nextMoves: {}, count: 0 };
      }
      this.profile.openingMoveSequences[historyKey].count++;
      this.profile.openingMoveSequences[historyKey].nextMoves[moveKey] =
        (this.profile.openingMoveSequences[historyKey].nextMoves[moveKey] || 0) + 1;
    }
  }

  public recordPlayerGoatCaptured(capturedNode: number) {
    this.profile.playerBlunderLossNodes[capturedNode] =
      (this.profile.playerBlunderLossNodes[capturedNode] || 0) + 1;
    this.saveProfile();
  }

  public recordAiTigerTrapped(trappedTigerNode: number) {
    this.trappedTigersInCurrentGame.push(trappedTigerNode);
    this.profile.playerTrappingNodes[trappedTigerNode] =
      (this.profile.playerTrappingNodes[trappedTigerNode] || 0) + 1;
    this.saveProfile();
  }

  /**
   * Finalizes the game, saves locally, and automatically pushes the learned
   * match intelligence to the global cloud brain so all players' computers learn!
   */
  public async finalizeGame(playerRole: Role, winner: Role) {
    this.profile.totalGamesRecorded++;
    const compRole: Role = playerRole === 'TIGER' ? 'GOAT' : 'TIGER';

    if (winner === playerRole) {
      this.profile.playerWins++;
      // Human won -> Computer lost!
      // Extract computer's moves to adapt and change strategies in the next game
      const computerMovesInLoss = this.currentGameMoves
        .filter((item) => item.role === compRole)
        .map((item, idx) => ({
          from: item.move.from,
          to: item.move.to,
          isPlacement: item.move.isPlacement,
          boardSignature: item.boardSignature,
          plyIndex: idx,
        }));

      const firstMoves = computerMovesInLoss.slice(0, 3).map((m) => ({
        from: m.from,
        to: m.to,
        isPlacement: m.isPlacement,
      }));

      this.lastLosingGame = {
        computerRole: compRole,
        timestamp: Date.now(),
        computerMoves: computerMovesInLoss,
        firstMoves,
        goatPlacements: compRole === 'GOAT' ? [...this.playerGoatPlacementsInCurrentGame] : [],
      };
      this.hasCompLostLastGame = true;
      this.saveLosingGame();
    } else {
      this.profile.aiWins++;
      // Computer won -> clear immediate loss-penalty flag
      this.hasCompLostLastGame = false;
      this.saveLosingGame();
    }
    this.saveProfile();

    // Push learned tactical wisdom to Global Cloud Brain
    const payload = {
      playerRole,
      winner,
      moves: this.currentGameMoves,
      goatPlacements: this.playerGoatPlacementsInCurrentGame,
      trappedTigerNodes: this.trappedTigersInCurrentGame,
      jumpMoves: this.tigerJumpsInCurrentGame,
    };

    this.resetCurrentGame();

    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/ai/learn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          // Refresh local cache with latest updated global knowledge
          this.fetchGlobalBrainFromServer();
        }
      } catch {
        // Fail silently if offline
      }
    }
  }

  /**
   * Returns true if computer lost the previous game against the human player.
   */
  public hasComputerLostPreviousGame(): boolean {
    return this.hasCompLostLastGame;
  }

  /**
   * Returns role that computer played in the game it lost.
   */
  public getLastLosingComputerRole(): Role | null {
    return this.lastLosingGame?.computerRole || null;
  }

  /**
   * Checks if this exact move was played by computer in that losing game.
   */
  public wasMovePlayedInLosingGame(boardSig: string, from: number, to: number): boolean {
    if (!this.hasCompLostLastGame || !this.lastLosingGame) return false;
    return this.lastLosingGame.computerMoves.some(
      (m) => m.from === from && m.to === to && (!m.boardSignature || m.boardSignature === boardSig)
    );
  }

  /**
   * Checks if this move was an opening move played by computer in the losing game.
   */
  public wasOpeningMoveInLosingGame(from: number, to: number): boolean {
    if (!this.hasCompLostLastGame || !this.lastLosingGame) return false;
    return this.lastLosingGame.firstMoves.some((m) => m.from === from && m.to === to);
  }

  /**
   * Checks if this goat placement node was used by computer in the losing game around this step.
   */
  public wasGoatPlacementInLosingGame(node: number, placementIndex: number): boolean {
    if (!this.hasCompLostLastGame || !this.lastLosingGame) return false;
    const placements = this.lastLosingGame.goatPlacements;
    if (placements.length === 0) return false;
    // Check if placed at the same position or early opening sequence
    if (placements[placementIndex] === node) return true;
    if (placementIndex < 4 && placements.slice(0, 4).includes(node)) return true;
    return false;
  }

  /**
   * Manually clears the previous loss status if desired.
   */
  public clearComputerLossStatus(): void {
    this.hasCompLostLastGame = false;
    this.saveLosingGame();
  }

  /**
   * Queries the Global Master Opening Book for moves learned from top real players.
   * If a high-win-rate move exists in the global book for this board signature,
   * returns that master move for the AI to play!
   */
  public getMasterBookMove(board: BoardState, role: Role, validMoves: Move[]): Move | null {
    if (!this.globalBrain || !this.globalBrain.masterOpeningBook || validMoves.length === 0) {
      return null;
    }

    const signature = board.map((c) => (c ? c[0] : '.')).join('');
    const bookEntry = this.globalBrain.masterOpeningBook[signature];

    if (bookEntry && bookEntry.nextMoves) {
      let bestMoveKey = '';
      let highestWinScore = -1;

      for (const [mKey, stats] of Object.entries(bookEntry.nextMoves)) {
        if (stats.role === role && stats.count >= 2 && stats.score > 55) {
          // Check if move is actually valid on current board
          const [fromStr, toStr] = mKey.split('>');
          const from = parseInt(fromStr, 10);
          const to = parseInt(toStr, 10);

          const isValid = validMoves.some((vm) => vm.from === from && vm.to === to);
          if (isValid && stats.score > highestWinScore) {
            highestWinScore = stats.score;
            bestMoveKey = mKey;
          }
        }
      }

      if (bestMoveKey && highestWinScore > 55) {
        const [fromStr, toStr] = bestMoveKey.split('>');
        const from = parseInt(fromStr, 10);
        const to = parseInt(toStr, 10);
        const found = validMoves.find((vm) => vm.from === from && vm.to === to);
        if (found) {
          return found;
        }
      }
    }

    return null;
  }

  /**
   * Queries the crowd-sourced global goat placement statistics.
   * Returns a bonus score for placement nodes that had highest win rate across all players.
   */
  public getMasterPlacementBonus(node: number, placementIndex: number): number {
    let bonus = 0;
    if (this.globalBrain && this.globalBrain.masterGoatPlacements) {
      const stepPlacements = this.globalBrain.masterGoatPlacements[placementIndex];
      if (stepPlacements && stepPlacements[node]) {
        const { count, wins } = stepPlacements[node];
        if (count > 0) {
          const winRate = wins / count;
          bonus += Math.round(winRate * 2500);
        }
      }
    }
    return bonus;
  }

  /**
   * Predicts what the player is likely to do next based on history.
   */
  public predictPlayerNextMove(movesHistory: Move[]): { predictedMoveKey: string; probability: number } | null {
    if (!movesHistory || movesHistory.length < 2) return null;
    const recent = movesHistory.slice(-3);
    const historyKey = recent.map((m) => `${m.from}>${m.to}`).join('|');

    const entry = this.profile.openingMoveSequences[historyKey];
    if (entry && entry.count > 0) {
      let bestMove = '';
      let maxCount = 0;
      for (const [mKey, count] of Object.entries(entry.nextMoves)) {
        if (count > maxCount) {
          maxCount = count;
          bestMove = mKey;
        }
      }
      if (bestMove && maxCount > 0) {
        return {
          predictedMoveKey: bestMove,
          probability: Math.min(1.0, maxCount / entry.count),
        };
      }
    }
    return null;
  }

  /**
   * Calculates adaptive bonus/penalty against the player's placement style.
   */
  public getAntiPlayerPlacementBonus(node: number, aiRole: Role, placementIndex: number = 0): number {
    let bonus = 0;
    const playerFreq = this.profile.goatPlacementFrequency[node] || 0;
    const totalPlacements = Object.values(this.profile.goatPlacementFrequency).reduce((a, b) => a + b, 0);

    if (totalPlacements > 5) {
      const nodeProportion = playerFreq / totalPlacements;
      if (aiRole === 'TIGER') {
        if (nodeProportion > 0.1) bonus += 1500;
      } else if (aiRole === 'GOAT') {
        const playerTigerJumpFreq = this.profile.playerTigerFavoriteTargets[node] || 0;
        if (playerTigerJumpFreq > 1) {
          bonus += 2000;
        }
      }
    }

    // Include global crowd-learned placement wisdom
    bonus += this.getMasterPlacementBonus(node, placementIndex);

    return bonus;
  }

  /**
   * Calculates adaptive move bonus/penalty for a candidate AI move.
   */
  public getAntiPlayerMoveBonus(move: Move, aiRole: Role, movesHistory?: Move[]): number {
    let bonus = 0;

    // 1. Anti-prediction
    if (movesHistory) {
      const pred = this.predictPlayerNextMove(movesHistory);
      if (pred && pred.probability > 0.4) {
        const [pFromStr, pToStr] = pred.predictedMoveKey.split('>');
        const pTo = parseInt(pToStr, 10);
        if (!isNaN(pTo)) {
          if (move.to === pTo) {
            bonus += 4000 * pred.probability;
          }
          const pFrom = parseInt(pFromStr, 10);
          if (aiRole === 'TIGER' && move.to === pFrom) {
            bonus += 5000 * pred.probability;
          }
        }
      }
    }

    // 2. Anti-Trap Counter: If AI previously got trapped at a node, strongly penalize moving there blindly
    if (aiRole === 'TIGER') {
      const localTrapCount = this.profile.playerTrappingNodes[move.to] || 0;
      if (localTrapCount > 0) {
        bonus -= Math.min(localTrapCount * 3000, 15000);
      }

      // Check global trap database
      if (this.globalBrain?.masterTrappingTactics?.[move.to]) {
        const globalTact = this.globalBrain.masterTrappingTactics[move.to];
        bonus -= Math.round(globalTact.effectiveness * 4000);
      }

      const blunderCount = this.profile.playerBlunderLossNodes[move.to] || 0;
      if (blunderCount > 0) {
        bonus += Math.min(blunderCount * 2500, 12000);
      }
    } else if (aiRole === 'GOAT') {
      const tigerTargetCount = this.profile.playerTigerFavoriteTargets[move.to] || 0;
      if (tigerTargetCount > 0) {
        bonus += Math.min(tigerTargetCount * 2000, 8000);
      }
    }

    return bonus;
  }
}

export const playerMemory = new PlayerMemoryEngine();
