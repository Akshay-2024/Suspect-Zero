'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Info,
  RotateCcw,
  Siren,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { clearTournamentHistory } from '@/lib/storage';
import {
  discardActiveTournament,
  resetTournamentWithSameConfig,
} from '@/lib/game-engine';
import { playSound } from '@/lib/sound-manager';
import {
  useActiveTournament,
  useIsClient,
  useTournamentHistory,
} from '@/lib/use-client';
import { useGameContext } from '@/components/GameProvider';
import { RoyalShell } from '@/components/RoyalShell';
import { ConfirmDialog } from '@/components/ConfirmDialog';

type ConfirmAction = 'reset' | 'delete-saved' | 'clear-history' | null;

function SettingsInner() {
  const router = useRouter();
  const { settings, updateSettings } = useGameContext();
  const activeTournament = useActiveTournament();
  const history = useTournamentHistory();
  const historyCount = history.length;
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleConfirm = () => {
    if (confirmAction === 'reset' && activeTournament) {
      resetTournamentWithSameConfig(activeTournament);
      setConfirmAction(null);
      setStatusMessage(
        `Tournament reset to Round 1 / ${activeTournament.totalRounds} with fresh role assignments.`
      );
      router.push('/game/reveal');
      return;
    }

    if (confirmAction === 'delete-saved') {
      discardActiveTournament();
      setConfirmAction(null);
      setStatusMessage('Saved tournament deleted.');
      return;
    }

    if (confirmAction === 'clear-history') {
      clearTournamentHistory();
      setConfirmAction(null);
      setStatusMessage('All past tournament history cleared.');
    }
  };

  return (
    <RoyalShell
      title="Unit Settings"
      subtitle="Audio, motion, and local data preferences."
      backHref="/"
      hideUtilityActions
    >
      <div className="flex flex-1 flex-col gap-4">
        {statusMessage && (
          <div className="rounded-2xl border border-blue-500/40 bg-blue-500/10 px-4 py-3 text-xs font-medium text-blue-200">
            {statusMessage}
          </div>
        )}

        <div className="royal-glass rounded-2xl p-4 space-y-4">
          <h2 className="font-royal text-xs font-bold uppercase tracking-[0.14em] text-[#60A5FA]">
            Experience
          </h2>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3B82F6]/35 bg-[#2563EB]/15 text-[#93C5FD]">
                <Volume2 size={18} />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">
                  Tactical Sound Effects
                </div>
                <div className="text-xs text-[#94A3B8]">
                  Clicks, role reveals, accusations, and siren fanfare
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEnabled}
              onClick={() => {
                const next = !settings.soundEnabled;
                updateSettings({ soundEnabled: next });
                if (next) playSound('reveal', true);
              }}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition ${
                settings.soundEnabled
                  ? 'border-[#60A5FA]/70 bg-gradient-to-r from-[#2563EB] to-[#EF4444]'
                  : 'border-white/20 bg-white/10'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  settings.soundEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="border-t border-white/10 pt-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EF4444]/35 bg-[#DC2626]/15 text-[#FCA5A5]">
                <Sparkles size={18} />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">
                  Animations &amp; Transitions
                </div>
                <div className="text-xs text-[#94A3B8]">
                  Card flips, score counters, and page motion
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.animationsEnabled}
              onClick={() => {
                playSound('click');
                updateSettings({
                  animationsEnabled: !settings.animationsEnabled,
                });
              }}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition ${
                settings.animationsEnabled
                  ? 'border-[#60A5FA]/70 bg-gradient-to-r from-[#2563EB] to-[#EF4444]'
                  : 'border-white/20 bg-white/10'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  settings.animationsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="royal-glass rounded-2xl p-4 space-y-3">
          <h2 className="font-royal text-xs font-bold uppercase tracking-[0.14em] text-[#60A5FA]">
            Tournament Data
          </h2>

          <button
            type="button"
            disabled={!activeTournament}
            onClick={() => {
              playSound('click');
              setConfirmAction('reset');
            }}
            className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#06080F]/85 px-4 py-3 text-left transition hover:border-[#3B82F6]/50 disabled:opacity-40"
          >
            <div className="flex items-center gap-3">
              <RotateCcw size={17} className="text-[#93C5FD]" />
              <div>
                <div className="text-sm font-semibold text-white">
                  Reset Current Tournament
                </div>
                <div className="text-xs text-[#94A3B8]">
                  {activeTournament
                    ? `Restart Round 1 / ${activeTournament.totalRounds} with same ${activeTournament.players.length} players`
                    : 'No active tournament'}
                </div>
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={!activeTournament}
            onClick={() => {
              playSound('click');
              setConfirmAction('delete-saved');
            }}
            className="flex w-full items-center justify-between rounded-xl border border-red-500/25 bg-red-500/[0.08] px-4 py-3 text-left transition hover:border-red-400/50 disabled:opacity-40"
          >
            <div className="flex items-center gap-3">
              <Trash2 size={17} className="text-red-300" />
              <div>
                <div className="text-sm font-semibold text-red-200">
                  Delete Saved Tournament
                </div>
                <div className="text-xs text-[#94A3B8]">
                  {activeTournament
                    ? `Remove active Round ${activeTournament.currentRound} save`
                    : 'No saved tournament found'}
                </div>
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={historyCount === 0}
            onClick={() => {
              playSound('click');
              setConfirmAction('clear-history');
            }}
            className="flex w-full items-center justify-between rounded-xl border border-red-500/25 bg-red-500/[0.08] px-4 py-3 text-left transition hover:border-red-400/50 disabled:opacity-40"
          >
            <div className="flex items-center gap-3">
              <Trash2 size={17} className="text-red-300" />
              <div>
                <div className="text-sm font-semibold text-red-200">
                  Clear Tournament History
                </div>
                <div className="text-xs text-[#94A3B8]">
                  {historyCount > 0
                    ? `${historyCount} completed tournament${historyCount === 1 ? '' : 's'} stored locally`
                    : 'History is empty'}
                </div>
              </div>
            </div>
          </button>
        </div>

        <div className="royal-glass rounded-2xl p-4 space-y-3">
          <Link
            href="/how-to-play"
            onClick={() => playSound('click')}
            className="flex items-center justify-between rounded-xl border border-white/10 bg-[#06080F]/85 px-4 py-3 transition hover:border-[#3B82F6]/50"
          >
            <div className="flex items-center gap-3">
              <BookOpen size={17} className="text-[#60A5FA]" />
              <span className="text-sm font-semibold text-white">
                How to Play SUSPECT ZERO
              </span>
            </div>
            <span className="text-xs text-[#93C5FD]">Read Rules</span>
          </Link>

          <div className="rounded-xl border border-white/10 bg-[#06080F]/85 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#93C5FD]">
              <Info size={16} />
              <span>About SUSPECT ZERO</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
              SUSPECT ZERO is a zero-backend, single-device offline multiplayer
              party game. All roles, scores, and tournament records are
              processed and stored locally on your device.
            </p>
            <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-[#CBD5E1]">
              <Siren size={13} className="text-[#EF4444]" />
              <span>Every role has a price. Every round has a winner.</span>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmAction !== null}
        title={
          confirmAction === 'reset'
            ? 'Reset Current Tournament?'
            : confirmAction === 'delete-saved'
              ? 'Delete Saved Tournament?'
              : 'Clear All Tournament History?'
        }
        description={
          confirmAction === 'reset'
            ? `All scores from the current tournament will be wiped and Round 1 / ${activeTournament?.totalRounds ?? 10} will begin again with the same players and roles.`
            : confirmAction === 'delete-saved'
              ? 'This permanently removes your active unfinished tournament from local storage.'
              : 'This permanently deletes all completed tournament records from local storage.'
        }
        confirmLabel={
          confirmAction === 'reset' ? 'Reset to Round 1' : 'Delete Permanently'
        }
        destructive
        onConfirm={handleConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </RoyalShell>
  );
}

export default function SettingsPage() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <RoyalShell
        title="Unit Settings"
        subtitle="Audio, motion, and local data preferences."
        backHref="/"
        hideUtilityActions
      >
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Loading settings...
        </div>
      </RoyalShell>
    );
  }
  return <SettingsInner />;
}
