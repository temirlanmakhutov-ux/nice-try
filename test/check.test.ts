import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { check } from '../src/core/check.ts';
import { parseScenes, plain } from '../src/core/parse.ts';
import { SCENES } from '../src/content/scenes.ts';
import { LANGS } from '../src/core/types.ts';

/** A plain link is a weak sign by itself and is tested on its own. */
const flags = (s: string) => check(s).found.map((f) => f.flag).filter((f) => f !== 'link');

test('our own scenes: most scams are flagged, most real messages are left alone', () => {
  for (const lang of LANGS) {
    const words = parseScenes(fs.readFileSync(new URL(`../src/content/scenes/${lang}.txt`, import.meta.url), 'utf8'));
    let caught = 0; let scams = 0; let quiet = 0; let real = 0;
    const missed: string[] = []; const loud: string[] = [];
    for (const s of SCENES) {
      if (s.channel === 'poster') continue;
      const t = words.get(s.id)!;
      const { level, found } = check([t.subject ?? '', ...t.lines.map((l) => plain(l.spans))].join('\n'));
      if (s.scam) { scams += 1; if (level > 0) caught += 1; else missed.push(s.id); }
      else { real += 1; if (level < 2) quiet += 1; else loud.push(`${s.id}(${found.map((f) => f.flag)})`); }
    }
    console.log(`${lang}: scams flagged ${caught}/${scams}, real left alone ${quiet}/${real}` + (missed.length ? ` | missed ${missed}` : '') + (loud.length ? ` | too loud ${loud}` : ''));
    assert.ok(caught / scams >= 0.9, `${lang} scams`);
    assert.ok(quiet / real >= 0.85, `${lang} real`);
  }
});

test('addresses', () => {
  assert.deepEqual(flags('see paypal.com/invoice'), []);
  assert.ok(flags('http://paypal.com.secure-login.net/x').includes('lookalike'));
  assert.ok(flags('paypa1.com').includes('lookalike'));
  for (const bad of ['kaspi-bonus.kz', 'kaspibonus.kz', 'my-netflix.net', 'applesupport.co', 'booking.com-confirm.info', 'arnazon.com', 'faceb00k.com', 'egov.kz.pay-fine.site', 'dhl-delivery.me']) assert.ok(flags(bad).includes('lookalike'), bad);
  assert.ok(flags('https://192.168.4.7/login').includes('hidden'));
  assert.ok(flags('https://xn--80ak6aa92e.com').includes('hidden'));
  assert.ok(flags('https://аpple.com').includes('hidden'));
  assert.ok(flags('https://google.com@evil.net/a').includes('hidden'));
  assert.ok(flags('bit.ly/3xYz').includes('short'));
  assert.ok(flags('claim-now.top').includes('cheapaddress'));
  for (const ok of ['www.amazon.com.tr', 'https://www.google.kz/maps', 'support@apple.com', 'pages.ebay.com', 'grapple.com', 'applebees.com', 'pineapple.org', 'steamboat.net', 'dhl.de', 'booking.com', 'turkiye.gov.tr', 'meet at 14.30 on 12.05.2027']) assert.deepEqual(flags(ok), [], ok);
});

test('an ordinary link only asks for care', () => {
  assert.deepEqual(check('See example.org for details'), { found: [{ flag: 'link', quote: 'example.org' }], level: 1, empty: false });
  assert.equal(check('Your account is blocked, unlock it at example.org').level, 2);
});

test('invisible characters do not hide a phrase', () => {
  assert.ok(flags('safe\u200b account').includes('safe'));
  assert.ok(flags('ＡＮＹＤＥＳＫ').includes('remote'));
});

test('hostile input is handled quickly and never throws', () => {
  const nasty = ['a.'.repeat(4000), '@'.repeat(5000), 'http://' + 'a-'.repeat(3000), 'send '.repeat(1200), '\u0000\uffff', '<script>alert(1)</script>', '💸'.repeat(2500), ('оплат' + ' '.repeat(39)).repeat(200)];
  for (const s of nasty) {
    const t = performance.now();
    check(s);
    const ms = performance.now() - t;
    assert.ok(ms < 250, `${s.slice(0, 12)}: ${ms.toFixed(0)} ms`);
  }
});

test('nothing pasted is not a verdict', () => {
  assert.equal(check('  ').empty, true);
  assert.equal(check('See you at seven').level, 0);
});
