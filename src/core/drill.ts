import type { Lever, Scene, SceneMeta } from './types.ts';
import { LEVERS } from './types.ts';
import type { Outcome } from './score.ts';
import { cleanName, fromBase64Url, toBase64Url } from './family.ts';
import { hash, rng, shuffle } from './rng.ts';

/**
 * Team drills without a server. The link carries the team name and a number that picks
 * ten scenes; the result code carries only which answers were given.
 */
export const DRILL = 10;
const WORK: readonly SceneMeta['kind'][] = ['bank', 'work', 'tech', 'phone', 'parcel', 'state', 'travel'];
const ORDER: readonly Outcome[] = ['caught', 'fooled', 'right', 'alarm'];

export interface Drill<S extends SceneMeta = Scene> { name: string; seed: number; scenes: S[] }

/** The drill keeps to the first 60 scenes, so old links and codes stay readable when more are added. */
export function drillScenes<S extends SceneMeta>(seed: number, all: readonly S[]): S[] {
  const next = rng(hash(`nice-try/drill/${seed}`));
  const pool = shuffle(all.slice(0, 60).filter((s) => WORK.includes(s.kind) && s.channel !== 'poster'), next);
  const scams = pool.filter((s) => s.scam).slice(0, 6);
  const reals = pool.filter((s) => !s.scam).slice(0, 4);
  const picked = shuffle([...scams, ...reals], next);
  const first = picked.findIndex((s) => s.channel !== 'call');
  if (first > 0) [picked[0], picked[first]] = [picked[first]!, picked[0]!];
  return picked;
}

export function drillHash(name: string, seed: number): string {
  return `#team=${seed.toString(36)}.${toBase64Url(new TextEncoder().encode(cleanName(name)))}`;
}

export function readDrill(fragment: string, all: readonly Scene[]): Drill | undefined {
  const m = /^#team=([0-9a-z]{1,7})\.([\w-]{1,120})$/.exec(fragment);
  if (!m) return undefined;
  try {
    const name = cleanName(new TextDecoder('utf-8', { fatal: true }).decode(fromBase64Url(m[2]!)));
    const seed = parseInt(m[1]!, 36);
    if (!name || !Number.isSafeInteger(seed) || seed > 0xffffffff) return undefined;
    return { name, seed, scenes: drillScenes(seed, all) };
  } catch { return undefined; }
}

const sum = (b: Uint8Array): number => hash(Array.from(b, (x) => String.fromCharCode(x)).join('')) & 0xffff;

/** version | seed (4) | two bits per answer (3) | checksum (2), so a typo is noticed */
export function encodeResult(d: { seed: number }, os: readonly Outcome[]): string {
  const b = new Uint8Array(10);
  b[0] = 1;
  new DataView(b.buffer).setUint32(1, d.seed);
  os.slice(0, DRILL).forEach((x, i) => { b[5 + (i >> 2)]! |= ORDER.indexOf(x) << ((i & 3) * 2); });
  const c = sum(b.slice(0, 8));
  b[8] = c >> 8;
  b[9] = c & 255;
  return `NT-${toBase64Url(b)}`;
}

export interface Result { seed: number; outcomes: Outcome[] }

export function decodeResult(code: string): Result | undefined {
  const m = /NT-([\w-]{14})(?![\w-])/.exec(code);
  if (!m) return undefined;
  const b = fromBase64Url(m[1]!);
  if (b.length !== 10 || b[0] !== 1 || sum(b.slice(0, 8)) !== (b[8]! << 8 | b[9]!)) return undefined;
  return {
    seed: new DataView(b.buffer).getUint32(1),
    outcomes: Array.from({ length: DRILL }, (_, i) => ORDER[(b[5 + (i >> 2)]! >> ((i & 3) * 2)) & 3]!),
  };
}

/** What stands next to the code: an optional name, typed by the organiser and kept on their device. */
export const nameBeside = (line: string): string =>
  line.replace(/NT-[\w-]{14}/, '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);

export interface TeamReport {
  people: number; average: number; fooledShare: number;
  levers: { lever: Lever; share: number }[];
  scenes: { id: string; share: number }[];
}

export function report(results: readonly Result[], all: readonly SceneMeta[]): TeamReport {
  const scenes = drillScenes(results[0]!.seed, all);
  const n = results.length;
  const good = results.map((r, k) => r.outcomes.filter((o, i) => (scenes[i]!.scam ? o === 'caught' : o === 'right') && k >= 0).length);
  const fooled = (i: number): number => results.filter((r) => r.outcomes[i] === 'fooled').length;
  const levers = LEVERS.map((lever) => {
    const at = scenes.flatMap((s, i) => (s.scam && s.levers.includes(lever) ? [i] : []));
    return { lever, share: at.length ? at.reduce((x, i) => x + fooled(i), 0) / (at.length * n) : -1 };
  }).filter((l) => l.share >= 0).sort((a, b) => b.share - a.share);
  return {
    people: n,
    average: good.reduce((a, b) => a + b, 0) / n,
    fooledShare: results.filter((r) => r.outcomes.includes('fooled')).length / n,
    levers,
    scenes: scenes.map((s, i) => ({ id: s.id, share: fooled(i) / n, scam: s.scam })).filter((s) => s.scam && s.share > 0).sort((a, b) => b.share - a.share).slice(0, 5).map(({ id, share }) => ({ id, share })),
  };
}
