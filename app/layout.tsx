import type { Metadata, Viewport } from 'next';
import { Cinzel, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { GameProvider } from '@/components/GameProvider';

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-cinzel',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SUSPECT ZERO — Offline Secret Role Party Game',
  description:
    'One Phone. Secret Identities. One Winner. A tactical pass-the-phone secret role party game playable 100% offline.',
  applicationName: 'SUSPECT ZERO',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Suspect Zero',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
      { url: '/icons/crown.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#06080F',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cinzel.variable} ${jakarta.variable} h-full antialiased dark`}
    >
      <body className="min-h-full bg-[#06080F] text-[#F8FAFC] court-backdrop flex flex-col selection:bg-[#3B82F6]/30 selection:text-[#93C5FD]">
        <GameProvider>{children}</GameProvider>
      </body>
    </html>
  );
}
