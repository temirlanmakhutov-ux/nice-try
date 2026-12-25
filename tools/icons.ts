/** Draws the icons and the pictures that chats show next to a link. Needs an installed Chrome; run it after changing the brand or the words. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { LANGS } from '../src/core/types.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = path.join(root, 'public/icons');
const font = (part: string): string => fs.readFileSync(path.join(root, `public/fonts/rubik-${part}-wght-normal.woff2`)).toString('base64');
const faces = `
@font-face{font-family:R;font-weight:300 900;src:url(data:font/woff2;base64,${font('latin')})}
@font-face{font-family:R;font-weight:300 900;src:url(data:font/woff2;base64,${font('latin-ext')});unicode-range:U+0100-02BA,U+0304,U+0308,U+1E00-1E9F}
@font-face{font-family:R;font-weight:300 900;src:url(data:font/woff2;base64,${font('cyrillic')});unicode-range:U+0400-045F,U+0490-0491,U+04B0-04B1}
@font-face{font-family:R;font-weight:300 900;src:url(data:font/woff2;base64,${font('cyrillic-ext')});unicode-range:U+0460-048F,U+0492-04AF,U+04B2-052F}
*{box-sizing:border-box;margin:0}body{font-family:R,sans-serif;font-weight:900;color:#141414;background:#f2c21a;overflow:hidden}`;
const ink = fs.readFileSync(path.join(root, 'public/img/ink.webp')).toString('base64');
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const browser = await chromium.launch({ channel: 'chrome' });
const draw = async (name: string, w: number, h: number, html: string): Promise<void> => {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(`<style>${faces}</style>${html}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(out, name) });
  await page.close();
};

/** scale 1 fills the square; the maskable icon keeps a safe zone around the mark */
const mark = (size: number, scale: number): string => `<div style="width:${size}px;height:${size}px;display:grid;place-items:center"><svg viewBox="0 0 512 512" style="width:${size * scale}px;display:block;overflow:visible"><path d="M134 92h244a72 72 0 0 1 72 72v124a72 72 0 0 1-72 72H224l-96 76c-9 7-20 1-20-10v-71a72 72 0 0 1-46-67V164a72 72 0 0 1 72-72z" fill="#141414"/><g transform="rotate(-12 256 226)"><rect x="8" y="164" width="496" height="124" rx="28" fill="#ed4b44"/><text x="256" y="257" text-anchor="middle" font-family="R" font-weight="900" font-size="90" letter-spacing="-4" fill="#141414">NICE TRY</text></g></svg></div>`;
await Promise.all([
  draw('icon-192.png', 192, 192, mark(192, 0.96)), draw('icon-512.png', 512, 512, mark(512, 0.96)),
  draw('mask-512.png', 512, 512, mark(512, 0.72)), draw('touch.png', 180, 180, mark(180, 0.92)),
  ...LANGS.map(async (l) => {
    const { site } = (await import(`../src/content/site/${l}.ts`)) as { site: import('../src/content/site/en.ts').Site };
    const { app } = (await import(`../src/content/app/${l}.ts`)) as { app: import('../src/content/app/en.ts').App };
    const d = site.home.demo;
    const size = { en: 148, ru: 140, es: 104, tr: 112, kk: 124 }[l];
    await draw(`share-${l}.png`, 1200, 630, `<div lang="${l}" style="width:1200px;height:630px;padding:52px 56px;position:relative">
<div style="font-size:40px;letter-spacing:-.03em">Nice Try</div>
<div style="position:absolute;left:50px;top:${size > 130 ? 104 : 124}px;font-size:${size}px;line-height:.9;letter-spacing:-.045em;white-space:nowrap">${site.home.h1.map(esc).join('<br>')}</div>
<div style="position:absolute;left:56px;bottom:48px;width:560px;font-weight:500;font-size:31px;line-height:1.28">${esc(site.home.sub)}</div>
<div style="position:absolute;right:44px;top:128px;width:400px;background:#fff;border-radius:34px;padding:26px;transform:rotate(3deg);font-weight:400;font-size:23px;line-height:1.35">
<div style="font-weight:700;margin-bottom:16px">${esc(d.from)}</div>${d.lines.map((x) => `<div style="background:#e6e0d2;border-radius:22px 22px 22px 6px;padding:13px 18px;margin-top:9px">${esc(x)}</div>`).join('')}
<div style="position:absolute;right:-14px;bottom:-74px;width:min-content;background:#ed4b44;border-radius:18px;padding:12px 22px 16px;font-weight:900;font-size:${l === 'en' ? 76 : 54}px;line-height:.9;letter-spacing:-.03em;text-transform:uppercase;text-align:center;transform:rotate(-10deg);-webkit-mask:url(data:image/webp;base64,${ink}) 0 0/420px">${esc(app.stamp)}</div></div></div>`);
  }),
]);
await browser.close();
console.log(fs.readdirSync(out).map((f) => `${f} ${Math.round(fs.statSync(path.join(out, f)).size / 1024)} KB`).join(', '));
