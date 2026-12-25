import type { Line, SceneText, Span } from './types.ts';

/** `Pay {1:$1.45} today` becomes text runs; the number points at an explanation. */
export function spans(src: string): Span[] {
  const out: Span[] = [];
  let at = 0;
  for (const m of src.matchAll(/\{(\d):([^{}]+)\}/g)) {
    if (m.index > at) out.push({ t: src.slice(at, m.index) });
    out.push({ t: m[2]!, k: Number(m[1]) });
    at = m.index + m[0].length;
  }
  if (at < src.length) out.push({ t: src.slice(at) });
  return out;
}

export const plain = (s: readonly Span[]): string => s.map((x) => x.t).join('');

/**
 * Scenes are written as plain text so that a person can read and correct them:
 *
 *   @id
 *   c context          f sender          a address or number
 *   s subject          > their line      < your line
 *   b button           1 2 3 tells       w the rule to remember
 */
export function parseScenes(src: string): Map<string, SceneText> {
  const out = new Map<string, SceneText>();
  let cur: SceneText | undefined;
  src.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    if (line.startsWith('@')) {
      const id = line.slice(1).trim();
      if (out.has(id)) throw new Error(`line ${i + 1}: scene "${id}" is defined twice`);
      cur = { from: [], lines: [], tells: [], rule: '' };
      out.set(id, cur);
      return;
    }
    const key = line[0]!;
    const value = line.slice(1).trim();
    if (!cur || !value) throw new Error(`line ${i + 1}: cannot read "${line}"`);
    switch (key) {
      case 'c': cur.context = value; break;
      case 'f': cur.from = spans(value); break;
      case 'a': cur.addr = spans(value); break;
      case 's': cur.subject = value; break;
      case 'b': cur.button = spans(value); break;
      case 'w': cur.rule = value; break;
      case '>': cur.lines.push({ spans: spans(value) } satisfies Line); break;
      case '<': cur.lines.push({ spans: spans(value), me: true } satisfies Line); break;
      case '1': case '2': case '3': cur.tells[Number(key) - 1] = value; break;
      default: throw new Error(`line ${i + 1}: unknown mark "${key}"`);
    }
  });
  return out;
}
