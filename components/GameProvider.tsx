'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { MotionConfig } from 'framer-motion';
import { useRouter } from 'next/navigation';
import type { AppSettings } from '@/types/game';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
} from '@/lib/storage';
import { useIsClient } from '@/lib/use-client';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface GameContextValue {
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;
  isOffline: boolean;
  swReady: boolean;
  canInstallPwa: boolean;
  isStandalone: boolean;
  isIOS: boolean;
  promptInstallPwa: () => Promise<boolean>;
}

const GameContext = createContext<GameContextValue | null>(null);

const PREFETCH_ROUTES = [
  '/game/setup',
  '/game/roles',
  '/game/reveal',
  '/game/investigation',
  '/game/results',
  '/game/leaderboard',
  '/game/final',
  '/settings',
  '/how-to-play',
  '/history',
];

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getOfflineSnapshot() {
  return typeof navigator !== 'undefined' ? !navigator.onLine : false;
}

function getServerOfflineSnapshot() {
  return false;
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isClient = useIsClient();
  const isOffline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOfflineSnapshot,
    getServerOfflineSnapshot
  );

  const [overrideSettings, setOverrideSettings] = useState<AppSettings | null>(
    null
  );
  const [swReady, setSwReady] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installedStandalone, setInstalledStandalone] = useState(false);

  const settings = useMemo(() => {
    if (overrideSettings) return overrideSettings;
    if (!isClient) return DEFAULT_SETTINGS;
    return loadSettings();
  }, [overrideSettings, isClient]);

  const isStandalone = useMemo(() => {
    if (!isClient) return false;
    if (installedStandalone) return true;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true
    );
  }, [isClient, installedStandalone]);

  const isIOS = useMemo(() => {
    if (!isClient) return false;
    return (
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
      !(window as unknown as { MSStream?: unknown }).MSStream
    );
  }, [isClient]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setInstalledStandalone(true);
    };
    window.addEventListener('appinstalled', handleAppInstalled);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((reg) => {
          if (reg.active || reg.installing || reg.waiting) {
            setSwReady(true);
          }
          return navigator.serviceWorker.ready;
        })
        .then(() => {
          setSwReady(true);
        })
        .catch(() => {
          // Service worker unavailable in restricted contexts
        });
    }

    if (navigator.onLine) {
      for (const route of PREFETCH_ROUTES) {
        try {
          router.prefetch(route);
        } catch {
          // Ignore prefetch failures
        }
      }
    }

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [router]);

  const updateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      const current = overrideSettings ?? (isClient ? loadSettings() : DEFAULT_SETTINGS);
      const next = { ...current, ...partial };
      saveSettings(next);
      setOverrideSettings(next);
    },
    [overrideSettings, isClient]
  );

  const promptInstallPwa = useCallback(async () => {
    if (!installPrompt) return false;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
      return true;
    }
    return false;
  }, [installPrompt]);

  const value = useMemo<GameContextValue>(
    () => ({
      settings,
      updateSettings,
      isOffline,
      swReady,
      canInstallPwa: Boolean(installPrompt) && !isStandalone,
      isStandalone,
      isIOS,
      promptInstallPwa,
    }),
    [
      settings,
      updateSettings,
      isOffline,
      swReady,
      installPrompt,
      isStandalone,
      isIOS,
      promptInstallPwa,
    ]
  );

  return (
    <GameContext.Provider value={value}>
      <MotionConfig reducedMotion={settings.animationsEnabled ? 'user' : 'always'}>
        {children}
      </MotionConfig>
    </GameContext.Provider>
  );
}

export function useGameContext(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGameContext must be used inside GameProvider');
  }
  return ctx;
}
