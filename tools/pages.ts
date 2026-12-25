/** Turns the words into finished HTML at build time, so every page reads well before any script runs. */
import type { Lang } from '../src/core/types.ts';
import { LANGS } from '../src/core/types.ts';
import type { Site } from '../src/content/site/en.ts';
import type { App } from '../src/content/app/en.ts';
import { CHECKED, COUNTRIES } from '../src/content/contacts.ts';

export const PAGES = ['home', 'play', 'practice', 'family', 'check', 'help', 'safe', 'teams'] as const;
export type Page = (typeof PAGES)[number];

export interface Ctx {
  lang: Lang; page: Page; site: Site; all: Record<Lang, Site>; app: App;
  url: string; repo: string; contact: string; csp: string; js: string | undefined; css: string; fonts: string[]; preload: string[];
  img: (name: string) => { src: string; width: number; height: number };
}

/** Numbers never break across lines: 3 000, 69 %. */
export const tidy = (s: string): string => s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(/(\d) (?=%)/g, '$1\u00a0');

const esc = (s: string): string => tidy(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const pathOf = (lang: Lang, page: Page): string => `${lang === 'en' ? '' : `${lang}/`}${page === 'home' ? '' : `${page}/`}`;
/** Links are relative, so the site works at any address and from any folder. */
const rootOf = (lang: Lang, page: Page): string => '../'.repeat(pathOf(lang, page).split('/').length - 1) || './';

export function render(c: Ctx): string {
  const { lang, page, site: t, url } = c;
  const root = rootOf(lang, page);
  const to = (p: Page, l: Lang = lang): string => root + pathOf(l, p) || './';
  const meta = page === 'home' ? t.home : t[page];
  const views: Record<Page, (c: Ctx, to: To) => string> = { home, play, practice: tool, family: tool, check: tool, help, safe, teams };
  const main = views[page](c, to);
  const field = { home: 'ask', play: 'ask', practice: 'ask', family: 'good', check: 'ask', help: 'bad', safe: 'call', teams: 'ask' }[page];
  const nav = (['practice', 'family', 'check', 'help', 'teams'] as const).map((p) => `<li><a href="${to(p)}"${p === page ? ' aria-current="page"' : ''}>${esc(t.nav[p])}</a></li>`).join('');
  const languages = LANGS.map((l) => `<li><a href="${to(page, l)}" lang="${l}" hreflang="${l}"${l === lang ? ' aria-current="true"' : ''}>${esc(c.all[l].name)}</a></li>`).join('');
  return `<!doctype html>
<html lang="${lang}" data-root="${root}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${c.csp}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<meta name="referrer" content="no-referrer">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.desc)}">
<meta name="theme-color" content="${{ ask: '#f2c21a', call: '#141414', bad: '#ed4b44', good: '#18bc42' }[field]}">
<link rel="canonical" href="${url}${pathOf(lang, page)}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${url}${pathOf(l, page)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${url}${pathOf('en', page)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Nice Try">
<meta property="og:locale" content="${t.locale}">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.desc)}">
<meta property="og:url" content="${url}${pathOf(lang, page)}">
<meta property="og:image" content="${url}icons/share-${lang}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}icons/icon.svg" type="image/svg+xml">
<link rel="icon" href="${root}icons/icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="${root}icons/touch.png">
<meta name="apple-mobile-web-app-title" content="Nice Try">
<link rel="manifest" href="${root}${lang}.webmanifest">
${c.fonts.map((f) => `<link rel="preload" href="${root}${f}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="${root}${c.css}">
${c.preload.map((f) => `<link rel="modulepreload" href="${root}${f}">`).join('\n')}
${c.js ? `<script type="module" src="${root}${c.js}"></script>` : ''}
</head>
<body data-page="${page}" data-field="${field}">
<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="site">
<a class="wordmark" href="${to('home')}">Nice Try</a>
<nav aria-label="Nice Try"><ul>${nav}</ul></nav>
<details class="menu languages"><summary><span class="sr">${esc(t.nav.language)}: </span>${lang.toUpperCase()}</summary><ul>${languages}</ul></details>
<a class="go" href="${to('play')}"><span class="full">${esc(t.nav.play)}</span><span class="brief">${esc(t.home.go)}</span></a>
<details class="menu more"><summary aria-label="${esc(t.nav.language)}, ${esc(t.nav.practice)}"><i></i><i></i></summary><ul>${nav}${languages}</ul></details>
</header>
<main id="main">
${main}
</main>
${page === 'play' ? '' : footer(c, to)}
</body>
</html>
`;
}

type To = (p: Page, l?: Lang) => string;

const noscript = (t: Site): string => `<noscript><p class="lead">${esc(t.noscript)}</p></noscript>`;

const play = ({ site: t }: Ctx): string => `<h1 class="sr">${esc(t.play.h1)}</h1>\n<div id="app">${noscript(t)}</div>`;

const tool = ({ site: t, page, app }: Ctx): string => {
  const m = t[page as 'practice' | 'family' | 'check'];
  const signs = page === 'check' ? `\n<section class="signs"><h2>${esc(t.check.signs)}</h2><ul>${Object.values(app.check.flags).map(([a, b]) => `<li><h3>${esc(a!)}</h3><p>${esc(b!)}</p></li>`).join('')}</ul></section>` : '';
  return `<section class="intro"><h1>${esc(m.h1)}</h1><p class="lead">${esc(m.p)}</p></section>\n<div id="app">${noscript(t)}</div>${signs}`;
};

function help({ site: t, app, lang }: Ctx): string {
  const m = t.help;
  const names = new Intl.DisplayNames([lang], { type: 'region' });
  const own: Partial<Record<Lang, string[]>> = { ru: ['KZ', 'RU'], kk: ['KZ'], es: ['ES', 'MX'], tr: ['TR'] };
  const first = own[lang] ?? [];
  const list = [...COUNTRIES].sort((a, b) => (first.indexOf(b.id) >= 0 ? 1 : 0) - (first.indexOf(a.id) >= 0 ? 1 : 0) || (names.of(a.id) ?? '').localeCompare(names.of(b.id) ?? '', lang));
  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(CHECKED);
  return `<section class="intro"><h1>${esc(m.h1)}</h1><p class="lead">${esc(m.p)}</p></section>
<ol class="steps">${m.steps.map(([a, b]) => `<li><h2>${esc(a!)}</h2><p>${esc(b!)}</p></li>`).join('')}</ol>
<section id="app" class="contacts"><h2>${esc(m.contacts)}</h2>
<p><label for="country">${esc(app.help.country)}</label> <select id="country"><option value="">${esc(app.help.other)}</option>${list.map((k) => `<option value="${k.id}">${esc(names.of(k.id)!)}</option>`).join('')}</select></p>
<div class="countries">${list.map((k) => `<div data-country="${k.id}" data-zones="${k.zones}"><h3>${esc(names.of(k.id)!)}</h3><ul>${k.contacts.map((x) => `<li><p>${esc(m.roles[x.role])}</p><b>${esc(x.name)}</b><span>${x.phone ? `<a class="tap" href="tel:${x.phone}">${esc(app.help.call)}</a>` : ''}${x.url ? `<a class="tap" href="${x.url}" rel="noopener noreferrer" target="_blank">${esc(app.help.open)}</a>` : ''}</span></li>`).join('')}</ul></div>`).join('')}</div>
<p class="small">${esc(m.contactsNote)} ${esc(app.help.checked.replace('{date}', date))}</p></section>`;
}

const safe = ({ site: { safe: m }, repo, csp }: Ctx): string => `<section class="intro"><h1>${esc(m.h1)}</h1><p class="lead">${esc(m.p)}</p></section>
<div class="promises">${m.items.map(([a, b]) => `<section><h2>${esc(a!)}</h2><p>${esc(b!)}</p></section>`).join('')}</div>
<pre class="policy"><code>${csp.split('; ').map((x) => esc(x)).join('\n')}</code></pre>
<section class="limits"><h2>${esc(m.limitsTitle)}</h2><ul>${m.limits.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<p>${esc(m.report)} <a href="${repo}/security" rel="noopener noreferrer">${esc(m.reportLink)}</a>.</p></section>`;

const teams = ({ site: { teams: m }, repo, site, contact }: Ctx): string => `<section class="intro"><h1>${esc(m.h1)}</h1><p class="lead">${esc(m.p)}</p></section>
<div id="app" class="team-tools"><section><h2>${esc(m.make)}</h2><div id="make">${noscript(site)}</div></section><section><h2>${esc(m.read)}</h2><div id="read"></div></section></div>
${m.law ? `<section class="law"><p class="lead">${esc(m.law)}</p><p><a href="https://adilet.zan.kz/rus/docs/K1500000414" rel="noopener noreferrer" target="_blank">adilet.zan.kz</a></p></section>\n` : ''}<section class="pilot"><h2>${esc(m.pilot[0]!)}</h2><p class="lead">${esc(m.pilot[1]!)}</p><p><a class="button" href="${contact ? `mailto:${contact}?subject=Nice%20Try` : `${repo}/issues/new?title=Pilot`}" rel="noopener noreferrer">${esc(m.pilot[2]!)}</a></p></section>`;

function home(c: Ctx, to: To): string {
  const t = c.site.home;
  const a = c.app;
  const src = { gasa: 'https://gasa.org/', shield: 'https://arxiv.org/abs/2503.12341', fbi: 'https://www.ic3.gov/PSA/2024/PSA241203' };
  const ext = (href: string, text: string): string => `<a href="${href}" rel="noopener noreferrer" target="_blank">${esc(text)}</a>`;
  const seal = (kind = 'try'): string => `<span class="stamp ${kind}" aria-hidden="true"><span>${esc(a.stamp)}</span></span>`;
  const past = (['turk', 'moon', 'bridge', 'spanish', 'ponzi', 'eiffel'] as const).map((k) => {
    const [year, title, text, now] = t.history.items[k] as [string, string, string, string];
    const p = c.img(k);
    return `<li class="${k}" data-arrive><figure><div class="frame"><div class="shot"><img src="${p.src}" width="${p.width}" height="${p.height}" alt="${esc(title)}" loading="lazy" decoding="async"></div>${seal()}</div><figcaption><h3><span>${esc(year)}</span> ${esc(title)}</h3><p>${esc(text)}</p><p class="now"><b>${esc(t.history.now)}:</b> ${esc(now)}</p></figcaption></figure></li>`;
  }).join('');
  const levers = (['fear', 'rush', 'rank', 'greed', 'heart'] as const).map((k) => {
    const [word, line, cure] = t.levers.items[k] as [string, string, string];
    return `<li class="${k}" data-arrive><h3>${esc(word)}</h3><p class="line">${esc(line)}</p><p class="cure">${esc(cure)}</p></li>`;
  }).join('');
  const [w1, w2, gap, w3, w4] = t.how.text as [string, string, string, string, string];
  const parcel = (n: number): string => {
    const m = (x: string, k: number): string => (n > 0 ? `<mark data-k="${k}">${esc(x)}</mark>` : esc(x));
    return `<div class="msg sms${n > 0 ? ' revealed is-scam' : ''}${n === 1 ? ' unsure' : ''}" data-ui><header><span class="face">H</span><span class="who"><b class="from">${esc(t.how.from)}</b></span></header><p class="bubble">${esc(w1)}${m(w2, 1)}${esc(gap)}${m(w3, 2)}${esc(w4)}</p>${n === 3 ? `<ol class="tells">${t.how.why.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${n >= 2 ? seal() : ''}</div>`;
  };
  return `<section class="hero">
<h1>${t.h1.map((x) => `<span class="line"><span>${esc(x)}</span></span>`).join(' ')}</h1>
<div class="hero-text"><p class="lead">${esc(t.sub)}</p><p class="row"><a class="button" href="${to('play')}">${esc(c.site.nav.play)}</a><span>${esc(t.note)}</span></p></div>
<div id="demo" class="demo">
<div class="msg chat demo-msg" data-ui><header><span class="face" aria-hidden="true">?</span><span class="who"><b class="from">${esc(t.demo.from)}</b></span></header><div class="thread">${t.demo.lines.map((x) => `<p class="bubble">${esc(x)}</p>`).join('')}</div></div>
<div class="choice"><button type="button" class="big trust">${esc(a.real)}</button><button type="button" class="big reject">${esc(a.stamp)}</button></div>
<div class="after after-caught" role="status" hidden><p>${esc(t.demo.caught)}</p><a class="button" href="${to('play')}">${esc(c.site.nav.play)}</a></div>
<div class="after after-fooled" role="status" hidden><p>${esc(t.demo.fooled)}</p><a class="button" href="${to('play')}">${esc(c.site.nav.play)}</a></div>
</div>
</section>
<section class="history"><div class="top" data-arrive><h2>${esc(t.history.h2)}</h2><p class="lead">${esc(t.history.p)}</p></div><ul class="wall">${past}</ul></section>
<section class="levers"><h2 data-arrive>${esc(t.levers.h2)}</h2><ul>${levers}</ul></section>
<section class="how"><h2>${esc(t.how.h2)}</h2><ol>${t.how.steps.map((s, i) => `<li data-arrive>${parcel(i)}<p>${esc(s)}</p></li>`).join('')}</ol></section>
<section class="proof"><h2 data-arrive>${esc(t.proof.h2)}</h2><p class="statement" data-arrive>${esc(t.proof.p)} <small>${ext(src.gasa, t.proof.src1)}</small></p><div class="pair"><p data-arrive>${esc(t.proof.trial)} <small>${ext(src.shield, t.proof.src2)}</small></p><p data-arrive>${esc(t.proof.daily)}</p></div></section>
<section class="family-home"><div class="top" data-arrive><h2>${esc(t.family.h2)}</h2><p class="lead">${esc(t.family.p)}</p><p>${ext(src.fbi, t.family.fbi)}</p><p><a class="button" href="${to('family')}">${esc(t.family.cta)}</a></p></div>
<div class="family-side" data-arrive><div class="family-tiles">${t.family.people.map((p, i) => `<div data-member="${i}"><b>${esc(p)}</b><p class="words"></p></div>`).join('')}</div><p class="family-left">${esc(t.family.left)} <b>0:12</b></p></div></section>
<section class="tools">${([['check', t.tools.check], ['help', t.tools.help]] as const).map(([p, [q, text, cta]]) => `<div class="${p}" data-arrive><h2>${esc(q!)}</h2><p class="lead">${esc(text!)}</p><p><a class="button" href="${to(p)}">${esc(cta!)}</a></p></div>`).join('')}</section>
<section class="privacy"><h2 data-arrive>${esc(t.privacy.h2)}</h2><div data-arrive><p class="lead">${esc(t.privacy.p)}</p><p class="policy-line"><code>connect-src 'none'</code></p><p><a class="button" href="${to('safe')}">${esc(t.privacy.cta)}</a></p></div></section>
<section class="price"><h2 data-arrive>${esc(t.price.h2)}</h2><div data-arrive><p class="lead">${esc(t.price.p)}</p><p><a class="button" href="${to('teams')}">${esc(t.price.cta)}</a></p></div></section>
<a class="go-band" href="${to('play')}"><span class="note">${esc(t.goNote)}</span><span class="word">${esc(t.go)}</span></a>`;
}

function footer({ site: t, repo, page, lang, all }: Ctx, to: To): string {
  const links = (['play', 'practice', 'family', 'check', 'help', 'teams', 'safe'] as const).map((p) => `<li><a href="${to(p)}">${esc(t.nav[p])}</a></li>`).join('');
  return `<footer class="site-foot">
<ul class="links">${links}<li><a href="${repo}" rel="noopener noreferrer">${esc(t.footer.source)}</a></li></ul>
<ul class="langs">${LANGS.map((l) => `<li><a href="${to(page, l)}" lang="${l}" hreflang="${l}"${l === lang ? ' aria-current="true"' : ''}>${esc(all[l].name)}</a></li>`).join('')}</ul>
<div class="fine"><p>${esc(t.footer.made)}</p><p>${esc(t.footer.pictures)}</p></div>
<p class="big-name"><a href="#main">Nice Try</a></p>
</footer>`;
}
