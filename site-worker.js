// Thin wrapper around the static asset handler: adds a Link header on the
// homepage (RFC 8288 agent discovery), serves a page's index.md when a client
// negotiates Accept: text/markdown, and points each Markdown copy at its HTML
// page with a canonical Link header so search engines index the HTML.
const HOMEPAGE_LINK =
  '</.well-known/api-catalog>; rel="api-catalog", </skills/capture-screenshot.md>; rel="service-doc"';

// Live user and version counts. Read from shields.io and cached at the edge,
// so nothing but this Worker ever talks to a third party. Two consumers share
// this: the homepage (users in the proof strip, npm in the developer section,
// injected server-side with HTMLRewriter — the markup ships each item hidden
// and empty, and an item stays hidden when its source doesn't answer) and the
// public /api/stats.json endpoint.
const STAT_SOURCES = {
  users: 'https://img.shields.io/chrome-web-store/users/jdobfadlejgpnkmmfhldkkkdmmnakaic.json',
  version: 'https://img.shields.io/chrome-web-store/v/jdobfadlejgpnkmmfhldkkkdmmnakaic.json',
};
// npm downloads come from api.npmjs.org itself: no key, and the shields.io
// npm badge is the one source that regularly times out. One range call covers
// 18 months at most, so the all-time total is summed over windows from the
// package's first day on npm.
const NPM_PACKAGE = 'one-frame';
const NPM_FIRST_DAY = '2026-12-29';
const NPM_WINDOW_DAYS = 540;
const STAT_SHAPE = /^\d[\d,.kKmM+]*$/;
// The English homepage and the locale homepages (LOCALES in
// site/src/i18n/index.ts). A locale missing here still gets its numbers
// from the page's own /api/stats.json refresh, only later.
const HOMEPAGE_PATH = /^\/(?:(?:de|es|fr|it|ja|ko|pt-br|ru|zh-cn|zh-tw)\/)?$/;
const VERSION_SHAPE = /^v?\d+(\.\d+)*$/;
const STATS_TTL = 21600;
/*
 * The homepage's first byte waits on this: the stat lookups run alongside
 * the asset fetch, but the HTML cannot start streaming until the rewriter
 * is attached. Giving up early leaves an item hidden until the page's own
 * /api/stats.json refresh fills it, which costs freshness and nothing else.
 */
const STATS_TIMEOUT_MS = 500;

function* npmWindows(firstDay) {
  const day = 86400000;
  const today = new Date(new Date().toISOString().slice(0, 10));
  for (let start = new Date(firstDay); start <= today;) {
    const end = new Date(Math.min(start.getTime() + (NPM_WINDOW_DAYS - 1) * day, today.getTime()));
    yield [start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)];
    start = new Date(end.getTime() + day);
  }
}

// Same shape as a shield value, so STAT_SHAPE and the rewriter accept it.
function compact(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
  return String(n);
}

async function npmDownloads() {
  const timeout = AbortSignal.timeout(STATS_TIMEOUT_MS);
  try {
    let total = 0;
    for (const [start, end] of npmWindows(NPM_FIRST_DAY)) {
      const upstream = await fetch(
        `https://api.npmjs.org/downloads/range/${start}:${end}/${NPM_PACKAGE}`,
        { cf: { cacheEverything: true, cacheTtl: STATS_TTL }, signal: timeout },
      );
      if (!upstream.ok) return null;
      const body = await upstream.json();
      for (const d of body.downloads ?? []) total += Number(d.downloads) || 0;
    }
    return compact(total);
  } catch {
    return null;
  }
}

async function shieldValue(url, shape) {
  const timeout = AbortSignal.timeout(STATS_TIMEOUT_MS);
  try {
    const upstream = await fetch(url, {
      cf: { cacheEverything: true, cacheTtl: STATS_TTL },
      signal: timeout,
    });
    if (!upstream.ok) return null;
    const badge = await upstream.json();
    const match = (badge.value ?? '').match(shape);
    return match ? (match.groups?.n ?? match[0]) : null;
  } catch {
    return null;
  }
}

async function siteStats() {
  const [users, version, npm] = await Promise.all([
    shieldValue(STAT_SOURCES.users, STAT_SHAPE),
    shieldValue(STAT_SOURCES.version, VERSION_SHAPE),
    npmDownloads(),
  ]);
  const stats = { users, version, npm };
  // A null is a timed-out lookup, not a value: cache it for a minute, not six
  // hours, so the next visitor gets a fresh try.
  const ttl = Object.values(stats).includes(null) ? 60 : STATS_TTL;
  return new Response(JSON.stringify(stats), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': `public, max-age=${ttl}`,
    },
  });
}

