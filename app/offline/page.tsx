import Link from 'next/link';
import { Siren, WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="min-h-dvh w-full flex flex-col items-center justify-center px-6 text-center">
      <div className="royal-card-gold max-w-sm rounded-3xl p-7">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#3B82F6]/45 bg-[#2563EB]/20 text-[#93C5FD]">
          <WifiOff size={30} />
        </div>
        <h1 className="font-royal text-2xl font-bold text-gold-gradient">
          Offline Fallback
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
          You are offline and this specific page was not yet cached. Return to
          Suspect Zero to continue playing locally.
        </p>
        <Link
          href="/"
          className="btn-royal-gold mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
        >
          <Siren size={17} />
          <span>Return to Suspect Zero</span>
        </Link>
      </div>
    </div>
  );
}
