/**
 * Plays with the finished site in a real Chrome, the way people (and attackers) would.
 * Suites run side by side; pass names to run only some of them: node e2e/run.ts family offline
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import type { Browser, BrowserContext, Page } from 'playwright-core';
import { chromium } from 'playwright-core';
import { dailyFive, dayNumber } from '../src/core/daily.ts';
import { decodeResult } from '../src/core/drill.ts';
import { LANGS } from '../src/core/types.ts';
import type { Lang } from '../src/core/types.ts';
import { SCENES } from '../src/content/scenes.ts';
import { PAGES, pathOf } from '../tools/pages.ts';
import { serve } from '../tools/serve.ts';

const port = 5200 + Math.floor(Math.random() * 700);
const base = `http://localhost:${port}/nice-try/`;
const server = await serve(port);
const browser: Browser = await chromium.launch({ channel: 'chrome' });
const axe = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

interface Phone { context: BrowserContext; page: Page; problems: string[]; done: () => Promise<void> }

/** A fresh visitor. Every console error and every request to another site is a failure. */
async function phone(width = 390, height = 844, worker: 'allow' | 'block' = 'block'): Promise<Phone> {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 800, isMobile: width < 800, serviceWorkers: worker, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const problems: string[] = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/blocked by Playwright/.test(m.text())) problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(`exception: ${e.message}`));
  // Sits where requests leave the browser: what the page's own policy stops never gets this far.
  await context.route((u) => !u.href.startsWith(base) && !/^(?:blob|data):/.test(u.href), (route) => { problems.push(`request to ${route.request().url()}`); return route.abort(); });
  // Visitors share one machine here, so each gets a clipboard and a share sheet of its own.
  await context.addInitScript(() => {
    const keep = (t: string): Promise<void> => { (window as unknown as { copied: string }).copied = t; return Promise.resolve(); };
    if (navigator.clipboard) navigator.clipboard.writeText = keep;
    navigator.canShare = () => true;
    // The callers stay silent: these tests may run at night.
    if ('speechSynthesis' in window) speechSynthesis.getVoices = () => [];
    navigator.share = (d) => keep(`${d?.text ?? ''}${d?.files?.length ? '' : ' (no picture)'}`);
  });
  context.setDefaultTimeout(8000);
  return { context, page, problems, done: async () => { assert.deepEqual(problems, []); await context.close(); } };
}

const fits = async (page: Page, where: string): Promise<void> => {
  const over = await page.evaluate(() => {
    const wide = document.documentElement.scrollWidth - innerWidth;
    const cut = [...document.querySelectorAll<HTMLElement>('.msg *, .why *, .head *, .big, .title')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && !e.closest('.stamp') && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => `${e.className || e.tagName}: ${e.textContent?.slice(0, 30)}`);
    const next = document.querySelector('.act > .big');
    if (next && innerWidth < 700 && next.getBoundingClientRect().width < innerWidth * 0.85) cut.push('the main button is not full width');
    return { wide, cut };
  });
  assert.ok(over.wide <= 0, `${where}: page is ${over.wide}px too wide`);
  assert.deepEqual(over.cut, [], where);
};

/** Answers whatever is on the screen; returns the scene. */
async function answer(page: Page, right: boolean): Promise<(typeof SCENES)[number]> {
  const id = await page.locator('.stage .msg').getAttribute('data-scene');
  const scene = SCENES.find((s) => s.id === id)!;
  if (scene.channel === 'call') await page.locator('.big.answer').click();
  await page.locator(scene.scam === right ? '.choice .reject' : '.choice .trust').click();
  await page.locator('.verdict').waitFor();
  return scene;
}

