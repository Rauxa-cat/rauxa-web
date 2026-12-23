// Inventoried in Chromium on 2026-11-09: a fresh visit and Análisis granted.
// The booking engine was checked on 2026-12-23. Re-run that check whenever a tag
// is added to GTM, or when bookings start asking for a card: Restial then loads
// Stripe in the payment step, which sets its own cookies.
export type CookieOwner =
  | 'own'
  | 'google'
  | 'meta'
  | 'metaThirdParty'
  | 'restial';
export type CookieStorage = 'cookie' | 'local';

export type CookieEntry = {
  name: string;
  owner: CookieOwner;
  storage: CookieStorage;
  key: string;
  duration: string;
};

export const COOKIE_GROUPS = [
  {
    key: 'technical',
    cookies: [
      {
        name: 'rauxa_consent',
        owner: 'own',
        storage: 'cookie',
        key: 'consent',
        duration: 'months12',
      },
      {
        name: 'rauxa_locale',
        owner: 'own',
        storage: 'cookie',
        key: 'locale',
        duration: 'months12',
      },
      {
        // next-themes writes it only once the visitor uses the theme toggle.
        name: 'theme',
        owner: 'own',
        storage: 'local',
        key: 'theme',
        duration: 'untilDeleted',
      },
    ],
  },
  {
    // Loading the frame stores nothing. The cookie is set on Restial's domain
    // once a booking is made, to show its confirmation page.
    key: 'booking',
    cookies: [
      {
        name: 'rp_booking',
        owner: 'restial',
        storage: 'cookie',
        key: 'restialBooking',
        duration: 'hours24',
      },
    ],
  },
  {
    key: 'analytics',
    cookies: [
      {
        name: '_ga',
        owner: 'google',
        storage: 'cookie',
        key: 'ga',
        duration: 'years2',
      },
      {
        // The GA4 measurement ID (G-NL6WN66QM9) without its `G-`; it changes
        // with the GA4 property the GTM tag sends to.
        name: '_ga_NL6WN66QM9',
        owner: 'google',
        storage: 'cookie',
        key: 'gaSession',
        duration: 'years2',
      },
    ],
  },
  {
    key: 'advertising',
    cookies: [
      {
        name: '_fbp',
        owner: 'meta',
        storage: 'cookie',
        key: 'fbp',
        duration: 'days90',
      },
      {
        // Only written when the visit comes from an ad click (`fbclid`).
        name: '_fbc',
        owner: 'meta',
        storage: 'cookie',
        key: 'fbc',
        duration: 'days90',
      },
      {
        name: 'fr',
        owner: 'metaThirdParty',
        storage: 'cookie',
        key: 'fr',
        duration: 'days90',
      },
    ],
  },
] as const satisfies readonly {
  key: string;
  cookies: readonly CookieEntry[];
}[];
