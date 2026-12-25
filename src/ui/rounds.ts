import type { App } from '../content/app/en.ts';
import type { Scene } from '../core/types.ts';
import type { Outcome } from '../core/score.ts';
import { isGood, judge } from '../core/score.ts';
import { hash } from '../core/rng.ts';
import { plain } from '../core/parse.ts';
import { calm, fmt, h, icon, put } from './dom.ts';
import { messageView, stamp } from './message.ts';
import type { Sound } from './sound.ts';
import type { Voice } from './voice.ts';

export interface RoundsOptions {
  app: App;
  host: HTMLElement;
  scenes: readonly Scene[];
  before?: readonly Outcome[];
  sound: Sound;
  voice: Voice;
  leave: string;
  onSound: (on: boolean) => void;
  onAnswer: (scene: Scene, outcome: Outcome, all: readonly Outcome[]) => void;
  onDone: (all: readonly Outcome[]) => void;
}

/** Yellow asks, green says you were right, red says it got you. A false alarm stays yellow: it costs nothing. */
export const field = (name: 'ask' | 'call' | 'good' | 'bad'): void => {
  document.body.dataset['field'] = name;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', { ask: '#f2c21a', call: '#141414', good: '#18bc42', bad: '#ed4b44' }[name]);
};

/** Shows scenes one after another: look, decide, see how the trick works. */
export function playRounds(o: RoundsOptions): void {
  const { app, scenes, sound, voice } = o;
  const outcomes: Outcome[] = [...(o.before ?? [])];

  const progress = h('ol', { class: 'progress' });
  const soundButton = h('button', { type: 'button', class: 'plain', click: () => { sound.on = !sound.on; if (!sound.on) voice.stop(); o.onSound(sound.on); drawSound(); } });
  const drawSound = (): void => {
    soundButton.replaceChildren(icon(sound.on ? 'sound' : 'mute'));
    soundButton.setAttribute('aria-label', sound.on ? app.play.soundOn : app.play.soundOff);
    soundButton.setAttribute('aria-pressed', String(sound.on));
  };
  const bar = h('div', { class: 'game-bar' }, h('a', { class: 'plain', href: o.leave, 'aria-label': app.play.close }, icon('close')), progress, soundButton);
  const stage = h('div', { class: 'stage' });
  o.host.replaceChildren(bar, stage);
  drawSound();

  const drawProgress = (at: number): void => {
    progress.setAttribute('aria-label', fmt(app.play.of, { n: Math.min(at + 1, scenes.length), all: scenes.length }));
    progress.replaceChildren(...scenes.map((_, i) => {
      const done = outcomes[i];
      return h('li', { class: done ? (isGood(done) ? 'ok' : 'miss') : i === at ? 'now' : '' }, done && icon(isGood(done) ? 'tick' : 'close'));
    }));
  };

  const round = (i: number): void => {
    const scene = scenes[i];
    if (!scene) { o.onDone(outcomes); return; }
    drawProgress(i);
    field(scene.channel === 'call' ? 'call' : 'ask');

    const msg = messageView(scene, app);
    const ask = h('h2', { class: 'ask', tabindex: '-1' }, scene.channel === 'call' ? plain(scene.from) : app.play.ask);
    const head = h('div', { class: 'head' }, ask, scene.context && h('p', { class: 'context' }, scene.context));
    const why = h('div', { class: 'why' });
    const act = h('div', { class: 'act' });
    stage.replaceChildren(head, h('div', { class: 'card' }, msg), why, act);
    stage.classList.remove('in');
    void stage.offsetWidth;
    stage.classList.add('in');
    window.scrollTo(0, 0);
    ask.focus({ preventScroll: true });

    let quiet = (): void => undefined;
    let closed = false;

    const decide = (stamped: boolean): void => {
      if (closed) return;
      closed = true;
      quiet();
      voice.stop();
      const outcome = judge(scene.scam, stamped);
      outcomes.push(outcome);
      o.onAnswer(scene, outcome, outcomes);
      drawProgress(i);
      reveal(outcome);
    };

    const choices = (): HTMLElement => h('div', { class: 'choice' },
      h('button', { type: 'button', class: 'big trust', click: () => decide(false) }, app.real),
      h('button', { type: 'button', class: 'big reject', click: () => decide(true) }, app.stamp));

    const reveal = (outcome: Outcome): void => {
      field(isGood(outcome) ? 'good' : outcome === 'fooled' ? 'bad' : 'ask');
      msg.querySelectorAll<HTMLElement>('[hidden]').forEach((el) => { el.hidden = false; });
      msg.classList.add('revealed', scene.scam ? 'is-scam' : 'is-real');
      msg.classList.remove('live');
      const tilt = -5 - (hash(scene.id) % 8);
      msg.append(outcome === 'caught' ? stamp(app.stamp, 'try', tilt) : scene.scam ? stamp(app.stampScam, 'scam', tilt) : stamp(app.stampReal, 'real', -tilt));
      if (outcome === 'caught') sound.stamp();
      if (isGood(outcome)) sound.good(); else sound.bad();

      const title = h('h2', { class: 'verdict', tabindex: '-1' }, { caught: app.play.caught, fooled: app.play.fooled, right: app.play.right, alarm: app.play.alarm }[outcome]);
      const note = outcome === 'fooled' ? app.play.fooledNote : outcome === 'alarm' ? app.play.alarmNote : undefined;
      head.replaceChildren(title);
      put(head, note && h('p', { class: 'context' }, note));
      why.replaceChildren(
        h('ol', { class: 'tells' }, scene.tells.map((t) => h('li', null, t))),
        h('p', { class: 'rule' }, h('span', { class: 'sr' }, `${app.play.remember}: `), scene.rule),
      );
      act.replaceChildren(h('button', { type: 'button', class: 'big next', click: () => round(i + 1) }, i + 1 === scenes.length ? app.play.finish : app.play.next));
      stage.classList.add('shown');
      window.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
      title.focus({ preventScroll: true });
    };

    stage.classList.remove('shown');
    if (scene.channel !== 'call') { act.append(choices()); return; }

    // A call first rings. The player answers, listens, and may decide at any moment.
    quiet = sound.ring();
    msg.classList.add('ringing');
    act.append(h('button', {
      type: 'button', class: 'big answer', click: () => {
        quiet();
        quiet = () => undefined;
        msg.classList.replace('ringing', 'live');
        act.replaceChildren(choices(), h('p', { class: 'small' }, app.play.onCall));
        act.querySelector('button')?.focus({ preventScroll: true });
        void talk();
      },
    }, icon('phone'), app.play.answer));

    const talk = async (): Promise<void> => {
      const lines = [...msg.querySelectorAll<HTMLElement>('.captions p')];
      for (const [n, line] of scene.lines.entries()) {
        if (closed) return;
        lines[n]!.hidden = false;
        await voice.say(plain(line.spans), scene.id, sound.on);
        if (closed) return;
        await new Promise((r) => { setTimeout(r, 260); });
      }
      msg.classList.remove('live');
    };
  };

  round(outcomes.length);
}
