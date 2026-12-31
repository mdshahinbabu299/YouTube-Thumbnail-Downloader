/**
 * Cloudflare Pages Function: GET /api/thumb?id={VIDEO_ID}&q={SIZE}
 *
 * Fetches a single YouTube thumbnail and returns it as a file download.
 * This is NOT an open proxy: the upstream URL is built only from a validated
 * 11-character video ID and a fixed whitelist of sizes on img.youtube.com.
 *
 * Optional env var BLOCKED_IDS: comma-separated video IDs to refuse
 * (used to honor DMCA / rights-holder requests). Returns 451 for those.
 */

const ID_RE = /^[\w-]{11}$/;
const SIZES = new Set(['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault']);
const UPSTREAM = 'https://img.youtube.com/vi';

function textResponse(status, message, extra = {}) {
  return new Response(message, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extra,
    },
  });
}

function blockedIds(env) {
  const raw = (env && env.BLOCKED_IDS) || '';
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
}

/**
 * Shared handler (also used by the local dev server).
 * @param {Request} request
 * @param {Record<string, string>} env
 * @returns {Promise<Response>}
 */
export async function handleThumbRequest(request, env = {}) {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    return textResponse(405, 'Method not allowed', { Allow: 'GET, HEAD' });
  }

  const params = new URL(request.url).searchParams;
  const id = params.get('id') || '';
  const q = params.get('q') || '';

  if (!ID_RE.test(id) || !SIZES.has(q)) {
    return textResponse(400, 'Bad request: expected ?id={11-char video ID}&q={maxresdefault|sddefault|hqdefault|mqdefault}');
  }

  if (blockedIds(env).has(id)) {
    return textResponse(451, 'This thumbnail is unavailable due to a rights-holder request.');
  }

  let upstream;
  try {
    upstream = await fetch(`${UPSTREAM}/${id}/${q}.jpg`, {
      method: 'GET',
      redirect: 'follow',
      // Cloudflare edge cache hint (ignored outside Workers).
      cf: { cacheEverything: true, cacheTtl: 86400 },
    });
  } catch {
    return textResponse(502, 'Could not reach YouTube. Please try again.');
  }

  // YouTube answers missing sizes with 404 + a 120x90 gray placeholder.
  if (upstream.status === 404) {
    return textResponse(404, 'This thumbnail size does not exist for this video.');
  }
  const type = upstream.headers.get('Content-Type') || '';
  if (!upstream.ok || !type.startsWith('image/')) {
    return textResponse(502, 'YouTube returned an unexpected response. Please try again.');
  }

  const headers = new Headers({
    'Content-Type': 'image/jpeg',
    'Content-Disposition': `attachment; filename="${id}-${q}.jpg"`,
    'Cache-Control': 'public, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
  });
  const length = upstream.headers.get('Content-Length');
  if (length) headers.set('Content-Length', length);

  return new Response(method === 'HEAD' ? null : upstream.body, { status: 200, headers });
}

export async function onRequest(context) {
  return handleThumbRequest(context.request, context.env);
}
