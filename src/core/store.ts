import type { Lever } from './types.ts';
import { LEVERS } from './types.ts';
import type { LeverStats, Outcome } from './score.ts';
import { emptyStats } from './score.ts';

const KEY = 'nice-try';
const OUTCOMES: readonly string[] = ['caught', 'fooled', 'right', 'alarm'];

export interface Save {
  v: 1;
  days: Record<string, Outcome[]>;
  stats: LeverStats;
  /** The last answer to each scene, for the practice list. */
  seen: Record<string, Outcome>;
  sound: boolean;
}

export const fresh = (): Save => ({ v: 1, days: {}, stats: emptyStats(), seen: {}, sound: true });

const count = (x: unknown): number =>
  typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 ? x : 0;

/** Stored data is treated as untrusted: anything unexpected is dropped, never executed or shown. */
export function readSave(raw: string | null): Save {
  const save = fresh();
  if (!raw) return save;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return save; }
  if (typeof data !== 'object' || data === null) return save;
  const d = data as Record<string, unknown>;
  if (d['sound'] === false) save.sound = false;
  if (typeof d['days'] === 'object' && d['days'] !== null) {
    for (const [day, list] of Object.entries(d['days'])) {
      if (!/^[1-9]\d{0,5}$/.test(day) || !Array.isArray(list) || list.length > 5) continue;
      if (list.every((o) => typeof o === 'string' && OUTCOMES.includes(o))) save.days[day] = list as Outcome[];
    }
  }
  if (typeof d['seen'] === 'object' && d['seen'] !== null) {
    for (const [id, o] of Object.entries(d['seen'])) if (/^[a-z][a-z-]{1,30}$/.test(id) && typeof o === 'string' && OUTCOMES.includes(o)) save.seen[id] = o as Outcome;
  }
  if (typeof d['stats'] === 'object' && d['stats'] !== null) {
    const s = d['stats'] as Record<string, unknown>;
    for (const l of LEVERS) {
      const pair = s[l];
      if (!Array.isArray(pair)) continue;
      const met = count(pair[0]);
      save.stats[l as Lever] = [met, Math.min(met, count(pair[1]))];
    }
  }
  return save;
}

/** Private windows may refuse storage; the game then simply forgets. */
export function load(): Save {
  try { return readSave(localStorage.getItem(KEY)); } catch { return fresh(); }
}

export function store(save: Save): void {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* full or blocked */ }
}

/** Finished days in a row, ending today or yesterday. */
export function streak(days: Save['days'], today: number): number {
  const done = (n: number): boolean => days[String(n)]?.length === 5;
  let n = done(today) ? today : today - 1;
  let run = 0;
  while (n > 0 && done(n)) { run += 1; n -= 1; }
  return run;
}