class StatRewriter {
  constructor(value) {
    this.value = value;
  }
  element(el) {
    if (this.value !== null) el.setInnerContent(this.value);
  }
}

class StatItemRewriter {
  constructor(value) {
    this.value = value;
  }
  element(el) {
    if (this.value !== null) el.removeAttribute('hidden');
  }
}

/*
 * Takes the asset fetch as a promise, not an awaited Response, so the two
 * shield lookups run alongside it rather than after it — awaiting the asset
 * first put the whole shield round trip between the request and the first
 * byte of HTML on an edge cache miss.
 *
 * The degrade contract: a lookup that times out or answers badly yields
 * null, null leaves that item as the markup ships it (hidden, or the hand-set
 * Chrome user count) for the browser refresh to fill, and
 * every lookup being null skips the rewriter entirely.
 */
async function withInjectedStats(assetPromise) {
  const [response, users, npm] = await Promise.all([
    assetPromise,
    shieldValue(STAT_SOURCES.users, STAT_SHAPE),
    npmDownloads(),
  ]);
  if ([users, npm].every((v) => v === null)) return response;
  // Safe by construction, not by a guard here: .transform() returns
  // synchronously and runs StatRewriter.element() later, lazily, as the body
  // streams to the client, so a try/catch around this call can never see
  // that later work. The actual invariant is upstream — STAT_SHAPE rejects
  // anything that isn't a bare digit-led value, so setInnerContent() here
  // never receives a string that could break the surrounding markup.
  return new HTMLRewriter()
    .on('[data-stat="users"]', new StatRewriter(users))
    .on('[data-stat="npm"]', new StatRewriter(npm))
    .on('[data-stat-item="users"]', new StatItemRewriter(users))
    .on('[data-stat-item="npm"]', new StatItemRewriter(npm))
    .transform(response);
}

const CAPTURE_ERROR_LIMIT = 5;
const CAPTURE_ERROR_WINDOW_MS = 10 * 60 * 1000;

/** Shape-check a value the client controls, and bound it. '' when it fails. */
function boundedField(value, max, shape) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().slice(0, max);
  return shape && !shape.test(trimmed) ? '' : trimmed;
}

/**
 * Per-isolate, per-window submission cap. A Worker isolate is neither shared
 * nor durable, so this is a speed bump against a stuck retry loop — not a
 * defence against a distributed flood. D1 write limits are the real backstop.
 */
function makeLimiter() {
  const hits = new Map();
  return function limited(ip) {
    if (!ip) return false;
    const now = Date.now();
    for (const [key, times] of hits) {
      const live = times.filter((t) => now - t < CAPTURE_ERROR_WINDOW_MS);
      if (live.length === 0) hits.delete(key);
      else hits.set(key, live);
    }
    const mine = hits.get(ip) ?? [];
    if (mine.length >= CAPTURE_ERROR_LIMIT) return true;
    hits.set(ip, [...mine, now]);
    return false;
  };
}

const captureErrorLimited = makeLimiter();

const CAPTURE_ERROR_MAX_MESSAGE = 4000;
const CAPTURE_ERROR_MAX_DETAIL = 4000;
const CAPTURE_ERROR_MAX_URL = 2000;
const CAPTURE_ERROR_MAX_TITLE = 500;
const CAPTURE_ERROR_MAX_CODE = 64;
const CAPTURE_ERROR_MAX_VERSION = 32;
const CAPTURE_ERROR_MAX_LOCALE = 16;

const CHROME_EXTENSION_ORIGIN = 'chrome-extension://jdobfadlejgpnkmmfhldkkkdmmnakaic';
// CAPTURE_ERROR_ORIGINS can add further origins, such as an unpacked Chrome id.
// The site itself does not call this endpoint; a missing Origin or
// https://openscreenshot.app is refused. The popup always sends its extension origin.
function captureErrorOrigin(origin, env) {
  if (!origin) return undefined;
  const extra = String(env?.CAPTURE_ERROR_ORIGINS ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (origin === CHROME_EXTENSION_ORIGIN || extra.includes(origin)) return origin;
  return undefined;
}

function reportPageAddress(value) {
  const raw = boundedField(value, CAPTURE_ERROR_MAX_URL);
  if (!raw) return '';
  try {
    const url = new URL(raw);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    url.username = '';
    url.password = '';
    url.search = '';
    url.hash = '';
    return url.toString().slice(0, CAPTURE_ERROR_MAX_URL);
  } catch {
    return '';
  }
}

function captureErrorJson(status, body, origin = null) {
  const headers = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  };
  if (origin) {
    headers['access-control-allow-origin'] = origin;
    headers.vary = 'Origin';
  }
  return new Response(JSON.stringify(body), { status, headers });
}

