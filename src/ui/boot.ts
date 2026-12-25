import type { App } from '../content/app/en.ts';
import { $, h } from './dom.ts';
import { loadApp } from './i18n.ts';

interface Policy { createScriptURL(s: string): string }
interface Factory { createPolicy(name: string, rules: { createScriptURL: (s: string) => string }): Policy }

/** The offline copy. The page may load exactly one worker, its own. */
function offline(): void {
  if (!('serviceWorker' in navigator) || !['https:', 'http:'].includes(location.protocol)) return;
  const root = document.documentElement.dataset['root'] ?? './';
  const url = new URL(`${root}sw.js`, location.href).href;
  const factory = (window as unknown as { trustedTypes?: Factory }).trustedTypes;
  const policy = factory?.createPolicy('nice-try', {
    createScriptURL: (s) => { if (s !== url) throw new TypeError('unknown worker'); return s; },
  });
  const start = (): void => { navigator.serviceWorker.register(policy ? policy.createScriptURL(url) : url).catch(() => undefined); };
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
}

/** Starts a page: refuses to run inside somebody else's frame, loads the words, then hands over. */
export async function boot(run: (app: App, host: HTMLElement) => void | Promise<void>): Promise<void> {
  const host = $('#app');
  const app = await loadApp();
  if (window.top !== window.self) {
    document.body.replaceChildren(h('p', { class: 'framed' }, app.framed));
    return;
  }
  offline();
  await run(app, host);
  document.documentElement.classList.add('ready');
}

export { offline };
