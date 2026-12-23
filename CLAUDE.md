# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Rauxa (`rauxa.cat`) is the website for **RAUXA**, a gastronomic and cultural community based in Barcelona. They organize experiential events where gastronomy, music, and art converge. They also run **RAUXA LAB**, their restaurant in Sant Cugat del Vallès (`/rauxa-lab`). It is a place, not a service: it has its own nav link and a band on the home and on `/about` (`LabTeaser`, in `sections/shared/`), and stays out of the service lists. The services are the dessert show (*Show del postre*), collaborations with brands and artists, full event production, and catering.

The site is a Next.js 16 app with two locales — **`es`** (default) and **`ca`** (Catalan) — deployed to Vercel. Service requests go through an on-site dialog (see "Service request flow"); the service ids live in `src/lib/content/services.ts`. Contact email is `info@rauxa.cat`.

## Commands

```bash
pnpm dev        # start dev server
pnpm build      # production build
pnpm lint       # eslint
pnpm format     # prettier --write .
```

No test suite is configured.

## Architecture

### Routing & i18n

All pages live under `src/app/[locale]/`. Locale detection and redirect is handled by next-intl's middleware in `src/proxy.ts` (Next 16's name for `middleware.ts`; it is the default export). Localized pathnames are defined in `src/i18n/routing.ts`, e.g. `/services` → `/es/servicios` or `/ca/serveis`. When adding a new page, register its localized paths there.

`localePrefix` is `'always'`, so an unprefixed path only works if the proxy sees it: `/rauxa-lab?utm_source=...` gets a 307 to `/es/rauxa-lab` (or `/ca/...` from the `rauxa_locale` cookie or `Accept-Language`) with the query kept. The matcher therefore runs on every path except `api`, `_next`, `_vercel` and anything with a dot. Do not narrow it back to `/` plus `/(es|ca)/:path*`: links shared without a prefix, like the ones posted on Instagram, then 404. The 307 is deliberate, because the target depends on the visitor and a cached 308 would pin the first locale.

The 404 is `NotFoundSection` (`sections/not-found/`). An unknown path under a locale only
reaches `[locale]/not-found.tsx`, with the header, footer and its language, because
`[locale]/[...rest]` matches it and calls `notFound()`; without that catch-all it falls through
to `app/not-found.tsx`, which only serves the paths the proxy skips and mounts the providers
itself. Those paths (`/foo.php`) reach it because the `[locale]` layout calls `notFound()` for a
segment that is not a locale, and a segment's own `not-found.tsx` does not catch what its layout
throws. Both files are needed: dropping the root one serves Next's unbranded 404 there, and
folding everything into it loses the locale layout without fixing the empty HTML below.

