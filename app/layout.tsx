import type { Metadata, Viewport } from 'next';
import {
  Figtree,
  IBM_Plex_Mono,
  Noto_Sans_Arabic,
  Noto_Sans_Devanagari,
  Public_Sans,
} from 'next/font/google';
import './globals.css';

const figtree = Figtree({
  subsets: ['latin'],
  weight: ['700', '800'],
  display: 'swap',
  variable: '--font-figtree',
  adjustFontFallback: true,
});

const publicSans = Public_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-public-sans',
  adjustFontFallback: true,
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-ibm-plex-mono',
  adjustFontFallback: true,
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-noto-devanagari',
});

const notoSansArabic = Noto_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-noto-arabic',
});

export const metadata: Metadata = {
  title: 'PillPal — Global Medicine Safety Guide',
  description:
    'Global medicine safety guide that reads medicine labels and explains local knowledge-base guidance in your language with voice playback, interaction alerts, and daily scheduling.',
  openGraph: {
    title: 'PillPal — Global Medicine Safety Guide',
    description:
      'Global medicine safety guide that reads medicine labels and explains local knowledge-base guidance in your language with voice playback, interaction alerts, and daily scheduling.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PillPal — Global Medicine Safety Guide',
    description:
      'Global medicine safety guide that reads medicine labels and explains local knowledge-base guidance in your language with voice playback, interaction alerts, and daily scheduling.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const fontVariables = [
  figtree.variable,
  publicSans.variable,
  ibmPlexMono.variable,
  notoSansDevanagari.variable,
  notoSansArabic.variable,
].join(' ');

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={fontVariables}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
