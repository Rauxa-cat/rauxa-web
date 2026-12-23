export const CONSENT_COOKIE = 'rauxa_consent';

// Bump it when the categories or the vendors behind them change: a stored
// choice with another version counts as undecided and the banner comes back.
export const CONSENT_VERSION = 3;

export const CONSENT_MAX_AGE = 60 * 60 * 24 * 365;

export type ConsentCategories = { analytics: boolean; advertising: boolean };

export const CONSENT_CATEGORIES = [
  'analytics',
  'advertising',
] as const satisfies readonly (keyof ConsentCategories)[];

export type StoredConsent = ConsentCategories & {
  version: number;
  date: string;
};

export const NO_CONSENT: ConsentCategories = {
  analytics: false,
  advertising: false,
};
export const ALL_CONSENT: ConsentCategories = {
  analytics: true,
  advertising: true,
};

export const isConsentCategories = (
  value: unknown,
): value is ConsentCategories =>
  typeof value === 'object' &&
  value !== null &&
  CONSENT_CATEGORIES.every(
    (category) =>
      typeof (value as Record<string, unknown>)[category] === 'boolean',
  );

export const needsGtm = ({ analytics, advertising }: ConsentCategories) =>
  analytics || advertising;

export function parseConsent(raw: string | undefined): StoredConsent | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(decodeURIComponent(raw));
    if (
      typeof value !== 'object' ||
      value === null ||
      !('version' in value) ||
      value.version !== CONSENT_VERSION
    ) {
      return null;
    }
    const { analytics, advertising, date } = value as Partial<StoredConsent>;
    return {
      version: CONSENT_VERSION,
      date: typeof date === 'string' ? date : '',
      analytics: analytics === true,
      advertising: advertising === true,
    };
  } catch {
    return null;
  }
}

export function serializeConsent(categories: ConsentCategories): string {
  const stored: StoredConsent = {
    version: CONSENT_VERSION,
    date: new Date().toISOString(),
    analytics: categories.analytics,
    advertising: categories.advertising,
  };
  return encodeURIComponent(JSON.stringify(stored));
}

export const consentCookie = (categories: ConsentCategories, secure: boolean) =>
  `${CONSENT_COOKIE}=${serializeConsent(categories)}; Path=/; Max-Age=${CONSENT_MAX_AGE}; SameSite=Lax${secure ? '; Secure' : ''}`;

const signal = (granted: boolean) => (granted ? 'granted' : 'denied');

// Publicidad only covers the Meta pixel, so it grants a custom type that the
// pixel's GTM tag requires; Google's ad signals have no category and stay denied.
export const consentSignals = ({ analytics, advertising }: ConsentCategories) =>
  ({
    analytics_storage: signal(analytics),
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    meta_storage: signal(advertising),
  }) as const;