Next 16.2.6 does not server-render a 404 raised by `notFound()`: it sends a bare
`<html id="__next_error__">` shell with the 404 status and the `noindex`, and React builds the
whole tree in the browser, so without JS the page is blank. A minimal app reproduces it. Two dev
console errors follow from it and are expected: "Encountered a script tag" (the hero hold
script, created client-side) and "'CatchAll' cannot have a negative time stamp" (a bug in
React's Server Components performance track, absent from production builds). After a Next
upgrade, `curl` a 404 to check whether the HTML now arrives rendered.

Navigation and links must use `@/i18n/navigation` (`Link`, `useRouter`, etc.) — never Next.js's built-in ones — so locale is preserved automatically.

### Layout layers

Two nested layouts:
- `src/app/layout.tsx` — sets `<html lang>`, loads the three custom fonts, mounts `<Analytics>` and `<SpeedInsights>`.
- `src/app/[locale]/layout.tsx` — wraps everything in `<NextIntlClientProvider>`, renders `<SiteHeader>`, `<Footer>`, and `<Toaster>`, and mounts `<ServiceRequestProvider>` around the page.

### Fonts

Three CSS variables are available globally:
- `--font-rauxa-primary` → AlfredinoSemirounded (brand/headings)
- `--font-rauxa-secondary` → VT323 (accent)
- `--font-rauxa-body-inter` → Inter (body text)

AlfredinoSemirounded carries no accented glyph, so every `È À Í Ñ Ç` in a heading
falls back to the system serif; it shows in the `ca` copy. That fallback's ink also
rises above Alfredino's ascender, which is what puts a floor under the `leading-*`
of any heading inside a reveal mask.

Alfredino and VT323 ship as WOFF2 subsets (Latin, Latin Extended-A, general
punctuation and arrows). A character outside those ranges falls back to the system
font. To regenerate one from its original TTF (in git history), use fontTools:

```bash
pyftsubset VT323-Regular.ttf --flavor=woff2 --layout-features='*' \
  --unicodes='U+0000-017F,U+0237,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+25C6,U+FEFF,U+FFFD'
```

### Translations

Translation strings live in `messages/es.json` and `messages/ca.json`. Server components use `getTranslations()`; client components use `useTranslations()`. Error message keys in `contactSchema` (e.g. `'errors.name.tooShort'`) map directly to translation keys and are resolved in the form component.

### Component structure

```
src/components/
  ui/          # shadcn/ui primitives (do not edit directly)
  site/        # Header, Footer, Nav, Logo, LanguageSelector, ScrollProgress, ServicesTicker
  sections/    # per-page section components; sections/shared/ holds the ones several pages reuse
  motion/      # animation primitives (see Animations)
  contact/     # contact details and social links, shared by the contact page and the footer
  forms/       # form parts shared by the contact form and the service request form
  service-request/  # the service request dialog, its trigger and the detonation entrance
  icons/       # custom SVG icon components
```

`sections/shared/RowIndex` is the VT323 index label for editorial rows (the `/about` projects and
the 404 links); number a new row list with it rather than styling the digits again.

Static content (nav links, services, team members, contact details, the company, the RAUXA LAB address and menu) is defined as data in `src/lib/content/`.
Hooks live in `src/hooks/` (`useContactSubmit`, `useReducedMotion`).

### Animations

Animations use [Motion](https://motion.dev) (`motion/react`), not CSS keyframes. The
previous scroll-driven pattern relied on `animation-timeline: view()`, which Firefox
does not support, so those reveals never ran there. The keyframes left in
`src/app/globals.css` are the services ticker marquee and the hero entrance (the
aperture and the copy), which belongs to the first paint (see "The hero hold").

`MotionProvider` (mounted in `src/app/[locale]/layout.tsx`) wraps the app in
`LazyMotion` with `domAnimation` and `strict`. **Use `m.*`, never `motion.*`**:
`strict` throws on the latter, which is what keeps the full bundle out.

Shared easing and spring tokens live in `src/lib/motion.ts`, along with `maskIn`, the
mask-wipe variant; read from those rather than hardcoding a curve or a variant.

Primitives in `src/components/motion/`:

| Component | Use for |
|---|---|
| `Reveal` | `RevealList` / `RevealItem` (clip-path wipe from the left), `FadeIn` |
| `MaskReveal` | Top-to-bottom mask reveal for headings; `delay` staggers stacked lines |
| `Parallax` | `ParallaxScene` + `ParallaxLayer` for scroll-linked `y` / `scale` / `opacity` |
| `Stagger` | `Stagger` / `StaggerItem`, plus `staggerContainer` for non-div containers |
| `Sequence` | `Sequence` + `SequenceFade` / `SequenceMask`: one viewport trigger for parts that sit apart in the layout (a chapter's date rail and its column). `SectionHeader` is built on it |
| `Details` | `Details` + `DetailsBody`: a `<details>` whose body eases open and closed in CSS alone (grid rows plus a `::details-content` transition); native toggle without JS |

Button hover/press is not a Motion primitive: it lives in the base of
`buttonVariants`, gated behind `motion-safe:`, so every `<Button>` gets it for free.

Anything that clips while it moves (`RevealItem`, `MaskReveal`, `SequenceMask`,
`HeroBands`) has to stop clipping when the move lands: Motion leaves its last frame
in place, and a mask that stays on shears tall glyphs and cuts the glows callers
hang off the revealed element. `useUnclip` is the shared switch; `HeroBands`, which
is CSS, gets the same from a mask animation that only fills backwards.

Motion serializes each `initial` state into the server HTML as an inline style, and
with scripts off nothing runs to clear it. Every primitive that ships hidden carries
a `NOJS` attribute (`src/lib/motion.ts`), and the root layout serves `NO_JS_CSS`
inside `<noscript>`, which is the only place it can apply. Add the attribute to any
new primitive that hides itself, or the page ships that part blank.

Two rules when adding an effect:

- **Never branch rendered output on the reduced-motion preference.** The server
  cannot know it, so a render-time branch serves one tree and hydrates another,
  and React throws the whole subtree away. `MotionProvider` sets
  `MotionConfig reducedMotion="user"`, which snaps transform and layout values
  instantly for those visitors, so write *one* set of keyframes and always give it
  an `opacity` leg: that leg is what degrades the effect to a plain fade.
  Non-transform properties (`clip-path`) need a `motion-reduce:` utility instead.
  Where the preference really has to reach render (a scroll-linked `style`, a
  class, whether a decoration mounts at all) use `@/hooks/useReducedMotion`, which
  reads `false` until hydration and then stays live; never Motion's own
  `useReducedMotion`. Pin those values to identity rather than dropping them:
  Motion stops writing a removed `style` entry but never clears what it wrote.
- **Keep sections as server components.** Animation goes in a `'use client'` child
  that receives data through props, so pages keep fetching translations on the
  server (see `GallerySection` → `GalleryStrip`).

`ParallaxScene` publishes one scroll progress to every layer beneath it, so sibling
layers share a timeline instead of each measuring its own box. Layers that translate
or zoom an image need slack around it, or the movement exposes an empty edge: the
hero photo sits in an `-inset-[6%]` bleed wrapper. Change a crop and that slack has
to move with it. A layer inside a scene must not open a scroll subscription of its
own, which is why `ParallaxLayer` splits into two components: `offset`, `container`
and `axis` only mean anything on the standalone one.

`GalleryStrip` sizes its cards entirely in CSS (`--card-w` and friends, in `svh`)
and moves the row through one unitless custom property. Nothing there is measured:
a JS fallback has to guess a viewport for the server render, and re-measuring
`innerHeight` on resize slides the strip sideways every time a mobile URL bar
collapses. Both the pinned scene and the reduced-motion strip are always rendered
and CSS picks between them, so the six viewport heights the pin needs never appear
or vanish under someone who has already been scrolled back into the page. The hidden
half costs no bytes: a lazy image that is never laid out never loads.

#### The hero hold

The hero entrance is the one that is CSS and not Motion, because it belongs to the
first paint: driven from JS it would only start at hydration, and until the bundle
landed the photo band would sit frozen, which reads as a page that failed. The copy
(`HeroBands`, `HeroPunch`, `HeroFade`) was on Motion once, and on a slow phone it
arrived seconds after the photo and pushed the LCP to ~6s. Every layer runs off the
`--hero-*` tokens (see `globals.css`) and carries its resolved state as its base
style, so `motion-reduce` and a visitor with no JS both land on the finished hero;
each element sets its own `animation-delay`.

Because it starts on style resolution alone, it can spend its whole travel on an
empty frame and be over before the photo arrives. So it is paused, via
`data-hero-hold` on `<html>`, until the photo can be painted. There are **two ways
into a hero page** and both need the hold. Each one has its own implementation, both
in `sections/hero/hold.ts`: the inline script (`HERO_HOLD_SCRIPT`) and
`holdUntilDecoded`. They share the attribute, the 2.5s stall budget and the `heroHeld`
expando, so a change to one has to be mirrored in the other.

| Entry | Arms the hold | Why the other one cannot do it |
|---|---|---|
| Cold document | the script, at parse | An effect only runs at hydration, long after the first paint. |
| Client navigation | `HeroHold` layout effect, calling `holdUntilDecoded` | A `<script>` only executes when the parser reaches it. React creates the node without running it, and dev-warns. |

On a cold load `HeroHold` also runs `holdUntilDecoded` when it hydrates. If the
script has already released, the expando makes it do nothing; if the hold is still in
flight (the `heroRelease` expando, or `window.__rauxaHeroHold` before
`DOMContentLoaded`), it leaves the release to the script instead of arming a second
`decode()` and stall timer, which would count from hydration. The script's release
runs once, so a `decode()` landing after the stall cannot lift a later page's hold.

The script lives in the root layout, not in the hero, because Next does not
re-render layouts across a client navigation; move it back into `HeroAperture` and
React recreates a script node that never runs. It sits first in `<body>`, ahead of
the hero markup, so the release waits for `DOMContentLoaded` to find
`img[data-hero-photo]`. Every page therefore holds until `DOMContentLoaded`,
including the ones with no hero, where the release then fires and the
`[data-hero-hold] [data-hero-open]` rule had nothing to match anyway. On release it
marks the photo with a `heroHeld` expando, which is how the effect knows not to
re-pause an animation already halfway through. An expando rather than an attribute,
because the script runs before hydration and React treats an unexpected attribute as
a mismatch.

Every animated layer of the copy carries `data-hero-open` too, so the same rule
pauses it and the words and the photo start on one beat. The punch's halo animates
from an opacity of 0.01, never 0: LCP records an element at its first paint, and a
halo first painted at ignition, unclipped and full size, became the page's LCP a
second after the entrance.

### Contact form flow

`ContactForm` (client) → `useContactSubmit` hook → `POST /api/contact` → rate-limit check (Upstash Redis, 5 req / 10 min sliding window per IP) → Zod validation → Brevo transactional email via `BREVO_CONTACT_TEMPLATE_ID`.

The `company` field is a honeypot: if it's filled in, the API silently returns `200 OK` without sending an email.

`ContactForm` declares `method="post"`. It is server-rendered and stays visible without
scripts, and the browser then submits it natively: as a GET it would put the visitor's details
in the URL, history and logs. It still sends nothing without JS. The service request form needs
no such attribute, because its dialog only ever renders after hydration.

All three API routes (`/api/contact`, `/api/service-request`, `/api/join`) run through
`handleFormPost` (`src/lib/http/`), so they share the rate limit bucket, the honeypot and the
error keys under `contact.form`.

The email HTML lives only in Brevo, not in the repo. What the code owns is the `params`
each template reads, so renaming or adding a field means editing the template in Brevo too:

| Template | `params` |
|---|---|
| `BREVO_CONTACT_TEMPLATE_ID` | `name`, `email`, `phone` (`-` when empty), `subject`, `message` |
| `BREVO_SERVICE_TEMPLATE_ID` | `name`, `email`, `phone` (`-` when empty), `service` (Spanish title), `message` |
| `BREVO_JOIN_TEMPLATE_ID` | `name`, `email`, `phone` (`-` when empty), `intent` (Spanish label), `message` |

The templates share one look (black header with an electric rule, pearl message block);
change them together.

### Join form flow

`JoinForm` (the "Forma parte de RAUXA" section closing `/about`) → `useContactSubmit` →
`POST /api/join` → Brevo via `BREVO_JOIN_TEMPLATE_ID`. The four intents live in
`src/lib/content/join.ts`; their labels, in `about.join.options`, go to the email in Spanish.
Unlike the other two forms it shows visible labels instead of placeholders. It declares
`method="post"` for the same reason as `ContactForm` (see "Contact form flow").

### Service request flow

`ServiceRequestTrigger` (every service row, home and `/services`) → `ServiceRequestProvider`
→ `ServiceRequestDialog` → `useContactSubmit` → `POST /api/service-request` → Brevo
transactional email via `BREVO_SERVICE_TEMPLATE_ID`, with the service title in Spanish.

- Both lists render the shared `ServiceRow`, `compact` on the home and `large` on `/services`;
  the whole row is the trigger.
- The trigger is a real `Link` to `/contact`. It only turns into a dialog opener once
  hydrated and inside the provider, so no-JS visitors and modified clicks still reach a form.
- The dialog chunk (form, Zod, the detonation) is a plain dynamic `import()` whose component
  the provider keeps in state. Not `next/dynamic`: a lazy component suspends on its first
  render even with the chunk loaded, and React holds that reveal for ~300ms. It is preloaded
  on the trigger's hover or focus and, since a phone has neither before the tap, when a row
  nears the viewport, at idle. If the chunk fails, the tap falls through to `/contact`. After
  the first open the dialog stays mounted, which is what keeps a closed dialog's draft; each
  open only swaps the preselected service.
- `useContactSubmit` returns the error message instead of toasting it: Radix hides
  everything outside a modal from assistive tech, so the dialog shows errors inline and
  raises the success toast only after its exit animation completes.
- The entrance is a detonation of the isotype (`IsotypeIcon`, traced from `design/isotip.png`):
  it charges at the centre, bursts over the panel with a shockwave and sparks, and leaves the
  panel behind. Its glows are gradients, never `filter: drop-shadow`: a filter on a layer that
  scales is recomputed every frame at the scaled size, and it cost a third of the frames on a
  mid-range phone. Each growing layer is laid out at its largest size and scaled *down* with
  `will-change`, so it is rasterised once; scaled up, Chrome repaints it at every new scale.
  Below `sm` it mounts half the sparks and one shockwave, peaks at 4.5x instead of 8x, and the
  overlay drops its backdrop blur, which is redone every frame the blast moves over it. The
  panel lands at `PANEL`, a beat after `IMPACT`, so their heaviest frames do not coincide.
  The blast, the screen flash and the panel flicker do not mount under reduced motion (the dialog only renders after hydration, so the preference is real by then); the
  frame and the panel keep an opacity leg and degrade to a fade.

### RAUXA LAB map

`/rauxa-lab` shows the restaurant on a MapLibre map drawn from a self-hosted Protomaps
extract: no key, and no visitor request leaves the domain. Everything it loads lives in
`public/maps/`:

| Path | Contents | Source |
|---|---|---|
| `sant-cugat.pmtiles` | Vector tiles for Sant Cugat, z0 to z15 | `pmtiles extract` from a daily Protomaps build |
| `fonts/` | Noto Sans glyphs, Latin ranges only | `protomaps/basemaps-assets` |
| `sprites/` | v4 `light` and `dark` icon sheets | `protomaps/basemaps-assets` |
| `maplibre/` | The worker and its shared chunk (gitignored) | `scripts/copy-maplibre-worker.mjs`, run by `pnpm dev` and `pnpm build` |

- **Worker.** MapLibre 6 locates its worker through `import.meta.url`, which inside a
  Next bundle comes out as `new Worker('')`: no error, and a map that never requests a
  tile. Emitting it as an asset does not work either, because the worker imports a sibling
  chunk. Following MapLibre's own Turbopack recipe, both files are copied out of
  `node_modules` and `MapCanvas` calls `setWorkerUrl`. That copy is why the map packages
  are pinned to exact versions.
- **Extract.** `MAP_BOUNDS` in `mapStyle.ts` is the bbox the extract was cut with; change
  one and the other has to follow, or panning runs into bare background. To refresh the
  street data:

  ```bash
  pmtiles extract https://build.protomaps.com/<YYYYMMDD>.pmtiles public/maps/sant-cugat.pmtiles \
    --bbox=2.055,41.455,2.125,41.495 --maxzoom=15
  ```

  Builds are listed in `https://build-metadata.protomaps.dev/builds.json`. The current
  extract is tile schema 4.15.2, which `@protomaps/basemaps` 5.7.2 renders; check the
  schema still matches before swapping in a newer build.
- **Glyphs.** Only the `0-255`, `256-511`, `512-767`, `7680-7935` and `8192-8447` ranges
  are hosted. A character outside them has nothing to draw; add its range file if a label
  ever needs one.
- **Theme.** The map follows `resolvedTheme` and swaps between two flavors built from the
  brand palette with `setStyle`, on the same map instance. Labels are Catalan in both
  locales, matching the street signs and the address.
- **Loading.** `LabMap` renders an empty frame and mounts the `next/dynamic` canvas only
  once it comes within 400px of the viewport. With scripts off the frame is hidden
  (`NOJS.hide`), leaving the address and the directions link.

### Metadata

Use `generatePageMetadata()` from `src/lib/metadata.ts` for per-page SEO. It builds the title,
canonical, `hreflang` alternates, Open Graph (with `og:url` and `og:locale`) and Twitter tags from
`metadata.<page>` in the messages; `ogTitle` and `ogDescription` are optional there. A page must
emit all of them itself, because Next replaces a parent's `openGraph` whole instead of merging it.
Pass `absoluteTitle` when the title already carries the brand, or the `%s · RAUXA` template repeats it.

Structured data (JSON-LD) is built in `src/lib/structuredData.ts` and rendered with
`components/seo/JsonLd`: the `Organization` and `WebSite` graph in the locale layout, a
`Restaurant` on `/rauxa-lab` and the service `ItemList` on `/services`. Page nodes point at the
organization by `@id` rather than repeating it. The restaurant's phone and hours come from
`LAB` in `src/lib/content/lab.ts`, copied from its Google Maps listing; change them there and on
Google together. Its `image` is the generic OG image until the restaurant photos arrive.

`src/app/sitemap.ts` keeps a hand-set `lastModified` per page. **Any change a visitor or a crawler
can see on a page (a section, its copy, its metadata or its JSON-LD) must bump that page's date in
the same PR**, including changes to shared parts, which bump every page that renders them. It has
been forgotten more than once. A new page also needs its entry there, besides `routing.ts`.

### Cookie consent

GTM only loads once Análisis or Publicidad is granted (`needsGtm`): nothing reaches Google
or Meta before consent, not even the request for `gtm.js`. With `NEXT_PUBLIC_GTM_ID` set, the inline script in the root
layout (`consentScript`, `src/lib/analytics/gtm.ts`) always writes the `default` (every
signal `denied`) and, for a stored choice, the `update`. `gtm.js` then comes from the root
layout when the stored choice grants either category, or from `loadGtm()` when the visitor
grants one mid-visit. Either way GTM starts with the final consent state, so its Initialization is
the one place tags fire. Publicidad alone therefore also sends a request to Google for
`gtm.js`, which is why the privacy policy names Google Tag Manager among Google's services. On a 404 the root layout is built in the browser and its inline script
never runs, so `consentScript` is guarded to run once and also travels with the GTM
script and `bootConsent()`. Without the variable there is no GTM and no signals; the banner
still works.

The choice lives in the first-party cookie `rauxa_consent` (`src/lib/consent/consent.ts`):
JSON with `version`, `date`, `analytics` and `advertising`, kept 12 months whether the visitor accepts or
rejects. Nothing is stored on the server. It is written from script and then set again by
`POST /api/consent`, because Safari caps a cookie written from script at 7 days. A stored `version` other than `CONSENT_VERSION`
counts as undecided, so bumping it brings the banner back for everyone.

There are three categories: Técnicas (always on), Análisis (GA4)
and Publicidad (the Meta pixel, ID `3413170595498738`, with URL-based conversions only).
There are no Google Ads conversions or remarketing, and consent must not be asked for a
purpose that does not exist. A new tag or category means its cookies in the policy, the
privacy policy's recipients and transfers, and a bumped `CONSENT_VERSION`.

- **Server decides.** `Consent` (in both the locale layout and the root `not-found`) reads
  the cookie with `getConsent()` (`src/lib/consent/server.ts`) and seeds
  `ConsentProvider`, so a visitor who already chose never receives the banner. The root
  layout reads it too, to write the stored `update` and decide whether to load GTM.
- **Signals.** `analytics_storage` comes from Análisis, and Publicidad grants the custom
  type `meta_storage` (`consentSignals`). `ad_storage`, `ad_user_data` and
  `ad_personalization` stay `denied`: Publicidad only covers the Meta pixel, and granting
  them would let Google's tags use ad storage and personalisation that no category asks for.
- **Client.** `useConsent()` exposes `decided`, `categories`, `save` and `openSettings`.
  `save` writes the cookie, sends `gtag('consent','update')` and, when the choice grants a
  category, loads GTM. Any rejection deletes that category's first-party cookies (`_ga`,
  `_ga_*`, `_gid`; `_fbp`, `_fbc`) on the host and every parent domain. Withdrawing a grant
  reloads, since the tags that already ran stay in the page, and so does a grant made while
  GTM is already running: its Initialization has passed, and a tag blocked there does not
  fire later. The choice reaches the site's other open tabs over a `BroadcastChannel`; they
  reload on a withdrawal but not on a grant, which they pick up on their next load, so a
  half-written form or a booking there survives.
- **Banner and dialog.** «Aceptar» and «Rechazar» share variant and size, as the AEPD
  requires; keep them equal. The dialog's three buttons share a variant too. Both openers
  outside the banner (footer, `/cookies`) are `CookieSettingsButton`. The banner and those
  buttons carry `NOJS.hide`: without scripts there is no choice to make.
- **Booking engine.** Restial's booking frame on `/rauxa-lab` stores nothing when it loads and
  brings no third parties, so it needs no category and mounts for everyone (`BookingFrame`).
  Restial's `embed.js` creates the iframe and resizes it. Restial only lets the origins listed
  in its dashboard frame the page (Motor web, «Insertar en tu web»), so previews and localhost
  get a refused frame; the external link beside the title works everywhere, also without JS. If
  bookings start asking for a card, Restial loads Stripe in the payment step: review the
  cookie inventory then.
- **For the next branch.** Gate anything that needs a category on `useConsent().categories`
  in the client or `getConsent()` on the server.
- **GTM side.** The GA4 tag requires `analytics_storage` and the Meta pixel the custom type
  `meta_storage` as additional consent, and both fire on "Initialization - All Pages" only, once per page. No custom consent event is needed.
  Loading GTM before consent would need one, and with "Once per page" GA4 did not fire on
  it in Tag Assistant once its Initialization attempt had been blocked.

### Cron

`/api/cron/keep-alive` runs daily (see `vercel.json`) to keep the Upstash Redis instance warm. It is secured with a `Bearer` token from `CRON_SECRET`.

### Required environment variables

```
BREVO_API_KEY
BREVO_CONTACT_TEMPLATE_ID
BREVO_SERVICE_TEMPLATE_ID
BREVO_JOIN_TEMPLATE_ID
BREVO_SENDER_EMAIL
BREVO_SENDER_NAME      # optional, defaults to "RAUXA web"
CONTACT_TO_EMAIL
UPSTASH_REDIS_REST_URL
UPSTASH_REDIS_REST_TOKEN
CRON_SECRET
NEXT_PUBLIC_GTM_ID     # optional, GTM-TN24N474; without it GTM is not loaded
```

## Skills

Skills are in `.claude/skills/`. Read the relevant skill file before starting work on tasks that match — don't skip this step.

| When working on… | Read this skill |
|---|---|
| React components, data fetching, performance, bundle size | `.claude/skills/react-best-practices/SKILL.md` |
| Next.js file conventions, RSC boundaries, routing, metadata | `.claude/skills/next-best-practices/SKILL.md` |
| Next.js caching, `unstable_cache`, revalidation | `.claude/skills/next-cache-components/SKILL.md` |
| Tailwind CSS, responsive design, layout | `.claude/skills/tailwind-css-patterns/SKILL.md` |
| TypeScript types, generics, utility types | `.claude/skills/typescript-advanced-types/SKILL.md` |
| Forms with react-hook-form | `.claude/skills/react-hook-form/SKILL.md` |
| Component composition, patterns, abstractions | `.claude/skills/composition-patterns/SKILL.md` |
| UI design, visual design decisions | `.claude/skills/frontend-design/SKILL.md` |
| Accessibility (a11y) | `.claude/skills/accessibility/SKILL.md` |
| SEO, Open Graph, structured data | `.claude/skills/seo/SKILL.md` |
| API routes, server actions, Node.js backend | `.claude/skills/nodejs-backend-patterns/SKILL.md` |
| Node.js general best practices | `.claude/skills/nodejs-best-practices/SKILL.md` |
| Deploying to Vercel, vercel.json, env vars | `.claude/skills/deploy-to-vercel/SKILL.md` |
| Upgrading Next.js | `.claude/skills/next-upgrade/SKILL.md` |
