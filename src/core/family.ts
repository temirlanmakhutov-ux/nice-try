/**
 * The family code. One secret is shared in person; every phone then works out
 * the same two words for each relative, without a network.
 *
 *   words = first bytes of HMAC-SHA-256(secret, "nice-try/family/1|member|window")
 */
export const WINDOW_MS = 120_000;
export const WORDS = 256;
/** Six words are 48 bits. With the slow key below, one fast graphics card needs centuries to try them all. */
export const PASS_WORDS = 6;
const ROUNDS = 600_000;

export interface Family { id: string; secret: Uint8Array<ArrayBuffer>; members: string[]; me: number }

const enc = new TextEncoder();
const dec = new TextDecoder('utf-8', { fatal: true });

export const windowOf = (now: number): number => Math.floor(now / WINDOW_MS);
export const msLeft = (now: number): number => WINDOW_MS - (now % WINDOW_MS);

export async function wordsFor(secret: Uint8Array<ArrayBuffer>, member: number, window: number): Promise<[number, number]> {
  const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(`nice-try/family/1|${member}|${window}`)));
  const a = mac[0]!;
  // Two different words, so that nobody hears "lemon, lemon" and doubts the app.
  let i = 1;
  while (i < mac.length - 1 && mac[i] === a) i += 1;
  return [a, mac[i]!];
}

/** Names appear on our pages, so they may hold letters only: no links, no numbers, no instructions. */
export function cleanName(raw: string): string {
  return raw.normalize('NFC').replace(/[^\p{L}\p{M}' -]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18).trim();
}

export function newFamily(names: readonly string[], me: number): Family {
  const members = names.map(cleanName).filter(Boolean).slice(0, 8);
  if (members.length < 2) throw new Error('a family needs at least two names');
  const random = crypto.getRandomValues(new Uint8Array(40));
  return { id: hex(random.slice(32)), secret: random.slice(0, 32), members, me: Math.min(me, members.length - 1) };
}

const hex = (b: Uint8Array): string => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

export function toBase64Url(b: Uint8Array): string {
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export function fromBase64Url(s: string): Uint8Array<ArrayBuffer> {
  if (!/^[\w-]+$/.test(s)) throw new Error('not an invitation');
  const raw = atob(s.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function passKey(pass: readonly number[], salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', Uint8Array.from(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, base,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}

/** id (8) | secret (32) | how many names | length and UTF-8 bytes of each name */
function pack(f: Family): Uint8Array<ArrayBuffer> {
  const names = f.members.map((n) => enc.encode(n));
  const out = new Uint8Array(41 + names.reduce((n, x) => n + 1 + x.length, 0));
  out.set(Uint8Array.from(f.id.match(/../g) ?? [], (h) => parseInt(h, 16)));
  out.set(f.secret, 8);
  out[40] = names.length;
  let at = 41;
  for (const n of names) { out[at] = n.length; out.set(n, at + 1); at += 1 + n.length; }
  return out;
}

function unpack(b: Uint8Array<ArrayBuffer>): Omit<Family, 'me'> {
  const members: string[] = [];
  let at = 41;
  for (let i = 0; i < b[40]!; i++) {
    const len = b[at]!;
    members.push(cleanName(dec.decode(b.slice(at + 1, at + 1 + len))));
    at += 1 + len;
  }
  if (at !== b.length || !validNames(members)) throw new Error('not a family');
  return { id: hex(b.slice(0, 8)), secret: b.slice(8, 40), members };
}

const validNames = (m: readonly string[]): boolean => m.length >= 2 && m.length <= 8 && m.every(Boolean);

/**
 * The picture alone does not help a thief: it is locked with six random words that are
 * shown on the inviting phone and read out in the same room.
 */
export async function sealInvite(f: Family): Promise<{ code: string; pass: number[] }> {
  const pass = Array.from(crypto.getRandomValues(new Uint8Array(PASS_WORDS)));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await passKey(pass, salt), pack(f)));
  const all = new Uint8Array(29 + box.length);
  all[0] = 1;
  all.set(salt, 1);
  all.set(iv, 17);
  all.set(box, 29);
  return { code: toBase64Url(all), pass };
}

export const looksLikeInvite = (code: string): boolean => /^A[\w-]{110,600}$/.test(code);

export async function openInvite(code: string, pass: readonly number[]): Promise<Omit<Family, 'me'>> {
  const all = fromBase64Url(code);
  if (all[0] !== 1 || all.length < 86 || all.length > 450) throw new Error('not an invitation');
  const key = await passKey(pass, all.slice(1, 17));
  const body = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(17, 29) }, key, all.slice(29));
  return unpack(new Uint8Array(body));
}

function readFamily(x: unknown): Omit<Family, 'me'> {
  const d = x as { i?: unknown; s?: unknown; m?: unknown } | null;
  if (!d || typeof d.i !== 'string' || !/^[0-9a-f]{16}$/.test(d.i)) throw new Error('not a family');
  if (typeof d.s !== 'string' || !Array.isArray(d.m)) throw new Error('not a family');
  const secret = fromBase64Url(d.s);
  const members = d.m.map((n) => (typeof n === 'string' ? cleanName(n) : ''));
  if (secret.length !== 32 || !validNames(members)) throw new Error('not a family');
  return { id: d.i, secret, members };
}

const KEY = 'nice-try-family';

export function saveFamily(f: Family): void {
  localStorage.setItem(KEY, JSON.stringify({ i: f.id, s: toBase64Url(f.secret), m: f.members, me: f.me }));
}

export function loadFamily(): Family | undefined {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return undefined;
    const data = JSON.parse(raw) as { me?: unknown };
    const f = readFamily(data);
    const me = typeof data.me === 'number' && Number.isInteger(data.me) && data.me >= 0 && data.me < f.members.length ? data.me : 0;
    return { ...f, me };
  } catch { return undefined; }
}

export function forgetFamily(): void {
  try { localStorage.removeItem(KEY); } catch { /* nothing to remove */ }
}
