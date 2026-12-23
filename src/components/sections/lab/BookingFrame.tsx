'use client';

import { useRef } from 'react';
import Script from 'next/script';
import { useLocale, useTranslations } from 'next-intl';
import { RESTIAL } from '@/lib/content/lab';

declare global {
  interface Window {
    RestialBooking?: { mount(element: HTMLElement | null): void };
  }
}

// Restial's embed.js puts the booking iframe inside the div, resizes it to each
// step and brings the step into view. It only frames on the origins allowed in
// Restial (Motor web, «Insertar en tu web»): anywhere else, previews and
// localhost included, the browser refuses the frame.
export function BookingFrame() {
  const t = useTranslations('lab.booking');
  const locale = useLocale();
  const ref = useRef<HTMLDivElement>(null);

  return (
    // The booking page is always light, so the panel is white in both themes.
    // The minimum heights are those of the first step at each width: the
    // section does not jump when the frame arrives.
    <div className="min-h-[860px] overflow-hidden bg-white md:min-h-[880px] md:rounded-md lg:min-h-[740px]">
      <div
        key={locale}
        ref={ref}
        data-restial-booking=""
        data-location={RESTIAL.location}
        data-lang={locale}
        data-title={t('frameTitle')}
        data-height="740"
        // Clears the sticky header.
        data-scroll-offset="80"
        data-utm-source="rauxa.cat"
      />
      {/* onReady also runs on every later mount, when the script is already in
          the page and no longer scans it by itself. */}
      <Script
        key={`script-${locale}`}
        src={RESTIAL.embedUrl}
        onReady={() => window.RestialBooking?.mount(ref.current)}
      />
    </div>
  );
}
