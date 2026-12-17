'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import type { Player } from '@/types/game';
import { playSound } from '@/lib/sound-manager';

interface PlayerCardProps {
  player: Player;
  index: number;
  total: number;
  onRename: (id: string, newName: string) => string | null;
  onRemove: (id: string) => void;
  onMove: (index: number, direction: 'up' | 'down') => void;
}

export function PlayerCard({
  player,
  index,
  total,
  onRename,
  onRemove,
  onMove,
}: PlayerCardProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(player.name);
  const [editError, setEditError] = useState<string | null>(null);

  const handleSave = () => {
    const err = onRename(player.id, draftName);
    if (err) {
      setEditError(err);
      return;
    }
    playSound('click');
    setEditError(null);
    setEditing(false);
  };

  const handleCancel = () => {
    playSound('click');
    setDraftName(player.name);
    setEditError(null);
    setEditing(false);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.18 }}
      className="royal-glass rounded-2xl p-3.5"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#3B82F6]/40 bg-[#2563EB]/18 font-royal text-sm font-bold text-[#93C5FD]">
          {index + 1}
        </div>

        <div className="min-w-0 flex-1">
          {editing ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={draftName}
                onChange={(e) => {
                  setDraftName(e.target.value);
                  if (editError) setEditError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSave();
                  if (e.key === 'Escape') handleCancel();
                }}
                maxLength={24}
                autoFocus
                className="w-full rounded-lg border border-[#3B82F6]/50 bg-[#06080F] px-2.5 py-1.5 text-sm font-medium text-white outline-none focus:border-[#93C5FD]"
                aria-label="Edit player name"
              />
              <button
                type="button"
                onClick={handleSave}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white"
                aria-label="Save name"
              >
                <Check size={15} />
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#CBD5E1]"
                aria-label="Cancel edit"
              >
                <X size={15} />
              </button>
            </div>
          ) : (
            <div>
              <div className="truncate text-base font-semibold text-[#F8FAFC]">
                {player.name}
              </div>
              <div className="text-[11px] text-[#94A3B8]">
                Player {index + 1}
              </div>
            </div>
          )}
        </div>

        {!editing && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => {
                playSound('click');
                onMove(index, 'up');
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#CBD5E1] transition hover:border-[#3B82F6]/50 hover:text-[#93C5FD] disabled:opacity-25"
              aria-label={`Move ${player.name} up`}
            >
              <ChevronUp size={16} />
            </button>
            <button
              type="button"
              disabled={index === total - 1}
              onClick={() => {
                playSound('click');
                onMove(index, 'down');
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#CBD5E1] transition hover:border-[#3B82F6]/50 hover:text-[#93C5FD] disabled:opacity-25"
              aria-label={`Move ${player.name} down`}
            >
              <ChevronDown size={16} />
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setDraftName(player.name);
                setEditError(null);
                setEditing(true);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#CBD5E1] transition hover:border-[#3B82F6]/50 hover:text-[#93C5FD]"
              aria-label={`Edit ${player.name}`}
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onRemove(player.id);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-300 transition hover:border-red-400/55 hover:bg-red-500/20"
              aria-label={`Remove ${player.name}`}
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      {editError && (
        <p className="mt-2 text-xs font-medium text-red-400">{editError}</p>
      )}
    </motion.div>
  );
}
