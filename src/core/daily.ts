import type { SceneMeta } from './types.ts';
import { hash, rng, shuffle } from './rng.ts';

export const PER_DAY = 5;

/** Day 1 in the player's own calendar. */
const EPOCH = Date.UTC(2026, 11, 25);

/**
 * Which scenes are in rotation from which day.
 * Add new scenes to the END of the list and a new line here: past and running days
 * then stay the same for everyone, whatever version of the site they have open.
 */
export const RELEASES: readonly { from: number; count: number }[] = [{ from: 1, count: 100 }];

export function dayNumber(now: Date): number {
  const local = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(1, Math.round((local - EPOCH) / 86_400_000) + 1);
}

export function msToNextDay(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}

function penalty(days: SceneMeta[][], before: SceneMeta[][]): number {
  let bad = 0;
  days.forEach((day) => {
    const calls = day.filter((s) => s.channel === 'call').length;
    if (calls === 0) bad += 2;
    if (calls > 2) bad += 4 * (calls - 2);
    bad += 3 * (PER_DAY - new Set(day.map((s) => s.kind)).size);
    if (new Set(day.map((s) => s.channel)).size < 3) bad += 3;
    if (day.every((s) => s.level > 1)) bad += 1;
    if (day.filter((s) => s.level === 3).length > 2) bad += 1;
  });
  // The end of one cycle must not repeat at the start of the next.
  const recent = new Set(before.slice(-4).flat().map((s) => s.id));
  days.slice(0, 4).forEach((day) => day.forEach((s) => { if (recent.has(s.id)) bad += 6; }));
  return bad;
}

function order(day: SceneMeta[], next: () => number): SceneMeta[] {
  const easyFirst = shuffle(day, next).sort((a, b) => a.level - b.level);
  // A ringing phone as the very first thing is a lot; let the player settle in.
  if (easyFirst[0]!.channel === 'call') {
    const swap = easyFirst.findIndex((s) => s.channel !== 'call');
    if (swap > 0) [easyFirst[0], easyFirst[swap]] = [easyFirst[swap]!, easyFirst[0]!];
  }
  return easyFirst;
}

const memo = new Map<string, SceneMeta[][]>();

/** One full turn through the scenes, split into days: deal the cards, then swap until the days are varied. */
function cycle(scenes: readonly SceneMeta[], release: number, n: number): SceneMeta[][] {
  const key = `${release}:${scenes.length}:${n}`;
  const known = memo.get(key);
  if (known) return known;

  const days = Math.floor(scenes.length / PER_DAY);
  const before = n > 0 ? cycle(scenes, release, n - 1) : [];
  const next = rng(hash(`nice-try/${release}/${n}`));
  const scams = shuffle(scenes.filter((s) => s.scam), next);
  const reals = shuffle(scenes.filter((s) => !s.scam), next);

  // Two, three or four scams a day, so that counting never gives the answer away.
  const counts = Array.from({ length: days }, () => 3);
  for (let i = 0; i + 1 < days; i += 2) if (next() < 0.6) { counts[i] = 4; counts[i + 1] = 2; }
  const plan = shuffle(counts, next).map((c) => [...scams.splice(0, c), ...reals.splice(0, PER_DAY - c)]);

  let score = penalty(plan, before);
  const calls = scenes.filter((s) => s.channel === 'call').length;
  const floor = 2 * Math.max(0, days - calls);
  for (let step = 0; step < 6000 && score > floor; step++) {
    const i = Math.floor(next() * days);
    const j = Math.floor(next() * days);
    const a = Math.floor(next() * PER_DAY);
    const b = Math.floor(next() * PER_DAY);
    const x = plan[i]![a]!;
    const y = plan[j]![b]!;
    if (i === j || x.scam !== y.scam) continue;
    plan[i]![a] = y;
    plan[j]![b] = x;
    const now = penalty(plan, before);
    if (now <= score) { score = now; continue; }
    plan[i]![a] = x;
    plan[j]![b] = y;
  }
  const done = plan.map((d) => order(d, next));
  memo.set(key, done);
  return done;
}

/** The same five for everyone, worked out on the device without asking a server. */
export function dailyFive(day: number, all: readonly SceneMeta[]): SceneMeta[] {
  let index = 0;
  RELEASES.forEach((r, i) => { if (day >= r.from) index = i; });
  const release = RELEASES[index]!;
  const scenes = all.slice(0, release.count);
  const length = Math.floor(scenes.length / PER_DAY);
  const offset = day - release.from;
  return cycle(scenes, index, Math.floor(offset / length))[offset % length]!;
}
