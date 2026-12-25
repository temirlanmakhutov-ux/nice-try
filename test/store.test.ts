import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fresh, readSave, streak } from '../src/core/store.ts';
import { addToStats, emptyStats, judge, points, weakSpot } from '../src/core/score.ts';
import { spans, parseScenes } from '../src/core/parse.ts';
import { contentProblems } from '../tools/check-content.ts';

test('broken or hostile storage falls back to a clean start', () => {
  for (const raw of [null, '', '{', 'null', '[]', '7', '{"days":{"__proto__":["caught"]}}', '{"days":{"1":["<b>"]}}', '{"days":{"1":["caught","caught","caught","caught","caught","caught"]}}', '{"stats":{"fear":[-1,9]}}'])
    assert.deepEqual(readSave(raw), fresh(), String(raw));
  const ok = readSave('{"v":1,"sound":false,"days":{"3":["caught","right"]},"stats":{"fear":[4,9]}}');
  assert.deepEqual(ok.days, { 3: ['caught', 'right'] });
  assert.deepEqual(ok.stats.fear, [4, 4]);
  assert.equal(ok.sound, false);
});

test('streak counts finished days up to today or yesterday', () => {
  const full = ['caught', 'caught', 'right', 'right', 'fooled'] as const;
  const days = { 4: [...full], 5: [...full], 6: [...full] };
  assert.equal(streak(days, 6), 3);
  assert.equal(streak(days, 7), 3);
  assert.equal(streak(days, 8), 0);
  assert.equal(streak({ ...days, 7: ['caught'] }, 7), 3);
});

test('scoring', () => {
  assert.equal(judge(true, true), 'caught');
  assert.equal(judge(true, false), 'fooled');
  assert.equal(judge(false, true), 'alarm');
  assert.equal(judge(false, false), 'right');
  assert.equal(points(['caught', 'fooled', 'alarm', 'right']), 2);
  const scene = { id: 'x', channel: 'sms', kind: 'bank', level: 1, scam: true, levers: ['fear', 'rush'] } as const;
  let s = emptyStats();
  assert.equal(weakSpot(s), undefined);
  s = addToStats(addToStats(s, scene, 'fooled'), { ...scene, levers: ['rush'] }, 'caught');
  assert.deepEqual(s.rush, [2, 1]);
  assert.equal(weakSpot(s), 'rush');
});

test('scene text: marks become spans, mistakes are reported', () => {
  assert.deepEqual(spans('Pay {1:$1.45} {2:today}'), [{ t: 'Pay ' }, { t: '$1.45', k: 1 }, { t: ' ' }, { t: 'today', k: 2 }]);
  assert.throws(() => parseScenes('@a\n@a'));
  assert.throws(() => parseScenes('@a\nz what'));
});

test('all languages tell the same 60 stories and use only impossible addresses', () => {
  assert.deepEqual(contentProblems(), []);
});
