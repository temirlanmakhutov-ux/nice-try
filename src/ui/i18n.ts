import type { App } from '../content/app/en.ts';
import type { Lang, Scene } from '../core/types.ts';
import { LANGS } from '../core/types.ts';

const APPS: Record<Lang, () => Promise<{ app: App }>> = {
  en: () => import('../content/app/en.ts'), ru: () => import('../content/app/ru.ts'), es: () => import('../content/app/es.ts'),
  tr: () => import('../content/app/tr.ts'), kk: () => import('../content/app/kk.ts'),
};
const SCENES_BY: Record<Lang, () => Promise<{ default: Scene[] }>> = {
  en: () => import('../content/scenes/en.txt'), ru: () => import('../content/scenes/ru.txt'), es: () => import('../content/scenes/es.txt'),
  tr: () => import('../content/scenes/tr.txt'), kk: () => import('../content/scenes/kk.txt'),
};
const WORDS: Record<Lang, () => Promise<{ words: string[] }>> = {
  en: () => import('../content/words/en.ts'), ru: () => import('../content/words/ru.ts'), es: () => import('../content/words/es.ts'),
  tr: () => import('../content/words/tr.ts'), kk: () => import('../content/words/kk.ts'),
};

export const lang: Lang = LANGS.find((l) => l === document.documentElement.lang) ?? 'en';

/** A page that stayed open while a new version came out asks for files that are gone: reload it, once. */
async function part<T>(get: () => Promise<T>): Promise<T> {
  try { return await get(); } catch (e) {
    const key = 'nice-try-reloaded';
    try {
      if (navigator.onLine && Date.now() - Number(sessionStorage.getItem(key) ?? 0) > 60_000) {
        sessionStorage.setItem(key, String(Date.now()));
        location.reload();
        return await new Promise<never>(() => undefined);
      }
    } catch { /* no storage: show the error instead of looping */ }
    throw e;
  }
}

export const loadApp = async (): Promise<App> => (await part(APPS[lang])).app;
export const loadScenes = async (): Promise<Scene[]> => (await part(SCENES_BY[lang])).default;
export const loadWords = async (l: Lang = lang): Promise<string[]> => (await part(WORDS[l])).words;

export const plural = (forms: Partial<Record<Intl.LDMLPluralRule, string>>, n: number): string =>
  (forms[new Intl.PluralRules(lang).select(n)] ?? forms.other ?? '').replace('{n}', String(n));

/** 7:04:09 or 1:42, read the same way in every language. */
export function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const two = (n: number): string => String(n).padStart(2, '0');
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  return hours ? `${hours}:${two(minutes)}:${two(s % 60)}` : `${minutes}:${two(s % 60)}`;
}
