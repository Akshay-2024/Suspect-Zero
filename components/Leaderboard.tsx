'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, Award, Medal, Siren, Trophy } from 'lucide-react';
import { buildLeaderboard } from '@/lib/score-manager';
import {
  completeTournamentAndArchive,
  getRouteForPhase,
  proceedToNextRound,
} from '@/lib/game-engine';
import { playSound } from '@/lib/sound-manager';
import { useActiveTournament, useIsClient } from '@/lib/use-client';
import { RoyalShell } from './RoyalShell';
import { AnimatedCounter } from './AnimatedCounter';

function LeaderboardInner() {
  const router = useRouter();
  const tournament = useActiveTournament();

  useEffect(() => {
    if (!tournament) {
      router.replace('/');
    }
  }, [tournament, router]);

  if (!tournament) {
    return (
      <RoyalShell title="Squad Leaderboard">
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Loading standings...
        </div>
      </RoyalShell>
    );
  }

  const entries = buildLeaderboard(
    tournament.players,
    tournament.cumulativeScores,
    tournament.roundResults
  );

  const canAdvanceFromResults = tournament.phase === 'results';
  const isFinalRoundDone =
    tournament.phase === 'results' &&
    tournament.currentRound >= tournament.totalRounds;

  const handleContinue = () => {
    if (tournament.phase === 'results') {
      if (isFinalRoundDone) {
        playSound('winner');
        completeTournamentAndArchive(tournament);
        router.push('/game/final');
      } else {
        playSound('handover');
        proceedToNextRound(tournament);
        router.push('/game/reveal');
      }
      return;
    }
    playSound('click');
    router.push(getRouteForPhase(tournament.phase));
  };

  return (
    <RoyalShell
      title="Squad Leaderboard"
      subtitle="Cumulative standings across completed rounds."
      roundBadge={`ROUND ${tournament.currentRound} / ${tournament.totalRounds}`}
      backHref={getRouteForPhase(tournament.phase)}
    >
      <div className="flex flex-1 flex-col gap-4">
        <div className="space-y-2.5">
          {entries.map((entry, idx) => {
            const isFirst = entry.rank === 1;
            const isSecond = entry.rank === 2;
            const isThird = entry.rank === 3;

            const cardClass = isFirst
              ? 'royal-card-gold border-[#60A5FA]/65'
              : isSecond
                ? 'royal-glass border-[#EF4444]/45'
                : isThird
                  ? 'royal-glass border-slate-300/35'
                  : 'royal-glass';

            const badgeClass = isFirst
              ? 'bg-[#2563EB]/25 text-[#93C5FD] border-[#60A5FA]/55'
              : isSecond
                ? 'bg-[#DC2626]/20 text-[#FCA5A5] border-[#EF4444]/45'
                : isThird
                  ? 'bg-slate-400/15 text-slate-200 border-slate-300/40'
                  : 'bg-white/5 text-[#94A3B8] border-white/10';

            return (
              <motion.div
                key={entry.playerId}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.2 }}
                className={`${cardClass} rounded-2xl p-4`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-royal text-sm font-bold ${badgeClass}`}
                    >
                      {isFirst ? (
                        <Trophy size={19} />
                      ) : isSecond ? (
                        <Medal size={19} />
                      ) : isThird ? (
                        <Award size={19} />
                      ) : (
                        `#${entry.rank}`
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-base font-bold text-white">
                          {entry.playerName}
                        </span>
                        <span className="text-[11px] font-semibold text-[#94A3B8]">
                          Rank #{entry.rank}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#94A3B8]">
                        <span>
                          Latest:{' '}
                          <strong className="tabular-nums text-[#93C5FD]">
                            {entry.latestRoundPoints !== null
                              ? `+${entry.latestRoundPoints.toLocaleString()}`
                              : '—'}
                          </strong>
                        </span>
                        <span>
                          Prev:{' '}
                          <strong className="tabular-nums text-[#CBD5E1]">
                            {entry.previousRoundPoints !== null
                              ? `+${entry.previousRoundPoints.toLocaleString()}`
                              : '—'}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-lg font-extrabold tabular-nums text-[#93C5FD]">
                      <AnimatedCounter value={entry.totalPoints} />
                    </div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Points
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="sticky bottom-3 mt-auto pt-2">
          <div className="royal-glass rounded-2xl p-3">
            <button
              type="button"
              onClick={handleContinue}
              className="btn-royal-gold flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold tracking-wide transition"
            >
              {isFinalRoundDone ? (
                <>
                  <Siren size={18} />
                  <span className="font-royal tracking-[0.06em]">
                    VIEW FINAL CHAMPION
                  </span>
                </>
              ) : canAdvanceFromResults ? (
                <>
                  <span className="font-royal tracking-[0.06em]">
                    NEXT ROUND ({tournament.currentRound + 1} /{' '}
                    {tournament.totalRounds})
                  </span>
                  <ArrowRight size={17} />
                </>
              ) : (
                <>
                  <span className="font-royal tracking-[0.06em]">
                    RETURN TO ROUND {tournament.currentRound}
                  </span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </RoyalShell>
  );
}

export function Leaderboard() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <RoyalShell title="Squad Leaderboard">
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Loading standings...
        </div>
      </RoyalShell>
    );
  }
  return <LeaderboardInner />;
}
