'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Layers,
  Minus,
  Play,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { RoleConfig, RoleType } from '@/types/game';
import {
  ROLE_ORDER,
  ROLES,
  canAllowMultipleSoldiers,
  createDefaultRoleConfig,
  getMaxSoldiers,
  validateRoleConfig,
} from '@/lib/role-manager';
import { saveDraftSetup } from '@/lib/storage';
import { startAndSaveTournament } from '@/lib/game-engine';
import {
  MAX_ROUNDS,
  MIN_ROUNDS,
  TOTAL_ROUNDS,
  validateTotalRounds,
} from '@/lib/tournament-manager';
import { playSound } from '@/lib/sound-manager';
import { useDraftSetup, useIsClient } from '@/lib/use-client';
import { RoyalShell } from './RoyalShell';
import { RoleCard } from './RoleCard';

const ROUND_PRESETS = [5, 10, 15, 20] as const;

function RoleSelectorInner() {
  const router = useRouter();
  const draft = useDraftSetup();
  const players = useMemo(() => draft?.players ?? [], [draft]);
  const [error, setError] = useState<string | null>(null);
  const isStartingRef = useRef(false);

  const totalRounds = useMemo(() => {
    const raw = draft?.totalRounds ?? TOTAL_ROUNDS;
    return validateTotalRounds(raw) ? raw : TOTAL_ROUNDS;
  }, [draft?.totalRounds]);

  const config = useMemo<RoleConfig | null>(() => {
    if (players.length < 3) return null;
    const defaultCfg = createDefaultRoleConfig(players.length);
    if (!draft?.roleConfig) return defaultCfg;
    return {
      ...defaultCfg,
      ...draft.roleConfig,
      Police: true as const,
      Thief: true as const,
      soldierCount: canAllowMultipleSoldiers(players.length)
        ? Math.min(
            Math.max(1, draft.roleConfig.soldierCount ?? 1),
            getMaxSoldiers(players.length)
          )
        : 1,
    };
  }, [players.length, draft]);

  useEffect(() => {
    if (isStartingRef.current) return;
    if (players.length < 3) {
      router.replace('/game/setup');
    }
  }, [players.length, router]);

  useEffect(() => {
    return () => {
      isStartingRef.current = false;
    };
  }, []);

  if (!config || players.length < 3) {
    return (
      <RoyalShell title="Role Configuration" backHref="/game/setup">
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Loading unit roster...
        </div>
      </RoyalShell>
    );
  }

  const allowMultiple = canAllowMultipleSoldiers(players.length);
  const maxSoldiers = getMaxSoldiers(players.length);
  const validation = validateRoleConfig(config, players.length);

  const updateConfig = (updater: (prev: RoleConfig) => RoleConfig) => {
    const next = updater(config);
    saveDraftSetup({ players, roleConfig: next, totalRounds });
  };

  const setRounds = (nextRounds: number) => {
    const clamped = Math.min(MAX_ROUNDS, Math.max(MIN_ROUNDS, nextRounds));
    playSound('click');
    setError(null);
    saveDraftSetup({ players, roleConfig: config, totalRounds: clamped });
  };

  const handleToggle = (roleType: RoleType) => {
    if (roleType === 'Police' || roleType === 'Thief') return;
    setError(null);
    updateConfig((prev) => {
      if (roleType === 'Soldier') {
        const nextEnabled = !prev.Soldier;
        return {
          ...prev,
          Soldier: nextEnabled,
          soldierCount: nextEnabled ? 1 : prev.soldierCount,
        };
      }
      return {
        ...prev,
        [roleType]: !prev[roleType],
      };
    });
  };

  const handleChangeSoldierQty = (delta: number) => {
    setError(null);
    updateConfig((prev) => {
      const next = Math.min(
        maxSoldiers,
        Math.max(1, prev.soldierCount + delta)
      );
      return { ...prev, soldierCount: next };
    });
  };

  const handleAutoFillSoldiers = () => {
    if (!allowMultiple || validation.remainingSlots <= 0) return;
    playSound('click');
    updateConfig((prev) => {
      const currentSoldiers = prev.Soldier ? prev.soldierCount : 0;
      const needed = currentSoldiers + validation.remainingSlots;
      return {
        ...prev,
        Soldier: true,
        soldierCount: Math.min(maxSoldiers, Math.max(1, needed)),
      };
    });
  };

  const handleStartTournament = () => {
    if (!validation.valid) {
      setError(validation.errors[0] ?? 'Role count must match player count.');
      return;
    }
    try {
      isStartingRef.current = true;
      playSound('handover');
      startAndSaveTournament(players, config, totalRounds);
      router.push('/game/reveal');
    } catch (err) {
      isStartingRef.current = false;
      setError(
        err instanceof Error ? err.message : 'Unable to start tournament.'
      );
    }
  };

  return (
    <RoyalShell
      title="Unit Roles & Rounds"
      subtitle="Configure rounds and match roles to your players."
      backHref="/game/setup"
    >
      <div className="flex flex-1 flex-col gap-4">
        {/* Custom Number of Rounds */}
        <div className="royal-glass rounded-2xl p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#3B82F6]/35 bg-[#2563EB]/15 text-[#93C5FD]">
                <Layers size={17} />
              </div>
              <div>
                <div className="font-royal text-sm font-bold text-[#F8FAFC]">
                  Number of Rounds
                </div>
                <div className="text-[11px] text-[#94A3B8]">
                  Choose {MIN_ROUNDS} to {MAX_ROUNDS} rounds
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={totalRounds <= MIN_ROUNDS}
                onClick={() => setRounds(totalRounds - 1)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#3B82F6]/35 bg-[#06080F] text-[#93C5FD] transition hover:border-[#60A5FA] disabled:opacity-30"
                aria-label="Decrease rounds"
              >
                <Minus size={15} />
              </button>
              <span className="w-8 text-center font-royal text-base font-extrabold tabular-nums text-white">
                {totalRounds}
              </span>
              <button
                type="button"
                disabled={totalRounds >= MAX_ROUNDS}
                onClick={() => setRounds(totalRounds + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#3B82F6]/35 bg-[#06080F] text-[#93C5FD] transition hover:border-[#60A5FA] disabled:opacity-30"
                aria-label="Increase rounds"
              >
                <Plus size={15} />
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-2">
            {ROUND_PRESETS.map((preset) => {
              const active = totalRounds === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRounds(preset)}
                  className={`rounded-xl border py-1.5 text-xs font-bold tabular-nums transition ${
                    active
                      ? 'border-[#60A5FA]/70 bg-gradient-to-r from-[#2563EB]/45 to-[#DC2626]/45 text-white shadow-[0_0_12px_rgba(59,130,246,0.25)]'
                      : 'border-white/10 bg-[#06080F]/75 text-[#94A3B8] hover:border-[#3B82F6]/45 hover:text-white'
                  }`}
                >
                  {preset} Rounds
                </button>
              );
            })}
          </div>
        </div>

        {/* Role Balance Summary */}
        <div className="royal-glass rounded-2xl p-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#06080F]/85 px-2 py-2.5 border border-white/10">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                Players
              </div>
              <div className="mt-0.5 text-lg font-extrabold tabular-nums text-white">
                {validation.totalPlayers}
              </div>
            </div>
            <div className="rounded-xl bg-[#06080F]/85 px-2 py-2.5 border border-[#3B82F6]/25">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                Selected
              </div>
              <div className="mt-0.5 text-lg font-extrabold tabular-nums text-[#60A5FA]">
                {validation.selectedRoles}
              </div>
            </div>
            <div className="rounded-xl bg-[#06080F]/85 px-2 py-2.5 border border-[#EF4444]/25">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                Remaining
              </div>
              <div
                className={`mt-0.5 text-lg font-extrabold tabular-nums ${
                  validation.remainingSlots === 0
                    ? 'text-emerald-400'
                    : 'text-[#FCA5A5]'
                }`}
              >
                {validation.remainingSlots > 0
                  ? `+${validation.remainingSlots}`
                  : validation.remainingSlots}
              </div>
            </div>
          </div>

          <div
            className={`mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
              validation.valid
                ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : 'border border-red-400/35 bg-red-500/10 text-red-200'
            }`}
          >
            {validation.valid ? (
              <>
                <CheckCircle2 size={15} className="shrink-0" />
                <span>
                  Unit Balanced: {validation.selectedRoles} roles ready for{' '}
                  {validation.totalPlayers} players.
                </span>
              </>
            ) : (
              <>
                <AlertCircle size={15} className="shrink-0" />
                <span>{validation.errors[0]}</span>
              </>
            )}
          </div>

          {allowMultiple && validation.remainingSlots > 0 && (
            <button
              type="button"
              onClick={handleAutoFillSoldiers}
              className="btn-royal-outline mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition"
            >
              <Sparkles size={14} />
              <span>
                Fill {validation.remainingSlots} Remaining Slot
                {validation.remainingSlots === 1 ? '' : 's'} with Soldiers
              </span>
            </button>
          )}
        </div>

        <div className="space-y-3">
          {ROLE_ORDER.map((roleType) => {
            const roleDef = ROLES[roleType];
            const isEnabled =
              roleType === 'Police' || roleType === 'Thief'
                ? true
                : config[roleType];
            const quantity =
              roleType === 'Soldier'
                ? config.Soldier
                  ? config.soldierCount
                  : 0
                : isEnabled
                  ? 1
                  : 0;

            return (
              <RoleCard
                key={roleType}
                role={roleDef}
                enabled={isEnabled}
                quantity={quantity}
                allowMultiple={roleType === 'Soldier' && allowMultiple}
                maxQuantity={roleType === 'Soldier' ? maxSoldiers : 1}
                onToggle={() => handleToggle(roleType)}
                onChangeQuantity={handleChangeSoldierQty}
              />
            );
          })}
        </div>

        {error && (
          <p className="text-center text-xs font-medium text-red-400">
            {error}
          </p>
        )}

        <div className="sticky bottom-3 pt-2">
          <div className="royal-glass rounded-2xl p-3">
            <button
              type="button"
              disabled={!validation.valid}
              onClick={handleStartTournament}
              className="btn-royal-gold flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold tracking-wide transition disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play size={17} fill="currentColor" />
              <span className="font-royal tracking-[0.06em]">
                START ROUND 1 / {totalRounds}
              </span>
            </button>
          </div>
        </div>
      </div>
    </RoyalShell>
  );
}

export function RoleSelector() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <RoyalShell title="Role Configuration" backHref="/game/setup">
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Loading unit roster...
        </div>
      </RoyalShell>
    );
  }
  return <RoleSelectorInner />;
}
