/** Offline copy. It only ever asks this site for this site's own files. */
declare const __VERSION__: string;
declare const __SHELL__: string[];
declare const __PAGES__: Record<string, string[]>;

interface SW { addEventListener(t: string, f: (e: never) => void): void; skipWaiting(): Promise<void>; clients: { claim(): Promise<void>; matchAll(o: object): Promise<{ url: string }[]> }; registration: { scope: string } }
interface Later { waitUntil(p: Promise<unknown>): void }
interface Fetch extends Later { request: Request; respondWith(r: Promise<Response>): void }
const sw = self as unknown as SW;
const NAME = `nice-try-${__VERSION__}`;

/** The language a visitor uses is the one worth keeping; the rest arrives when it is opened. */
async function install(): Promise<void> {
  const cache = await caches.open(NAME);
  const scope = new URL(sw.registration.scope).pathname;
  const open = await sw.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const langs = new Set(open.map((c) => new URL(c.url).pathname.slice(scope.length).split('/')[0]!).map((l) => (l in __PAGES__ ? l : 'en')));
  await cache.addAll(__SHELL__.map((u) => new Request(u, { cache: 'reload' })));
  for (const l of langs) await cache.addAll((__PAGES__[l] ?? []).map((u) => new Request(u, { cache: 'reload' })));
  await sw.skipWaiting();
}

async function activate(): Promise<void> {
  for (const key of await caches.keys()) if (key.startsWith('nice-try-') && key !== NAME) await caches.delete(key);
  await sw.clients.claim();
}

async function answer(request: Request): Promise<Response> {
  const cache = await caches.open(NAME);
  const page = request.mode === 'navigate';
  const key = page ? request.url.split(/[?#]/)[0]! : request;
  const kept = await cache.match(key);
  if (kept && !page) return kept;
  try {
    const fresh = await fetch(request);
    if (fresh.ok && fresh.type === 'basic') await cache.put(key, fresh.clone());
    return fresh;
  } catch (e) {
    if (kept) return kept;
    throw e;
  }
}

sw.addEventListener('install', (e: Later) => e.waitUntil(install()));
sw.addEventListener('activate', (e: Later) => e.waitUntil(activate()));
sw.addEventListener('fetch', (e: Fetch) => {
  const url = new URL(e.request.url);
  if (e.request.method === 'GET' && url.href.startsWith(sw.registration.scope)) e.respondWith(answer(e.request));
});