const suites: Record<string, () => Promise<void>> = {
  async 'daily game'() {
    const today = dailyFive(dayNumber(new Date()), SCENES).map((s) => s.id);
    await Promise.all(LANGS.map(async (lang, n) => {
      const p = await phone(n % 2 ? 1280 : 360, n % 2 ? 800 : 640);
      await p.page.goto(`${base}${pathOf(lang, 'play')}`);
      const plan = [true, false, true, true, false];
      const seen: string[] = [];
      for (const [i, right] of plan.entries()) {
        await p.page.locator('.ask').waitFor();
        await fits(p.page, `${lang} round ${i + 1}`);
        const scene = await answer(p.page, right);
        seen.push(scene.id);
        assert.equal(await p.page.evaluate(() => document.body.dataset['field']), right ? 'good' : scene.scam ? 'bad' : 'ask');
        assert.equal(await p.page.evaluate(() => document.activeElement?.className), 'verdict', 'focus moves to the verdict');
        await fits(p.page, `${lang} answer ${i + 1}`);
        if (i === 2) { await p.page.reload(); await p.page.locator('.ask').waitFor(); continue; } // the game goes on where it stopped
        await p.page.locator('.big.next').click();
      }
      assert.deepEqual(seen, today, 'everyone gets the same five');
      await p.page.locator('.score').waitFor();
      assert.match(await p.page.locator('.score').innerText(), /3\/5/);
      await fits(p.page, `${lang} result`);
      await p.page.locator('.result .reject').click();
      await p.page.waitForFunction(() => (window as unknown as { copied?: string }).copied);
      const shared = await p.page.evaluate(() => (window as unknown as { copied: string }).copied);
      assert.match(shared, /3\/5\n🟨⬛🟨🟨⬛\n/u);
      if (n % 2 === 0) assert.ok(!shared.includes('(no picture)'), 'phones share the picture too');
      assert.ok(shared.includes(`${base}${pathOf(lang, 'play')}`), shared);
      for (const id of today) assert.ok(!shared.includes(id), 'no spoilers');
      await p.page.reload();
      await p.page.locator('.score').waitFor();
      await p.done();
    }));
  },

  async 'all hundred scenes on the smallest phone'() {
    const kinds = [...new Set(SCENES.map((s) => s.kind))];
    // Each language takes a turn at both answers, a third of the kinds at a time.
    await Promise.all(LANGS.flatMap((lang, n) => [0, 1].map(async (half) => {
      const p = await phone(320, 568);
      await p.page.goto(`${base}${pathOf(lang, 'practice')}`);
      for (const [k, kind] of kinds.entries()) {
        if (k % 2 !== half) continue;
        await p.page.locator('.board button').nth(k).click();
        const count = SCENES.filter((s) => s.kind === kind).length;
        for (let i = 0; i < count; i++) {
          await fits(p.page, `${lang} ${kind}`);
          const s = await answer(p.page, (i + n) % 2 === 0);
          await fits(p.page, `${lang} ${s.id} answered`);
          await p.page.locator('.big.next').click();
        }
        await p.page.locator('.result .big.next').click();
      }
      await p.done();
    })));
  },

  async 'family code on two phones'() {
    const jsqr = createRequire(import.meta.url)('jsqr') as (d: Uint8ClampedArray, w: number, h: number) => { data: string } | null;
    const a = await phone();
    const b = await phone();
    const start = new Date('2027-03-01T10:00:10Z');
    for (const x of [a, b]) await x.context.clock.install({ time: start });
    await a.page.goto(`${base}ru/family/`);
    await a.page.locator('.family-new button.next').click();
    assert.notEqual(await a.page.locator('.family-new .status').first().innerText(), '', 'a family needs your own name');
    await a.page.locator('#own').fill('Саша');
    await a.page.locator('.names input').nth(2).fill('Әже <b>1');
    await a.page.locator('.family-new button.next').click();
    await a.page.locator('.qr').waitFor();
    const image = await a.page.evaluate(() => { const c = document.querySelector('canvas')!; return { w: c.width, d: Array.from(c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data) }; });
    const link = jsqr(Uint8ClampedArray.from(image.d), image.w, image.w)?.data ?? '';
    assert.ok(link.startsWith(`${base}ru/family/#join=`), 'the picture holds the invitation');
    const words = await a.page.locator('.pass li').allInnerTexts();
    assert.equal(words.length, 6);
    assert.ok(!words.some((w) => link.includes(w)), 'the words are not in the picture');

    await b.page.goto(link);
    await b.page.locator('.pass-inputs input').first().waitFor();
    assert.equal(await b.page.evaluate(() => location.hash), '', 'the invitation leaves the address bar');
    const inputs = b.page.locator('.pass-inputs input');
    for (const [i, w] of words.entries()) await inputs.nth(i).fill(i === 3 ? (w === 'лук' ? 'мёд' : 'лук') : w);
    await b.page.locator('.family-join button').click();
    await b.page.waitForFunction(() => (document.querySelector('.family-join .status')?.textContent ?? '') !== '');
    for (const [i, w] of words.entries()) await inputs.nth(i).fill(` ${w.toUpperCase().replace('Ё', 'Е')} `);
    await b.page.locator('.family-join button').click();
    await b.page.locator('.family-who .people button', { hasText: 'Мама' }).click();
    assert.deepEqual(await a.page.evaluate(() => (JSON.parse(localStorage.getItem('nice-try-family')!) as { m: string[] }).m), ['Саша', 'Мама', 'Папа', 'Әже b'], 'names hold letters only');

    await a.page.locator('.family-invite .next').click();
    const mine = async (): Promise<string> => b.page.locator('.mine .words').innerText();
    const theirs = async (): Promise<string> => a.page.locator('.their-words .words').innerText();
    await a.page.locator('.theirs button', { hasText: 'Мама' }).click();
    await a.page.locator('.their-words .words').waitFor();
    const first = await mine();
    assert.equal(await theirs(), first, 'both phones show the same words');
    for (const x of [a, b]) await x.context.clock.runFor(121_000);
    await b.page.waitForFunction((old) => (document.querySelector('.mine .words') as HTMLElement).innerText !== old, first);
    await a.page.waitForFunction((old) => (document.querySelector('.their-words .words') as HTMLElement).innerText !== old, first);
    assert.equal(await theirs(), await mine(), 'and again after two minutes');
    assert.ok((await a.page.locator('.before').innerText()).includes(first.replace('\n', ' ')), 'the last words stay visible for a moment');
    await a.page.reload();
    await a.page.locator('.theirs').waitFor();
    await a.page.locator('.notes .link').last().click();
    await a.page.locator('.notes .reject').click();
    assert.equal(await a.page.evaluate(() => localStorage.getItem('nice-try-family')), null);
    await a.done();
    await b.done();
  },

  async 'offline'() {
    const p = await phone(390, 844, 'allow');
    await p.page.goto(`${base}kk/`);
    await p.page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await p.page.waitForFunction(async () => { for (const k of await caches.keys()) if (await (await caches.open(k)).match(new URL('teams/', location.href))) return true; return false; });
    await p.context.setOffline(true);
    server.closeAllConnections();
    for (const page of PAGES) {
      await p.page.goto(`${base}${pathOf('kk', page)}`);
      assert.ok(await p.page.locator('h1').count(), page);
      if (page === 'play') await p.page.locator('.ask').waitFor();
      if (page === 'family') await p.page.locator('.family-new').waitFor();
      if (page === 'practice') await p.page.locator('.board').waitFor();
    }
    p.problems.splice(0, p.problems.length, ...p.problems.filter((x) => !/ERR_INTERNET_DISCONNECTED|ERR_FAILED/.test(x)));
    await p.done();
  },

  async 'message check'() {
    const p = await phone();
    await p.page.goto(`${base}check/`);
    const check = async (text: string): Promise<string> => { await p.page.locator('#message').fill(text); await p.page.locator('.check-form button').click(); return p.page.locator('.report').innerText(); };
    assert.match(await check('Your DHL parcel waits, pay now: dhl-parcels.top'), /looks like a scam/i);
    assert.match(await check('Dinner at seven? Mom is cooking.'), /No known signs/);
    const evil = '<img src=x onerror="window.hacked=1"><script>window.hacked=1</script> read me the code "><svg onload=window.hacked=1>';
    await check(evil);
    assert.equal(await p.page.locator('.report img, .report script, .report svg').count(), 0);
    assert.equal(await p.page.evaluate(() => (window as unknown as { hacked?: number }).hacked), undefined);
    assert.match(await check('   '), /Paste a message/);
    await p.done();
  },

  async 'team drill'() {
    const boss = await phone(1280, 800);
    await boss.page.goto(`${base}tr/teams/`);
    await boss.page.locator('#team').fill('Şirket <a href=x>1');
    await boss.page.locator('#make button[type=submit]').click();
    const link = await boss.page.locator('#make .code').innerText();
    const codes = await Promise.all([10, 6, 0].map(async (good) => {
      const p = await phone();
      await p.page.goto(link);
      assert.match(await p.page.locator('.title').innerText(), /Şirket a hrefx/);
      await p.page.locator('.big.next').click();
      for (let i = 0; i < 10; i++) { await answer(p.page, i < good); await p.page.locator('.big.next').click(); }
      const code = await p.page.locator('.code').innerText();
      assert.equal(decodeResult(code)?.outcomes.filter((o) => o === 'caught' || o === 'right').length, good);
      await p.done();
      return code;
    }));
    await boss.page.locator('#codes').fill([`=Ayşe <i>Yılmaz</i>; ${codes[0]}`, ...codes.slice(1), 'NT-AAAAAAAAAAAAAA', '<b>x</b>'].join('\n'));
    await boss.page.locator('#read button[type=submit]').click();
    assert.deepEqual(await boss.page.locator('.figures dd').allInnerTexts(), ['3', '5,3/10', '%67']);
    assert.match(await boss.page.locator('.team-report').innerText(), /2 kod okunamadı/);
    assert.equal(await boss.page.locator('.team-report b, .team-report i').count(), 0);
    assert.deepEqual((await boss.page.locator('.record tbody tr').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')), ['Ayşe i Yılmaz i 10/10', 'Katılımcı 2 6/10', 'Katılımcı 3 0/10']);
    const [file] = await Promise.all([boss.page.waitForEvent('download'), boss.page.locator('.team-report .save').click()]);
    assert.equal(file.suggestedFilename(), 'nice-try-team.csv');
    assert.match(fs.readFileSync((await file.path())!, 'utf8'), /\nAyşe i Yılmaz i;10;/);
    await boss.done();
  },

  async 'attacks'() {
    const p = await phone();
    await p.page.goto(base);
    const r = await p.page.evaluate(async () => {
      const w = window as unknown as Record<string, unknown>;
      const tries: Record<string, string> = {};
      const attempt = async (name: string, f: () => unknown): Promise<void> => { try { await f(); tries[name] = 'worked'; } catch (e) { tries[name] = (e as Error).name; } };
      await attempt('fetch', () => fetch('https://example.com/?q=secret', { mode: 'no-cors' }));
      await attempt('fetch own site', () => fetch('./?q=secret'));
      await attempt('xhr', () => new Promise((ok, no) => { const x = new XMLHttpRequest(); x.onload = ok; x.onerror = () => no(new TypeError('x')); x.open('GET', 'https://example.com/'); x.send(); }));
      await attempt('socket', () => new Promise((ok, no) => { const s = new WebSocket('wss://example.com'); s.onopen = ok; s.onerror = () => no(new TypeError('x')); }));
      await attempt('html', () => { document.createElement('div').innerHTML = '<b>x</b>'; });
      await attempt('eval', () => (0, eval)('1'));
      await attempt('policy', () => (w['trustedTypes'] as { createPolicy: (n: string, o: object) => void }).createPolicy('mine', {}));
      await attempt('inline script', () => { const s = document.createElement('script'); s.textContent = 'window.inline=1'; document.body.append(s); });
      await attempt('foreign script', () => { const s = document.createElement('script'); s.src = 'https://example.com/x.js'; document.body.append(s); });
      const img = new Image(); const picture = new Promise<string>((ok) => { img.onload = () => ok('worked'); img.onerror = () => ok('blocked'); }); img.src = 'https://example.com/p.png?q=secret';
      tries['picture'] = await picture;
      tries['beacon'] = String(navigator.sendBeacon('https://example.com/', 'secret'));
      tries['inline'] = String(w['inline']);
      return tries;
    });
    for (const k of ['fetch', 'fetch own site', 'xhr', 'socket', 'html', 'eval', 'policy', 'inline script', 'foreign script']) assert.notEqual(r[k], 'worked', k);
    assert.equal(r['picture'], 'blocked');
    assert.equal(r['inline'], 'undefined');
    assert.deepEqual(p.problems.filter((x) => x.startsWith('request to')), [], 'nothing left the page');
    p.problems.length = 0;

    // Broken and hostile addresses and memory
    for (const [path, store] of [['play/#team=zzzzzzz.____', null], ['play/#team=1.PHNjcmlwdD4', null], ['family/#join=AAAA', null], [`family/#join=${'A'.repeat(200)}`, null], ['family/#join=<script>alert(1)</script>', null], ['play/', '{"days":{"1":["<img>"]},"seen":{"__proto__":"caught"}}'], ['family/', '{"i":"x"}'], ['practice/', 'null']] as const) {
      const q = await phone();
      await q.context.addInitScript((s) => { if (s) { localStorage.setItem('nice-try', s); localStorage.setItem('nice-try-family', s); } }, store);
      await q.page.goto(base + path);
      await q.page.waitForFunction(() => document.documentElement.classList.contains('ready') || document.querySelector('.ask, .family-join, .title'));
      assert.equal(await q.page.evaluate(() => document.querySelectorAll('#app script, #app iframe, #app img').length), 0, path);
      await q.done();
    }

    // Another site cannot show ours inside itself
    const f = await phone();
    const trap = http.createServer((_, res) => { res.setHeader('content-type', 'text/html'); res.end(`<iframe src="${base}family/" width=390 height=700></iframe>`); });
    await new Promise<void>((r) => { trap.listen(port + 1000, '127.0.0.1', r); });
    await f.context.unrouteAll();
    await f.page.goto(`http://127.0.0.1:${port + 1000}/`);
    const inside = f.page.frameLocator('iframe');
    await inside.locator('.framed').waitFor();
    assert.equal(await inside.locator('#app').count(), 0);
    trap.closeAllConnections();
    trap.close();
    await f.context.close();
    await p.context.close();
  },

  async 'every page: words, structure, accessibility'() {
    const titles = new Set<string>();
    const jobs = LANGS.flatMap((lang) => PAGES.map((page) => ({ lang, page })));
    const work = async (): Promise<void> => {
      for (let j = jobs.pop(); j; j = jobs.pop()) {
        const { lang, page } = j as { lang: Lang; page: (typeof PAGES)[number] };
        const p = await phone(jobs.length % 2 ? 390 : 1280, 844);
        await p.page.goto(`${base}${pathOf(lang, page)}`);
        await p.page.waitForTimeout(250);
        const where = `${lang}/${page}`;
        const title = await p.page.title();
        assert.ok(!titles.has(title), `${where}: title used twice`);
        titles.add(title);
        assert.equal(await p.page.locator('html').getAttribute('lang'), lang);
        assert.equal(await p.page.locator('h1').count(), 1, `${where}: one h1`);
        await fits(p.page, where);
        const broken = await p.page.evaluate(async () => (await Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.decode().then(() => '', () => i.src); }))).filter(Boolean));
        assert.deepEqual(broken, [], where);
        const links = await p.page.locator('a[href]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
        for (const l of new Set(links)) if (l.startsWith(base)) assert.ok(PAGES.some((x) => LANGS.some((y) => l.split('#')[0] === base + pathOf(y, x))), `${where}: dead link ${l}`);
        // The page forbids foreign code, so the checker is handed over through the debugger, not the page.
        const cdp = await p.context.newCDPSession(p.page);
        await cdp.send('Runtime.evaluate', { expression: axe });
        const { result } = await cdp.send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }).then(r => r.violations.map(v => v.id + ': ' + v.nodes.slice(0, 3).map(n => n.target.join(' ') + ' ' + (n.any[0]?.message ?? '')).join(' | ')))` });
        assert.deepEqual(result.value, [], `${where}: accessibility`);
        await p.done();
      }
    };
    await Promise.all(Array.from({ length: 5 }, work));
    assert.equal(titles.size, LANGS.length * PAGES.length);
  },
};

const wanted = process.argv.slice(2);
const names = Object.keys(suites).filter((n) => !wanted.length || wanted.some((w) => n.includes(w)));
const results = await Promise.all(names.map(async (name) => {
  const t = performance.now();
  try { await suites[name]!(); return { name, ok: true, s: (performance.now() - t) / 1000 }; } catch (e) { return { name, ok: false, s: (performance.now() - t) / 1000, e: e as Error }; }
}));
for (const r of results) {
  console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name} (${r.s.toFixed(1)} s)`);
  if ('e' in r) console.log(`     ${r.e!.message.split('\n').slice(0, 14).join('\n     ')}`);
}
await browser.close();
server.closeAllConnections();
server.close();
process.exit(results.every((r) => r.ok) ? 0 : 1);
