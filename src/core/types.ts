export const LANGS = ['en', 'ru', 'es', 'tr', 'kk'] as const;
export type Lang = (typeof LANGS)[number];

/** The five strings a scammer can pull. */
export const LEVERS = ['fear', 'rush', 'rank', 'greed', 'heart'] as const;
export type Lever = (typeof LEVERS)[number];

export type Channel = 'sms' | 'chat' | 'email' | 'call' | 'web' | 'social' | 'poster';

export type Kind =
  | 'bank' | 'family' | 'parcel' | 'state' | 'work' | 'invest' | 'market'
  | 'tech' | 'prize' | 'romance' | 'charity' | 'phone' | 'home' | 'school' | 'travel';

/** Language-independent facts about a scene. */
export interface SceneMeta {
  id: string;
  channel: Channel;
  kind: Kind;
  scam: boolean;
  level: 1 | 2 | 3;
  levers: readonly Lever[];
}

/** A run of text. `k` links it to the numbered explanation it belongs to. */
export interface Span { t: string; k?: number }

/** One line of a message. `me` marks the player's own side of a chat. */
export interface Line { spans: Span[]; me?: boolean }

/** The words of a scene in one language. */
export interface SceneText {
  context?: string;
  from: Span[];
  addr?: Span[];
  subject?: string;
  lines: Line[];
  button?: Span[];
  tells: string[];
  rule: string;
}

export interface Scene extends SceneMeta, SceneText {}
