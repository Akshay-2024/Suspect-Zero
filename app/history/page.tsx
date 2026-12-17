'use client';

import { useState } from 'react';
import Link from 'next/link';
import { History, Siren, Trash2, Trophy } from 'lucide-react';
import {
  clearTournamentHistory,
  deleteHistoryItem,
} from '@/lib/storage';
import { playSound } from '@/lib/sound-manager';
import { useIsClient, useTournamentHistory } from '@/lib/use-client';
import { RoyalShell } from '@/components/RoyalShell';
import { ConfirmDialog } from '@/components/ConfirmDialog';

function HistoryInner() {
  const history = useTournamentHistory();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<string | 'ALL' | null>(
    null
  );

  const handleConfirmDelete = () => {
    if (confirmTarget === 'ALL') {
      clearTournamentHistory();
    } else if (confirmTarget) {
      deleteHistoryItem(confirmTarget);
    }
    setConfirmTarget(null);
  };

  return (
    <RoyalShell
      title="Case Archives"
      subtitle="Locally saved Suspect Zero tournaments."
      backHref="/"
    >
      <div className="flex flex-1 flex-col gap-4">
        {history.length === 0 ? (
          <div className="royal-glass rounded-2xl p-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#3B82F6]/35 bg-[#2563EB]/15 text-[#60A5FA]">
              <History size={22} />
            </div>
            <h2 className="font-royal text-base font-bold text-[#93C5FD]">
              No Completed Tournaments Yet
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
              Finish a tournament and your champions, scores, and
              standings will be preserved here offline.
            </p>
            <Link
              href="/game/setup"
              onClick={() => playSound('click')}
              className="btn-royal-gold mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-bold"
            >
              Start Tournament
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#60A5FA]">
                {history.length} Tournament{history.length === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setConfirmTarget('ALL');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
              >
                <Trash2 size={12} />
                <span>Clear All</span>
              </button>
            </div>

            <div className="space-y-3">
              {history.map((item) => {
                const isExpanded = expandedId === item.id;
                const dateLabel = new Date(item.completedAt).toLocaleDateString(
                  undefined,
                  {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  }
                );

                return (
                  <div key={item.id} className="royal-glass rounded-2xl p-4">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setExpandedId(isExpanded ? null : item.id);
                        }}
                        className="flex-1 text-left"
                      >
                        <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                          <span>{dateLabel}</span>
                          <span>•</span>
                          <span>
                            {item.totalRounds ?? item.roundResults.length} Rounds
                          </span>
                          <span>•</span>
                          <span>{item.players.length} Players</span>
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <Siren
                            size={16}
                            className="shrink-0 text-[#EF4444]"
                          />
                          <span className="font-royal text-base font-bold text-[#93C5FD]">
                            {item.winnerNames.join(' & ')}
                            {item.isTie ? ' (Tie)' : ''}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs font-semibold tabular-nums text-white">
                          {item.highestScore.toLocaleString()} pts
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setConfirmTarget(item.id);
                        }}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-300 transition hover:bg-red-500/20"
                        aria-label="Delete tournament record"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 border-t border-white/10 pt-3 space-y-1.5">
                        {item.standings.map((row) => (
                          <div
                            key={row.playerId}
                            className="flex items-center justify-between rounded-xl bg-[#06080F]/85 px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              {row.rank === 1 ? (
                                <Trophy size={13} className="text-[#60A5FA]" />
                              ) : (
                                <span className="font-bold text-[#94A3B8]">
                                  #{row.rank}
                                </span>
                              )}
                              <span className="font-semibold text-white">
                                {row.playerName}
                              </span>
                            </div>
                            <span className="font-bold tabular-nums text-[#93C5FD]">
                              {row.totalPoints.toLocaleString()} pts
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmTarget !== null}
        title={
          confirmTarget === 'ALL'
            ? 'Clear All Tournament History?'
            : 'Delete Tournament Record?'
        }
        description={
          confirmTarget === 'ALL'
            ? 'This will permanently delete every saved tournament result.'
            : 'This will permanently remove this tournament result from your device.'
        }
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </RoyalShell>
  );
}

export default function HistoryPage() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <RoyalShell
        title="Case Archives"
        subtitle="Locally saved 10-round Suspect Zero tournaments."
        backHref="/"
      >
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Loading tournament history...
        </div>
      </RoyalShell>
    );
  }
  return <HistoryInner />;
}
