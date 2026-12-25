import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailyFive, dayNumber, msToNextDay } from '../src/core/daily.ts';
import { SCENES } from '../src/content/scenes.ts';

const DAYS = 400;
const plan = Array.from({ length: DAYS }, (_, i) => dailyFive(i + 1, SCENES));

test('every day has five different scenes', () => {
  plan.forEach((d, i) => {
    assert.equal(d.length, 5, `day ${i + 1}`);
    assert.equal(new Set(d.map((s) => s.id)).size, 5, `day ${i + 1}`);
  });
});

test('two to four scams a day, never the same count for long', () => {
  const counts = plan.map((d) => d.filter((s) => s.scam).length);
  assert.ok(counts.every((c) => c >= 2 && c <= 4), String(counts));
  assert.ok(new Set(counts.slice(0, 12)).size > 1);
});

test('no scene comes back within four days', () => {
  for (let i = 0; i < DAYS; i++) {
    const near = new Set(plan.slice(i + 1, i + 5).flat().map((s) => s.id));
    for (const s of plan[i]!) assert.ok(!near.has(s.id), `day ${i + 1}: ${s.id}`);
  }
});

test('days are varied: three channels or more, two calls at most, never a call first', () => {
  plan.forEach((d, i) => {
    assert.ok(new Set(d.map((s) => s.channel)).size >= 3, `day ${i + 1}`);
    assert.ok(d.filter((s) => s.channel === 'call').length <= 2, `day ${i + 1}`);
    assert.notEqual(d[0]!.channel, 'call', `day ${i + 1}`);
  });
});

test('the position of a scene does not reveal the answer', () => {
  for (let p = 0; p < 5; p++) {
    const share = plan.filter((d) => d[p]!.scam).length / DAYS;
    assert.ok(share > 0.35 && share < 0.85, `position ${p + 1}: ${share}`);
  }
});

test('adding scenes later does not change days already played', () => {
  const more = [...SCENES, ...SCENES.slice(0, 10).map((s) => ({ ...s, id: `${s.id}-2` }))];
  for (let day = 1; day <= 60; day++) assert.deepEqual(dailyFive(day, more), dailyFive(day, SCENES));
});

test('the calendar: local midnight, summer time included', () => {
  assert.equal(dayNumber(new Date(2026, 11, 25, 0, 0, 1)), 1);
  assert.equal(dayNumber(new Date(2026, 11, 25, 23, 59)), 1);
  assert.equal(dayNumber(new Date(2026, 11, 26, 0, 0)), 2);
  assert.equal(dayNumber(new Date(2020, 0, 1)), 1);
  let last = 0;
  for (let i = 0; i < 800; i++) {
    const n = dayNumber(new Date(2026, 11, 25 + i, 12));
    assert.equal(n, last + 1);
    last = n;
  }
  assert.equal(msToNextDay(new Date(2027, 0, 1, 23, 59, 0)), 60_000);
});
