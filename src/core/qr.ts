/**
 * A QR encoder (ISO/IEC 18004), byte mode, error correction level L, versions 1 to 20.
 * Written here so that an invitation is never handed to somebody else's library or server.
 */
const EC_PER_BLOCK = [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28];
const BLOCKS = [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8];

function rawModules(v: number): number {
  let n = (16 * v + 128) * v + 64;
  if (v >= 2) {
    const a = Math.floor(v / 7) + 2;
    n -= (25 * a - 10) * a - 55;
    if (v >= 7) n -= 36;
  }
  return n;
}

const dataBytes = (v: number): number => Math.floor(rawModules(v) / 8) - EC_PER_BLOCK[v - 1]! * BLOCKS[v - 1]!;

function mul(a: number, b: number): number {
  let r = 0;
  for (let i = 7; i >= 0; i--) {
    r = (r << 1) ^ ((r >>> 7) * 0x11d);
    r ^= ((b >>> i) & 1) * a;
  }
  return r;
}

function generator(degree: number): number[] {
  const g = new Array<number>(degree).fill(0);
  g[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      g[j] = mul(g[j]!, root);
      if (j + 1 < degree) g[j]! ^= g[j + 1]!;
    }
    root = mul(root, 2);
  }
  return g;
}

function remainder(data: readonly number[], g: readonly number[]): number[] {
  const r = new Array<number>(g.length).fill(0);
  for (const b of data) {
    const f = b ^ r.shift()!;
    r.push(0);
    g.forEach((c, i) => { r[i]! ^= mul(c, f); });
  }
  return r;
}

function codewords(bytes: Uint8Array, v: number): number[] {
  const bits: number[] = [];
  const put = (value: number, n: number): void => { for (let i = n - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
  const capacity = dataBytes(v) * 8;
  put(4, 4);
  put(bytes.length, v < 10 ? 8 : 16);
  for (const b of bytes) put(b, 8);
  put(0, Math.min(4, capacity - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) put(pad, 8);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

  // Split into blocks, add error correction, then interleave.
  const count = BLOCKS[v - 1]!;
  const ec = EC_PER_BLOCK[v - 1]!;
  const total = Math.floor(rawModules(v) / 8);
  const short = count - (total % count);
  const shortLen = Math.floor(total / count);
  const g = generator(ec);
  const blocks: { d: number[]; e: number[] }[] = [];
  for (let i = 0, at = 0; i < count; i++) {
    const d = data.slice(at, at + shortLen - ec + (i < short ? 0 : 1));
    at += d.length;
    blocks.push({ d, e: remainder(d, g) });
  }
  const out: number[] = [];
  for (let i = 0; i <= shortLen - ec; i++) for (const b of blocks) if (i < b.d.length) out.push(b.d[i]!);
  for (let i = 0; i < ec; i++) for (const b of blocks) out.push(b.e[i]!);
  return out;
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

function penalty(m: boolean[][]): number {
  const n = m.length;
  let p = 0;
  const lines = [m, m.map((_, i) => m.map((row) => row[i]!))];
  for (const grid of lines) {
    for (const row of grid) {
      let run = 1;
      for (let i = 1; i <= n; i++) {
        if (i < n && row[i] === row[i - 1]) { run += 1; continue; }
        if (run >= 5) p += run - 2;
        run = 1;
      }
      const s = row.map((c) => (c ? '1' : '0')).join('');
      for (let i = 0; i + 11 <= n; i++) {
        const part = s.slice(i, i + 11);
        if (part === '10111010000' || part === '00001011101') p += 40;
      }
    }
  }
  let dark = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (m[y]![x]) dark += 1;
      if (x + 1 < n && y + 1 < n && m[y]![x] === m[y]![x + 1] && m[y]![x] === m[y + 1]![x] && m[y]![x] === m[y + 1]![x + 1]) p += 3;
    }
  }
  return p + 10 * Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n));
}

/** Returns rows of modules; true is dark. */
export function qr(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  let v = 1;
  while (v <= 20 && dataBytes(v) * 8 < 4 + (v < 10 ? 8 : 16) + bytes.length * 8) v += 1;
  if (v > 20) throw new Error('too long for a QR code');
  const n = 17 + 4 * v;
  const m = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const fixed = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const set = (x: number, y: number, on: boolean): void => { m[y]![x] = on; fixed[y]![x] = true; };

  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]] as const) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4);
      }
    }
  }
  const at: number[] = [];
  if (v > 1) {
    const k = Math.floor(v / 7) + 2;
    const step = Math.ceil((v * 4 + 4) / (k * 2 - 2)) * 2;
    for (let pos = n - 7; at.length < k - 1; pos -= step) at.unshift(pos);
    at.unshift(6);
  }
  const last = at.length - 1;
  at.forEach((x, i) => at.forEach((y, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));

  const format = (mask: number): void => {
    const d = (1 << 3) | mask;
    let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412;
    const bit = (i: number): boolean => ((b >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
    set(8, n - 8, true);
  };
  format(0);
  if (v >= 7) {
    let r = v;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const b = (v << 12) | r;
    for (let i = 0; i < 18; i++) {
      const on = ((b >>> i) & 1) === 1;
      const a = n - 11 + (i % 3);
      const c = Math.floor(i / 3);
      set(a, c, on);
      set(c, a, on);
    }
  }

  const data = codewords(bytes, v);
  let i = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < n; step++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? n - 1 - step : step;
        if (fixed[y]![x] || i >= data.length * 8) continue;
        m[y]![x] = ((data[i >>> 3]! >>> (7 - (i & 7))) & 1) === 1;
        i += 1;
      }
    }
  }

  const flip = (mask: number): void => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y]![x] && MASKS[mask]!(x, y)) m[y]![x] = !m[y]![x];
  };
  let best = 0;
  let low = Infinity;
  for (let k = 0; k < 8; k++) {
    flip(k); format(k);
    const p = penalty(m);
    if (p < low) { low = p; best = k; }
    flip(k);
  }
  flip(best); format(best);
  return m;
}
