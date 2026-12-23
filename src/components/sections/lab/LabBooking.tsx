import { getLocale, getTranslations } from 'next-intl/server';
import { LAB } from '@/lib/content/lab';
import { NOJS } from '@/lib/motion';
import { SectionHeader } from '../shared/SectionHeader';
import { SectionShell } from '../shared/SectionShell';
import { ArrowIcon } from '@/components/icons/ArrowIcon';
import { BookingFrame } from './BookingFrame';

export async function LabBooking() {
  const [t, locale] = await Promise.all([
    getTranslations('lab.booking'),
    getLocale(),
  ]);
  const bookingUrl = LAB.bookingUrl(locale);

  return (
    <SectionShell id={LAB.anchors.booking}>
      <div className="mx-auto max-w-page px-6">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionHeader
            hairline
            size="lg"
            eyebrow={t('eyebrow')}
            title={
              <>
                <span className="block">{t('title')}</span>
                <span className="block text-primary">
                  {t('titleHighlight')}
                </span>
              </>
            }
            description={<p>{t('description')}</p>}
          />

          {/* Also the way in without scripts, or when the visitor's browser
              blocks the third-party frame. */}
          <a
            href={bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group font-accent inline-flex w-fit items-center gap-3 text-[clamp(1.1rem,1.6vw,1.4rem)] tracking-[0.2em] text-blue-ink uppercase"
          >
            {t('openExternal')}
            <ArrowIcon animate />
          </a>
        </div>

        {/* Edge to edge on a phone: the booking page has its own margins.
            Without scripts the panel stays empty, so it is hidden. */}
        <div className="-mx-6 mt-12 md:mx-0 md:mt-16" {...NOJS.hide}>
          <BookingFrame />
        </div>
      </div>
    </SectionShell>
  );
}
