import { headers } from 'next/headers';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Script from 'next/script';
import { Inter } from 'next/font/google';
import { ThemeProvider } from 'next-themes';
import './globals.css';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { HERO_HOLD_SCRIPT } from '@/components/sections/hero/hold';
import { NO_JS_CSS } from '@/lib/motion';
import { GTM_ID, consentScript, gtmScript } from '@/lib/analytics/gtm';
import { getConsent } from '@/lib/consent/server';
import { needsGtm } from '@/lib/consent/consent';

const rauxaPrimary = localFont({
  src: './fonts/AlfredinoSemirounded.woff2',
  variable: '--font-rauxa-primary',
  display: 'swap',
});

const rauxaSecondary = localFont({
  src: './fonts/VT323-Regular.woff2',
  variable: '--font-rauxa-secondary',
  display: 'swap',
});

const rauxaBody = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-rauxa-body-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  icons: {
    icon: [
      {
        url: '/favicon-light.svg',
        type: 'image/svg+xml',
        sizes: 'any',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/favicon-dark.svg',
        type: 'image/svg+xml',
        sizes: 'any',
        media: '(prefers-color-scheme: dark)',
      },
    ],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headersList = await headers();
  const locale = headersList.get('x-next-intl-locale') ?? 'es';
  const consent = GTM_ID ? await getConsent() : null;

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={[
        rauxaPrimary.variable,
        rauxaSecondary.variable,
        rauxaBody.variable,
      ].join(' ')}
    >
      <body className="antialiased">
        {/* Belongs to the hero, but lives here because a layout is not
            re-rendered on a client navigation; moving it back into the hero
            breaks it. See "The hero hold" in CLAUDE.md. */}
        <script dangerouslySetInnerHTML={{ __html: HERO_HOLD_SCRIPT }} />
        <noscript>
          <style>{NO_JS_CSS}</style>
        </noscript>
        {GTM_ID && (
          <>
            <script
              dangerouslySetInnerHTML={{ __html: consentScript(consent) }}
            />
            {consent && needsGtm(consent) && (
              <Script id="gtm" strategy="afterInteractive">
                {`${consentScript(consent)}\n${gtmScript(GTM_ID)}`}
              </Script>
            )}
          </>
        )}
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
