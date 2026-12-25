import { test } from 'node:test';
import assert from 'node:assert/strict';
import jsqr from 'jsqr';
import { qr } from '../src/core/qr.ts';

const decode = (jsqr as unknown as { default?: typeof jsqr }).default ?? jsqr;

function read(m: boolean[][], scale = 4, quiet = 4): string | undefined {
  const n = (m.length + quiet * 2) * scale;
  const px = new Uint8ClampedArray(n * n * 4).fill(255);
  m.forEach((row, y) => row.forEach((on, x) => {
    if (!on) return;
    for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
      const i = (((y + quiet) * scale + dy) * n + (x + quiet) * scale + dx) * 4;
      px[i] = px[i + 1] = px[i + 2] = 0;
    }
  }));
  return (decode as unknown as (d: Uint8ClampedArray, w: number, h: number) => { data: string } | null)(px, n, n)?.data;
}

test('an independent decoder reads every size we can produce', () => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const sizes = new Set<number>();
  for (let len = 5; len <= 830; len += 11) {
    const text = 'https://x.example/#' + Array.from({ length: len }, (_, i) => alphabet[(i * 31 + len * 7) % 64]).join('');
    const m = qr(text);
    sizes.add(m.length);
    assert.equal(read(m), text, `length ${len}, ${m.length} modules`);
  }
  assert.ok(sizes.size >= 17, `versions covered: ${sizes.size}`);
});

test('too much text is refused instead of producing a broken code', () => {
  assert.throws(() => qr('x'.repeat(2000)));
});
