'use client';

import { Lock, Minus, Plus } from 'lucide-react';
import type { RoleDefinition } from '@/types/game';
import { playSound } from '@/lib/sound-manager';
import { ROLE_VISUALS, RoleIcon } from './RoleIcon';

interface RoleCardProps {
  role: RoleDefinition;
  enabled: boolean;
  quantity: number;
  allowMultiple: boolean;
  maxQuantity: number;
  onToggle: () => void;
  onChangeQuantity: (delta: number) => void;
}

export function RoleCard({
  role,
  enabled,
  quantity,
  allowMultiple,
  maxQuantity,
  onToggle,
  onChangeQuantity,
}: RoleCardProps) {
  const visuals = ROLE_VISUALS[role.type];

  return (
    <div
      className={`rounded-2xl p-4 transition ${
        enabled
          ? 'royal-glass border-[#3B82F6]/45'
          : 'border border-white/10 bg-[#0B0F1A]/70 opacity-65'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
              enabled
                ? `${visuals.accentBg} ${visuals.accentBorder} ${visuals.accentText}`
                : 'border-white/10 bg-white/5 text-[#64748B]'
            }`}
          >
            <RoleIcon role={role.type} size={23} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-royal text-base font-bold tracking-wide text-[#F8FAFC]">
                {role.label}
              </h3>
              <span className="rounded-full border border-[#3B82F6]/35 bg-[#2563EB]/15 px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#93C5FD]">
                {role.points.toLocaleString()} PTS
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
              {role.description}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          {role.required ? (
            <span
              className="inline-flex items-center gap-1 rounded-xl border border-[#EF4444]/40 bg-[#DC2626]/15 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FCA5A5]"
              title="Required in every round"
            >
              <Lock size={12} />
              Required
            </span>
          ) : (
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label={`Toggle ${role.label}`}
              onClick={() => {
                playSound('click');
                onToggle();
              }}
              className={`relative inline-flex h-7 w-12 items-center rounded-full border transition ${
                enabled
                  ? 'border-[#60A5FA]/70 bg-gradient-to-r from-[#2563EB] to-[#EF4444]'
                  : 'border-white/20 bg-white/10'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          )}
        </div>
      </div>

      {role.type === 'Soldier' && enabled && (
        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
          <div className="text-xs text-[#CBD5E1]">
            <span className="font-semibold text-[#93C5FD]">Quantity:</span>{' '}
            {allowMultiple
              ? `1 to ${maxQuantity} Soldiers allowed`
              : 'Default 1 (duplicates unlock at 7+ players)'}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={quantity <= 1}
              onClick={() => {
                playSound('click');
                onChangeQuantity(-1);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#3B82F6]/35 bg-[#06080F] text-[#93C5FD] transition hover:border-[#60A5FA] disabled:opacity-30"
              aria-label="Decrease Soldier count"
            >
              <Minus size={14} />
            </button>
            <span className="w-6 text-center text-sm font-bold tabular-nums text-white">
              {quantity}
            </span>
            <button
              type="button"
              disabled={!allowMultiple || quantity >= maxQuantity}
              onClick={() => {
                playSound('click');
                onChangeQuantity(1);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#3B82F6]/35 bg-[#06080F] text-[#93C5FD] transition hover:border-[#60A5FA] disabled:opacity-30"
              aria-label="Increase Soldier count"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
