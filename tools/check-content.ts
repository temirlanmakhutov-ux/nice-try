/** Every language must tell the same stories: same scenes, same number of explanations, every mark explained. */
import fs from 'node:fs';
import { parseScenes, plain } from '../src/core/parse.ts';
import { SCENES } from '../src/content/scenes.ts';
import { LANGS } from '../src/core/types.ts';
import type { SceneText } from '../src/core/types.ts';

export function contentProblems(): string[] {
  const out: string[] = [];
  const en = parseScenes(fs.readFileSync(new URL('../src/content/scenes/en.txt', import.meta.url), 'utf8'));
  for (const lang of LANGS) {
    const file = new URL(`../src/content/scenes/${lang}.txt`, import.meta.url);
    if (!fs.existsSync(file)) { out.push(`${lang}: no scenes`); continue; }
    const all = parseScenes(fs.readFileSync(file, 'utf8'));
    for (const s of SCENES) if (!all.has(s.id)) out.push(`${lang}/${s.id}: missing`);
    for (const [id, t] of all) {
      const e = en.get(id);
      if (!e || !SCENES.some((s) => s.id === id)) { out.push(`${lang}/${id}: unknown scene`); continue; }
      const marks = new Set(allSpans(t).flatMap((s) => (s.k ? [s.k] : [])));
      t.tells.forEach((_, i) => { if (!marks.has(i + 1)) out.push(`${lang}/${id}: explanation ${i + 1} has no mark`); });
      for (const k of marks) if (!t.tells[k - 1]) out.push(`${lang}/${id}: mark ${k} has no explanation`);
      if (t.tells.length !== e.tells.length) out.push(`${lang}/${id}: ${t.tells.length} explanations, English has ${e.tells.length}`);
      if (t.lines.length !== e.lines.length) out.push(`${lang}/${id}: ${t.lines.length} lines, English has ${e.lines.length}`);
      if (!t.from.length || !t.rule || !t.lines.length) out.push(`${lang}/${id}: something is empty`);
      for (const k of ['context', 'addr', 'subject', 'button'] as const) if (!!t[k] !== !!e[k]) out.push(`${lang}/${id}: "${k}" differs from English`);
      const text = [t.from, t.addr ?? [], t.button ?? [], ...t.lines.map((l) => l.spans)].map(plain).concat(t.subject ?? '', t.context ?? '', t.rule, t.tells).join('\n');
      for (const m of text.matchAll(/(?:[a-z0-9_-]+\.)+([a-z]{2,})/gi)) if (m[1] !== 'example' && !/^(green\.cafe|laura\.stein|j\.whitfield|nina\.hall)/.test(m[0])) out.push(`${lang}/${id}: real-looking address ${m[0]}`);
      if (/[{}]/.test(text)) out.push(`${lang}/${id}: stray bracket`);
    }
  }
  return out;
}

export const allSpans = (t: SceneText) => [...t.from, ...(t.addr ?? []), ...(t.button ?? []), ...t.lines.flatMap((l) => l.spans)];

if (process.argv[1] && import.meta.url.endsWith(encodeURI(process.argv[1].split('/').pop()!))) {
  const p = contentProblems();
  console.log(p.length ? p.join('\n') : 'content is complete');
}
