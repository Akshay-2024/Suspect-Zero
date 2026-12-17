'use client';

import {
  Crown,
  Gem,
  ScrollText,
  SearchCheck,
  Shield,
  VenetianMask,
} from 'lucide-react';
import type { RoleType } from '@/types/game';

interface RoleIconProps {
  role: RoleType;
  className?: string;
  size?: number;
}

export const ROLE_VISUALS: Record<
  RoleType,
  {
    accentText: string;
    accentBg: string;
    accentBorder: string;
    glow: string;
  }
> = {
  King: {
    accentText: 'text-[#93C5FD]',
    accentBg: 'bg-[#2563EB]/18',
    accentBorder: 'border-[#60A5FA]/45',
    glow: 'shadow-[0_0_24px_rgba(59,130,246,0.28)]',
  },
  Queen: {
    accentText: 'text-[#E0E7FF]',
    accentBg: 'bg-[#6366F1]/18',
    accentBorder: 'border-[#A5B4FC]/45',
    glow: 'shadow-[0_0_24px_rgba(99,102,241,0.24)]',
  },
  Minister: {
    accentText: 'text-[#7DD3FC]',
    accentBg: 'bg-[#0284C7]/18',
    accentBorder: 'border-[#38BDF8]/40',
    glow: 'shadow-[0_0_24px_rgba(56,189,248,0.22)]',
  },
  Soldier: {
    accentText: 'text-[#CBD5E1]',
    accentBg: 'bg-[#475569]/20',
    accentBorder: 'border-[#94A3B8]/40',
    glow: 'shadow-[0_0_24px_rgba(148,163,184,0.2)]',
  },
  Police: {
    accentText: 'text-[#60A5FA]',
    accentBg: 'bg-[#2563EB]/20',
    accentBorder: 'border-[#3B82F6]/55',
    glow: 'shadow-[0_0_26px_rgba(37,99,235,0.34)]',
  },
  Thief: {
    accentText: 'text-[#FCA5A5]',
    accentBg: 'bg-[#DC2626]/20',
    accentBorder: 'border-[#EF4444]/55',
    glow: 'shadow-[0_0_26px_rgba(220,38,38,0.34)]',
  },
};

export function RoleIcon({ role, className = '', size = 24 }: RoleIconProps) {
  switch (role) {
    case 'King':
      return <Crown size={size} className={className} strokeWidth={1.9} />;
    case 'Queen':
      return <Gem size={size} className={className} strokeWidth={1.9} />;
    case 'Minister':
      return <ScrollText size={size} className={className} strokeWidth={1.9} />;
    case 'Soldier':
      return <Shield size={size} className={className} strokeWidth={1.9} />;
    case 'Police':
      return (
        <SearchCheck size={size} className={className} strokeWidth={1.9} />
      );
    case 'Thief':
      return (
        <VenetianMask size={size} className={className} strokeWidth={1.9} />
      );
  }
}
