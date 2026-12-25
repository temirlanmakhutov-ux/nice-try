import type { Lever, SceneMeta } from './types.ts';
import { LEVERS } from './types.ts';

/** caught: stamped a scam. fooled: trusted one. right: trusted a real one. alarm: stamped a real one. */
export type Outcome = 'caught' | 'fooled' | 'right' | 'alarm';

export function judge(scam: boolean, stamped: boolean): Outcome {
  if (scam) return stamped ? 'caught' : 'fooled';
  return stamped ? 'alarm' : 'right';
}

export const isGood = (o: Outcome): boolean => o === 'caught' || o === 'right';
export const points = (os: readonly Outcome[]): number => os.filter(isGood).length;

export type LeverStats = Record<Lever, [met: number, fooled: number]>;

export const emptyStats = (): LeverStats =>
  ({ fear: [0, 0], rush: [0, 0], rank: [0, 0], greed: [0, 0], heart: [0, 0] });

export function addToStats(stats: LeverStats, scene: SceneMeta, o: Outcome): LeverStats {
  if (!scene.scam) return stats;
  const next = structuredClone(stats);
  for (const l of scene.levers) {
    next[l][0] += 1;
    if (o === 'fooled') next[l][1] += 1;
  }
  return next;
}

/** The string that works best on this player, once there is enough to go on. */
export function weakSpot(stats: LeverStats): Lever | undefined {
  let best: Lever | undefined;
  let worst = 0;
  for (const l of LEVERS) {
    const [met, fooled] = stats[l];
    if (met < 2 || fooled === 0) continue;
    const share = fooled / met;
    if (share > worst) { worst = share; best = l; }
  }
  return best;
}
