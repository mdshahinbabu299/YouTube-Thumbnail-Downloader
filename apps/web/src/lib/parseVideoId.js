/**
 * Extract an 11-character YouTube video ID from a URL, share text, or bare ID.
 *
 * Supported:
 *   dQw4w9WgXcQ
 *   https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s
 *   https://m.youtube.com/watch?v=…   https://music.youtube.com/watch?v=…
 *   https://youtu.be/dQw4w9WgXcQ?si=abc
 *   https://www.youtube.com/shorts/dQw4w9WgXcQ
 *   https://www.youtube.com/embed/dQw4w9WgXcQ   (also youtube-nocookie.com)
 *   https://www.youtube.com/live/dQw4w9WgXcQ   /v/…   /e/…
 *   https://www.youtube.com/attribution_link?u=/watch%3Fv%3DdQw4w9WgXcQ
 *   youtube.com/watch?v=…   (no protocol)
 *   "Check this out https://youtu.be/dQw4w9WgXcQ"   (share text)
 *
 * @param {string} input
 * @returns {string|null} the video ID, or null if none was found
 */
export const VIDEO_ID_RE = /^[\w-]{11}$/;

const YT_HOSTS = new Set([
  'youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'gaming.youtube.com',
  'youtube-nocookie.com',
  'youtu.be',
]);

const PATH_PREFIXES = ['shorts', 'embed', 'live', 'v', 'e'];

export function parseVideoId(input) {
  if (typeof input !== 'string') return null;
  let value = input.trim();
  if (!value) return null;

  // Bare video ID.
  if (VIDEO_ID_RE.test(value)) return value;

  // Share text: pick the first token that looks like a YouTube URL.
  if (/\s/.test(value)) {
    const token = value.split(/\s+/).find((t) => /youtu\.?be|youtube/i.test(t));
    if (!token) return null;
    value = token;
  }

  // Strip wrapping characters people sometimes copy along with links.
  value = value.replace(/^[<("']+|[>)"'.,;]+$/g, '');

  if (!/^[a-z][a-z\d+.-]*:\/\//i.test(value)) value = `https://${value}`;

  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (!/^https?:$/.test(url.protocol)) return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  if (!YT_HOSTS.has(host)) return null;

  const segments = url.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be') {
    return clean(segments[0]);
  }

  // /watch?v=ID
  const v = url.searchParams.get('v');
  if (v && segments[0] === 'watch') return clean(v);

  // /shorts/ID, /embed/ID, /live/ID, /v/ID, /e/ID
  if (segments.length >= 2 && PATH_PREFIXES.includes(segments[0])) {
    return clean(segments[1]);
  }

  // /attribution_link?u=/watch%3Fv%3DID%26feature%3Dshare
  const u = url.searchParams.get('u');
  if (segments[0] === 'attribution_link' && u) {
    try {
      const inner = new URL(u, 'https://www.youtube.com');
      return clean(inner.searchParams.get('v'));
    } catch {
      return null;
    }
  }

  // Any other YouTube page that still carries ?v=ID (e.g. /watch_videos, /oembed).
  if (v) return clean(v);

  return null;
}

function clean(candidate) {
  if (!candidate) return null;
  // Exactly 11 ID characters, optionally followed by junk that is not an ID character.
  const match = /^([\w-]{11})(?![\w-])/.exec(String(candidate));
  return match ? match[1] : null;
}
