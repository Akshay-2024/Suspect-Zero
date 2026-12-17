import type {
  AppSettings,
  CompletedTournamentSummary,
  GamePhase,
  Player,
  RoleConfig,
  TournamentState,
} from '@/types/game';
import {
  clearActiveTournament,
  clearDraftSetup,
  loadActiveTournament,
  loadSettings,
  loadTournamentHistory,
  saveActiveTournament,
  saveCompletedTournamentToHistory,
  saveDraftSetup,
  saveSettings,
} from './storage';
import {
  advancePlayerReveal,
  advanceToNextRound,
  createNewTournament,
  createRematchTournament,
  finalizeTournament,
  startInvestigationPhase,
  submitPoliceAccusation,
  TOTAL_ROUNDS,
} from './tournament-manager';

export function getRouteForPhase(phase: GamePhase): string {
  switch (phase) {
    case 'setup':
      return '/game/setup';
    case 'roles':
      return '/game/roles';
    case 'reveal':
      return '/game/reveal';
    case 'investigation':
      return '/game/investigation';
    case 'results':
      return '/game/results';
    case 'final':
      return '/game/final';
  }
}

export function startAndSaveTournament(
  players: readonly Player[],
  roleConfig: RoleConfig,
  totalRounds: number = TOTAL_ROUNDS
): TournamentState {
  const tournament = createNewTournament(players, roleConfig, totalRounds);
  saveActiveTournament(tournament);
  clearDraftSetup();
  return tournament;
}

export function confirmRevealAndAdvance(
  tournament: TournamentState
): TournamentState {
  const next = advancePlayerReveal(tournament);
  saveActiveTournament(next);
  return next;
}

export function lockIdentitiesAndInvestigate(
  tournament: TournamentState
): TournamentState {
  const next = startInvestigationPhase(tournament);
  saveActiveTournament(next);
  return next;
}

export function accuseAndScoreRound(
  tournament: TournamentState,
  accusedPlayerId: string
): TournamentState {
  const next = submitPoliceAccusation(tournament, accusedPlayerId);
  saveActiveTournament(next);
  return next;
}

export function proceedToNextRound(
  tournament: TournamentState
): TournamentState {
  const next = advanceToNextRound(tournament);
  saveActiveTournament(next);
  return next;
}

export function completeTournamentAndArchive(
  tournament: TournamentState
): {
  finalState: TournamentState;
  summary: CompletedTournamentSummary;
} {
  const { finalState, summary } = finalizeTournament(tournament);
  saveActiveTournament(finalState);
  saveCompletedTournamentToHistory(summary);
  return { finalState, summary };
}

export function startRematchAndSave(
  previous: Pick<TournamentState, 'players' | 'roleConfig' | 'totalRounds'>
): TournamentState {
  const rematch = createRematchTournament(previous);
  saveActiveTournament(rematch);
  return rematch;
}

export function resetTournamentWithSameConfig(
  current: TournamentState
): TournamentState {
  const fresh = createNewTournament(
    current.players,
    current.roleConfig,
    current.totalRounds
  );
  saveActiveTournament(fresh);
  return fresh;
}

export function discardActiveTournament(): void {
  clearActiveTournament();
}

export function prepareNewTournamentDraft(players: Player[], roleConfig: RoleConfig | null): void {
  saveDraftSetup({ players, roleConfig });
}

export function getGameSnapshot(): {
  activeTournament: TournamentState | null;
  history: CompletedTournamentSummary[];
  settings: AppSettings;
} {
  return {
    activeTournament: loadActiveTournament(),
    history: loadTournamentHistory(),
    settings: loadSettings(),
  };
}

export function updateAppSettings(settings: AppSettings): void {
  saveSettings(settings);
}
