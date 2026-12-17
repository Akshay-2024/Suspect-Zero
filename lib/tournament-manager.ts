import type {
  CompletedTournamentSummary,
  Player,
  RoleConfig,
  TournamentState,
} from '@/types/game';
import { generateId } from './randomizer';
import { assignRolesRandomly, validateRoleConfig } from './role-manager';
import {
  buildPlayerRoleStats,
  computeRoundResult,
  determineWinners,
} from './score-manager';

export const MIN_ROUNDS = 1 as const;
export const MAX_ROUNDS = 30 as const;
export const TOTAL_ROUNDS = 10 as const;

export function validateTotalRounds(totalRounds: number): boolean {
  return (
    Number.isInteger(totalRounds) &&
    totalRounds >= MIN_ROUNDS &&
    totalRounds <= MAX_ROUNDS
  );
}

export function normalizePlayerNames(players: readonly Player[]): Player[] {
  return players.map((p, index) => ({
    id: p.id || generateId(),
    name: p.name.trim(),
    order: index,
  }));
}

export function validatePlayers(players: readonly Player[]): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (players.length < 3) {
    errors.push('Add at least 3 players to enter the squad.');
  }

  const seen = new Set<string>();
  for (const player of players) {
    const trimmed = player.name.trim();
    if (!trimmed) {
      errors.push('Player names cannot be empty.');
      break;
    }
    const lower = trimmed.toLowerCase();
    if (seen.has(lower)) {
      errors.push(`Duplicate player name "${trimmed}" is not allowed.`);
      break;
    }
    seen.add(lower);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function createNewTournament(
  rawPlayers: readonly Player[],
  roleConfig: RoleConfig,
  totalRounds: number = TOTAL_ROUNDS
): TournamentState {
  const players = normalizePlayerNames(rawPlayers);
  const playerValidation = validatePlayers(players);
  if (!playerValidation.valid) {
    throw new Error(playerValidation.errors[0]);
  }

  const roleValidation = validateRoleConfig(roleConfig, players.length);
  if (!roleValidation.valid) {
    throw new Error(roleValidation.errors[0]);
  }

  if (!validateTotalRounds(totalRounds)) {
    throw new Error(
      `Number of rounds must be between ${MIN_ROUNDS} and ${MAX_ROUNDS}.`
    );
  }

  const cumulativeScores: Record<string, number> = {};
  for (const player of players) {
    cumulativeScores[player.id] = 0;
  }

  const initialAssignments = assignRolesRandomly(players, roleConfig);
  const now = new Date().toISOString();

  return {
    id: generateId(),
    createdAt: now,
    updatedAt: now,
    players,
    roleConfig: { ...roleConfig },
    totalRounds,
    currentRound: 1,
    phase: 'reveal',
    currentAssignments: initialAssignments,
    revealIndex: 0,
    allRevealedConfirmed: false,
    currentAccusedPlayerId: null,
    roundResults: [],
    cumulativeScores,
  };
}

export function advancePlayerReveal(
  tournament: TournamentState
): TournamentState {
  if (tournament.phase !== 'reveal') {
    throw new Error('Cannot advance role reveal outside the reveal phase.');
  }
  if (tournament.revealIndex >= tournament.players.length) {
    return tournament;
  }
  return {
    ...tournament,
    revealIndex: tournament.revealIndex + 1,
    updatedAt: new Date().toISOString(),
  };
}

export function startInvestigationPhase(
  tournament: TournamentState
): TournamentState {
  if (tournament.phase !== 'reveal') {
    throw new Error('Investigation can only begin after role reveal.');
  }
  if (tournament.revealIndex < tournament.players.length) {
    throw new Error('All players must view and hide their roles first.');
  }
  return {
    ...tournament,
    allRevealedConfirmed: true,
    phase: 'investigation',
    currentAccusedPlayerId: null,
    updatedAt: new Date().toISOString(),
  };
}

export function submitPoliceAccusation(
  tournament: TournamentState,
  accusedPlayerId: string
): TournamentState {
  if (tournament.phase !== 'investigation') {
    throw new Error('Accusations are only allowed during the investigation phase.');
  }
  if (tournament.currentAccusedPlayerId !== null) {
    throw new Error('An accusation has already been submitted for this round.');
  }

  const existingRoundResult = tournament.roundResults.find(
    (r) => r.roundNumber === tournament.currentRound
  );
  if (existingRoundResult) {
    throw new Error('Scores for this round have already been awarded.');
  }

  const targetExists = tournament.players.some((p) => p.id === accusedPlayerId);
  if (!targetExists) {
    throw new Error('Selected suspect is not part of this tournament.');
  }

  const policeId = Object.entries(tournament.currentAssignments).find(
    ([, role]) => role === 'Police'
  )?.[0];
  if (policeId && accusedPlayerId === policeId) {
    throw new Error('The Police cannot accuse themselves.');
  }

  const { roundResult, nextScores } = computeRoundResult({
    roundNumber: tournament.currentRound,
    players: tournament.players,
    assignments: tournament.currentAssignments,
    accusedPlayerId,
    previousScores: tournament.cumulativeScores,
  });

  return {
    ...tournament,
    currentAccusedPlayerId: accusedPlayerId,
    roundResults: [...tournament.roundResults, roundResult],
    cumulativeScores: nextScores,
    phase: 'results',
    updatedAt: new Date().toISOString(),
  };
}

export function advanceToNextRound(
  tournament: TournamentState
): TournamentState {
  if (tournament.phase !== 'results') {
    throw new Error('Can only advance after viewing round results.');
  }
  if (tournament.currentRound >= tournament.totalRounds) {
    throw new Error(`Cannot advance beyond Round ${tournament.totalRounds}.`);
  }

  const nextRound = tournament.currentRound + 1;
  // Fresh random shuffle every round; never carry over roles.
  const nextAssignments = assignRolesRandomly(
    tournament.players,
    tournament.roleConfig
  );

  return {
    ...tournament,
    currentRound: nextRound,
    phase: 'reveal',
    currentAssignments: nextAssignments,
    revealIndex: 0,
    allRevealedConfirmed: false,
    currentAccusedPlayerId: null,
    updatedAt: new Date().toISOString(),
  };
}

export function finalizeTournament(
  tournament: TournamentState
): {
  finalState: TournamentState;
  summary: CompletedTournamentSummary;
} {
  if (
    tournament.roundResults.length < tournament.totalRounds ||
    tournament.currentRound !== tournament.totalRounds
  ) {
    throw new Error(
      `All ${tournament.totalRounds} rounds must be completed before finalizing.`
    );
  }

  const completedAt = tournament.completedAt ?? new Date().toISOString();
  const finalState: TournamentState = {
    ...tournament,
    phase: 'final',
    completedAt,
    updatedAt: new Date().toISOString(),
  };

  const standings = buildPlayerRoleStats(
    finalState.players,
    finalState.cumulativeScores,
    finalState.roundResults
  );
  const { highestScore, winners, isTie } = determineWinners(standings);

  const summary: CompletedTournamentSummary = {
    id: finalState.id,
    createdAt: finalState.createdAt,
    completedAt,
    players: finalState.players,
    roleConfig: finalState.roleConfig,
    totalRounds: finalState.totalRounds,
    winnerIds: winners.map((w) => w.playerId),
    winnerNames: winners.map((w) => w.playerName),
    highestScore,
    isTie,
    roundResults: finalState.roundResults,
    cumulativeScores: finalState.cumulativeScores,
    standings,
  };

  return { finalState, summary };
}

export function createRematchTournament(
  previous: Pick<TournamentState, 'players' | 'roleConfig' | 'totalRounds'>
): TournamentState {
  return createNewTournament(
    previous.players,
    previous.roleConfig,
    previous.totalRounds
  );
}
