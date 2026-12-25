import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const read = (f: string): string => fs.readFileSync(f, 'utf8');
const source = walk(path.join(root, 'src')).filter((f) => f.endsWith('.ts'));
const dist = path.join(root, 'dist');
const { contact } = JSON.parse(read(path.join(root, 'site.config.json'))) as { contact: string };

test('the source never builds pages from strings and never talks to a network', () => {
  const banned = /\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|DOMParser|createContextualFragment|srcdoc|XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeerConnection|importScripts|new Function|eval)\b/;
  for (const f of source) {
    const code = read(f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    assert.ok(!banned.test(code), `${f}: ${banned.exec(code)?.[0]}`);
    if (!f.endsWith('sw.ts')) assert.ok(!/\bfetch\s*\(/.test(code), `${f}: fetch`);
  }
});

test('secrets never come from Math.random', () => {
  for (const f of ['family.ts', 'qr.ts', 'drill.ts']) assert.ok(!read(path.join(root, 'src/core', f)).includes('Math.random'), f);
});

test('nothing from other people runs in the visitor\'s browser', () => {
  const pkg = JSON.parse(read(path.join(root, 'package.json'))) as { dependencies?: object };
  assert.equal(pkg.dependencies, undefined);
  for (const f of source) for (const m of read(f).matchAll(/^(?:import|export)\b[^'\n]*\bfrom '([^']+)'|^import '([^']+)'|\bimport\('([^']+)'\)/gm)) assert.ok((m[1] ?? m[2] ?? m[3])!.startsWith('.'), `${f} imports ${m[0]}`);
});

test('every built page carries the policy, and nothing in it needs an exception', { skip: !fs.existsSync(dist) }, () => {
  const pages = walk(dist).filter((f) => f.endsWith('.html'));
  assert.equal(pages.length, 41);
  for (const f of pages) {
    const html = read(f);
    const where = path.relative(dist, f);
    const csp = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html)?.[1] ?? '';
    for (const rule of ["default-src 'none'", "script-src 'self'", "style-src 'self'", "connect-src 'none'", "form-action 'none'", "base-uri 'none'", "require-trusted-types-for 'script'"]) assert.ok(csp.split('; ').includes(rule), `${where}: ${rule}`);
    assert.ok(!/unsafe-|\*/.test(csp), where);
    assert.ok(html.indexOf('Content-Security-Policy') < html.search(/<(?:link|script|style)\b/), `${where}: the policy must come first`);
    assert.ok(!/<style|\sstyle="|\son[a-z]+="|javascript:/i.test(html), `${where}: inline code or style`);
    for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) assert.ok(/src="[^":]+"/.test(m[1]!) && m[2] === '', `${where}: script ${m[0].slice(0, 80)}`);
    for (const m of html.matchAll(/<a\b[^>]*href="https:[^"]*"[^>]*>/g)) assert.ok(/rel="noopener noreferrer"/.test(m[0]), `${where}: ${m[0]}`);
    for (const m of html.matchAll(/<(?:img|link rel="(?:stylesheet|preload|modulepreload|icon|manifest)")[^>]*(?:src|href)="([^"]+)"/g)) assert.ok(!/^(?:https?:)?\/\//.test(m[1]!), `${where}: loads ${m[1]}`);
    assert.ok(/<meta name="referrer" content="no-referrer">/.test(html), where);
  }
});

test('the bundle has no maps, keys, local paths or e-mail addresses', { skip: !fs.existsSync(dist) }, () => {
  for (const f of walk(dist).filter((x) => /\.(?:js|css|html|txt|webmanifest|xml)$/.test(x) && !x.endsWith('OFL.txt'))) {
    const s = read(f);
    assert.ok(!/\/Users\/|\/home\/|sourceMappingURL|BEGIN (?:RSA|EC|OPENSSH)|gh[pousr]_[A-Za-z0-9]{20}|sk-[A-Za-z0-9]{20}/.test(s), f);
    for (const m of s.matchAll(/[\w.+-]+@[\w-]+\.[\w.-]+/g)) assert.ok(/\.example\b/.test(m[0]) || m[0] === contact, `${f}: ${m[0]}`);
  }
});
