import { check } from '../core/check.ts';
import { boot } from '../ui/boot.ts';
import { h, put } from '../ui/dom.ts';

void boot((app, host) => {
  const t = app.check;
  const text = h('textarea', { id: 'message', rows: '7', maxlength: '5000', placeholder: t.placeholder, autocomplete: 'off', spellcheck: 'false' });
  const out = h('div', { class: 'report', role: 'status' });
  const show = (): void => {
    const r = check(text.value);
    out.replaceChildren();
    if (r.empty) { put(out, h('p', { class: 'status' }, t.empty)); text.focus(); return; }
    const title = h('h2', { tabindex: '-1' }, t.titles[r.level]);
    put(out, h('div', { class: `verdict-box level-${r.level}` }, title, h('p', { class: 'lead' }, t.notes[r.level])));
    if (r.found.length) {
      put(out, h('h3', null, t.found), h('ul', { class: 'flags' }, r.found.map((f) => {
        const [name, why] = t.flags[f.flag] as [string, string];
        return h('li', null, h('b', null, name), h('p', null, why), h('q', null, f.quote));
      })));
    }
    put(out, h('button', { type: 'button', class: 'big next', click: () => { text.value = ''; out.replaceChildren(); text.focus(); window.scrollTo(0, 0); } }, t.clear));
    title.focus();
  };
  host.replaceChildren(
    h('form', { class: 'check-form', submit: (e) => { e.preventDefault(); show(); } },
      h('label', { for: 'message' }, t.label), text, h('button', { type: 'submit', class: 'big reject' }, t.button)),
    out,
  );
});
