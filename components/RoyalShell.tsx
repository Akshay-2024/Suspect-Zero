'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Settings,
  Siren,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { useGameContext } from './GameProvider';
import { playSound } from '@/lib/sound-manager';

interface RoyalShellProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  roundBadge?: string;
  backHref?: string;
  onBack?: () => void;
  hideUtilityActions?: boolean;
  maxWidthClass?: string;
}

export function RoyalShell({
  children,
  title,
  subtitle,
  roundBadge,
  backHref,
  onBack,
  hideUtilityActions = false,
  maxWidthClass = 'max-w-lg',
}: RoyalShellProps) {
  const { settings, updateSettings, isOffline } = useGameContext();

  const toggleSound = () => {
    const next = !settings.soundEnabled;
    updateSettings({ soundEnabled: next });
    if (next) {
      playSound('click', true);
    }
  };

  return (
    <div className="min-h-dvh w-full flex flex-col items-center px-4 pt-3 pb-8 sm:px-6">
      <header
        className={`w-full ${maxWidthClass} flex items-center justify-between gap-2 pb-3`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {onBack ? (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onBack();
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3B82F6]/30 bg-[#0E1320]/85 text-[#93C5FD] transition hover:border-[#EF4444]/55 hover:text-white"
              aria-label="Go back"
            >
              <ArrowLeft size={18} />
            </button>
          ) : backHref ? (
            <Link
              href={backHref}
              onClick={() => playSound('click')}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3B82F6]/30 bg-[#0E1320]/85 text-[#93C5FD] transition hover:border-[#EF4444]/55 hover:text-white"
              aria-label="Go back"
            >
              <ArrowLeft size={18} />
            </Link>
          ) : (
            <Link
              href="/"
              onClick={() => playSound('click')}
              className="flex items-center gap-2 rounded-xl px-1 py-1 text-[#93C5FD]"
            >
              <Siren size={20} className="text-[#EF4444]" />
              <span className="font-royal text-sm font-bold tracking-[0.14em] text-gold-gradient">
                SUSPECT ZERO
              </span>
            </Link>
          )}

          {roundBadge && (
            <span className="inline-flex items-center rounded-full border border-[#3B82F6]/45 bg-gradient-to-r from-[#2563EB]/20 to-[#DC2626]/20 px-3 py-1 text-[11px] font-bold tracking-[0.14em] text-[#93C5FD]">
              {roundBadge}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isOffline && (
            <span
              className="inline-flex items-center gap-1 rounded-full border border-[#3B82F6]/35 bg-[#0E1320] px-2.5 py-1 text-[11px] font-medium text-[#60A5FA]"
              title="Playing completely offline"
            >
              <WifiOff size={12} />
              <span className="hidden xs:inline">Offline</span>
            </span>
          )}

          {!hideUtilityActions && (
            <>
              <button
                type="button"
                onClick={toggleSound}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3B82F6]/25 bg-[#0E1320]/85 text-[#94A3B8] transition hover:border-[#3B82F6]/60 hover:text-[#93C5FD]"
                aria-label={
                  settings.soundEnabled ? 'Mute sound' : 'Enable sound'
                }
                title={settings.soundEnabled ? 'Sound ON' : 'Sound OFF'}
              >
                {settings.soundEnabled ? (
                  <Volume2 size={17} />
                ) : (
                  <VolumeX size={17} />
                )}
              </button>
              <Link
                href="/settings"
                onClick={() => playSound('click')}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3B82F6]/25 bg-[#0E1320]/85 text-[#94A3B8] transition hover:border-[#EF4444]/55 hover:text-[#FCA5A5]"
                aria-label="Game Settings"
                title="Settings"
              >
                <Settings size={17} />
              </Link>
            </>
          )}
        </div>
      </header>

      {(title || subtitle) && (
        <div className={`w-full ${maxWidthClass} mb-4 text-center`}>
          {title && (
            <h1 className="font-royal text-2xl font-bold tracking-[0.06em] text-gold-gradient sm:text-3xl">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="mt-1 text-sm text-[#94A3B8]">{subtitle}</p>
          )}
        </div>
      )}

      <motion.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className={`w-full ${maxWidthClass} flex-1 flex flex-col`}
      >
        {children}
      </motion.main>
    </div>
  );
}
