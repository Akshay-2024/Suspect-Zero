'use client';

import { useSyncExternalStore } from 'react';
import type {
  CompletedTournamentSummary,
  TournamentState,
} from '@/types/game';
import {
  type DraftSetup,
  loadActiveTournament,
  loadDraftSetup,
  loadTournamentHistory,
  subscribeStorage,
} from './storage';

const emptySubscribe = () => () => {};
const EMPTY_HISTORY: CompletedTournamentSummary[] = [];

/**
 * Returns false during SSR/initial hydration and true on the client,
 * avoiding hydration mismatches without calling setState inside useEffect.
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

/**
 * Live-subscribed active tournament from localStorage.
 * Always stays in sync even when Next.js 16 <Activity> preserves mounted routes.
 */
export function useActiveTournament(): TournamentState | null {
  return useSyncExternalStore(
    subscribeStorage,
    loadActiveTournament,
    () => null
  );
}

export function useTournamentHistory(): CompletedTournamentSummary[] {
  return useSyncExternalStore(
    subscribeStorage,
    loadTournamentHistory,
    () => EMPTY_HISTORY
  );
}

export function useDraftSetup(): DraftSetup | null {
  return useSyncExternalStore(
    subscribeStorage,
    loadDraftSetup,
    () => null
  );
}
