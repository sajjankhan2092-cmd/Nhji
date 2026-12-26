import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_GRID_SEGMENT_COUNT,
  BOARD_VANGUARD_GOAT_COUNT,
  LOADING_DURATION_MS,
  LOADING_STAGES,
  computeLoadingProgress,
  getBoardFormationState,
  getLoadingStage,
  getTipIndexForElapsed,
  shouldSkipLoadingScreen,
} from './loadingSequence';

test('computeLoadingProgress starts at 0, rises monotonically, and finishes at 100', () => {
  assert.equal(computeLoadingProgress(0), 0);
  assert.equal(computeLoadingProgress(-50), 0);
  assert.equal(computeLoadingProgress(LOADING_DURATION_MS), 100);
  assert.equal(computeLoadingProgress(LOADING_DURATION_MS + 1000), 100);

  let prev = 0;
  for (let ms = 0; ms <= LOADING_DURATION_MS; ms += 100) {
    const val = computeLoadingProgress(ms);
    assert.ok(val >= prev, `Progress decreased from ${prev} to ${val} at ${ms}ms`);
    assert.ok(val >= 0 && val <= 100, `Progress out of bounds: ${val}`);
    prev = val;
  }
});

test('getLoadingStage selects accurate milestone labels across 0..100', () => {
  assert.equal(getLoadingStage(0).id, 'courtyard');
  assert.equal(getLoadingStage(24).id, 'courtyard');
  assert.equal(getLoadingStage(25).id, 'board');
  assert.equal(getLoadingStage(55).id, 'pieces');
  assert.equal(getLoadingStage(85).id, 'finalize');
  assert.equal(getLoadingStage(100).id, 'ready');
  assert.equal(getLoadingStage(150).id, LOADING_STAGES[LOADING_STAGES.length - 1].id);
});

test('getBoardFormationState synchronizes lines, goats, and tigers to progress', () => {
  const start = getBoardFormationState(0);
  assert.equal(start.visibleSegments, 1);
  assert.equal(start.visibleGoats, 0);
  assert.equal(start.tigerReady, false);
  assert.equal(start.tigerAdvanced, false);
  assert.equal(start.boardComplete, false);

  const mid = getBoardFormationState(55);
  assert.ok(mid.visibleSegments > 6 && mid.visibleSegments <= BOARD_GRID_SEGMENT_COUNT);
  assert.equal(mid.tigerReady, true);
  assert.ok(mid.visibleGoats >= 1 && mid.visibleGoats <= BOARD_VANGUARD_GOAT_COUNT);

  const done = getBoardFormationState(100);
  assert.equal(done.visibleSegments, BOARD_GRID_SEGMENT_COUNT);
  assert.equal(done.visibleGoats, BOARD_VANGUARD_GOAT_COUNT);
  assert.equal(done.tigerReady, true);
  assert.equal(done.tigerAdvanced, true);
  assert.equal(done.boardComplete, true);
});

test('shouldSkipLoadingScreen respects autostart and skipSplash query flags', () => {
  assert.equal(shouldSkipLoadingScreen(''), false);
  assert.equal(shouldSkipLoadingScreen('?mode=online'), false);
  assert.equal(shouldSkipLoadingScreen('?autostart=0'), false);
  assert.equal(shouldSkipLoadingScreen('?autostart=1'), true);
  assert.equal(shouldSkipLoadingScreen('autostart=1'), true);
  assert.equal(shouldSkipLoadingScreen('?foo=bar&skipSplash=1'), true);
});

test('getTipIndexForElapsed cycles smoothly around tip bounds', () => {
  assert.equal(getTipIndexForElapsed(0, 5, 2, 2000), 2);
  assert.equal(getTipIndexForElapsed(2000, 5, 2, 2000), 3);
  assert.equal(getTipIndexForElapsed(6000, 5, 2, 2000), 0);
  assert.equal(getTipIndexForElapsed(10000, 0, 2, 2000), 0);
});
