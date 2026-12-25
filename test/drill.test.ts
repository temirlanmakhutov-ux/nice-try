import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeResult, drillHash, drillScenes, encodeResult, nameBeside, readDrill, report } from '../src/core/drill.ts';
import type { Outcome } from '../src/core/score.ts';
import type { Scene } from '../src/core/types.ts';
import { SCENES } from '../src/content/scenes.ts';

const answers: Outcome[] = ['caught', 'fooled', 'right', 'alarm', 'caught', 'caught', 'right', 'right', 'fooled', 'alarm'];
const code = encodeResult({ seed: 4_294_967_295 }, answers);

test('a result code survives the trip through a chat', () => {
  for (const wrap of [code, `  ${code}  `, `Анна: ${code}!`, `my code is ${code}`]) assert.deepEqual(decodeResult(wrap), { seed: 4_294_967_295, outcomes: answers });
});

test('a mistyped code is refused, not misread', () => {
  for (let i = 3; i < code.length; i++) for (const c of 'AZaz09_-') if (c !== code[i]) {
    const r = decodeResult(code.slice(0, i) + c + code.slice(i + 1));
    assert.ok(!r || JSON.stringify(r) === JSON.stringify(decodeResult(code)), `position ${i}`);
  }
  for (const junk of ['', 'NT-', `${code}A`, 'NT-<script>alert(1)']) assert.equal(decodeResult(junk), undefined);
});

test('every drill has ten scenes, six of them scams, and does not begin with a call', () => {
  for (let seed = 0; seed < 2000; seed++) {
    const d = drillScenes(seed, SCENES);
    assert.equal(new Set(d.map((s) => s.id)).size, 10);
    assert.equal(d.filter((s) => s.scam).length, 6);
    assert.notEqual(d[0]!.channel, 'call');
  }
});

test('old links keep working when scenes are added', () => {
  const more = [...SCENES, { ...SCENES[0]!, id: 'later' }];
  assert.deepEqual(drillScenes(7, more), drillScenes(7, SCENES));
});

test('a team link carries a clean name or nothing', () => {
  const all = SCENES as unknown as Scene[];
  assert.equal(readDrill(drillHash('ТОО «Рога и копыта» 24', 99), all)?.name, 'ТОО Рога и копыта');
  assert.equal(readDrill(drillHash('Visit evil.example', 1), all)?.name, 'Visit evilexample');
  for (const bad of ['', '#team=', '#team=1.', '#team=!.AAAA', `#team=1.${'A'.repeat(400)}`]) assert.equal(readDrill(bad, all), undefined);
});

test('names beside codes are plain text', () => {
  assert.equal(nameBeside(`Анна Каримова, бухгалтерия ${code}`), 'Анна Каримова бухгалтерия');
  assert.equal(nameBeside(code), '');
  assert.equal(nameBeside(`=HYPERLINK("http://x") ${code}`), 'HYPERLINK http x');
});

test('the report adds up', () => {
  const scenes = drillScenes(5, SCENES);
  const perfect = scenes.map((s): Outcome => (s.scam ? 'caught' : 'right'));
  const naive = scenes.map((s): Outcome => (s.scam ? 'fooled' : 'right'));
  const r = report([{ seed: 5, outcomes: perfect }, { seed: 5, outcomes: naive }], SCENES);
  assert.equal(r.people, 2);
  assert.equal(r.average, 7);
  assert.equal(r.fooledShare, 0.5);
  assert.ok(r.levers.every((l) => l.share === 0.5));
  assert.equal(r.scenes.length, 5);
});
