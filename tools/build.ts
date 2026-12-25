/** Builds the whole site into dist/. No framework, no plugins from strangers: esbuild bundles, this file prints the pages. */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import type { Lang } from '../src/core/types.ts';
import { LANGS } from '../src/core/types.ts';
import { parseScenes } from '../src/core/parse.ts';
import { SCENES } from '../src/content/scenes.ts';
import { contentProblems } from './check-content.ts';
import { PAGES, pathOf, render, tidy } from './pages.ts';
import type { Page } from './pages.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = path.join(root, 'dist');
const config = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8')) as { url: string; repo: string; contact: string };
const problems = contentProblems();
if (problems.length) throw new Error(`content:\n${problems.join('\n')}`);

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

/** What the browser is allowed to do. `connect-src 'none'` is the promise that nothing is sent. */
export const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' data: blob:", "font-src 'self'",
  "manifest-src 'self'", "worker-src 'self'", "connect-src 'none'", "form-action 'none'", "base-uri 'none'",
  "require-trusted-types-for 'script'", 'trusted-types nice-try',
].join('; ');

const result = await esbuild.build({
  absWorkingDir: root,
  entryPoints: { ...Object.fromEntries(['home', 'play', 'practice', 'family', 'check', 'help', 'teams'].map((e) => [e, `src/entry/${e}.ts`])), app: 'src/styles/app-all.css', site: 'src/styles/home-all.css' },
  outdir: 'dist/a', bundle: true, splitting: true, format: 'esm', target: ['es2022', 'safari16.4'], minify: true, metafile: true, charset: 'utf8', legalComments: 'none',
  entryNames: '[name]-[hash]', chunkNames: 'c-[hash]', assetNames: '[name]-[hash]', loader: { '.woff2': 'file', '.webp': 'file' },
  plugins: [{ name: 'scenes', setup(b) {
    b.onLoad({ filter: /content\/scenes\/\w+\.txt$/ }, ({ path: file }) => {
      const words = parseScenes(fs.readFileSync(file, 'utf8'));
      return { contents: `export default ${tidy(JSON.stringify(SCENES.map((s) => ({ ...s, ...words.get(s.id)! }))))}`, loader: 'js', watchFiles: [file] };
    });
  } }],
});
const outputs = result.metafile.outputs;
const built = (entry: string): string => {
  const found = Object.entries(outputs).find(([, o]) => o.entryPoint === entry);
  if (!found) throw new Error(`not built: ${entry}`);
  return found[0].replace(/^dist\//, '');
};
const statics = (file: string): string[] => outputs[`dist/${file}`]!.imports.filter((i) => i.kind === 'import-statement').map((i) => i.path.replace(/^dist\//, ''));

fs.cpSync(path.join(root, 'public/icons'), path.join(dist, 'icons'), { recursive: true });
fs.copyFileSync(path.join(root, 'public/fonts/Rubik-OFL.txt'), path.join(dist, 'a/Rubik-OFL.txt'));
fs.mkdirSync(path.join(dist, 'img'));
const pictures = new Map<string, { file: string; width: number; height: number }>();
for (const f of fs.readdirSync(path.join(root, 'public/img')).filter((x) => x.endsWith('.webp') && x !== 'ink.webp')) {
  const data = fs.readFileSync(path.join(root, 'public/img', f));
  const name = path.basename(f, '.webp');
  const file = `img/${name}-${createHash('sha256').update(data).digest('hex').slice(0, 8)}.webp`;
  fs.writeFileSync(path.join(dist, file), data);
  pictures.set(name, { file, ...webpSize(data) });
}

function webpSize(b: Buffer): { width: number; height: number } {
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8X') return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
  const bits = b.readUInt32LE(21);
  return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
}

const load = async <T>(kind: string, key: string): Promise<Record<Lang, T>> =>
  Object.fromEntries(await Promise.all(LANGS.map(async (l) => [l, ((await import(`../src/content/${kind}/${l}.ts`)) as Record<string, T>)[key]]))) as Record<Lang, T>;
const sites = await load<import('../src/content/site/en.ts').Site>('site', 'site');
const apps = await load<import('../src/content/app/en.ts').App>('app', 'app');

const font = (part: string): string => Object.keys(outputs).map((f) => f.replace(/^dist\//, '')).find((f) => f.startsWith(`a/rubik-${part}-wght`))!;
const fontsFor = (l: Lang): string[] => ({ en: ['latin'], es: ['latin'], ru: ['cyrillic', 'latin'], kk: ['cyrillic', 'cyrillic-ext', 'latin'], tr: ['latin', 'latin-ext'] })[l].map(font);

for (const lang of LANGS) {
  for (const page of PAGES) {
    const js = page === 'safe' ? undefined : built(`src/entry/${page}.ts`);
    const html = render({
      lang, page, site: sites[lang], all: sites, app: apps[lang], url: config.url, repo: config.repo, contact: config.contact, csp: CSP, js,
      css: built(page === 'home' ? 'src/styles/home-all.css' : 'src/styles/app-all.css'), fonts: fontsFor(lang), preload: js ? statics(js) : [],
      img: (name) => { const p = pictures.get(name)!; return { src: '../'.repeat(pathOf(lang, page).split('/').length - 1) + p.file, width: p.width, height: p.height }; },
    });
    const dir = path.join(dist, pathOf(lang, page));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html);
  }
  fs.writeFileSync(path.join(dist, `${lang}.webmanifest`), JSON.stringify({
    name: 'Nice Try', short_name: 'Nice Try', description: sites[lang].home.desc, lang, id: `./${pathOf(lang, 'play')}`, start_url: `./${pathOf(lang, 'play')}`, scope: './', display: 'standalone',
    background_color: '#f2c21a', theme_color: '#f2c21a', categories: ['education', 'games', 'security'],
    icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icons/mask-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    shortcuts: (['practice', 'family', 'check'] as const).map((p: Page) => ({ name: sites[lang].nav[p as 'practice'], url: `./${pathOf(lang, p)}` })),
  }));
}

// A lost visitor gets the English start page, which also offers the other languages.
fs.writeFileSync(path.join(dist, '404.html'), fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
  .replace(/<meta charset="utf-8">/, `<meta charset="utf-8">\n<meta name="robots" content="noindex">`)
  .replace(/(href|src)="(?!https?:|#|tel:)(?:\.\/)?([^"]*)"/g, (_, a: string, rest: string) => `${a}="${new URL(config.url).pathname}${rest}"`).replace('data-root="./"', `data-root="${new URL(config.url).pathname}"`));
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${config.url}sitemap.xml\n`);
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${LANGS.flatMap((l) => PAGES.map((p) => `<url><loc>${config.url}${pathOf(l, p)}</loc>${LANGS.map((x) => `<xhtml:link rel="alternate" hreflang="${x}" href="${config.url}${pathOf(x, p)}"/>`).join('')}</url>`)).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(dist, '.nojekyll'), '');
fs.mkdirSync(path.join(dist, '.well-known'), { recursive: true });
fs.writeFileSync(path.join(dist, '.well-known/security.txt'), `Contact: ${config.repo}/security/advisories/new\nPolicy: ${config.repo}/blob/main/SECURITY.md\nPreferred-Languages: en, ru\nCanonical: ${config.url}.well-known/security.txt\nExpires: 2027-12-25T00:00:00.000Z\n`);

// The offline copy: pages are refreshed when there is a network, everything with a fingerprint in its name never changes.
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk(dist).map((f) => path.relative(dist, f)).filter((f) => /^(?:a|icons|img)\/|index\.html$|\.webmanifest$/.test(f) && !/share-|OFL/.test(f)).sort();
const version = createHash('sha256').update(files.map((f) => f + createHash('sha256').update(fs.readFileSync(path.join(dist, f))).digest('hex')).join('\n')).digest('hex').slice(0, 12);
const shell = files.filter((f) => /^a\/|^icons\/icon/.test(f)).map((f) => `./${f}`);
const pages = Object.fromEntries(LANGS.map((l) => [l, PAGES.map((p) => `./${pathOf(l, p)}`)]));
const sw = await esbuild.build({ absWorkingDir: root, entryPoints: ['src/sw.ts'], bundle: true, write: false, minify: true, target: 'es2022', define: { __VERSION__: JSON.stringify(version), __SHELL__: JSON.stringify(shell), __PAGES__: JSON.stringify(pages) } });
fs.writeFileSync(path.join(dist, 'sw.js'), sw.outputFiles[0]!.contents);

const size = (f: string): number => fs.statSync(path.join(dist, f)).size;
console.log(`${PAGES.length * LANGS.length} pages, ${files.length} files, version ${version}`);
for (const p of ['home', 'play', 'family'] as const) {
  const js = built(`src/entry/${p}.ts`);
  console.log(`${p}: ${Math.round([js, ...statics(js)].reduce((n, f) => n + size(f), 0) / 1024)} KB of script before compression`);
}
