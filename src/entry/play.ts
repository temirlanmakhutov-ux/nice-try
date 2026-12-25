import { dailyFive, dayNumber, msToNextDay } from '../core/daily.ts';
import { addToStats, points } from '../core/score.ts';
import type { Outcome } from '../core/score.ts';
import { load, store, streak } from '../core/store.ts';
import type { Scene } from '../core/types.ts';
import { cleanName } from '../core/family.ts';
import { encodeResult, readDrill } from '../core/drill.ts';
import { boot } from '../ui/boot.ts';
import { copy, fmt, h } from '../ui/dom.ts';
import { clock, lang, loadScenes, plural } from '../ui/i18n.ts';
import { card, dayLabel, marks, shareButton, shareUrl, strip, trickOfTheDay } from '../ui/result.ts';
import { field, playRounds } from '../ui/rounds.ts';
import { Sound } from '../ui/sound.ts';
import { Voice } from '../ui/voice.ts';

void boot(async (app, host) => {
  const all = await loadScenes();
  const save = load();
  const sound = new Sound(save.sound);
  const voice = new Voice(lang);
  const onSound = (on: boolean): void => { save.sound = on; store(save); };
  const remember = (scene: Scene, outcome: Outcome): void => { save.stats = addToStats(save.stats, scene, outcome); save.seen[scene.id] = outcome; };

  const drill = readDrill(location.hash, all);
  if (drill) {
    // A team drill: ten scenes, the same for the whole team, and a code instead of a report.
    field('ask');
    const name = cleanName(drill.name);
    const start = h('button', { type: 'button', class: 'big next', click: () => playRounds({
      app, host, scenes: drill.scenes, sound, voice, leave: '../teams/', onSound,
      onAnswer: (s, o) => { remember(s, o); store(save); },
      onDone: (os) => {
        field('ask');
        const code = encodeResult(drill, os);
        const status = h('p', { class: 'status', role: 'status' });
        const title = h('h2', { class: 'title', tabindex: '-1' }, fmt(app.result.done, { score: points(os), all: os.length }));
        host.replaceChildren(h('section', { class: 'result' }, title, marks(os), h('h3', null, app.teams.codeTitle), h('p', null, app.teams.codeHint), h('p', { class: 'code' }, code),
          h('div', { class: 'row' }, h('button', { type: 'button', class: 'big next', click: () => { void copy(code, (ok) => { status.textContent = ok ? app.result.copied : app.result.copyFail; }); } }, app.teams.copyCode)), status));
        title.focus();
      },
    }) }, app.teams.start);
    host.replaceChildren(h('section', { class: 'result' }, h('h2', { class: 'title' }, fmt(app.teams.drill, { name })), h('p', { class: 'lead' }, app.teams.drillHint), h('div', { class: 'row' }, start)));
    return;
  }

  const day = dayNumber(new Date());
  const byId = new Map(all.map((s) => [s.id, s]));
  const five = dailyFive(day, all).map((s) => byId.get(s.id)!);

  const finish = (os: readonly Outcome[], played: boolean): void => {
    field('ask');
    const score = points(os);
    const trick = trickOfTheDay(five, os);
    const run = streak(save.days, day);
    const status = h('p', { class: 'status', role: 'status' });
    const next = h('span');
    const tick = (): void => {
      next.textContent = fmt(app.result.next, { time: clock(msToNextDay(new Date())) });
      if (dayNumber(new Date()) !== day) location.reload();
    };
    tick();
    setInterval(tick, 1000);
    const title = h('h2', { class: 'title', tabindex: '-1' }, app.result.titles[score]);
    const note = trick ? fmt(app.result.fooledBy, { lever: app.levers[trick] }) : score === 5 ? app.result.perfect : app.result.alarms;
    host.replaceChildren(h('section', { class: 'result daily' },
      h('p', { class: 'score', 'aria-label': `${score}/5` }, h('span', { 'aria-hidden': 'true' }, `${score}/5`)),
      h('div', { class: 'result-body' },
        title, marks(os), h('p', { class: 'lead' }, played ? app.result.again : note),
        h('div', { class: 'row' },
          shareButton(app, app.result.share, 'big reject', async () => ({
            text: `${fmt(app.result.shareText, { n: day, score })}\n${strip(os)}\n${app.result.shareAsk} ${shareUrl()}`,
            file: await card(app, dayLabel(app, day), os, lang),
          }), status),
          shareButton(app, app.result.test, 'big next', async () => ({ text: `${app.result.testText} ${shareUrl()}` }), status)),
        status,
        h('p', { class: 'facts' }, h('span', null, dayLabel(app, day)), run > 1 && h('span', null, plural(app.result.streak, run)), next),
        h('p', { class: 'more-links' }, h('a', { href: '../practice/' }, app.result.more), h('a', { href: '../family/' }, app.result.family)))));
    title.focus({ preventScroll: true });
  };

  const before = save.days[String(day)] ?? [];
  if (before.length === 5) { finish(before, true); return; }
  playRounds({
    app, host, scenes: five, before, sound, voice, leave: '../', onSound,
    onAnswer: (scene, outcome, os) => { save.days[String(day)] = [...os]; remember(scene, outcome); store(save); },
    onDone: (os) => finish(os, false),
  });
});
