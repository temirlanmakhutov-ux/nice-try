import { cleanName } from '../core/family.ts';
import type { Result } from '../core/drill.ts';
import { decodeResult, DRILL, drillHash, report } from '../core/drill.ts';
import { plain } from '../core/parse.ts';
import { boot } from '../ui/boot.ts';
import { $, copy, fmt, h, put } from '../ui/dom.ts';
import { lang, loadScenes, plural } from '../ui/i18n.ts';

void boot(async (app) => {
  const t = app.teams;
  const all = await loadScenes();
  const percent = (x: number): string => new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 0 }).format(x);

  const link = h('div', { role: 'status' });
  const name = h('input', { id: 'team', type: 'text', maxlength: '18', autocomplete: 'organization', required: true, 'aria-describedby': 'team-hint' });
  $('#make').replaceChildren(h('form', { submit: (e) => {
    e.preventDefault();
    const clean = cleanName(name.value);
    if (!clean) { name.focus(); return; }
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
    const url = new URL('../play/', location.href).href + drillHash(clean, seed);
    const status = h('p', { class: 'status' });
    link.replaceChildren(h('p', null, t.ready), h('p', { class: 'code' }, url), h('button', { type: 'button', class: 'big next', click: () => { void copy(url, (ok) => { status.textContent = ok ? app.result.copied : app.result.copyFail; }); } }, t.copy), status);
  } }, h('label', { for: 'team' }, t.name), name, h('p', { id: 'team-hint', class: 'small' }, t.nameHint), h('button', { type: 'submit', class: 'big reject' }, t.make)), link);

  const codes = h('textarea', { id: 'codes', rows: '6', placeholder: t.pastePlaceholder, autocomplete: 'off', spellcheck: 'false' });
  const out = h('div', { class: 'team-report', role: 'status' });
  const show = (): void => {
    const lines = codes.value.split(/\n/).map((l) => l.trim()).filter(Boolean);
    const read = lines.map(decodeResult);
    const good = read.filter((r): r is Result => !!r);
    const bad = read.length - good.length;
    out.replaceChildren();
    if (!good.length) { put(out, h('p', { class: 'status' }, bad ? plural(t.bad, bad) : t.none)); return; }
    if (new Set(good.map((r) => r.seed)).size > 1) { put(out, h('p', { class: 'status' }, t.wrongDrill)); return; }
    const r = report(good, all);
    const bar = (label: string, share: number): HTMLElement => {
      const fill = h('span', { class: 'fill', 'aria-hidden': 'true' });
      fill.style.setProperty('--share', String(share));
      return h('li', null, h('span', { class: 'label' }, label), h('span', { class: 'value' }, percent(share)), fill);
    };
    const title = (id: string): string => { const s = all.find((x) => x.id === id)!; return `${plain(s.from)}: ${s.subject ?? plain(s.lines[0]!.spans)}`; };
    put(out,
      h('dl', { class: 'figures' },
        h('div', null, h('dt', null, t.people), h('dd', null, r.people)),
        h('div', null, h('dt', null, t.average), h('dd', null, `${new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(r.average)}/${DRILL}`)),
        h('div', null, h('dt', null, t.fooledShare), h('dd', null, percent(r.fooledShare)))),
      h('h3', null, t.byLever), h('ul', { class: 'bars' }, r.levers.map((l) => bar(app.levers[l.lever], l.share))),
      r.scenes.length > 0 && h('h3', null, t.hardest), r.scenes.length > 0 && h('ul', { class: 'bars' }, r.scenes.map((s) => bar(title(s.id), s.share))),
      bad > 0 && h('p', { class: 'status' }, plural(t.bad, bad)),
      h('button', { type: 'button', class: 'big next', click: () => save(good) }, t.save));
  };
  const save = (good: readonly Result[]): void => {
    const rows = [['#', ...Array.from({ length: DRILL }, (_, i) => `${i + 1}`)], ...good.map((r, i) => [`${i + 1}`, ...r.outcomes])];
    const url = URL.createObjectURL(new Blob([`\ufeff${rows.map((r) => r.join(';')).join('\r\n')}`], { type: 'text/csv' }));
    const a = h('a', { href: url, download: 'nice-try-team.csv' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  $('#read').replaceChildren(h('form', { submit: (e) => { e.preventDefault(); show(); } }, h('label', { for: 'codes' }, t.paste), codes, h('button', { type: 'submit', class: 'big reject' }, t.show)), out);
});
