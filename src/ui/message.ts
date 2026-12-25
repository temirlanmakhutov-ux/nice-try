import type { App } from '../content/app/en.ts';
import type { Line, Scene, Span } from '../core/types.ts';
import { plain } from '../core/parse.ts';
import { qr } from '../core/qr.ts';
import { h, icon } from './dom.ts';

/** Long addresses break after a dot or an at sign, so that the owner's name is never cut in half. */
const breakable = (text: string): (string | HTMLElement)[] =>
  text.split(/((?:[\w-]+[.@])+[\w-]+)/).flatMap((part, i) => (i % 2 && part.length > 18 ? part.split(/(?<=[.@])/).flatMap((x, n) => (n ? [h('wbr'), x] : [x])) : [part]));

/** Marks look like ordinary text until the answer is given. */
export const run = (spans: readonly Span[]): (string | HTMLElement)[] =>
  spans.flatMap((s) => (s.k ? [h('mark', { 'data-k': s.k }, breakable(s.t))] : breakable(s.t)));

const bubble = (l: Line, app: App): HTMLElement => h('p', { class: l.me ? 'bubble mine' : 'bubble' }, l.me && h('span', { class: 'sr' }, `${app.play.you}: `), run(l.spans));
const letter = (s: Scene): string => plain(s.from).replace(/[^\p{L}\p{N}]/gu, '').charAt(0) || '?';

export function qrPicture(text: string, label: string): HTMLCanvasElement {
  const m = qr(text);
  const quiet = 3;
  const n = m.length + quiet * 2;
  const scale = Math.max(4, Math.floor(720 / n));
  const c = h('canvas', { class: 'qr', role: 'img', 'aria-label': label });
  c.width = c.height = n * scale;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#141414';
  m.forEach((row, y) => row.forEach((on, x) => { if (on) g.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale); }));
  return c;
}

/** Draws a scene the way the player would meet it on a phone. */
export function messageView(s: Scene, app: App): HTMLElement {
  const root = h('article', { class: `msg ${s.channel}`, 'data-ui': true, 'data-scene': s.id });
  const from = h('b', { class: 'from' }, run(s.from));
  const addr = s.addr && h('span', { class: 'addr' }, run(s.addr));
  const button = s.button && h('span', { class: 'fake-button' }, run(s.button));
  switch (s.channel) {
    case 'sms':
    case 'chat':
      root.append(
        h('header', null, h('span', { class: 'face', 'aria-hidden': 'true' }, letter(s)), h('span', { class: 'who' }, from, addr)),
        h('div', { class: 'thread' }, s.lines.map((l) => bubble(l, app))),
      );
      break;
    case 'email':
      root.append(
        h('header', null, h('span', { class: 'face', 'aria-hidden': 'true' }, letter(s)), h('span', { class: 'who' }, from, addr)),
        h('h3', { class: 'subject' }, s.subject), h('div', { class: 'body' }, s.lines.map((l) => h('p', null, run(l.spans)))), ...(button ? [button] : []),
      );
      break;
    case 'web':
      root.append(h('header', null, h('span', { class: 'address' }, run(s.from))), h('h3', { class: 'subject' }, s.subject), h('div', { class: 'body' }, s.lines.map((l) => h('p', null, run(l.spans)))), ...(button ? [button] : []));
      break;
    case 'social':
      root.append(
        h('header', null, h('span', { class: 'face', 'aria-hidden': 'true' }, letter(s)), h('span', { class: 'who' }, from, addr)),
        ...(s.subject ? [h('h3', { class: 'subject' }, s.subject)] : []), h('div', { class: 'body' }, s.lines.map((l) => h('p', null, run(l.spans)))), ...(button ? [button] : []),
      );
      break;
    case 'poster':
      root.append(h('h3', { class: 'subject' }, s.subject), qrPicture(`https://${s.scam ? 'easy-parking-pay' : 'museum'}.example`, 'QR'), h('div', { class: 'body' }, s.lines.map((l) => h('p', null, run(l.spans)))));
      break;
    case 'call':
      root.append(
        h('header', null, h('span', { class: 'who' }, from, h('span', { class: 'addr' }, app.play.ringing))),
        h('div', { class: 'waves', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5, 6, 7].map(() => h('i'))),
        h('div', { class: 'captions' }, s.lines.map((l) => h('p', { hidden: true }, run(l.spans)))),
      );
      break;
  }
  return root;
}

/** The mark of the game. Text, not a picture, so it works in every language. */
export function stamp(text: string, kind: 'try' | 'scam' | 'real', tilt = -8): HTMLElement {
  const el = h('span', { class: `stamp ${kind}`, 'aria-hidden': 'true' }, h('span', null, text));
  el.style.setProperty('--tilt', `${tilt}deg`);
  return el;
}

export { icon };
