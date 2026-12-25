/** Every sound is made on the spot with Web Audio, so there are no files to load or to license. */
export class Sound {
  on: boolean;
  #ctx: AudioContext | undefined;
  constructor(on: boolean) { this.on = on; }

  #audio(): AudioContext | undefined {
    if (!this.on) return undefined;
    try {
      this.#ctx ??= new AudioContext();
      if (this.#ctx.state === 'suspended') void this.#ctx.resume();
      return this.#ctx;
    } catch { return undefined; }
  }

  #note(c: AudioContext, type: OscillatorType, from: number, to: number, at: number, length: number, volume: number): void {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + length);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(volume, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    o.connect(g).connect(c.destination);
    o.start(at);
    o.stop(at + length + 0.02);
  }

  stamp(): void {
    navigator.vibrate?.(35);
    const c = this.#audio();
    if (!c) return;
    const t = c.currentTime;
    this.#note(c, 'sine', 150, 42, t, 0.22, 0.7);
    const size = Math.floor(c.sampleRate * 0.09);
    const buffer = c.createBuffer(1, size, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size) ** 3;
    const noise = c.createBufferSource();
    const low = c.createBiquadFilter();
    const g = c.createGain();
    noise.buffer = buffer;
    low.type = 'lowpass';
    low.frequency.value = 900;
    g.gain.value = 0.5;
    noise.connect(low).connect(g).connect(c.destination);
    noise.start(t);
  }

  good(): void {
    const c = this.#audio();
    if (!c) return;
    const t = c.currentTime + 0.12;
    this.#note(c, 'triangle', 659, 659, t, 0.16, 0.14);
    this.#note(c, 'triangle', 988, 988, t + 0.1, 0.28, 0.14);
  }

  bad(): void {
    navigator.vibrate?.([60, 50, 60]);
    const c = this.#audio();
    if (!c) return;
    const t = c.currentTime + 0.05;
    this.#note(c, 'triangle', 311, 294, t, 0.24, 0.16);
    this.#note(c, 'triangle', 233, 208, t + 0.2, 0.42, 0.16);
  }

  /** A ringing phone. Returns the way to stop it. */
  ring(): () => void {
    navigator.vibrate?.([300, 200, 300]);
    const c = this.#audio();
    if (!c) return () => undefined;
    const out = c.createGain();
    out.gain.value = 1;
    out.connect(c.destination);
    const tune = [784, 988, 1175, 988, 784, 988];
    const bar = (): void => {
      const t = c.currentTime + 0.02;
      tune.forEach((f, i) => {
        const o = c.createOscillator();
        const g = c.createGain();
        const at = t + i * 0.13;
        o.type = 'triangle';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.11, at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
        o.connect(g).connect(out);
        o.start(at);
        o.stop(at + 0.32);
      });
    };
    bar();
    const timer = setInterval(bar, 2000);
    return () => { clearInterval(timer); out.gain.setTargetAtTime(0, c.currentTime, 0.02); navigator.vibrate?.(0); };
  }
}
