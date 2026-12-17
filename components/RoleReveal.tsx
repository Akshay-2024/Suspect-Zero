'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Lock,
  SearchCheck,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ROLES } from '@/lib/role-manager';
import {
  confirmRevealAndAdvance,
  getRouteForPhase,
  lockIdentitiesAndInvestigate,
} from '@/lib/game-engine';
import { playSound } from '@/lib/sound-manager';
import { useActiveTournament, useIsClient } from '@/lib/use-client';
import { RoyalShell } from './RoyalShell';
import { ROLE_VISUALS, RoleIcon } from './RoleIcon';
import { ConfirmDialog } from './ConfirmDialog';

function RoleRevealInner() {
  const router = useRouter();
  const tournament = useActiveTournament();
  const [isRoleVisible, setIsRoleVisible] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const isNavigatingRef = useRef(false);

  useEffect(() => {
    if (isNavigatingRef.current) return;
    if (!tournament) {
      router.replace('/');
      return;
    }
    if (tournament.phase !== 'reveal') {
      router.replace(getRouteForPhase(tournament.phase));
    }
  }, [tournament, router]);

  useEffect(() => {
    return () => {
      setIsRoleVisible(false);
      isNavigatingRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.history.pushState(
      { ...(window.history.state ?? {}), kcRevealGuard: true },
      '',
      window.location.pathname
    );

    const handlePopState = () => {
      if (isNavigatingRef.current) return;
      setIsRoleVisible(false);
      window.history.pushState(
        { ...(window.history.state ?? {}), kcRevealGuard: true },
        '',
        window.location.pathname
      );
      setConfirmExitOpen(true);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  if (!tournament || tournament.phase !== 'reveal') {
    return (
      <RoyalShell title="Secret Identities" hideUtilityActions>
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Preparing classified dossiers...
        </div>
      </RoyalShell>
    );
  }

  const totalPlayers = tournament.players.length;
  const allViewed = tournament.revealIndex >= totalPlayers;
  const currentPlayer = !allViewed
    ? tournament.players[tournament.revealIndex]
    : null;

  const currentRoleType =
    currentPlayer && isRoleVisible
      ? tournament.currentAssignments[currentPlayer.id]
      : null;
  const currentRoleDef = currentRoleType ? ROLES[currentRoleType] : null;
  const roleVisuals = currentRoleType ? ROLE_VISUALS[currentRoleType] : null;

  const handleRevealClick = () => {
    if (!currentPlayer || isRoleVisible) return;
    playSound('reveal');
    setIsRoleVisible(true);
  };

  const handleHideAndPass = () => {
    if (!currentPlayer) return;
    setIsRoleVisible(false);
    playSound('handover');
    confirmRevealAndAdvance(tournament);
  };

  const handleStartInvestigation = () => {
    isNavigatingRef.current = true;
    playSound('click');
    setIsRoleVisible(false);
    lockIdentitiesAndInvestigate(tournament);
    router.push('/game/investigation');
  };

  return (
    <RoyalShell
      roundBadge={`ROUND ${tournament.currentRound} / ${tournament.totalRounds}`}
      onBack={() => {
        setIsRoleVisible(false);
        setConfirmExitOpen(true);
      }}
    >
      <div className="flex flex-1 flex-col justify-between gap-4">
        <div className="royal-glass rounded-2xl px-4 py-3">
          <div className="flex items-center justify-between text-xs font-medium text-[#CBD5E1]">
            <span>Identity Distribution</span>
            <span className="tabular-nums font-bold text-[#93C5FD]">
              {Math.min(tournament.revealIndex, totalPlayers)} / {totalPlayers}{' '}
              Secured
            </span>
          </div>
          <div className="mt-2 flex gap-1.5">
            {tournament.players.map((p, idx) => {
              const done = idx < tournament.revealIndex;
              const active = idx === tournament.revealIndex && !allViewed;
              return (
                <div
                  key={p.id}
                  className={`h-1.5 flex-1 rounded-full transition-all ${
                    done
                      ? 'bg-gradient-to-r from-[#3B82F6] to-[#EF4444]'
                      : active
                        ? 'bg-[#60A5FA]/75'
                        : 'bg-white/10'
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="my-auto py-2">
          <AnimatePresence mode="wait">
            {allViewed ? (
              <motion.div
                key={`all-locked-${tournament.id}-${tournament.currentRound}`}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="royal-card-gold rounded-3xl p-7 text-center"
              >
                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-[#60A5FA]/50 bg-gradient-to-br from-[#2563EB]/25 to-[#DC2626]/25 text-[#F8FAFC] shadow-[0_0_30px_rgba(59,130,246,0.3)]">
                  <Lock size={34} />
                </div>

                <h1 className="font-royal text-2xl font-bold tracking-wide text-gold-gradient sm:text-3xl">
                  All identities are locked. Let the game begin!
                </h1>

                <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                  Every player knows their secret role. Keep your poker face
                  ready — only the{' '}
                  <span className="font-semibold text-[#60A5FA]">Police</span>{' '}
                  should hold the phone next.
                </p>

                <button
                  type="button"
                  onClick={handleStartInvestigation}
                  className="btn-royal-gold mt-7 flex w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-sm font-bold tracking-wide transition"
                >
                  <SearchCheck size={19} />
                  <span className="font-royal tracking-[0.06em]">
                    START POLICE INVESTIGATION
                  </span>
                </button>
              </motion.div>
            ) : !isRoleVisible && currentPlayer ? (
              <motion.div
                key={`handover-${tournament.id}-${tournament.currentRound}-${currentPlayer.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                className="royal-glass rounded-3xl p-7 text-center"
              >
                <div className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full border border-[#EF4444]/40 bg-[#DC2626]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#FCA5A5]">
                  <ShieldAlert size={13} />
                  <span>Private Handover</span>
                </div>

                <p className="text-sm font-medium text-[#94A3B8]">
                  Pass the phone to
                </p>

                <h1 className="font-royal mt-2 break-words text-3xl font-extrabold tracking-wide text-gold-gradient sm:text-4xl">
                  {currentPlayer.name}
                </h1>

                <p className="mx-auto mt-4 max-w-xs text-xs leading-relaxed text-[#94A3B8]">
                  Ensure no other players can see your screen before revealing
                  your secret identity.
                </p>

                <button
                  type="button"
                  onClick={handleRevealClick}
                  className="btn-royal-gold mt-8 flex w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-base font-bold tracking-wide transition"
                >
                  <Eye size={19} />
                  <span className="font-royal tracking-[0.08em]">
                    REVEAL MY ROLE
                  </span>
                </button>
              </motion.div>
            ) : currentPlayer && currentRoleDef && roleVisuals ? (
              <motion.div
                key={`revealed-${tournament.id}-${tournament.currentRound}-${currentPlayer.id}`}
                initial={{
                  opacity: 0,
                  rotateY: 75,
                  scale: 0.95,
                  transformPerspective: 1200,
                }}
                animate={{
                  opacity: 1,
                  rotateY: 0,
                  scale: 1,
                  transformPerspective: 1200,
                }}
                exit={{
                  opacity: 0,
                  rotateY: -75,
                  scale: 0.95,
                  transformPerspective: 1200,
                }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
              >
                <div
                  className={`royal-glass rounded-3xl p-7 text-center border ${roleVisuals.accentBorder} ${roleVisuals.glow}`}
                >
                  <div className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
                    {currentPlayer.name}&apos;s Secret Role
                  </div>

                  <div
                    className={`mx-auto my-5 flex h-24 w-24 items-center justify-center rounded-3xl border ${roleVisuals.accentBg} ${roleVisuals.accentBorder} ${roleVisuals.accentText}`}
                  >
                    <RoleIcon role={currentRoleDef.type} size={46} />
                  </div>

                  <h2 className="font-royal text-3xl font-extrabold tracking-[0.1em] text-white sm:text-4xl">
                    {currentRoleDef.label.toUpperCase()}
                  </h2>

                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#3B82F6]/45 bg-[#2563EB]/20 px-3.5 py-1 text-sm font-extrabold tabular-nums text-[#93C5FD]">
                    <Sparkles size={14} />
                    <span>{currentRoleDef.points.toLocaleString()} POINTS</span>
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-[#CBD5E1]">
                    {currentRoleDef.type === 'Police'
                      ? 'Keep calm! After everyone views their role, you will take the phone and accuse the Thief.'
                      : currentRoleDef.type === 'Thief'
                        ? 'Blend in with the squad! If the Police accuses someone else, you steal their 100 points.'
                        : currentRoleDef.description}
                  </p>

                  <button
                    type="button"
                    onClick={handleHideAndPass}
                    className="btn-royal-gold mt-7 flex w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-sm font-bold tracking-wide transition"
                  >
                    <EyeOff size={18} />
                    <span className="font-royal tracking-[0.06em]">
                      HIDE &amp; PASS PHONE
                    </span>
                  </button>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <p className="text-center text-[11px] text-[#64748B]">
          Roles remain hidden until the Police completes the accusation.
        </p>
      </div>

      <ConfirmDialog
        open={confirmExitOpen}
        title="Return to Home?"
        description="Your tournament progress is safely saved locally. Return to the Home screen? Your current round roles will remain hidden."
        confirmLabel="Return Home"
        cancelLabel="Stay in Round"
        onConfirm={() => {
          isNavigatingRef.current = true;
          setIsRoleVisible(false);
          setConfirmExitOpen(false);
          router.push('/');
        }}
        onCancel={() => setConfirmExitOpen(false)}
      />
    </RoyalShell>
  );
}

export function RoleReveal() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <RoyalShell title="Secret Identities" hideUtilityActions>
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Preparing classified dossiers...
        </div>
      </RoyalShell>
    );
  }
  return <RoleRevealInner />;
}
