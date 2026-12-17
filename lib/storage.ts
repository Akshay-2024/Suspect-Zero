import type {
  AppSettings,
  CompletedTournamentSummary,
  Player,
  RoleConfig,
  TournamentState,
} from '@/types/game';

const KEYS = {
  ACTIVE_TOURNAMENT: 'kings_court_active_tournament_v1',
  TOURNAMENT_HISTORY: 'kings_court_history_v1',
  SETTINGS: 'kings_court_settings_v1',
  DRAFT_SETUP: 'kings_court_draft_setup_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  animationsEnabled: true,
};

export interface DraftSetup {
  players: Player[];
  roleConfig: RoleConfig | null;
  totalRounds?: number;
}

type Listener = () => void;
const listeners = new Set<Listener>();

// Raw-string snapshot caches so useSyncExternalStore gets stable object references
const snapshotCache = new Map<string, { raw: string | null; parsed: unknown }>();

function emitChange(key?: string): void {
  if (key) {
    snapshotCache.delete(key);
  } else {
    snapshotCache.clear();
  }
  listeners.forEach((listener) => listener());
}

export function subscribeStorage(listener: Listener): () => void {
  listeners.add(listener);
  if (typeof window !== 'undefined') {
    const onStorage = (e: StorageEvent) => {
      if (e.key) {
        snapshotCache.delete(e.key);
      } else {
        snapshotCache.clear();
      }
      listener();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  }
  return () => {
    listeners.delete(listener);
  };
}

function isStorageAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const testKey = '__kc_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

function readJson<T>(key: string): T | null {
  if (!isStorageAvailable()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    const cached = snapshotCache.get(key);
    if (cached && cached.raw === raw) {
      return cached.parsed as T | null;
    }
    const parsed = raw ? (JSON.parse(raw) as T) : null;
    snapshotCache.set(key, { raw, parsed });
    return parsed;
  } catch {
    return null;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (!isStorageAvailable()) return;
  try {
    const raw = JSON.stringify(value);
    window.localStorage.setItem(key, raw);
    snapshotCache.set(key, { raw, parsed: value });
    emitChange();
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function removeKey(key: string): void {
  if (!isStorageAvailable()) return;
  try {
    window.localStorage.removeItem(key);
    snapshotCache.set(key, { raw: null, parsed: null });
    emitChange();
  } catch {
    // Ignore
  }
}

export function loadActiveTournament(): TournamentState | null {
  const parsed = readJson<TournamentState>(KEYS.ACTIVE_TOURNAMENT);
  if (
    !parsed ||
    !parsed.id ||
    !Array.isArray(parsed.players) ||
    parsed.players.length < 3
  ) {
    return null;
  }
  return parsed;
}

export function saveActiveTournament(tournament: TournamentState): void {
  writeJson(KEYS.ACTIVE_TOURNAMENT, {
    ...tournament,
    updatedAt: new Date().toISOString(),
  });
}

export function clearActiveTournament(): void {
  removeKey(KEYS.ACTIVE_TOURNAMENT);
}

export function hasUnfinishedTournament(): boolean {
  const active = loadActiveTournament();
  if (!active) return false;
  return active.phase !== 'final';
}

const EMPTY_HISTORY: CompletedTournamentSummary[] = [];

export function loadTournamentHistory(): CompletedTournamentSummary[] {
  const parsed = readJson<CompletedTournamentSummary[]>(KEYS.TOURNAMENT_HISTORY);
  if (!Array.isArray(parsed)) return EMPTY_HISTORY;
  return parsed;
}

export function saveCompletedTournamentToHistory(
  summary: CompletedTournamentSummary
): CompletedTournamentSummary[] {
  const existing = loadTournamentHistory();
  const filtered = existing.filter((item) => item.id !== summary.id);
  const next = [summary, ...filtered];
  writeJson(KEYS.TOURNAMENT_HISTORY, next);
  return next;
}

export function deleteHistoryItem(
  tournamentId: string
): CompletedTournamentSummary[] {
  const existing = loadTournamentHistory();
  const next = existing.filter((item) => item.id !== tournamentId);
  writeJson(KEYS.TOURNAMENT_HISTORY, next);
  return next;
}

export function clearTournamentHistory(): void {
  removeKey(KEYS.TOURNAMENT_HISTORY);
}

export function loadSettings(): AppSettings {
  const parsed = readJson<Partial<AppSettings>>(KEYS.SETTINGS);
  if (!parsed) return DEFAULT_SETTINGS;
  return {
    soundEnabled:
      typeof parsed.soundEnabled === 'boolean'
        ? parsed.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
    animationsEnabled:
      typeof parsed.animationsEnabled === 'boolean'
        ? parsed.animationsEnabled
        : DEFAULT_SETTINGS.animationsEnabled,
  };
}

export function saveSettings(settings: AppSettings): void {
  writeJson(KEYS.SETTINGS, settings);
}

export function loadDraftSetup(): DraftSetup | null {
  const parsed = readJson<DraftSetup>(KEYS.DRAFT_SETUP);
  if (!parsed || !Array.isArray(parsed.players)) return null;
  return parsed;
}

export function saveDraftSetup(draft: DraftSetup): void {
  writeJson(KEYS.DRAFT_SETUP, draft);
}

export function clearDraftSetup(): void {
  removeKey(KEYS.DRAFT_SETUP);
}
