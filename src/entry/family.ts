import type { Family } from '../core/family.ts';
import { cleanName, forgetFamily, loadFamily, looksLikeInvite, msLeft, newFamily, openInvite, PASS_WORDS, saveFamily, sealInvite, windowOf, wordsFor } from '../core/family.ts';
import { boot } from '../ui/boot.ts';
import { copy, fmt, h, put } from '../ui/dom.ts';
import { clock, lang, loadWords } from '../ui/i18n.ts';
import { qrPicture } from '../ui/message.ts';

/** Letters that sound or look alike are treated as equal when words are typed. */
const same = (s: string): string => s.trim().toLocaleLowerCase(lang).normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').replace(/\s+/g, ' ');

function canStore(): boolean {
  try { localStorage.setItem('nice-try-test', '1'); localStorage.removeItem('nice-try-test'); return true; } catch { return false; }
}

void boot(async (app, host) => {
  const t = app.family;
  const words = await loadWords();
  const intro = document.querySelector<HTMLElement>('.intro');
  let timer = 0;
  const page = (cls: string, ...kids: Parameters<typeof put>[1][]): void => { clearInterval(timer); host.replaceChildren(h('div', { class: cls }, ...kids)); window.scrollTo(0, 0); };
  const focus = (): void => host.querySelector<HTMLElement>('h2[tabindex]')?.focus({ preventScroll: true });

  // The invitation leaves the address bar and the history entry at once.
  let code = '';
  const fragment = /^#join=([\w-]+)$/.exec(location.hash)?.[1];
  if (location.hash) history.replaceState(null, '', location.pathname);
  if (fragment && looksLikeInvite(fragment)) code = fragment;

  if (!canStore()) { host.replaceChildren(h('p', { class: 'lead' }, t.blocked)); return; }

  const create = (): void => {
    if (intro) intro.hidden = false;
    const rows = h('div', { class: 'names' });
    const who = h('div', { class: 'who-am-i', role: 'radiogroup', 'aria-label': t.me });
    const error = h('p', { class: 'status', role: 'alert' });
    const names: string[] = [...t.examples];
    let me = names.length - 1;
    const draw = (): void => {
      rows.replaceChildren(...names.map((n, i) => h('div', { class: 'name-row' },
        h('input', { type: 'text', value: n, maxlength: '18', 'aria-label': fmt(t.name, { n: i + 1 }), autocomplete: 'off', autocapitalize: 'words', input: (e) => { names[i] = (e.target as HTMLInputElement).value; pick(); } }),
        names.length > 2 && h('button', { type: 'button', class: 'plain', 'aria-label': fmt(t.remove, { name: n || i + 1 }), click: () => { names.splice(i, 1); if (me >= names.length || me > i) me -= 1; me = Math.max(0, me); draw(); } }, '×'))));
      if (names.length < 8) rows.append(h('button', { type: 'button', class: 'link', click: () => { names.push(''); draw(); rows.querySelectorAll('input')[names.length - 1]?.focus(); } }, t.add));
      pick();
    };
    const pick = (): void => {
      who.replaceChildren(...names.map((n, i) => cleanName(n) && h('label', null, h('input', { type: 'radio', name: 'me', value: i, checked: i === me, change: () => { me = i; } }), h('span', null, cleanName(n)))).filter((x) => !!x) as HTMLElement[]);
    };
    draw();
    page('family-new',
      h('form', { submit: (e) => {
        e.preventDefault();
        const filled = names.map((n, i) => ({ n: cleanName(n), me: i === me })).filter((x) => x.n);
        if (filled.length < 2) { error.textContent = t.needTwo; return; }
        const f = newFamily(filled.map((x) => x.n), Math.max(0, filled.findIndex((x) => x.me)));
        saveFamily(f);
        void navigator.storage?.persist?.();
        void invite(f);
      } }, h('h2', null, t.names), h('p', null, t.namesHint), rows, h('h2', null, t.me), who, error, h('button', { type: 'submit', class: 'big next' }, t.create)),
      h('form', { class: 'paste', submit: (e) => {
        e.preventDefault();
        const input = (e.target as HTMLFormElement).querySelector('input')!;
        const found = /#join=([\w-]+)/.exec(input.value)?.[1] ?? '';
        if (looksLikeInvite(found)) { code = found; join(); } else (e.target as HTMLFormElement).querySelector('.status')!.textContent = t.pasteBad;
      } }, h('label', { for: 'paste' }, t.joinPaste), h('div', { class: 'row' }, h('input', { id: 'paste', type: 'text', placeholder: t.pasteHint, autocomplete: 'off', spellcheck: 'false' }), h('button', { type: 'submit', class: 'big small-button' }, t.joinButton)), h('p', { class: 'status', role: 'alert' })));
  };

  const invite = async (f: Family): Promise<void> => {
    if (intro) intro.hidden = true;
    const { code: sealed, pass } = await sealInvite(f);
    const link = new URL('./', location.href).href + `#join=${sealed}`;
    const status = h('p', { class: 'status', role: 'status' });
    page('family-invite', h('div', null, h('h2', { tabindex: '-1' }, t.invite), qrPicture(link, t.invite)),
      h('div', null, h('p', { class: 'lead' }, t.inviteHint), h('ol', { class: 'pass' }, pass.map((i) => h('li', null, words[i]))), h('p', null, t.inviteWarn),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'big next', click: () => { live(f); focus(); } }, t.ready), h('button', { type: 'button', class: 'link', click: () => { void copy(link, (ok) => { status.textContent = ok ? app.result.copied : app.result.copyFail; }); } }, t.link)), status));
    focus();
  };

  const join = (): void => {
    if (intro) intro.hidden = true;
    const error = h('p', { class: 'status', role: 'alert' });
    const known = new Map(words.map((w, i) => [same(w), i]));
    const inputs = Array.from({ length: PASS_WORDS }, (_, i) => h('input', { type: 'text', 'aria-label': fmt(t.joinWord, { n: i + 1 }), placeholder: fmt(t.joinWord, { n: i + 1 }), autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', enterkeyhint: i < PASS_WORDS - 1 ? 'next' : 'done' }));
    const button = h('button', { type: 'submit', class: 'big next' }, t.joinButton);
    page('family-join', h('form', { submit: (e) => {
      e.preventDefault();
      const pass = inputs.map((x) => known.get(same(x.value)));
      if (pass.some((p) => p === undefined)) { error.textContent = t.joinBad; inputs[pass.indexOf(undefined)]!.focus(); return; }
      button.disabled = true;
      button.textContent = t.joinWait;
      openInvite(code, pass as number[]).then((f) => { code = ''; whoAmI(f); }, () => { error.textContent = t.joinBad; button.disabled = false; button.textContent = t.joinButton; });
    } }, h('h2', { tabindex: '-1' }, t.joinTitle), h('p', { class: 'lead' }, t.joinHint), h('div', { class: 'pass-inputs' }, inputs), error, button));
    inputs[0]!.focus({ preventScroll: true });
  };

  const whoAmI = (f: Omit<Family, 'me'>): void => {
    page('family-who', h('h2', { tabindex: '-1' }, t.me), h('div', { class: 'people' }, f.members.map((n, me) => h('button', { type: 'button', click: () => {
      const mine = { ...f, me };
      saveFamily(mine);
      void navigator.storage?.persist?.();
      live(mine);
      focus();
    } }, n))));
    focus();
  };

  const live = (f: Family): void => {
    if (intro) intro.hidden = true;
    let asked = -1;
    const mine = h('p', { class: 'words' });
    const answer = h('div', { class: 'their-words', 'aria-live': 'polite' });
    const left = h('p', { class: 'left' });
    const drain = h('span', { class: 'drain', 'aria-hidden': 'true' });
    const say = async (el: Element, member: number, window: number): Promise<void> => { const [a, b] = await wordsFor(f.secret, member, window); el.replaceChildren(h('span', null, words[a]), ' ', h('span', null, words[b])); };
    let shown = -1;
    const refresh = async (): Promise<void> => {
      const w = windowOf(Date.now());
      shown = w;
      await say(mine, f.me, w);
      if (asked < 0) return;
      const now = h('p', { class: 'words' });
      const old = h('span');
      await Promise.all([say(now, asked, w), say(old, asked, w - 1)]);
      answer.replaceChildren(h('p', null, t.theirsHint), now, h('p', { class: 'before' }, `${t.before} `, old), h('p', { class: 'wrong' }, t.wrong));
    };
    const others = f.members.map((n, i) => ({ n, i })).filter((x) => x.i !== f.me);
    const buttons = others.map((x) => h('button', { type: 'button', 'aria-pressed': 'false', click: () => {
      asked = x.i;
      buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(others[k]!.i === asked)));
      void refresh();
    } }, x.n));
    const ios = /iP(?:hone|ad|od)/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches;
    const danger = h('div', { class: 'row' });
    const calm = (): void => danger.replaceChildren(h('button', { type: 'button', class: 'link', click: () => { void invite(f); } }, t.showInvite), h('button', { type: 'button', class: 'link', click: () => {
      danger.replaceChildren(h('p', null, t.forgetAsk), h('button', { type: 'button', class: 'big reject small-button', click: () => { forgetFamily(); create(); } }, t.yes), h('button', { type: 'button', class: 'big small-button', click: calm }, t.no));
    } }, t.forget));
    calm();
    page('family-live',
      h('section', { class: 'theirs' }, h('h2', { tabindex: '-1' }, t.theirs), h('div', { class: 'people' }, buttons), answer),
      h('section', { class: 'mine' }, h('h2', null, `${t.mine}: ${f.members[f.me]}`), mine, h('p', null, t.mineHint), left, h('span', { class: 'track' }, drain)),
      h('section', { class: 'notes' }, ios && h('p', null, t.home), h('p', null, t.clock), danger));
    const tick = (): void => {
      const ms = msLeft(Date.now());
      left.textContent = fmt(t.left, { time: clock(ms) });
      drain.style.setProperty('--left', String(ms / 120_000));
      if (windowOf(Date.now()) !== shown) void refresh();
    };
    tick();
    timer = window.setInterval(tick, 500);
  };

  const saved = loadFamily();
  if (code) join(); else if (saved) live(saved); else create();
});
