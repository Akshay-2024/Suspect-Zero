'use client';

import Link from 'next/link';
import { EyeOff, Play, SearchCheck, Siren, Trophy } from 'lucide-react';
import { ROLE_ORDER, ROLES } from '@/lib/role-manager';
import { playSound } from '@/lib/sound-manager';
import { RoyalShell } from '@/components/RoyalShell';
import { ROLE_VISUALS, RoleIcon } from '@/components/RoleIcon';

export default function HowToPlayPage() {
  return (
    <RoyalShell
      title="Field Manual"
      subtitle="Master Suspect Zero deduction across custom rounds."
      backHref="/"
    >
      <div className="flex flex-1 flex-col gap-4">
        <div className="royal-glass rounded-2xl p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#3B82F6]/45 bg-[#2563EB]/15 text-[#93C5FD]">
              <Siren size={18} />
            </div>
            <div>
              <h2 className="font-royal text-sm font-bold text-[#93C5FD]">
                1. Assemble &amp; Assign Roles
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                Add 3 or more players and select roles matching your player
                count. Police and Thief are always in play. Roles are shuffled
                randomly every round.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#3B82F6]/45 bg-[#2563EB]/15 text-[#93C5FD]">
              <EyeOff size={18} />
            </div>
            <div>
              <h2 className="font-royal text-sm font-bold text-[#93C5FD]">
                2. Pass-The-Phone Secret Reveal
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                Each player privately views their role, then taps{' '}
                <strong className="text-white">HIDE &amp; PASS PHONE</strong>{' '}
                before handing the device to the next player.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EF4444]/45 bg-[#DC2626]/15 text-[#FCA5A5]">
              <SearchCheck size={18} />
            </div>
            <div>
              <h2 className="font-royal text-sm font-bold text-[#FCA5A5]">
                3. Police Investigation
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                Once all identities are locked, the Police player takes the
                phone, interrogates the room, and accuses one suspected Thief.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#3B82F6]/45 bg-[#2563EB]/15 text-[#93C5FD]">
              <Trophy size={18} />
            </div>
            <div>
              <h2 className="font-royal text-sm font-bold text-[#93C5FD]">
                4. Verdict &amp; Tournament Victory
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                If the Police catches the Thief, Police gets{' '}
                <strong className="text-[#93C5FD]">100 pts</strong> and Thief
                gets <strong className="text-red-300">0 pts</strong>. If the
                Police accuses the wrong player, the Thief steals the{' '}
                <strong className="text-[#FCA5A5]">100 pts</strong>! All other
                players (including a wrongly accused player) always keep their
                role points. Highest score after the final round wins!
              </p>
            </div>
          </div>
        </div>

        <div className="royal-glass rounded-2xl p-4">
          <h2 className="font-royal mb-3 text-xs font-bold uppercase tracking-[0.14em] text-[#60A5FA]">
            Roles &amp; Point Values
          </h2>

          <div className="space-y-2">
            {ROLE_ORDER.map((roleType) => {
              const role = ROLES[roleType];
              const visuals = ROLE_VISUALS[roleType];
              return (
                <div
                  key={roleType}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#06080F]/80 p-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border ${visuals.accentBg} ${visuals.accentBorder} ${visuals.accentText}`}
                    >
                      <RoleIcon role={roleType} size={18} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">
                        {role.label}
                      </div>
                      <div className="text-[11px] text-[#94A3B8]">
                        {role.tagline}
                      </div>
                    </div>
                  </div>
                  <span className="font-royal text-sm font-extrabold tabular-nums text-[#93C5FD]">
                    {role.points.toLocaleString()} PTS
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <Link
          href="/game/setup"
          onClick={() => playSound('click')}
          className="btn-royal-gold flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold transition"
        >
          <Play size={17} fill="currentColor" />
          <span className="font-royal tracking-[0.06em]">START A GAME</span>
        </Link>
      </div>
    </RoyalShell>
  );
}