async function submitCaptureError(request, env) {
  const origin = request.headers.get('Origin');
  const allowedOrigin = captureErrorOrigin(origin, env);
  if (allowedOrigin === undefined) return captureErrorJson(403, { ok: false, error: 'origin' });
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...(allowedOrigin ? { 'access-control-allow-origin': allowedOrigin, vary: 'Origin' } : {}),
        'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': 'content-type',
        'access-control-max-age': '86400',
      },
    });
  }
  if (request.method !== 'POST')
    return captureErrorJson(405, { ok: false, error: 'method' }, allowedOrigin);
  if (!env.FEEDBACK_DB)
    return captureErrorJson(503, { ok: false, error: 'unavailable' }, allowedOrigin);
  if (captureErrorLimited(request.headers.get('CF-Connecting-IP') || 'unknown')) {
    return captureErrorJson(429, { ok: false, error: 'rate' }, allowedOrigin);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return captureErrorJson(400, { ok: false, error: 'json' }, allowedOrigin);
  }
  const code = boundedField(payload?.code, CAPTURE_ERROR_MAX_CODE, /^[a-z0-9-]+$/i) || 'unknown';
  const message = boundedField(payload?.message, CAPTURE_ERROR_MAX_MESSAGE);
  if (!message) return captureErrorJson(400, { ok: false, error: 'message' }, allowedOrigin);
  const detail = boundedField(payload?.detail, CAPTURE_ERROR_MAX_DETAIL);
  const version =
    boundedField(payload?.version, CAPTURE_ERROR_MAX_VERSION, /^[\w.+-]*$/) || 'unknown';
  const locale = boundedField(payload?.locale, CAPTURE_ERROR_MAX_LOCALE, /^[a-z-]*$/i) || 'en';
  const url = reportPageAddress(payload?.url);
  const title = boundedField(payload?.title, CAPTURE_ERROR_MAX_TITLE);
  try {
    await env.FEEDBACK_DB.prepare(
      'INSERT INTO capture_error_reports (code, message, detail, version, locale, url, title) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
      .bind(code, message, detail, version, locale, url, title)
      .run();
  } catch {
    return captureErrorJson(500, { ok: false, error: 'write' }, allowedOrigin);
  }
  return captureErrorJson(201, { ok: true }, allowedOrigin);
}

async function route(url, request, env) {
  // The capture beta moved to OpenScreenShot Cloud. 308 keeps the method for API calls.
  if (url.pathname === '/capture' || url.pathname.startsWith('/capture/')) {
    const path = url.pathname.slice('/capture'.length) || '/';
    return Response.redirect(`https://cloud.openscreenshot.app${path}${url.search}`, 308);
  }
  const accept = request.headers.get('Accept') ?? '';

  if (url.pathname === '/api/capture-errors') return submitCaptureError(request, env);
  if (url.pathname === '/api/stats.json') return siteStats();

  if (url.pathname.endsWith('/') && accept.includes('text/markdown')) {
    const md = await env.ASSETS.fetch(new URL(`${url.pathname}index.md`, url));
    if (md.ok) return markdownResponse(md, url.pathname, url);
  }
  if (url.pathname.endsWith('/index.md')) {
    const md = await env.ASSETS.fetch(request);
    return md.ok ? markdownResponse(md, url.pathname.slice(0, -'index.md'.length), url) : md;
  }
  if (HOMEPAGE_PATH.test(url.pathname)) return withInjectedStats(env.ASSETS.fetch(request));

  return env.ASSETS.fetch(request);
}

/** A Markdown copy of an HTML page, canonical to that page. */
function markdownResponse(md, pagePath, url) {
  return new Response(md.body, {
    status: md.status,
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      Link: `<${new URL(pagePath, url).href}>; rel="canonical"`,
      Vary: 'Accept',
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const response = await route(url, request, env);

    const headers = new Headers(response.headers);
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    if (url.pathname === '/') headers.append('Link', HOMEPAGE_LINK);
    return new Response(response.body, { status: response.status, headers });
  },
};
