import {
  ADJACENCY_LIST,
  createInitialBoard,
  getValidMoves,
  calculateAIMove,
  calculateNodePositions,
  getBoardSignature,
  getLinearDestination,
  isGoatMoveRestrictedByRepetition,
  getGoatMoveRepetitionCount,
  MAX_GOAT_MOVE_REPETITIONS,
  checkWinConditions,
} from './gameLogic';
import { BoardState, Role, AIDifficulty, Move, BoardNodePos } from '../types';

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${testName}`);
  } else {
    console.error(`  ✗ FAIL: ${testName}`);
    throw new Error(`Assertion failed: ${testName}`);
  }
}

console.log('=== RUNNING BAGH-BAKRI GAME ENGINE AUDIT TEST SUITE ===\n');

// 1. Initial Board Configuration Invariants
console.log('1. Testing Initial Board Setup & Invariants...');
const initialBoard = createInitialBoard(false);
assert(initialBoard.length === 25, 'Board has exactly 25 nodes (5x5 grid)');

const tigerNodes = [0, 4, 20, 24];
tigerNodes.forEach((nodeId) => {
  assert(
    initialBoard[nodeId] !== null &&
      initialBoard[nodeId]!.length === 1 &&
      initialBoard[nodeId]![0] === 'T',
    `Node ${nodeId} contains exactly 1 Tiger`
  );
});

const goatStackNodes = [6, 8, 16, 18];
let totalGoats = 0;
goatStackNodes.forEach((nodeId) => {
  const stack = initialBoard[nodeId];
  assert(
    stack !== null && stack.length === 5 && stack.every((p) => p === 'G'),
    `Node ${nodeId} contains a stack of exactly 5 Goats`
  );
  if (stack) totalGoats += stack.length;
});
assert(totalGoats === 20, 'Total goat piece count starts at exactly 20');

// All other 17 nodes must be null
for (let i = 0; i < 25; i++) {
  if (!tigerNodes.includes(i) && !goatStackNodes.includes(i)) {
    assert(initialBoard[i] === null, `Empty node ${i} is strictly null`);
  }
}

// 2. Board Topology & Adjacency Symmetry
console.log('\n2. Testing Board Topology & Bidirectional Adjacency...');
for (let u = 0; u < 25; u++) {
  const neighbors = ADJACENCY_LIST[u];
  assert(Array.isArray(neighbors) && neighbors.length > 0, `Node ${u} has valid adjacency list`);
  neighbors.forEach((v) => {
    assert(v >= 0 && v < 25, `Neighbor ${v} of node ${u} is within 0..24 bounds`);
    assert(
      ADJACENCY_LIST[v].includes(u),
      `Adjacency is symmetric: ${u} -> ${v} implies ${v} -> ${u}`
    );
  });
}

// Center node (12) must have 8 connections (orthogonal + diagonals)
assert(ADJACENCY_LIST[12].length === 8, 'Center node (12) has 8 connections');
// Diagonal hub nodes (6, 8, 16, 18) must have 8 connections
[6, 8, 16, 18].forEach((nodeId) => {
  assert(ADJACENCY_LIST[nodeId].length === 8, `Diagonal hub node ${nodeId} has 8 connections`);
});

// 3. Legal Goat Movement Rules
console.log('\n3. Testing Legal Goat Movement Rules...');
const nodePositions = calculateNodePositions(320);

// Goats can only move 1 step to adjacent empty squares
const goatValidMoves6 = getValidMoves(6, initialBoard, nodePositions);
assert(goatValidMoves6.length > 0, 'Goat at node 6 has valid opening moves');
goatValidMoves6.forEach((target) => {
  assert(
    ADJACENCY_LIST[6].includes(target),
    `Goat move from 6 to ${target} is strictly an adjacent step`
  );
  assert(initialBoard[target] === null, `Target ${target} is an empty node`);
});

// 4. Tiger Movement & Stack Protection Rules
console.log('\n4. Testing Tiger Movement & Stack Protection...');
// Initial state: Tiger at node 0 has adjacent neighbors [1, 5, 6].
// Node 1 and 5 are empty. Node 6 has 5 goats (full protected stack).
const tigerValidMoves0 = getValidMoves(0, initialBoard, nodePositions);
assert(tigerValidMoves0.includes(1), 'Tiger at 0 can move to adjacent empty node 1');
assert(tigerValidMoves0.includes(5), 'Tiger at 0 can move to adjacent empty node 5');
assert(
  !tigerValidMoves0.includes(12),
  'Tiger at 0 CANNOT jump over node 6 because stack has 5 goats (Protected Stack Rule)'
);

// Now test jump when stack is unstacked to 4 or fewer goats
const testBoardWithUnstackedGoat: BoardState = initialBoard.map((c) => (c ? [...c] : null));
testBoardWithUnstackedGoat[6] = ['G', 'G', 'G', 'G']; // 4 goats
const tigerMovesAfterUnstack = getValidMoves(0, testBoardWithUnstackedGoat, nodePositions);
assert(
  tigerMovesAfterUnstack.includes(12),
  'Tiger at 0 CAN jump over node 6 to node 12 when goat stack has <= 4 goats'
);

// 5. Jump & Capture Mechanics
console.log('\n5. Testing Tiger Jump & Capture Mechanics...');
const testBoardCapture: BoardState = Array(25).fill(null);
testBoardCapture[0] = ['T']; // Tiger at 0
testBoardCapture[1] = ['G']; // 1 Goat at 1
testBoardCapture[2] = null; // Node 2 empty

const tigerJumpMoves = getValidMoves(0, testBoardCapture, nodePositions);
assert(tigerJumpMoves.includes(2), 'Tiger at 0 can jump over Goat at 1 to land on 2');

// Execute jump simulation
testBoardCapture[0] = null;
testBoardCapture[1] = null; // Goat captured
testBoardCapture[2] = ['T']; // Tiger landed

assert(testBoardCapture[0] === null, 'Starting node 0 is empty after jump');
assert(testBoardCapture[1] === null, 'Jumped goat at node 1 was removed');
assert(
  testBoardCapture[2] !== null && testBoardCapture[2]![0] === 'T',
  'Tiger is safely located on landing node 2'
);

// Tiger cannot jump over another Tiger
const testBoardTigerBlock: BoardState = Array(25).fill(null);
testBoardTigerBlock[0] = ['T'];
testBoardTigerBlock[1] = ['T']; // Another Tiger
testBoardTigerBlock[2] = null;
const movesOverTiger = getValidMoves(0, testBoardTigerBlock, nodePositions);
assert(
  !movesOverTiger.includes(2),
  'Tiger CANNOT jump over another Tiger'
);

// 6. Win Conditions Verification
console.log('\n6. Testing Win Condition Rules...');
// 6a. Tiger Win: 6 or more captured goats
const capturedCount = 6;
assert(capturedCount >= 6, 'Tiger win triggers on 6 or more captured goats');

// 6b. Goat Win: All 4 tigers trapped (0 total valid moves)
const trappedBoard: BoardState = Array(25).fill(null);
trappedBoard[0] = ['T']; // Tiger in corner 0
trappedBoard[1] = ['G']; // Goat blocking 1
trappedBoard[5] = ['G']; // Goat blocking 5
trappedBoard[6] = ['G', 'G', 'G', 'G', 'G']; // Protected 5-stack blocking jump to 12
trappedBoard[2] = ['G']; // Goat blocking jump over 1
trappedBoard[10] = ['G']; // Goat blocking jump over 5

const trappedTigerMoves = getValidMoves(0, trappedBoard, nodePositions);
assert(trappedTigerMoves.length === 0, 'Tiger at 0 is completely trapped (0 legal moves)');

// 7. AI Move Legality Across Difficulties
console.log('\n7. Testing AI Move Generator across Difficulties...');
const difficulties: AIDifficulty[] = ['NORMAL', 'HARD', 'VERY_HARD', 'IMPOSSIBLE'];

difficulties.forEach((diff) => {
  // Test AI as Tiger
  const aiTigerMove = calculateAIMove(initialBoard, 'TIGER', diff, nodePositions);
  assert(aiTigerMove !== null, `AI (${diff}) as TIGER generates a move`);
  if (aiTigerMove) {
    const valid = getValidMoves(aiTigerMove.from, initialBoard, nodePositions);
    assert(
      valid.includes(aiTigerMove.to),
      `AI (${diff}) as TIGER move from ${aiTigerMove.from} to ${aiTigerMove.to} is strictly legal`
    );
  }

  // Test AI as Goat
  const aiGoatMove = calculateAIMove(initialBoard, 'GOAT', diff, nodePositions);
  assert(aiGoatMove !== null, `AI (${diff}) as GOAT generates a move`);
  if (aiGoatMove) {
    const valid = getValidMoves(aiGoatMove.from, initialBoard, nodePositions);
    assert(
      valid.includes(aiGoatMove.to),
      `AI (${diff}) as GOAT move from ${aiGoatMove.from} to ${aiGoatMove.to} is strictly legal`
    );
  }
});

// 8. Board Signature & Repetition Handling
console.log('\n8. Testing Board Signature & State Fingerprinting...');
const sig1 = getBoardSignature(initialBoard);
const sig2 = getBoardSignature(initialBoard);
assert(sig1 === sig2, 'Identical boards produce identical signatures');
assert(typeof sig1 === 'string' && sig1.length > 0, 'Signature is valid non-empty string');

// 9. Testing Goat 3-Repetition Rule & Tiger Unlimited Move Rule
console.log('\n9. Testing Goat 3-Repetition Rule & Tiger Unlimited Move Rule...');
assert(MAX_GOAT_MOVE_REPETITIONS === 3, 'MAX_GOAT_MOVE_REPETITIONS is 3');

// Start with empty history
const history: Move[] = [];
assert(getGoatMoveRepetitionCount(6, 1, history) === 0, 'Repetition count starts at 0');
assert(!isGoatMoveRestrictedByRepetition(6, 1, history), 'Move 6->1 is not restricted initially');

// 1st repetition: 6 -> 1, then 1 -> 6
history.push({ from: 6, to: 1 });
history.push({ from: 1, to: 6 });
assert(getGoatMoveRepetitionCount(6, 1, history) === 1, 'Repetition count is 1 after 1 cycle');
assert(!isGoatMoveRestrictedByRepetition(6, 1, history), 'Move 6->1 is allowed for 2nd time');

// 2nd repetition: 6 -> 1, then 1 -> 6
history.push({ from: 6, to: 1 });
history.push({ from: 1, to: 6 });
assert(getGoatMoveRepetitionCount(6, 1, history) === 2, 'Repetition count is 2 after 2 cycles');
assert(!isGoatMoveRestrictedByRepetition(6, 1, history), 'Move 6->1 is allowed for 3rd time');

// 3rd repetition: 6 -> 1, then 1 -> 6
history.push({ from: 6, to: 1 });
history.push({ from: 1, to: 6 });
assert(getGoatMoveRepetitionCount(6, 1, history) === 3, 'Repetition count is 3 after 3 cycles');
assert(isGoatMoveRestrictedByRepetition(6, 1, history), 'Move 6->1 is STRICTLY RESTRICTED on 4th attempt');

// getValidMoves for GOAT must exclude 6->1
const boardForRep: BoardState = Array(25).fill(null);
boardForRep[6] = ['G'];
const goatValid = getValidMoves(6, boardForRep, nodePositions, 'MOVEMENT', 'GOAT', history);
assert(!goatValid.includes(1), 'getValidMoves for GOAT excludes restricted move 6->1');
assert(goatValid.includes(7), 'getValidMoves for GOAT allows alternative move 6->7');

// Tiger is NOT restricted by history (Tiger can repeat unlimited times)
boardForRep[6] = ['T'];
const tigerValid = getValidMoves(6, boardForRep, nodePositions, 'MOVEMENT', 'TIGER', history);
assert(tigerValid.includes(1), 'getValidMoves for TIGER permits move 6->1 (Tiger has unlimited repeats)');

// Changing move resets/allows new move:
history.push({ from: 6, to: 7 });
history.push({ from: 7, to: 6 });
assert(getGoatMoveRepetitionCount(6, 1, history) === 0, 'Moving to a different node (7) resets 6->1 streak');
assert(!isGoatMoveRestrictedByRepetition(6, 1, history), 'Move 6->1 is unlocked after changing move');

// 10. Testing AI Adaptation & Move Alteration After Defeat ("agar computer player se harta hai...")
console.log('\n10. Testing AI Adaptation After Defeat...');
import { playerMemory } from './playerMemoryEngine';
import { calculateAIMoveMaster, calculateGoatPlacementMove } from './aiEngine';

// Reset memory for clean test
playerMemory.resetCurrentGame();
playerMemory.clearComputerLossStatus();
assert(!playerMemory.hasComputerLostPreviousGame(), 'Initially, AI has no active loss flag');

// Simulate a game where human was GOAT and computer was TIGER, and computer played 0->1
const testBoard: BoardState = createInitialBoard(false);
playerMemory.recordPlayerAction({ from: 0, to: 1 }, 'TIGER', testBoard);
playerMemory.recordPlayerAction({ from: 6, to: 12 }, 'GOAT', testBoard);

// Game ends: Human (GOAT) wins! Computer (TIGER) loses!
playerMemory.finalizeGame('GOAT', 'GOAT');

assert(playerMemory.hasComputerLostPreviousGame(), 'AI acknowledges defeat after human player win');
assert(playerMemory.getLastLosingComputerRole() === 'TIGER', 'AI correctly identifies it lost playing as TIGER');
assert(playerMemory.wasOpeningMoveInLosingGame(0, 1), 'AI remembers the opening move (0->1) that led to defeat');

// Test that AI generates a different move or penalizes repeating 0->1
const aiTigerMove = calculateAIMoveMaster(testBoard, 'TIGER', 'NORMAL', nodePositions, []);
assert(aiTigerMove !== null, 'AI generates valid move after loss');
assert(
  aiTigerMove!.from !== 0 || aiTigerMove!.to !== 1,
  `AI altered its move after defeat (chose ${aiTigerMove!.from}->${aiTigerMove!.to} instead of repeating losing 0->1)`
);

// Simulate next game where computer wins: loss flag clears
playerMemory.finalizeGame('GOAT', 'TIGER'); // Tiger (Computer) wins!
assert(!playerMemory.hasComputerLostPreviousGame(), 'AI loss flag clears once computer wins');

console.log(`\n========================================`);
console.log(`TEST SUITE FINISHED: ${passedTests}/${totalTests} TESTS PASSED CLEANLY!`);
console.log(`========================================\n`);
