'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';
import { ArrowRight, Plus, Users } from 'lucide-react';
import type { Player } from '@/types/game';
import { generateId } from '@/lib/randomizer';
import { saveDraftSetup } from '@/lib/storage';
import { validatePlayers } from '@/lib/tournament-manager';
import { playSound } from '@/lib/sound-manager';
import { useDraftSetup, useIsClient } from '@/lib/use-client';
import { RoyalShell } from './RoyalShell';
import { PlayerCard } from './PlayerCard';

function PlayerSetupInner() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const draft = useDraftSetup();
  const players = draft?.players ?? [];
  const [nameInput, setNameInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const persistDraft = (nextPlayers: Player[]) => {
    saveDraftSetup({
      players: nextPlayers,
      roleConfig: draft?.roleConfig ?? null,
      totalRounds: draft?.totalRounds ?? 10,
    });
  };

  const handleAddPlayer = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setError('Enter a player name before adding.');
      return;
    }

    const duplicate = players.some(
      (p) => p.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setError(`"${trimmed}" is already in the squad.`);
      return;
    }

    playSound('click');
    const nextPlayers = [
      ...players,
      {
        id: generateId(),
        name: trimmed,
        order: players.length,
      },
    ];
    persistDraft(nextPlayers);
    setNameInput('');
    setError(null);
    inputRef.current?.focus();
  };

  const handleRename = (id: string, rawName: string): string | null => {
    const trimmed = rawName.trim();
    if (!trimmed) {
      return 'Player name cannot be empty.';
    }
    const duplicate = players.some(
      (p) => p.id !== id && p.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      return `Another player is already named "${trimmed}".`;
    }

    const nextPlayers = players.map((p) =>
      p.id === id ? { ...p, name: trimmed } : p
    );
    persistDraft(nextPlayers);
    return null;
  };

  const handleRemove = (id: string) => {
    const nextPlayers = players
      .filter((p) => p.id !== id)
      .map((p, idx) => ({ ...p, order: idx }));
    persistDraft(nextPlayers);
    setError(null);
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= players.length) return;
    const copy = [...players];
    const temp = copy[index];
    copy[index] = copy[target];
    copy[target] = temp;
    const nextPlayers = copy.map((p, idx) => ({ ...p, order: idx }));
    persistDraft(nextPlayers);
  };

  const validation = validatePlayers(players);

  const handleContinue = () => {
    if (!validation.valid) {
      setError(validation.errors[0] ?? 'At least 3 players are required.');
      return;
    }
    playSound('click');
    persistDraft(players);
    router.push('/game/roles');
  };

  return (
    <RoyalShell
      title="Assemble The Squad"
      subtitle="Add at least 3 players in handover order."
      backHref="/"
    >
      <div className="flex flex-1 flex-col gap-4">
        <form onSubmit={handleAddPlayer} className="royal-glass rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2.5">
            <label
              htmlFor="player-name-input"
              className="text-xs font-bold uppercase tracking-[0.14em] text-[#60A5FA]"
            >
              Add Player
            </label>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3B82F6]/35 bg-[#2563EB]/15 px-2.5 py-0.5 text-xs font-bold text-[#93C5FD]">
              <Users size={12} />
              <span className="tabular-nums">{players.length}</span> Players
            </span>
          </div>

          <div className="flex gap-2">
            <input
              ref={inputRef}
              id="player-name-input"
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter player name..."
              maxLength={24}
              autoComplete="off"
              className="flex-1 rounded-xl border border-[#3B82F6]/35 bg-[#06080F] px-3.5 py-3 text-sm text-white placeholder-[#64748B] outline-none transition focus:border-[#93C5FD]"
            />
            <button
              type="submit"
              className="btn-royal-gold flex items-center gap-1.5 rounded-xl px-4 py-3 text-sm font-bold transition"
            >
              <Plus size={18} />
              <span>Add</span>
            </button>
          </div>

          {error && (
            <p className="mt-2 text-xs font-medium text-red-400" role="alert">
              {error}
            </p>
          )}
        </form>

        <div className="flex-1 space-y-2.5">
          {players.length === 0 ? (
            <div className="royal-glass rounded-2xl p-8 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#3B82F6]/35 bg-[#2563EB]/15 text-[#60A5FA]">
                <Users size={22} />
              </div>
              <p className="font-royal text-base font-semibold text-[#93C5FD]">
                No Suspects Listed Yet
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                Add 3 or more players above to begin your tournament.
              </p>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {players.map((player, idx) => (
                <PlayerCard
                  key={player.id}
                  player={player}
                  index={idx}
                  total={players.length}
                  onRename={handleRename}
                  onRemove={handleRemove}
                  onMove={handleMove}
                />
              ))}
            </AnimatePresence>
          )}
        </div>

        <div className="sticky bottom-3 pt-2">
          <div className="royal-glass rounded-2xl p-3">
            <div className="mb-2 flex items-center justify-between px-1 text-xs">
              <span className="text-[#94A3B8]">Minimum 3 players required</span>
              <span
                className={`font-semibold ${
                  validation.valid ? 'text-emerald-400' : 'text-[#93C5FD]'
                }`}
              >
                {validation.valid
                  ? `Ready (${players.length} players)`
                  : `${Math.max(0, 3 - players.length)} more needed`}
              </span>
            </div>
            <button
              type="button"
              disabled={!validation.valid}
              onClick={handleContinue}
              className="btn-royal-gold flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold tracking-wide transition disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>SELECT UNIT ROLES</span>
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </RoyalShell>
  );
}

export function PlayerSetup() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <RoyalShell
        title="Assemble The Squad"
        subtitle="Add at least 3 players in handover order."
        backHref="/"
      >
        <div className="royal-glass rounded-2xl p-6 text-center text-sm text-[#CBD5E1]">
          Loading player setup...
        </div>
      </RoyalShell>
    );
  }
  return <PlayerSetupInner />;
}
