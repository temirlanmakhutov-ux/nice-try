import { windowOf, wordsFor } from '../core/family.ts';
import { load } from '../core/store.ts';
import { loadApp, loadWords } from '../ui/i18n.ts';
import { offline } from '../ui/boot.ts';
import { $, calm } from '../ui/dom.ts';
import { stamp } from '../ui/message.ts';
import { Sound } from '../ui/sound.ts';

/** The page is complete without this script. It makes the first message answerable and the family words tick. */
if (window.top === window.self) offline();
document.documentElement.classList.add('js');

const demo = $('#demo');
const answer = async (stamped: boolean): Promise<void> => {
  const app = await loadApp();
  const bubble = $('.demo-msg', demo);
  bubble.append(stamped ? stamp(app.stamp, 'try', -9) : stamp(app.stampScam, 'scam', -9));
  bubble.classList.add('revealed', 'is-scam');
  const sound = new Sound(load().sound);
  if (stamped) { sound.stamp(); sound.good(); } else sound.bad();
  demo.querySelectorAll<HTMLElement>('.choice').forEach((el) => { el.hidden = true; });
  const after = $(stamped ? '.after-caught' : '.after-fooled', demo);
  after.hidden = false;
  after.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
};
$('.trust', demo).addEventListener('click', () => { void answer(false); });
$('.reject', demo).addEventListener('click', () => { void answer(true); });

// Things arrive as they come into view. Without a script, or with reduced motion, they are simply there.
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); }
}, { threshold: 0.35, rootMargin: '0px 0px -6% 0px' });
document.querySelectorAll('[data-arrive]').forEach((el) => seen.observe(el));

// An example family with a secret made for this visit only.
const tiles = [...document.querySelectorAll<HTMLElement>('.family-tiles [data-member]')];
const left = $('.family-left b');
const secret = crypto.getRandomValues(new Uint8Array(32));
let step = Math.floor(Math.random() * 1000);
void loadWords().then((words) => {
  const every = 12;
  let rest = every;
  const deal = async (): Promise<void> => {
    step += 1;
    await Promise.all(tiles.map(async (tile, i) => {
      const [a, b] = await wordsFor(secret, i, windowOf(0) + step);
      const out = $('.words', tile);
      out.replaceChildren(...[words[a]!, words[b]!].map((w) => { const s = document.createElement('span'); s.textContent = w; return s; }));
      if (!calm()) out.animate([{ transform: 'translateY(35%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: i * 60, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    }));
  };
  void deal();
  setInterval(() => {
    if (document.hidden) return;
    rest -= 1;
    if (rest <= 0) { rest = every; void deal(); }
    left.textContent = `0:${String(rest).padStart(2, '0')}`;
  }, 1000);
});
