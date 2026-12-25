import { boot } from '../ui/boot.ts';
import { $ } from '../ui/dom.ts';

/** The page is complete without this script; it only narrows the list to one country. */
void boot((_app, host) => {
  const select = $<HTMLSelectElement>('#country', host);
  const lists = [...host.querySelectorAll<HTMLElement>('[data-country]')];
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const guess = lists.find((l) => (l.dataset['zones'] ?? '').split(' ').some((z) => z && zone.startsWith(z)));
  const show = (id: string): void => { for (const l of lists) l.hidden = id !== '' && l.dataset['country'] !== id; };
  select.addEventListener('change', () => show(select.value));
  if (guess) { select.value = guess.dataset['country']!; show(select.value); }
});
