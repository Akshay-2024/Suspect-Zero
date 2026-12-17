export type RoleType =
  | 'King'
  | 'Queen'
  | 'Minister'
  | 'Soldier'
  | 'Police'
  | 'Thief';

export interface RoleDefinition {
  type: RoleType;
  label: string;
  points: number;
  required: boolean;
  allowMultiple: boolean;
  maxDefault: number;
  tagline: string;
  description: string;
}

export interface Player {
  id: string;
  name: string;
  order: number;
}

export interface RoleConfig {
  King: boolean;
  Queen: boolean;
  Minister: boolean;
  Soldier: boolean;
  soldierCount: number;
  Police: true;
  Thief: true;
}

export type GamePhase =
  | 'setup'
  | 'roles'
  | 'reveal'
  | 'investigation'
  | 'results'
  | 'final';

export type RoleAssignmentMap = Record<string, RoleType>;

export interface PlayerRoundEntry {
  playerId: string;
  playerName: string;
  role: RoleType;
  basePoints: number;
  pointsEarned: number;
  cumulativeAfterRound: number;
}

export interface RoundResult {
  roundNumber: number;
  assignments: RoleAssignmentMap;
  policePlayerId: string;
  actualThiefId: string;
  accusedPlayerId: string;
  isPoliceCorrect: boolean;
  entries: PlayerRoundEntry[];
  completedAt: string;
}

export interface TournamentState {
  id: string;
  createdAt: string;
  updatedAt: string;
  players: Player[];
  roleConfig: RoleConfig;
  totalRounds: number;
  currentRound: number; // 1..totalRounds
  phase: GamePhase;
  currentAssignments: RoleAssignmentMap;
  revealIndex: number; // 0..players.length (players.length means all revealed)
  allRevealedConfirmed: boolean;
  currentAccusedPlayerId: string | null;
  roundResults: RoundResult[];
  cumulativeScores: Record<string, number>;
  completedAt?: string;
}

export interface PlayerRoleStats {
  playerId: string;
  playerName: string;
  totalPoints: number;
  rank: number;
  roleCounts: Record<RoleType, number>;
  policeTurns: number;
  policeCorrectTurns: number;
  thiefTurns: number;
  thiefEscapedTurns: number;
}

export interface CompletedTournamentSummary {
  id: string;
  createdAt: string;
  completedAt: string;
  players: Player[];
  roleConfig: RoleConfig;
  totalRounds: number;
  winnerIds: string[];
  winnerNames: string[];
  highestScore: number;
  isTie: boolean;
  roundResults: RoundResult[];
  cumulativeScores: Record<string, number>;
  standings: PlayerRoleStats[];
}

export interface AppSettings {
  soundEnabled: boolean;
  animationsEnabled: boolean;
}

export interface LeaderboardEntry {
  playerId: string;
  playerName: string;
  rank: number;
  totalPoints: number;
  latestRoundPoints: number | null;
  previousRoundPoints: number | null;
  latestRole: RoleType | null;
}
