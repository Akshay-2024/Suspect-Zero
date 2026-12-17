import type {
  LeaderboardEntry,
  Player,
  PlayerRoleStats,
  PlayerRoundEntry,
  RoleAssignmentMap,
  RoleType,
  RoundResult,
} from '@/types/game';
import { ROLES } from './role-manager';

export function calculateRoundScoreForRole(
  role: RoleType,
  isPoliceCorrect: boolean
): number {
  if (role === 'Police') {
    return isPoliceCorrect ? 100 : 0;
  }
  if (role === 'Thief') {
    return isPoliceCorrect ? 0 : 100;
  }
  // King, Queen, Minister, Soldier ALWAYS keep their original role points
  // regardless of whether they were wrongly accused.
  return ROLES[role].points;
}

export function computeRoundResult(params: {
  roundNumber: number;
  players: readonly Player[];
  assignments: RoleAssignmentMap;
  accusedPlayerId: string;
  previousScores: Record<string, number>;
}): {
  roundResult: RoundResult;
  nextScores: Record<string, number>;
} {
  const { roundNumber, players, assignments, accusedPlayerId, previousScores } =
    params;

  let policePlayerId = '';
  let actualThiefId = '';

  for (const player of players) {
    const role = assignments[player.id];
    if (role === 'Police') policePlayerId = player.id;
    if (role === 'Thief') actualThiefId = player.id;
  }

  if (!policePlayerId || !actualThiefId) {
    throw new Error('Round must contain exactly one Police and one Thief.');
  }

  const isPoliceCorrect = accusedPlayerId === actualThiefId;
  const nextScores: Record<string, number> = { ...previousScores };
  const entries: PlayerRoundEntry[] = [];

  for (const player of players) {
    const role = assignments[player.id];
    const basePoints = ROLES[role].points;
    const pointsEarned = calculateRoundScoreForRole(role, isPoliceCorrect);
    const prev = previousScores[player.id] ?? 0;
    const cumulativeAfterRound = prev + pointsEarned;

    nextScores[player.id] = cumulativeAfterRound;
    entries.push({
      playerId: player.id,
      playerName: player.name,
      role,
      basePoints,
      pointsEarned,
      cumulativeAfterRound,
    });
  }

  return {
    roundResult: {
      roundNumber,
      assignments: { ...assignments },
      policePlayerId,
      actualThiefId,
      accusedPlayerId,
      isPoliceCorrect,
      entries,
      completedAt: new Date().toISOString(),
    },
    nextScores,
  };
}

export function buildLeaderboard(
  players: readonly Player[],
  cumulativeScores: Record<string, number>,
  roundResults: readonly RoundResult[]
): LeaderboardEntry[] {
  const latestRound =
    roundResults.length > 0 ? roundResults[roundResults.length - 1] : null;
  const previousRound =
    roundResults.length > 1 ? roundResults[roundResults.length - 2] : null;

  const latestMap = new Map(
    latestRound?.entries.map((entry) => [entry.playerId, entry]) ?? []
  );
  const previousMap = new Map(
    previousRound?.entries.map((entry) => [entry.playerId, entry]) ?? []
  );

  const sorted = [...players].sort((a, b) => {
    const scoreA = cumulativeScores[a.id] ?? 0;
    const scoreB = cumulativeScores[b.id] ?? 0;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.order - b.order;
  });

  let currentRank = 1;
  return sorted.map((player, index) => {
    const totalPoints = cumulativeScores[player.id] ?? 0;
    if (index > 0) {
      const prevScore = cumulativeScores[sorted[index - 1].id] ?? 0;
      if (totalPoints < prevScore) {
        currentRank = index + 1;
      }
    }

    const latestEntry = latestMap.get(player.id);
    const prevEntry = previousMap.get(player.id);

    return {
      playerId: player.id,
      playerName: player.name,
      rank: currentRank,
      totalPoints,
      latestRoundPoints: latestEntry ? latestEntry.pointsEarned : null,
      previousRoundPoints: prevEntry ? prevEntry.pointsEarned : null,
      latestRole: latestEntry ? latestEntry.role : null,
    };
  });
}

export function buildPlayerRoleStats(
  players: readonly Player[],
  cumulativeScores: Record<string, number>,
  roundResults: readonly RoundResult[]
): PlayerRoleStats[] {
  const leaderboard = buildLeaderboard(players, cumulativeScores, roundResults);

  return leaderboard.map((lb) => {
    const roleCounts: Record<RoleType, number> = {
      King: 0,
      Queen: 0,
      Minister: 0,
      Soldier: 0,
      Police: 0,
      Thief: 0,
    };
    let policeTurns = 0;
    let policeCorrectTurns = 0;
    let thiefTurns = 0;
    let thiefEscapedTurns = 0;

    for (const round of roundResults) {
      const role = round.assignments[lb.playerId];
      if (!role) continue;
      roleCounts[role] += 1;
      if (role === 'Police') {
        policeTurns += 1;
        if (round.isPoliceCorrect) policeCorrectTurns += 1;
      }
      if (role === 'Thief') {
        thiefTurns += 1;
        if (!round.isPoliceCorrect) thiefEscapedTurns += 1;
      }
    }

    return {
      playerId: lb.playerId,
      playerName: lb.playerName,
      totalPoints: lb.totalPoints,
      rank: lb.rank,
      roleCounts,
      policeTurns,
      policeCorrectTurns,
      thiefTurns,
      thiefEscapedTurns,
    };
  });
}

export function determineWinners(standings: readonly PlayerRoleStats[]): {
  highestScore: number;
  winners: PlayerRoleStats[];
  isTie: boolean;
} {
  if (standings.length === 0) {
    return { highestScore: 0, winners: [], isTie: false };
  }
  const highestScore = standings[0].totalPoints;
  const winners = standings.filter((s) => s.totalPoints === highestScore);
  return {
    highestScore,
    winners,
    isTie: winners.length > 1,
  };
}
