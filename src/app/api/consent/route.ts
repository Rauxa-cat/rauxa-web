import { consentCookie, isConsentCategories } from '@/lib/consent/consent';

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!isConsentCategories(body)) {
    return new Response(null, { status: 400 });
  }

  const secure = new URL(request.url).protocol === 'https:';
  return new Response(null, {
    status: 204,
    headers: {
      'Set-Cookie': consentCookie(
        { analytics: body.analytics, advertising: body.advertising },
        secure,
      ),
      'Cache-Control': 'no-store',
    },
  });
}
