'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Download,
  History,
  Play,
  RotateCw,
  Settings,
  ShieldCheck,
  Siren,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { clearDraftSetup } from '@/lib/storage';
import {
  discardActiveTournament,
  getRouteForPhase,
} from '@/lib/game-engine';
import { playSound } from '@/lib/sound-manager';
import {
  useActiveTournament,
  useIsClient,
  useTournamentHistory,
} from '@/lib/use-client';
import { useGameContext } from './GameProvider';
import { ConfirmDialog } from './ConfirmDialog';

export function HomeScreen() {
  const router = useRouter();
  const isClient = useIsClient();
  const active = useActiveTournament();
  const history = useTournamentHistory();
  const {
    canInstallPwa,
    promptInstallPwa,
    isIOS,
    isStandalone,
    isOffline,
    swReady,
  } = useGameContext();

  const [confirmNewGameOpen, setConfirmNewGameOpen] = useState(false);
  const [showIosTip, setShowIosTip] = useState(false);

  const unfinished =
    isClient && active && active.phase !== 'final' ? active : null;
  const historyCount = isClient ? history.length : 0;

  const handleStartNewGame = () => {
    playSound('click');
    if (unfinished) {
      setConfirmNewGameOpen(true);
      return;
    }
    clearDraftSetup();
    router.push('/game/setup');
  };

  const handleConfirmDiscardAndStart = () => {
    discardActiveTournament();
    clearDraftSetup();
    setConfirmNewGameOpen(false);
    router.push('/game/setup');
  };

  const handleContinueSaved = () => {
    if (!unfinished) return;
    playSound('click');
    router.push(getRouteForPhase(unfinished.phase));
  };

  return (
    <div className="min-h-dvh w-full flex flex-col items-center justify-between px-4 py-6 sm:px-6">
      <div className="w-full max-w-md flex items-center justify-between">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#3B82F6]/30 bg-[#0E1320]/85 px-3 py-1 text-[11px] font-medium text-[#CBD5E1]">
          {isOffline ? (
            <>
              <WifiOff size={12} className="text-[#93C5FD]" />
              <span>Offline Mode Active</span>
            </>
          ) : (
            <>
              <ShieldCheck size={12} className="text-[#3B82F6]" />
              <span>{swReady ? 'Offline Ready' : 'Single-Device Party'}</span>
            </>
          )}
        </div>

        <Link
          href="/settings"
          onClick={() => playSound('click')}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3B82F6]/30 bg-[#0E1320]/85 text-[#94A3B8] transition hover:border-[#EF4444]/60 hover:text-[#FCA5A5]"
          aria-label="Settings"
        >
          <Settings size={18} />
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md my-auto py-6 flex flex-col items-center"
      >
        {/* Dual Police Blue & Siren Red Emblem */}
        <div className="relative mb-5 flex items-center justify-center">
          <div className="absolute -left-5 h-20 w-20 rounded-full bg-[#2563EB]/30 blur-2xl" />
          <div className="absolute -right-5 h-20 w-20 rounded-full bg-[#DC2626]/30 blur-2xl" />
          <div className="royal-card-gold relative flex h-24 w-24 items-center justify-center rounded-3xl">
            <Siren
              size={46}
              className="text-[#F8FAFC] drop-shadow-[0_0_14px_rgba(59,130,246,0.55)]"
              strokeWidth={1.7}
            />
          </div>
        </div>

        <h1 className="font-royal text-center text-4xl font-extrabold tracking-[0.14em] text-gold-gradient sm:text-5xl">
          SUSPECT ZERO
        </h1>

        <p className="mt-2.5 text-center text-sm font-medium tracking-wide text-[#CBD5E1] sm:text-base">
          One Phone. Secret Identities. One Winner.
        </p>

        <div className="mt-8 w-full space-y-3">
          {unfinished && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={handleContinueSaved}
              className="royal-card-gold w-full rounded-2xl px-5 py-4 text-left transition hover:border-[#93C5FD]/70"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2563EB]/25 text-[#93C5FD]">
                    <RotateCw size={20} />
                  </div>
                  <div>
                    <div className="font-royal text-base font-bold tracking-wide text-[#F8FAFC]">
                      Continue Saved Game
                    </div>
                    <div className="mt-0.5 text-xs text-[#CBD5E1]">
                      Round {unfinished.currentRound} / {unfinished.totalRounds}{' '}
                      • {unfinished.players.length} Players
                    </div>
                  </div>
                </div>
                <span className="rounded-full border border-[#EF4444]/45 bg-[#DC2626]/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FCA5A5]">
                  Resume
                </span>
              </div>
            </motion.button>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            onClick={handleStartNewGame}
            className="btn-royal-gold flex w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-base tracking-wide transition"
          >
            <Play size={19} fill="currentColor" />
            <span className="font-royal font-bold tracking-[0.08em]">
              START NEW GAME
            </span>
          </motion.button>

          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
            <Link
              href="/how-to-play"
              onClick={() => playSound('click')}
              className="royal-glass flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold text-[#F8FAFC] transition hover:border-[#3B82F6]/60 hover:text-[#93C5FD]"
            >
              <BookOpen size={17} className="text-[#3B82F6]" />
              <span>How to Play</span>
            </Link>

            <Link
              href="/history"
              onClick={() => playSound('click')}
              className="royal-glass flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold text-[#F8FAFC] transition hover:border-[#EF4444]/60 hover:text-[#FCA5A5]"
            >
              <History size={17} className="text-[#EF4444]" />
              <span>
                Past Results
                {historyCount > 0 ? ` (${historyCount})` : ''}
              </span>
            </Link>
          </div>
        </div>

        {(canInstallPwa || (isIOS && !isStandalone)) && (
          <div className="mt-5 w-full">
            {canInstallPwa ? (
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  promptInstallPwa();
                }}
                className="btn-royal-outline flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition"
              >
                <Download size={15} />
                <span>Install App for Offline Play</span>
              </button>
            ) : (
              <div className="royal-glass rounded-xl p-3 text-center">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setShowIosTip((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#93C5FD]"
                >
                  <Sparkles size={14} />
                  <span>Install on iPhone / iPad</span>
                </button>
                {showIosTip && (
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#CBD5E1]">
                    Tap Safari&apos;s Share button, then choose{' '}
                    <strong className="text-white">Add to Home Screen</strong>{' '}
                    to play completely offline.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </motion.div>

      <footer className="w-full max-w-md text-center">
        <p className="text-[11px] tracking-[0.14em] uppercase text-[#64748B]">
          Custom Rounds • Every Role Has A Price
        </p>
      </footer>

      <ConfirmDialog
        open={confirmNewGameOpen}
        title="Abandon Unfinished Game?"
        description={`You have an active tournament in Round ${unfinished?.currentRound ?? 1} / ${unfinished?.totalRounds ?? 10}. Starting a new tournament will delete your unfinished progress.`}
        confirmLabel="Discard & Start New"
        cancelLabel="Keep Saved Game"
        destructive
        onConfirm={handleConfirmDiscardAndStart}
        onCancel={() => setConfirmNewGameOpen(false)}
      />
    </div>
  );
}
