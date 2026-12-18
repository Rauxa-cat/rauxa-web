import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['es', 'ca'],
  defaultLocale: 'es',
  localePrefix: 'always',
  // The pages emit their own `hreflang` tags (see generatePageMetadata). The
  // middleware's Link header added an `x-default` on the unprefixed URL, a
  // redirect, which contradicted the HTML's `x-default` on `/es`.
  alternateLinks: false,
  localeCookie: {
    name: 'rauxa_locale',
    maxAge: 60 * 60 * 24 * 365,
  },
  pathnames: {
    '/': '/',
    '/services': { es: '/servicios', ca: '/serveis' },
    '/rauxa-lab': { es: '/rauxa-lab', ca: '/rauxa-lab' },
    '/about': { es: '/quienes-somos', ca: '/qui-som' },
    '/contact': { es: '/contacto', ca: '/contacte' },
    '/privacy': { es: '/privacidad', ca: '/privacitat' },
    '/cookies': { es: '/cookies', ca: '/cookies' },
    '/legal-notice': { es: '/aviso-legal', ca: '/avis-legal' },
  },
});
