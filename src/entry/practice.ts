import { addToStats, isGood, points, weakSpot } from '../core/score.ts';
import { load, store } from '../core/store.ts';
import type { Kind, Scene } from '../core/types.ts';
import { hash, rng, shuffle } from '../core/rng.ts';
import { boot } from '../ui/boot.ts';
import { fmt, h } from '../ui/dom.ts';
import { lang, loadScenes } from '../ui/i18n.ts';
import { marks } from '../ui/result.ts';
import { field, playRounds } from '../ui/rounds.ts';
import { Sound } from '../ui/sound.ts';
import { Voice } from '../ui/voice.ts';

void boot(async (app, host) => {
  const all = await loadScenes();
  const save = load();
  const sound = new Sound(save.sound);
  const voice = new Voice(lang);
  const intro = document.querySelector<HTMLElement>('.intro');
  const kinds = [...new Set(all.map((s) => s.kind))];

  const list = (): void => {
    field('ask');
    document.body.classList.remove('playing');
    if (intro) intro.hidden = false;
    const weak = weakSpot(save.stats);
    const open = (k: Kind): number => all.filter((s) => s.kind === k && weak && s.levers.includes(weak) && !(save.seen[s.id] && isGood(save.seen[s.id]!))).length;
    // Three rows at most: when everything is marked, nothing is.
    const worst = weak ? [...kinds].sort((a, b) => open(b) - open(a)).filter((k) => open(k) > 0).slice(0, 3) : [];
    host.replaceChildren(...[
      weak && h('p', { class: 'lead' }, fmt(app.practice.weak, { lever: app.levers[weak] })),
      h('ul', { class: 'board' }, kinds.map((k) => {
        const mine = all.filter((s) => s.kind === k);
        const done = mine.filter((s) => save.seen[s.id] && isGood(save.seen[s.id]!)).length;
        return h('li', null, h('button', { type: 'button', class: worst.includes(k) ? 'marked' : done === mine.length ? 'full' : '', click: () => start(k, mine) },
          h('span', { class: 'name' }, app.practice.kinds[k]), h('span', { class: 'count' }, fmt(app.practice.solved, { n: done, all: mine.length }))));
      })),
    ].filter((x) => !!x) as HTMLElement[]);
  };

  const start = (_kind: Kind, mine: Scene[]): void => {
    if (intro) intro.hidden = true;
    document.body.classList.add('playing');
    const scenes = shuffle(mine, rng(hash(String(Date.now()))));
    playRounds({
      app, host, scenes, sound, voice, leave: './',
      onSound: (on) => { save.sound = on; store(save); },
      onAnswer: (s, o) => { save.stats = addToStats(save.stats, s, o); save.seen[s.id] = o; store(save); },
      onDone: (os) => {
        field('ask');
        const title = h('h2', { class: 'title', tabindex: '-1' }, fmt(app.result.done, { score: points(os), all: os.length }));
        host.replaceChildren(h('section', { class: 'result' }, title, marks(os), h('div', { class: 'row' }, h('button', { type: 'button', class: 'big next', click: () => { list(); window.scrollTo(0, 0); } }, app.result.back))));
        title.focus();
      },
    });
  };
  list();
});
