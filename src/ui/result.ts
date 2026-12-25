import type { App } from '../content/app/en.ts';
import type { Lang, Scene } from '../core/types.ts';
import type { Outcome } from '../core/score.ts';
import { isGood, points } from '../core/score.ts';
import type { Lever } from '../core/types.ts';
import { LEVERS } from '../core/types.ts';
import { copy, fmt, h, icon } from './dom.ts';

/** No scene names here: the line shows how it went without spoiling the day for others. */
export const strip = (os: readonly Outcome[]): string => os.map((x) => (isGood(x) ? '🟨' : '⬛')).join('');

export const shareUrl = (): string => new URL('./', location.href).href;

/** The string that worked today, if one did more than the others. */
export function trickOfTheDay(scenes: readonly Scene[], os: readonly Outcome[]): Lever | undefined {
  const count = new Map<Lever, number>();
  scenes.forEach((s, i) => { if (os[i] === 'fooled') s.levers.forEach((l, n) => count.set(l, (count.get(l) ?? 0) + 1 - n * 0.1)); });
  return [...LEVERS].sort((a, b) => (count.get(b) ?? 0) - (count.get(a) ?? 0)).find((l) => count.has(l));
}

export const marks = (os: readonly Outcome[]): HTMLElement =>
  h('ol', { class: 'marks', 'aria-hidden': 'true' }, os.map((x) => h('li', { class: isGood(x) ? 'ok' : 'miss' }, icon(isGood(x) ? 'tick' : 'close'))));

/** A picture for stories and chats, drawn here and never uploaded. */
export async function card(app: App, day: string, os: readonly Outcome[], lang: Lang): Promise<Blob | undefined> {
  const c = document.createElement('canvas');
  const w = 1080;
  const height = 1350;
  c.width = w;
  c.height = height;
  const g = c.getContext('2d');
  if (!g) return undefined;
  const score = points(os);
  g.fillStyle = '#f2c21a';
  g.fillRect(0, 0, w, height);
  g.fillStyle = '#141414';
  const font = (size: number, weight = 900): string => `${weight} ${size}px Rubik, sans-serif`;
  await document.fonts.load(font(40), `${app.stamp}0123456789/`);
  g.textBaseline = 'alphabetic';
  g.font = font(54);
  g.fillText('Nice Try', 72, 128);
  g.textAlign = 'right';
  g.fillText(day, w - 72, 128);
  g.textAlign = 'left';
  g.font = font(640);
  g.letterSpacing = '-34px';
  g.fillText(`${score}/5`, 44, 740);
  g.letterSpacing = '0px';
  const size = 172;
  const gap = 19;
  os.forEach((x, i) => {
    const left = 72 + i * (size + gap);
    g.fillStyle = isGood(x) ? '#ed4b44' : '#141414';
    g.beginPath();
    g.roundRect(left, 850, size, size, 34);
    g.fill();
    g.strokeStyle = isGood(x) ? '#141414' : '#f2c21a';
    g.lineWidth = 20;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    if (isGood(x)) { g.moveTo(left + 48, 938); g.lineTo(left + 76, 966); g.lineTo(left + 124, 906); }
    else { g.moveTo(left + 58, 908); g.lineTo(left + 114, 964); g.moveTo(left + 114, 908); g.lineTo(left + 58, 964); }
    g.stroke();
  });
  g.fillStyle = '#141414';
  let title = 84;
  const text = app.result.titles[score] ?? '';
  do { g.font = font(title); title -= 4; } while (g.measureText(text).width > w - 144 && title > 40);
  g.fillText(text, 72, 1156);
  g.font = font(38, 500);
  g.fillText(location.host + new URL('../', location.href).pathname.replace(/\/$/, ''), 72, 1262);
  void lang;
  return new Promise((r) => { c.toBlob((b) => r(b ?? undefined), 'image/png'); });
}

export function shareButton(app: App, label: string, cls: string, make: () => Promise<{ text: string; file?: Blob | undefined }>, status: HTMLElement): HTMLButtonElement {
  return h('button', {
    type: 'button', class: cls, click: () => {
      void (async () => {
        const { text, file } = await make();
        const files = file ? [new File([file], 'nice-try.png', { type: 'image/png' })] : [];
        const touch = matchMedia('(pointer: coarse)').matches;
        try {
          if (touch && files.length && navigator.canShare?.({ files, text })) { await navigator.share({ files, text }); return; }
          if (touch && 'share' in navigator) { await navigator.share({ text }); return; }
        } catch (e) { if ((e as Error).name === 'AbortError') return; }
        await copy(text, (ok) => {
          status.replaceChildren(ok ? app.result.copied : h('label', null, app.result.copyFail, h('textarea', { rows: '4', readonly: true }, text)));
        });
      })();
    },
  }, label);
}

export const dayLabel = (app: App, n: number): string => fmt(app.result.day, { n });
