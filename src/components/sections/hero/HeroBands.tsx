import { cn } from '@/lib/utils';
import { MASK_DURATION, STAGGER_GAP } from '@/lib/motion';
import { HeroPunch } from './HeroPunch';
import type { HeroBand, HeroBandVariant } from './types';

// The leading is what centres the bridge between the two bands, and it stops
// at 1.3: accented caps fall back to a serif the reveal mask cuts below ~1.15.
// A `size: 'lg'` punch takes the leading too, so the bridge stays centred.
// `md` opens at the mobile cap and tops out at the size `lg` opens with, so the
// scale keeps growing through tablets instead of jumping at 1024px.
const LEAD_TYPE =
  'text-[clamp(2.75rem,15vw,4.5rem)] md:text-[clamp(4.5rem,9.375vw,5.57rem)] lg:text-[clamp(1.7rem,8.7vw,8.5rem)] leading-[1.3]';

const bandVariant: Record<HeroBandVariant, string> = {
  lead: `text-white ${LEAD_TYPE}`,
  bridge:
    'text-white/60 text-[clamp(1.25rem,6.81vw,2.04rem)] md:text-[clamp(2.04rem,4.25vw,2.53rem)] lg:text-[clamp(0.9rem,3.95vw,3.87rem)] leading-[0.92]',
  punch:
    'text-[clamp(2.24rem,12.24vw,3.67rem)] md:text-[clamp(3.67rem,7.65vw,4.54rem)] lg:text-[clamp(1.42rem,7.1vw,6.7rem)]',
};

const ms = (seconds: number) => `${Math.round(seconds * 1000)}ms`;

// CSS and not Motion, like the aperture, so the copy starts on the same hold
// release instead of waiting for hydration as well. See "The hero hold" in
// CLAUDE.md.
export function HeroBands({ bands }: { bands: HeroBand[] }) {
  const ignitionDelay =
    bands.findIndex((band) => band.variant === 'punch') * STAGGER_GAP +
    MASK_DURATION;

  return (
    <h1 className="font-brand mt-6 font-normal tracking-[-0.012em]">
      {bands.map((band, i) => {
        const delay = { animationDelay: ms(i * STAGGER_GAP) };

        return (
          <span
            key={i}
            data-hero-open
            className="block [animation:var(--hero-mask)] motion-reduce:[animation:none]"
            style={delay}
          >
            <span
              data-hero-open
              className={cn(
                'block whitespace-pre-line [animation:var(--hero-rise)] motion-reduce:[animation:hero-show_300ms_var(--hero-ease)_both]',
                band.variant === 'punch' && band.size === 'lg'
                  ? LEAD_TYPE
                  : bandVariant[band.variant],
              )}
              style={delay}
            >
              {band.variant === 'punch' ? (
                <HeroPunch text={band.text} delay={ms(ignitionDelay)} />
              ) : (
                band.text
              )}
            </span>
          </span>
        );
      })}
    </h1>
  );
}
