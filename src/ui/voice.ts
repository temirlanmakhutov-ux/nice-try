import type { Lang } from '../core/types.ts';
import { hash } from '../core/rng.ts';

const TAG: Record<Lang, string> = { en: 'en', ru: 'ru', es: 'es', tr: 'tr', kk: 'kk' };
/** Joke voices that ship with macOS. A bank does not sing. */
const JOKES = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley/i;

/**
 * Speaks with the voices built into the device. Voices that would send the text to a
 * company's server (localService is false) are never used; then the captions speak alone.
 */
export class Voice {
  #lang: Lang;
  #cancel: (() => void) | undefined;
  constructor(lang: Lang) {
    this.#lang = lang;
    if ('speechSynthesis' in window) speechSynthesis.getVoices();
  }

  #pick(seed: string): SpeechSynthesisVoice | undefined {
    if (!('speechSynthesis' in window)) return undefined;
    const fits = speechSynthesis.getVoices().filter((v) => v.localService && v.lang.toLowerCase().startsWith(TAG[this.#lang]) && !JOKES.test(v.name));
    const fine = fits.filter((v) => /premium|enhanced|natural|siri/i.test(v.name));
    const pool = fine.length ? fine : fits;
    return pool[hash(seed) % (pool.length || 1)];
  }

  /** Resolves when the line has been said, or after the time it takes to read it. */
  say(text: string, seed: string, aloud: boolean): Promise<void> {
    const reading = Math.max(1100, text.length * 58);
    const voice = aloud ? this.#pick(seed) : undefined;
    return new Promise((resolve) => {
      let timer = 0;
      const done = (): void => { clearTimeout(timer); this.#cancel = undefined; resolve(); };
      this.#cancel = done;
      if (!voice) { timer = window.setTimeout(done, reading); return; }
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 1.02;
      u.onend = done;
      u.onerror = () => { timer = window.setTimeout(done, reading); };
      timer = window.setTimeout(done, reading * 2.4 + 2500);
      speechSynthesis.speak(u);
    });
  }

  stop(): void {
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    this.#cancel?.();
  }
}
