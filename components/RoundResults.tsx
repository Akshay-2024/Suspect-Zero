'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ListOrdered,
  Siren,
  VenetianMask,
  XCircle,
} from 'lucide-react';
import { ROLES } from '@/lib/role-manager';
import { buildLeaderboard } from '@/lib/score-manager';
import {
  completeTournamentAndArchive,
  getRouteForPhase,
  proceedToNextRound,
} from '@/lib/game-engine';
import { playSound } from '@/lib/sound-manager';
import { useActiveTournament, useIsClient } from '@/lib/use-client';
import { RoyalShell } from './RoyalShell';
import { ROLE_VISUALS, RoleIcon } from './RoleIcon';
import { AnimatedCounter } from './AnimatedCounter';

function RoundResultsInner() {
  const router = useRouter();
  const tournament = useActiveTournament();
  const isNavigatingRef = useRef(false);

  useEffect(() => {
    if (isNavigatingRef.current) return;
    if (!tournament) {
      router.replace('/');
      return;
    }
    if (tournament.phase !== 'results') {
      router.replace(getRouteForPhase(tournament.phase));
    }
  }, [tournament, router]);

  useEffect(() => {
    return () => {
      isNavigatingRef.current = false;
    };
  }, []);

  if (
    !tournament ||
    tournament.phase !== 'results' ||
    tournament.roundResults.length === 0
  ) {
    return (
      <RoyalShell title="Round Results">
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Calculating verdict...
        </div>
      </RoyalShell>
    );
  }

  const latestRound =
    tournament.roundResults[tournament.roundResults.length - 1];
  const playerMap = new Map(tournament.players.map((p) => [p.id, p]));
  const accusedPlayer = playerMap.get(latestRound.accusedPlayerId);
  const actualThief = playerMap.get(latestRound.actualThiefId);
  const policePlayer = playerMap.get(latestRound.policePlayerId);
  const leaderboard = buildLeaderboard(
    tournament.players,
    tournament.cumulativeScores,
    tournament.roundResults
  );
  const isFinalRound = tournament.currentRound >= tournament.totalRounds;

  const handleNextRound = () => {
    isNavigatingRef.current = true;
    playSound('handover');
    if (isFinalRound) {
      completeTournamentAndArchive(tournament);
      playSound('winner');
      router.push('/game/final');
      return;
    }
    proceedToNextRound(tournament);
    router.push('/game/reveal');
  };

  return (
    <RoyalShell
      roundBadge={`ROUND ${latestRound.roundNumber} / ${tournament.totalRounds}`}
      backHref="/"
    >
      <div className="flex flex-1 flex-col gap-4">
        <motion.div
          key={`verdict-${tournament.id}-${latestRound.roundNumber}`}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.28 }}
          className={`rounded-3xl p-5 text-center border ${
            latestRound.isPoliceCorrect
              ? 'royal-card-gold border-[#3B82F6]/60'
              : 'royal-glass border-red-500/50 shadow-[0_0_28px_rgba(220,38,38,0.22)]'
          }`}
        >
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-black/40">
            {latestRound.isPoliceCorrect ? (
              <CheckCircle2 size={30} className="text-[#60A5FA]" />
            ) : (
              <XCircle size={30} className="text-red-400" />
            )}
          </div>

          <h1 className="font-royal text-2xl font-extrabold tracking-wide text-white">
            {latestRound.isPoliceCorrect
              ? 'CORRECT ACCUSATION!'
              : 'WRONG ACCUSATION!'}
          </h1>

          <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
            {latestRound.isPoliceCorrect ? (
              <>
                <span className="font-semibold text-[#60A5FA]">
                  {policePlayer?.name}
                </span>{' '}
                (Police) busted the Thief! Police earns{' '}
                <span className="font-bold text-[#93C5FD]">+100</span> pts; Thief
                gets <span className="font-bold text-red-300">0</span> pts.
              </>
            ) : (
              <>
                <span className="font-semibold text-[#60A5FA]">
                  {policePlayer?.name}
                </span>{' '}
                (Police) accused{' '}
                <span className="font-semibold text-white">
                  {accusedPlayer?.name}
                </span>
                . The Thief escaped and stole{' '}
                <span className="font-bold text-[#FCA5A5]">+100</span> pts!
                {accusedPlayer && (
                  <>
                    {' '}
                    {accusedPlayer.name} keeps their original role points.
                  </>
                )}
              </>
            )}
          </p>

          <motion.div
            initial={{ opacity: 0, rotateX: 80, transformPerspective: 1000 }}
            animate={{ opacity: 1, rotateX: 0, transformPerspective: 1000 }}
            transition={{ delay: 0.16, duration: 0.38, ease: 'easeOut' }}
            className="mt-4 grid grid-cols-2 gap-2.5 text-left"
          >
            <div className="rounded-2xl border border-[#3B82F6]/30 bg-[#06080F]/70 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#93C5FD]">
                Police Suspected
              </div>
              <div className="mt-1 truncate text-sm font-bold text-white">
                {accusedPlayer?.name}
              </div>
            </div>

            <div className="rounded-2xl border border-red-400/50 bg-red-500/18 p-3 shadow-[0_0_20px_rgba(220,38,38,0.22)]">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-red-300">
                <VenetianMask size={12} />
                <span>Actual Thief</span>
              </div>
              <div className="mt-1 truncate text-sm font-extrabold text-white">
                {actualThief?.name}
              </div>
            </div>
          </motion.div>
        </motion.div>

        <div className="royal-glass rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-royal text-sm font-bold uppercase tracking-[0.12em] text-[#60A5FA]">
              Round {latestRound.roundNumber} Role Reveal
            </h2>
            <span className="text-[11px] text-[#94A3B8]">
              Round / Total Score
            </span>
          </div>

          <div className="space-y-2">
            {latestRound.entries.map((entry, idx) => {
              const visuals = ROLE_VISUALS[entry.role];
              const isThief = entry.role === 'Thief';
              const wasAccused = entry.playerId === latestRound.accusedPlayerId;

              return (
                <motion.div
                  key={`${latestRound.roundNumber}-${entry.playerId}`}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04, duration: 0.2 }}
                  className={`flex items-center justify-between rounded-xl border p-3 ${
                    isThief
                      ? 'border-red-400/45 bg-red-500/12'
                      : 'border-white/10 bg-[#06080F]/75'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${visuals.accentBg} ${visuals.accentBorder} ${visuals.accentText}`}
                    >
                      <RoleIcon role={entry.role} size={19} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-white">
                          {entry.playerName}
                        </span>
                        {wasAccused && (
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#CBD5E1]">
                            Accused
                          </span>
                        )}
                      </div>
                      <div className={`text-xs font-medium ${visuals.accentText}`}>
                        {ROLES[entry.role].label}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`text-sm font-extrabold tabular-nums ${
                        entry.pointsEarned > 0
                          ? 'text-[#93C5FD]'
                          : 'text-[#64748B]'
                      }`}
                    >
                      +{entry.pointsEarned.toLocaleString()}
                    </div>
                    <div className="text-[11px] tabular-nums text-[#94A3B8]">
                      Total:{' '}
                      <AnimatedCounter value={entry.cumulativeAfterRound} />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="royal-glass rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-royal text-sm font-bold uppercase tracking-[0.12em] text-[#60A5FA]">
              Current Standings
            </h2>
            <Link
              href="/game/leaderboard"
              onClick={() => playSound('click')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#93C5FD] hover:underline"
            >
              <ListOrdered size={14} />
              <span>Full Leaderboard</span>
            </Link>
          </div>

          <div className="space-y-1.5">
            {leaderboard.slice(0, 3).map((row) => (
              <div
                key={row.playerId}
                className="flex items-center justify-between rounded-xl bg-[#06080F]/75 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`font-royal font-bold ${
                      row.rank === 1
                        ? 'text-[#60A5FA]'
                        : row.rank === 2
                          ? 'text-[#FCA5A5]'
                          : 'text-slate-300'
                    }`}
                  >
                    #{row.rank}
                  </span>
                  <span className="truncate font-semibold text-white">
                    {row.playerName}
                  </span>
                </div>
                <span className="font-bold tabular-nums text-[#93C5FD]">
                  {row.totalPoints.toLocaleString()} pts
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="sticky bottom-3 pt-1">
          <div className="royal-glass rounded-2xl p-3">
            <button
              type="button"
              onClick={handleNextRound}
              className="btn-royal-gold flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold tracking-wide transition"
            >
              {isFinalRound ? (
                <>
                  <Siren size={18} />
                  <span className="font-royal tracking-[0.06em]">
                    CROWN SUSPECT ZERO CHAMPION
                  </span>
                </>
              ) : (
                <>
                  <span className="font-royal tracking-[0.06em]">
                    NEXT ROUND ({tournament.currentRound + 1} /{' '}
                    {tournament.totalRounds})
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

export function RoundResults() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <RoyalShell title="Round Results">
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Calculating verdict...
        </div>
      </RoyalShell>
    );
  }
  return <RoundResultsInner />;
}
