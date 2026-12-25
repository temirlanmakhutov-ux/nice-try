import { cleanName } from '../core/family.ts';
import type { Result } from '../core/drill.ts';
import { decodeResult, DRILL, drillHash, nameBeside, report } from '../core/drill.ts';
import { points } from '../core/score.ts';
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
  type Person = Result & { name: string };
  const nameOf = (p: Person, i: number): string => p.name || fmt(t.nobody, { n: i + 1 });
  const show = (): void => {
    const lines = codes.value.split(/\n/).map((l) => l.trim()).filter(Boolean);
    const good: Person[] = lines.flatMap((l) => { const r = decodeResult(l); return r ? [{ ...r, name: nameBeside(l) }] : []; });
    const bad = lines.length - good.length;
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
      h('section', { class: 'record' }, h('h3', null, t.record), h('p', null, `Nice Try, ${new Intl.DateTimeFormat(lang, { dateStyle: 'long' }).format(new Date())}`),
        h('table', null, h('thead', null, h('tr', null, h('th', { scope: 'col' }, t.person), h('th', { scope: 'col' }, t.right))),
          h('tbody', null, good.map((p, i) => h('tr', null, h('td', null, nameOf(p, i)), h('td', null, `${points(p.outcomes)}/${DRILL}`)))))),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'big next', click: () => window.print() }, t.print), h('button', { type: 'button', class: 'link save', click: () => save(good) }, t.save)));
  };
  const save = (good: readonly Person[]): void => {
    // A leading apostrophe-proof cell: a name that starts like a formula must not run in a spreadsheet.
    const cell = (s: string): string => s.replace(/^[^\p{L}\p{N}]+/u, '');
    const rows = [[t.person, t.right, ...Array.from({ length: DRILL }, (_, i) => `${i + 1}`)], ...good.map((r, i) => [cell(nameOf(r, i)), `${points(r.outcomes)}`, ...r.outcomes])];
    const url = URL.createObjectURL(new Blob([`\ufeff${rows.map((r) => r.join(';')).join('\r\n')}`], { type: 'text/csv' }));
    const a = h('a', { href: url, download: 'nice-try-team.csv' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  $('#read').replaceChildren(h('form', { submit: (e) => { e.preventDefault(); show(); } }, h('label', { for: 'codes' }, t.paste), codes, h('p', { class: 'small' }, t.nameTip), h('button', { type: 'submit', class: 'big reject' }, t.show)), out);
});
