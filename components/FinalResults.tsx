'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Home,
  PlusCircle,
  RotateCcw,
  Siren,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { CompletedTournamentSummary } from '@/types/game';
import { ROLE_ORDER, ROLES } from '@/lib/role-manager';
import { buildPlayerRoleStats, determineWinners } from '@/lib/score-manager';
import { clearDraftSetup } from '@/lib/storage';
import {
  completeTournamentAndArchive,
  getRouteForPhase,
  startRematchAndSave,
} from '@/lib/game-engine';
import { playSound } from '@/lib/sound-manager';
import {
  useActiveTournament,
  useIsClient,
  useTournamentHistory,
} from '@/lib/use-client';
import { RoyalShell } from './RoyalShell';
import { RoleIcon } from './RoleIcon';
import { AnimatedCounter } from './AnimatedCounter';

type StatsTab = 'standings' | 'rounds' | 'roles';

function FinalResultsInner() {
  const router = useRouter();
  const statsSectionRef = useRef<HTMLDivElement | null>(null);
  const isNavigatingRef = useRef(false);
  const active = useActiveTournament();
  const history = useTournamentHistory();
  const [activeTab, setActiveTab] = useState<StatsTab>('standings');

  const summary = useMemo<CompletedTournamentSummary | null>(() => {
    if (active) {
      if (
        active.phase === 'final' ||
        (active.phase === 'results' && active.currentRound >= active.totalRounds)
      ) {
        const standings = buildPlayerRoleStats(
          active.players,
          active.cumulativeScores,
          active.roundResults
        );
        const { highestScore, winners, isTie } = determineWinners(standings);
        return {
          id: active.id,
          createdAt: active.createdAt,
          completedAt: active.completedAt ?? active.updatedAt,
          players: active.players,
          roleConfig: active.roleConfig,
          totalRounds: active.totalRounds,
          winnerIds: winners.map((w) => w.playerId),
          winnerNames: winners.map((w) => w.playerName),
          highestScore,
          isTie,
          roundResults: active.roundResults,
          cumulativeScores: active.cumulativeScores,
          standings,
        };
      }
      return null;
    }
    return history.length > 0 ? history[0] : null;
  }, [active, history]);

  useEffect(() => {
    if (isNavigatingRef.current) return;
    if (active) {
      if (active.phase === 'results' && active.currentRound >= active.totalRounds) {
        completeTournamentAndArchive(active);
        return;
      }
      if (active.phase !== 'final') {
        router.replace(getRouteForPhase(active.phase));
      }
    } else if (history.length === 0) {
      router.replace('/');
    }
  }, [active, history.length, router]);

  useEffect(() => {
    return () => {
      isNavigatingRef.current = false;
    };
  }, []);

  if (!summary) {
    return (
      <RoyalShell title="Final Results">
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Closing the case...
        </div>
      </RoyalShell>
    );
  }

  const summaryTotalRounds =
    summary.totalRounds || summary.roundResults.length || 10;

  const handlePlayAgain = () => {
    isNavigatingRef.current = true;
    playSound('handover');
    startRematchAndSave({
      players: summary.players,
      roleConfig: summary.roleConfig,
      totalRounds: summaryTotalRounds,
    });
    router.push('/game/reveal');
  };

  const handleNewTournament = () => {
    playSound('click');
    clearDraftSetup();
    router.push('/game/setup');
  };

  const handleViewDetailedStats = () => {
    playSound('click');
    setActiveTab('roles');
    statsSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <RoyalShell
      roundBadge={`TOURNAMENT COMPLETE • ${summaryTotalRounds} / ${summaryTotalRounds}`}
      backHref="/"
      maxWidthClass="max-w-xl"
    >
      <div className="flex flex-1 flex-col gap-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35 }}
          className="royal-card-gold relative overflow-hidden rounded-3xl p-6 text-center"
        >
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#60A5FA]/60 bg-gradient-to-br from-[#2563EB]/30 to-[#DC2626]/30 text-[#F8FAFC] shadow-[0_0_32px_rgba(59,130,246,0.35)]">
            <Siren size={34} />
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#60A5FA]/45 bg-black/45 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#93C5FD]">
            <Sparkles size={12} className="text-[#EF4444]" />
            <span>
              {summary.isTie
                ? 'SUSPECT ZERO CO-CHAMPIONS (TIE)'
                : 'SUSPECT ZERO CHAMPION'}
            </span>
          </div>

          <h1 className="font-royal mt-3 text-3xl font-extrabold tracking-wide text-gold-gradient sm:text-4xl">
            {summary.winnerNames.join(' & ')}
          </h1>

          <div className="mt-2 text-base font-bold text-white">
            <AnimatedCounter
              value={summary.highestScore}
              suffix=" Total Points"
            />
          </div>

          <p className="mt-1.5 text-xs text-[#CBD5E1]">
            {summary.isTie
              ? `Shared victory across ${summaryTotalRounds} round${summaryTotalRounds === 1 ? '' : 's'} with ${summary.highestScore.toLocaleString()} points each.`
              : `Top operative after ${summaryTotalRounds} round${summaryTotalRounds === 1 ? '' : 's'} of high-stakes investigation.`}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handlePlayAgain}
            className="btn-royal-gold flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold transition"
          >
            <RotateCcw size={17} />
            <span className="font-royal tracking-[0.05em]">PLAY AGAIN</span>
          </button>

          <button
            type="button"
            onClick={handleNewTournament}
            className="royal-glass flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold text-[#93C5FD] transition hover:border-[#EF4444]/60 hover:text-white"
          >
            <PlusCircle size={17} />
            <span>New Tournament</span>
          </button>

          <button
            type="button"
            onClick={handleViewDetailedStats}
            className="royal-glass flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-xs font-semibold text-[#F8FAFC] transition hover:border-[#3B82F6]/55"
          >
            <BarChart3 size={15} className="text-[#60A5FA]" />
            <span>View Detailed Statistics</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              router.push('/');
            }}
            className="royal-glass flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-xs font-semibold text-[#CBD5E1] transition hover:border-[#EF4444]/55 hover:text-white"
          >
            <Home size={15} />
            <span>Return Home</span>
          </button>
        </div>

        <div ref={statsSectionRef} className="royal-glass rounded-2xl p-4">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#06080F] p-1 border border-white/10">
            {[
              { id: 'standings' as const, label: 'Rankings' },
              {
                id: 'rounds' as const,
                label: `${summaryTotalRounds} Round${summaryTotalRounds === 1 ? '' : 's'}`,
              },
              { id: 'roles' as const, label: 'Role Stats' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveTab(tab.id);
                }}
                className={`rounded-lg px-2 py-2 text-xs font-bold transition ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#DC2626] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'standings' && (
            <div className="mt-4 space-y-2.5">
              {summary.standings.map((player) => {
                const isWinner = summary.winnerIds.includes(player.playerId);
                return (
                  <div
                    key={player.playerId}
                    className={`flex items-center justify-between rounded-xl border p-3.5 ${
                      isWinner
                        ? 'border-[#60A5FA]/55 bg-gradient-to-r from-[#2563EB]/18 to-[#DC2626]/12'
                        : 'border-white/10 bg-[#06080F]/75'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-royal text-sm font-bold ${
                          player.rank === 1
                            ? 'bg-[#2563EB]/25 text-[#93C5FD]'
                            : player.rank === 2
                              ? 'bg-[#DC2626]/20 text-[#FCA5A5]'
                              : player.rank === 3
                                ? 'bg-slate-400/15 text-slate-200'
                                : 'bg-white/5 text-[#94A3B8]'
                        }`}
                      >
                        {player.rank === 1 ? (
                          <Trophy size={16} />
                        ) : (
                          `#${player.rank}`
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-white">
                          {player.playerName}
                        </div>
                        <div className="text-[11px] text-[#94A3B8]">
                          Police catches: {player.policeCorrectTurns}/
                          {player.policeTurns} • Thief escapes:{' '}
                          {player.thiefEscapedTurns}/{player.thiefTurns}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-base font-extrabold tabular-nums text-[#93C5FD]">
                        {player.totalPoints.toLocaleString()}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-[#64748B]">
                        pts
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'rounds' && (
            <div className="mt-4 space-y-3">
              {summary.roundResults.map((round) => {
                const playerMap = new Map(
                  summary.players.map((p) => [p.id, p.name])
                );
                return (
                  <div
                    key={round.roundNumber}
                    className="rounded-xl border border-white/10 bg-[#06080F]/75 p-3"
                  >
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <span className="font-royal text-xs font-bold text-[#93C5FD]">
                        ROUND {round.roundNumber}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          round.isPoliceCorrect
                            ? 'bg-blue-500/20 text-blue-300'
                            : 'bg-red-500/20 text-red-300'
                        }`}
                      >
                        {round.isPoliceCorrect
                          ? `Thief Caught (${playerMap.get(round.actualThiefId)})`
                          : `Thief Escaped (${playerMap.get(round.actualThiefId)})`}
                      </span>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {round.entries.map((entry) => (
                        <div
                          key={entry.playerId}
                          className="rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-[11px]"
                        >
                          <div className="truncate font-semibold text-white">
                            {entry.playerName}
                          </div>
                          <div className="flex items-center justify-between text-[#94A3B8]">
                            <span>{entry.role}</span>
                            <span className="font-bold tabular-nums text-[#93C5FD]">
                              +{entry.pointsEarned}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'roles' && (
            <div className="mt-4 space-y-3">
              {summary.standings.map((player) => (
                <div
                  key={player.playerId}
                  className="rounded-xl border border-white/10 bg-[#06080F]/75 p-3.5"
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-sm font-bold text-white">
                      #{player.rank} {player.playerName}
                    </span>
                    <span className="text-xs font-bold tabular-nums text-[#93C5FD]">
                      {player.totalPoints.toLocaleString()} pts
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {ROLE_ORDER.map((roleType) => (
                      <div
                        key={roleType}
                        className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-1.5 text-xs"
                      >
                        <div className="flex items-center gap-1.5 text-[#CBD5E1]">
                          <RoleIcon role={roleType} size={13} />
                          <span>{ROLES[roleType].label}</span>
                        </div>
                        <span className="font-bold tabular-nums text-white">
                          {player.roleCounts[roleType]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </RoyalShell>
  );
}

export function FinalResults() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <RoyalShell title="Final Results">
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Closing the case...
        </div>
      </RoyalShell>
    );
  }
  return <FinalResultsInner />;
}
