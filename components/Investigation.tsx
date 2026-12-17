'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { AlertCircle, SearchCheck, ShieldAlert, UserCheck } from 'lucide-react';
import type { Player } from '@/types/game';
import { accuseAndScoreRound, getRouteForPhase } from '@/lib/game-engine';
import { playSound } from '@/lib/sound-manager';
import { useActiveTournament, useIsClient } from '@/lib/use-client';
import { RoyalShell } from './RoyalShell';
import { ConfirmDialog } from './ConfirmDialog';

function InvestigationInner() {
  const router = useRouter();
  const tournament = useActiveTournament();
  const [selectedSuspect, setSelectedSuspect] = useState<Player | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const isNavigatingRef = useRef(false);

  useEffect(() => {
    if (isNavigatingRef.current) return;
    if (!tournament) {
      router.replace('/');
      return;
    }
    if (tournament.phase !== 'investigation') {
      router.replace(getRouteForPhase(tournament.phase));
    }
  }, [tournament, router]);

  useEffect(() => {
    return () => {
      setSelectedSuspect(null);
      setConfirmOpen(false);
      setError(null);
      setSubmitting(false);
      isNavigatingRef.current = false;
    };
  }, []);

  if (!tournament || tournament.phase !== 'investigation') {
    return (
      <RoyalShell title="Police Investigation">
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Loading investigation...
        </div>
      </RoyalShell>
    );
  }

  const handleSelectSuspect = (player: Player) => {
    playSound('click');
    setError(null);
    setSelectedSuspect(player);
    setConfirmOpen(true);
  };

  const handleConfirmAccusation = () => {
    if (!selectedSuspect || submitting) return;
    setSubmitting(true);
    isNavigatingRef.current = true;
    try {
      const updated = accuseAndScoreRound(tournament, selectedSuspect.id);
      const latestRound = updated.roundResults[updated.roundResults.length - 1];
      if (latestRound?.isPoliceCorrect) {
        playSound('correct');
      } else {
        playSound('wrong');
      }
      setConfirmOpen(false);
      setSubmitting(false);
      router.push('/game/results');
    } catch (err) {
      isNavigatingRef.current = false;
      setConfirmOpen(false);
      setSubmitting(false);
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to record this accusation.'
      );
    }
  };

  return (
    <RoyalShell
      roundBadge={`ROUND ${tournament.currentRound} / ${tournament.totalRounds}`}
      backHref="/"
    >
      <div className="flex flex-1 flex-col gap-4">
        <div className="royal-card-gold rounded-3xl p-5 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#60A5FA]/50 bg-[#2563EB]/20 text-[#60A5FA]">
            <SearchCheck size={28} />
          </div>
          <h1 className="font-royal text-2xl font-extrabold tracking-[0.08em] text-gold-gradient">
            POLICE INVESTIGATION
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
            Only the <span className="font-semibold text-[#60A5FA]">Police</span>{' '}
            player should hold the phone. Interrogate the suspects and tap the
            player you think is the Thief.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-2xl border border-red-400/45 bg-red-500/15 px-4 py-3 text-xs font-medium text-red-200"
          >
            <AlertCircle size={16} className="shrink-0 text-red-300" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#60A5FA]">
              Suspect Lineup
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8]">
              <ShieldAlert size={12} className="text-[#EF4444]" />1 accusation
              per round
            </span>
          </div>

          {tournament.players.map((player, index) => (
            <motion.button
              key={player.id}
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() => handleSelectSuspect(player)}
              className="royal-glass flex w-full items-center justify-between rounded-2xl p-4 text-left transition hover:border-[#EF4444]/60 hover:bg-[#2563EB]/[0.08]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#3B82F6]/35 bg-[#06080F] font-royal text-sm font-bold text-[#93C5FD]">
                  {index + 1}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-base font-semibold text-white">
                    {player.name}
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">
                    Tap to accuse as Thief
                  </div>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#DC2626]/15 px-3 py-1.5 text-xs font-bold text-[#FCA5A5]">
                <UserCheck size={14} />
                Accuse
              </span>
            </motion.button>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Are you sure this player is the Thief?"
        description={
          selectedSuspect
            ? `You are about to accuse ${selectedSuspect.name} as the Thief for Round ${tournament.currentRound}. This cannot be undone.`
            : ''
        }
        confirmLabel="Confirm Accusation"
        cancelLabel="Go Back"
        onConfirm={handleConfirmAccusation}
        onCancel={() => setConfirmOpen(false)}
      />
    </RoyalShell>
  );
}

export function Investigation() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <RoyalShell title="Police Investigation">
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Loading investigation...
        </div>
      </RoyalShell>
    );
  }
  return <InvestigationInner />;
}
