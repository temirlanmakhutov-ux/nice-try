import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanName, fromBase64Url, looksLikeInvite, newFamily, openInvite, sealInvite, toBase64Url, windowOf, wordsFor } from '../src/core/family.ts';

const secret = Uint8Array.from({ length: 32 }, (_, i) => i);

test('words are the same on every phone and match an independent HMAC', async () => {
  const { createHmac } = await import('node:crypto');
  for (const [m, w] of [[0, 1], [3, 14_000_000], [7, 99]] as const) {
    const mac = createHmac('sha256', secret).update(`nice-try/family/1|${m}|${w}`).digest();
    const [a, b] = await wordsFor(secret, m, w);
    assert.equal(a, mac[0]);
    assert.equal(b, [...mac.subarray(1)].find((x) => x !== mac[0]));
  }
});

test('each person and each window has different words', async () => {
  const seen = new Set<string>();
  for (let m = 0; m < 8; m++) for (let w = 0; w < 40; w++) seen.add((await wordsFor(secret, m, w)).join());
  assert.ok(seen.size > 310, String(seen.size));
});

test('words are spread evenly, so a guess is worth about 1 in 65,000', async () => {
  const hits = new Array<number>(256).fill(0);
  for (let w = 0; w < 5000; w++) for (const i of await wordsFor(secret, 0, w)) hits[i]! += 1;
  const mean = 10_000 / 256;
  assert.ok(Math.max(...hits) < mean * 1.8 && Math.min(...hits) > mean * 0.4);
});

test('the words change every two minutes', () => {
  assert.equal(windowOf(0), 0);
  assert.equal(windowOf(119_999), 0);
  assert.equal(windowOf(120_000), 1);
});

test('an invitation opens with the right six words only', async () => {
  const f = newFamily(['Mom', 'Дедушка', 'Şule', 'Әже'], 0);
  const { code, pass } = await sealInvite(f);
  assert.ok(looksLikeInvite(code));
  const back = await openInvite(code, pass);
  assert.deepEqual(back.members, f.members);
  assert.deepEqual([...back.secret], [...f.secret]);
  assert.equal(back.id, f.id);
  const wrong = [(pass[0]! + 1) % 256, ...pass.slice(1)];
  await assert.rejects(openInvite(code, wrong));
  const bent = code.slice(0, -2) + (code.endsWith('AA') ? 'BB' : 'AA');
  await assert.rejects(openInvite(bent, pass));
  for (const junk of ['', 'A', '<script>', 'A'.repeat(200), '%%%']) await assert.rejects(async () => openInvite(junk, pass));
});

test('the code itself does not contain names or the secret', async () => {
  const f = newFamily(['Alexandra', 'Benjamin'], 0);
  const { code } = await sealInvite(f);
  const raw = Buffer.from(fromBase64Url(code));
  assert.equal(raw.includes(Buffer.from('Alexandra')), false);
  assert.equal(raw.includes(Buffer.from(f.secret)), false);
});

test('names cannot carry links, numbers or markup', () => {
  assert.equal(cleanName('  Mom  '), 'Mom');
  assert.equal(cleanName('Анна-Мария'), 'Анна-Мария');
  assert.equal(cleanName('<img src=x onerror=alert(1)>'), 'img srcx onerroral');
  assert.equal(cleanName('Call +1 202 555 0142 now!!'), 'Call now');
  assert.equal(cleanName('http://evil.example/a'), 'httpevilexamplea');
  assert.equal(cleanName('Mom\u202egnp.exe'), 'Momgnpexe');
  assert.ok(cleanName('Ж'.repeat(99)).length <= 18);
});

test('base64url round trip', () => {
  const b = crypto.getRandomValues(new Uint8Array(97));
  assert.deepEqual([...fromBase64Url(toBase64Url(b))], [...b]);
});
