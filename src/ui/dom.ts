/**
 * The only way this app builds pages at run time. Text always goes in as text: there is no
 * innerHTML anywhere, and the page's own policy (Trusted Types) refuses it even by mistake.
 */
type Kid = Node | string | number | false | null | undefined;
type Props = Record<string, string | number | boolean | undefined | ((e: Event) => void)>;

const ALLOWED = /^(?:id|class|type|role|lang|dir|for|name|value|placeholder|rows|maxlength|autocomplete|autocapitalize|spellcheck|inputmode|enterkeyhint|href|rel|target|hidden|disabled|readonly|required|tabindex|title|list|checked|selected|width|height|scope|colspan|download|aria-[a-z]+|data-[a-z-]+)$/;
const SAFE_LINK = /^(?:https:\/\/|tel:[+\d*#]+$|blob:|#|\.{0,2}\/|[a-z-]+\/)/;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props | null, ...kids: (Kid | Kid[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === false) continue;
    if (typeof v === 'function') { el.addEventListener(k, v); continue; }
    if (!ALLOWED.test(k)) throw new Error(`attribute ${k} is not allowed`);
    if (k === 'href' && !SAFE_LINK.test(String(v))) throw new Error('unsafe link');
    el.setAttribute(k, v === true ? '' : String(v));
  }
  put(el, ...kids);
  return el;
}

export function put(el: Element, ...kids: (Kid | Kid[])[]): void {
  for (const kid of kids.flat()) if (kid !== undefined && kid !== null && kid !== false) el.append(typeof kid === 'number' ? String(kid) : kid);
}

const NS = 'http://www.w3.org/2000/svg';
const PATHS = {
  close: 'M5 5l14 14M19 5L5 19',
  sound: 'M4 9.5v5h3.5L12 19V5L7.5 9.5H4zM16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12',
  mute: 'M4 9.5v5h3.5L12 19V5L7.5 9.5H4zM16 9.5l5 5M21 9.5l-5 5',
  arrow: 'M7 17L17 7M8 7h9v9',
  phone: 'M6.5 3.5l3 5-2 2a13 13 0 006 6l2-2 5 3c0 2-1.5 3.500-3.500 3.500C9.500 21 3 14.500 3 7c0-2 1.500-3.500 3.500-3.500z',
  tick: 'M4 12.500l5.500 5.500L20 7',
} as const;

export function icon(name: keyof typeof PATHS): SVGSVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', PATHS[name]);
  svg.append(p);
  return svg;
}

export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T => {
  const el = root.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};

export const fmt = (s: string, values: Record<string, string | number>): string =>
  s.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));

export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Copy text; if the browser refuses, show it so that it can be copied by hand. */
export async function copy(text: string, say: (ok: boolean) => void): Promise<void> {
  try { await navigator.clipboard.writeText(text); say(true); } catch { say(false); }
}
