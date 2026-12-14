'use client';

import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence } from 'motion/react';
import {
  CONSENT_CATEGORIES,
  CONSENT_COOKIE,
  NO_CONSENT,
  type ConsentCategories,
} from '@/lib/consent/consent';
import {
  clearRejectedCookies,
  signalConsent,
  storeConsent,
} from '@/lib/consent/browser';
import { gtmLoaded } from '@/lib/analytics/gtm';
import { CookieBanner } from './CookieBanner';
import { ConsentSettingsDialog } from './ConsentSettingsDialog';

type ConsentState = { decided: boolean; categories: ConsentCategories };

type ConsentContextValue = ConsentState & {
  save: (categories: ConsentCategories) => void;
  openSettings: () => void;
};

const ConsentContext = createContext<ConsentContextValue | null>(null);

// Tags that already ran keep their scripts and timers in the page; only a
// reload leaves it with nothing but what is still granted. A grant reloads
// too when GTM is already running: its tags only fire on Initialization, which
// has passed, and one blocked there does not fire on a later consent update.
// Only the tab where the visitor saved reloads for that: another tab may hold a
// half-written form or a booking, and gets the grant on its next load.
// A rejected category's cookies go on any rejection, since they can outlive an
// earlier grant the visitor is no longer bound to.
function applyConsent(
  next: ConsentCategories,
  previous: ConsentCategories,
  { reloadOnGrant }: { reloadOnGrant: boolean },
) {
  const running = gtmLoaded();
  signalConsent(next, previous);
  clearRejectedCookies(next);
  const changed = (category: keyof ConsentCategories, granted: boolean) =>
    next[category] === granted && previous[category] !== granted;
  const withdrawn = CONSENT_CATEGORIES.some((c) => changed(c, false));
  const grantedLate =
    reloadOnGrant &&
    running &&
    CONSENT_CATEGORIES.some((c) => changed(c, true));
  if (!withdrawn && !grantedLate) return false;
  window.location.reload();
  return true;
}

export function ConsentProvider({
  initial,
  children,
}: {
  initial: ConsentCategories | null;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<ConsentState>({
    decided: initial !== null,
    categories: initial ?? NO_CONSENT,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSession, setSettingsSession] = useState(0);
  const triggerRef = useRef<HTMLElement | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const categoriesRef = useRef(state.categories);

  useEffect(() => {
    categoriesRef.current = state.categories;
  }, [state.categories]);

  // A choice made in another tab applies here too, or a withdrawal there
  // would leave GA4 running in this tab and writing its cookies back.
  useEffect(() => {
    const channel = new BroadcastChannel(CONSENT_COOKIE);
    channel.onmessage = ({ data }: MessageEvent<ConsentCategories>) => {
      if (applyConsent(data, categoriesRef.current, { reloadOnGrant: false })) {
        return;
      }
      setState({ decided: true, categories: data });
    };
    channelRef.current = channel;
    return () => channel.close();
  }, []);

  const value = useMemo<ConsentContextValue>(
    () => ({
      ...state,
      save: (next) => {
        storeConsent(next);
        channelRef.current?.postMessage(next);
        if (applyConsent(next, state.categories, { reloadOnGrant: true })) {
          return;
        }

        setState({ decided: true, categories: next });
        setSettingsOpen(false);
      },
      openSettings: () => {
        triggerRef.current =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        setSettingsSession((session) => session + 1);
        setSettingsOpen(true);
      },
    }),
    [state],
  );

  return (
    <ConsentContext value={value}>
      {children}
      <AnimatePresence>{!state.decided && <CookieBanner />}</AnimatePresence>
      <ConsentSettingsDialog
        open={settingsOpen}
        session={settingsSession}
        onOpenChange={setSettingsOpen}
        returnFocusRef={triggerRef}
      />
    </ConsentContext>
  );
}

export function useConsent() {
  const context = use(ConsentContext);
  if (!context) {
    throw new Error('useConsent must be used within a ConsentProvider');
  }
  return context;
}
