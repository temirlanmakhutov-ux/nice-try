declare module '*.txt' {
  import type { Scene } from './core/types.ts';
  const scenes: Scene[];
  export default scenes;
}
