import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assignRolesRandomly,
  canAllowMultipleSoldiers,
  createDefaultRoleConfig,
  validateRoleConfig,
} from '../lib/role-manager';
import {
  buildLeaderboard,
  buildPlayerRoleStats,
  calculateRoundScoreForRole,
  determineWinners,
} from '../lib/score-manager';
import {
  advancePlayerReveal,
  advanceToNextRound,
  createNewTournament,
  createRematchTournament,
  finalizeTournament,
  startInvestigationPhase,
  submitPoliceAccusation,
  TOTAL_ROUNDS,
  validatePlayers,
} from '../lib/tournament-manager';
import type { Player, RoleConfig } from '../types/game';

function makePlayers(count: number): Player[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p_${i + 1}`,
    name: `Player ${i + 1}`,
    order: i,
  }));
}

test('player validation enforces minimum 3 unique non-empty names', () => {
  assert.equal(validatePlayers(makePlayers(2)).valid, false);
  assert.equal(validatePlayers(makePlayers(3)).valid, true);
  assert.equal(
    validatePlayers([
      { id: '1', name: 'Alex', order: 0 },
      { id: '2', name: ' ', order: 1 },
      { id: '3', name: 'Sam', order: 2 },
    ]).valid,
    false
  );
  assert.equal(
    validatePlayers([
      { id: '1', name: 'Alex', order: 0 },
      { id: '2', name: 'alex', order: 1 },
      { id: '3', name: 'Sam', order: 2 },
    ]).valid,
    false
  );
});

test('role configuration validates 3 to 10 players and soldier multiplicity rules', () => {
  for (const count of [3, 4, 5, 6]) {
    const cfg = createDefaultRoleConfig(count);
    assert.equal(validateRoleConfig(cfg, count).valid, true);
    assert.equal(canAllowMultipleSoldiers(count), false);
    const badDuplicateSoldier: RoleConfig = { ...cfg, Soldier: true, soldierCount: 2 };
    assert.equal(validateRoleConfig(badDuplicateSoldier, count).valid, false);
  }

  for (const count of [7, 8, 10]) {
    assert.equal(canAllowMultipleSoldiers(count), true);
    const base = createDefaultRoleConfig(count);
    assert.equal(base.soldierCount, 1);
    assert.equal(validateRoleConfig(base, count).valid, false);

    const balanced: RoleConfig = {
      ...base,
      Soldier: true,
      soldierCount: count - 5,
    };
    assert.equal(validateRoleConfig(balanced, count).valid, true);
    const assignments = assignRolesRandomly(makePlayers(count), balanced);
    assert.equal(Object.keys(assignments).length, count);
    const values = Object.values(assignments);
    assert.equal(values.filter((r) => r === 'Police').length, 1);
    assert.equal(values.filter((r) => r === 'Thief').length, 1);
    assert.equal(values.filter((r) => r === 'Soldier').length, count - 5);
  }
});

test('scoring rules handle correct and wrong police accusations accurately', () => {
  assert.equal(calculateRoundScoreForRole('King', true), 2000);
  assert.equal(calculateRoundScoreForRole('Queen', true), 1000);
  assert.equal(calculateRoundScoreForRole('Minister', true), 750);
  assert.equal(calculateRoundScoreForRole('Soldier', true), 500);
  assert.equal(calculateRoundScoreForRole('Police', true), 100);
  assert.equal(calculateRoundScoreForRole('Thief', true), 0);

  // Wrong accusation: Police=0, Thief=100, everyone else (including wrongly accused) keeps original points
  assert.equal(calculateRoundScoreForRole('King', false), 2000);
  assert.equal(calculateRoundScoreForRole('Queen', false), 1000);
  assert.equal(calculateRoundScoreForRole('Minister', false), 750);
  assert.equal(calculateRoundScoreForRole('Soldier', false), 500);
  assert.equal(calculateRoundScoreForRole('Police', false), 0);
  assert.equal(calculateRoundScoreForRole('Thief', false), 100);
});

test('full 10-round tournament with mixed accusations, guards, stats, and rematch', () => {
  const players = makePlayers(6);
  const config = createDefaultRoleConfig(6);
  let state = createNewTournament(players, config);

  assert.equal(state.currentRound, 1);
  assert.equal(state.phase, 'reveal');

  for (let round = 1; round <= TOTAL_ROUNDS; round += 1) {
    assert.equal(state.currentRound, round);
    assert.equal(state.phase, 'reveal');

    // Cannot investigate before all players reveal
    assert.throws(() => startInvestigationPhase(state));

    for (let i = 0; i < players.length; i += 1) {
      state = advancePlayerReveal(state);
    }
    assert.equal(state.revealIndex, players.length);

    state = startInvestigationPhase(state);
    assert.equal(state.phase, 'investigation');

    const policeId = Object.entries(state.currentAssignments).find(
      ([, role]) => role === 'Police'
    )?.[0];
    const thiefId = Object.entries(state.currentAssignments).find(
      ([, role]) => role === 'Thief'
    )?.[0];
    const innocentId = Object.entries(state.currentAssignments).find(
      ([, role]) => role !== 'Police' && role !== 'Thief'
    )?.[0];

    assert.ok(policeId && thiefId && innocentId);

    // Police cannot self-accuse
    assert.throws(() => submitPoliceAccusation(state, policeId));

    // Alternate correct (odd rounds) and wrong (even rounds) accusations
    const suspectId = round % 2 === 1 ? thiefId : innocentId;
    state = submitPoliceAccusation(state, suspectId);
    assert.equal(state.phase, 'results');

    // Prevent duplicate accusation / duplicate scoring
    assert.throws(() => submitPoliceAccusation(state, thiefId));

    const latest = state.roundResults[state.roundResults.length - 1];
    assert.equal(latest.isPoliceCorrect, round % 2 === 1);

    const innocentEntry = latest.entries.find((e) => e.playerId === innocentId);
    assert.ok(innocentEntry);
    assert.equal(innocentEntry.pointsEarned, innocentEntry.basePoints);

    if (round < TOTAL_ROUNDS) {
      state = advanceToNextRound(state);
      assert.equal(state.revealIndex, 0);
      assert.equal(state.currentAccusedPlayerId, null);
    }
  }

  // Prevent advancing beyond Round 10
  assert.throws(() => advanceToNextRound(state));

  const { finalState, summary } = finalizeTournament(state);
  assert.equal(finalState.phase, 'final');
  assert.equal(summary.roundResults.length, 10);

  const stats = buildPlayerRoleStats(
    finalState.players,
    finalState.cumulativeScores,
    finalState.roundResults
  );
  const { winners } = determineWinners(stats);
  assert.ok(winners.length >= 1);

  const leaderboard = buildLeaderboard(
    finalState.players,
    finalState.cumulativeScores,
    finalState.roundResults
  );
  assert.equal(leaderboard[0].totalPoints, summary.highestScore);

  // Rematch preserves players and config, resets scores and round to 1
  const rematch = createRematchTournament(finalState);
  assert.notEqual(rematch.id, finalState.id);
  assert.equal(rematch.currentRound, 1);
  assert.equal(rematch.roundResults.length, 0);
  for (const p of players) {
    assert.equal(rematch.cumulativeScores[p.id], 0);
  }
});

test('tie detection identifies all tied highest-scoring winners and shares rank', () => {
  const players = makePlayers(3);
  const scores = { p_1: 3000, p_2: 3000, p_3: 1500 };
  const stats = buildPlayerRoleStats(players, scores, []);
  const { highestScore, winners, isTie } = determineWinners(stats);
  assert.equal(highestScore, 3000);
  assert.equal(isTie, true);
  assert.deepEqual(
    winners.map((w) => w.playerId),
    ['p_1', 'p_2']
  );
  assert.equal(stats[0].rank, 1);
  assert.equal(stats[1].rank, 1);
  assert.equal(stats[2].rank, 3);
});

test('custom round counts (e.g. 3 rounds) work end-to-end and rematch preserves round count', () => {
  const players = makePlayers(4);
  const config = createDefaultRoleConfig(4);

  assert.throws(() => createNewTournament(players, config, 0));
  assert.throws(() => createNewTournament(players, config, 31));

  let state = createNewTournament(players, config, 3);
  assert.equal(state.totalRounds, 3);

  for (let round = 1; round <= 3; round += 1) {
    for (let i = 0; i < players.length; i += 1) {
      state = advancePlayerReveal(state);
    }
    state = startInvestigationPhase(state);
    const thiefId = Object.entries(state.currentAssignments).find(
      ([, role]) => role === 'Thief'
    )?.[0];
    assert.ok(thiefId);
    state = submitPoliceAccusation(state, thiefId);
    if (round < 3) {
      state = advanceToNextRound(state);
    }
  }

  assert.throws(() => advanceToNextRound(state));
  const { finalState, summary } = finalizeTournament(state);
  assert.equal(finalState.totalRounds, 3);
  assert.equal(summary.totalRounds, 3);
  assert.equal(summary.roundResults.length, 3);

  const rematch = createRematchTournament(finalState);
  assert.equal(rematch.totalRounds, 3);
});
