// The soundtrack is synthesised here: no file to download, no licence to credit.
export interface Music {
  setOn(on: boolean): void;
  /** Call from the visitor's first tap or key press: starts the sound a browser had held back. */
  wake(): void;
  /** Lowers the music so a voice stays clear. */
  duck(on: boolean): void;
  destroy(): void;
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
// Calm chords that stay in D major pentatonic: D sus2, E minor 7 over G, A sus2, D add 9. Nothing in them pulls anywhere.
// The first note of each is the bass.
const CHORDS = [
  [38, 50, 57, 64],
  [43, 50, 59, 64],
  [45, 52, 59, 64],
  [38, 54, 57, 64],
];
const BAR = 14; // seconds per chord

/** Silent until the browser allows sound: the music then starts from its beginning, as the audio clock has not moved. */
export function createMusic(): Music {
  const ctx = new AudioContext();
  const out = ctx.createGain();
  const ducker = ctx.createGain();
  out.gain.value = 0;
  out.connect(ducker).connect(ctx.destination);

  // The pad is softened by a filter that opens and closes very slowly.
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 1400;
  filter.connect(out);
  const sweep = ctx.createOscillator();
  const depth = ctx.createGain();
  sweep.frequency.value = 0.05;
  depth.gain.value = 546;
  sweep.connect(depth).connect(filter.frequency);
  sweep.start();

  function note(to: AudioNode, freq: number, at: number, peak: number, attack: number, length: number, detune = 0) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.detune.value = detune;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(to);
    osc.start(at);
    osc.stop(at + length);
  }

  let bar = 0;
  let nextBar = ctx.currentTime + 0.3;
  // Looks a little ahead on the audio clock, which stands still while the sound is suspended.
  const schedule = () => {
    while (nextBar < ctx.currentTime + 2) {
      const chord = CHORDS[bar++ % CHORDS.length];
      note(out, hz(chord[0]), nextBar, 0.16, BAR * 0.28, BAR + 2);
      // Each pad note is doubled, a few cents apart, so it shimmers a little.
      for (const m of chord.slice(1)) for (const d of [-7, 7]) note(filter, hz(m), nextBar, 0.04, BAR / 3, BAR + 3, d);
      nextBar += BAR;
    }
  };
  schedule();
  const timer = setInterval(schedule, 500);

  let on = false;
  let sleep = 0;
  // A context closed in the meantime (React's dev mode mounts twice) refuses both: nothing left to do then.
  const quiet = () => {};
  const power = () => {
    clearTimeout(sleep);
    if (on && !document.hidden) ctx.resume().catch(quiet);
    // Wait for the fade before freezing the clock.
    else sleep = window.setTimeout(() => ctx.suspend().catch(quiet), document.hidden ? 0 : 700);
  };
  document.addEventListener("visibilitychange", power);

  return {
    setOn(next) {
      on = next;
      power();
      out.gain.setTargetAtTime(on ? 0.3 : 0, ctx.currentTime, on ? 0.08 : 0.15);
    },
    wake: power,
    duck(down) {
      ducker.gain.setTargetAtTime(down ? 0.15 : 1, ctx.currentTime, 0.25);
    },
    destroy() {
      clearInterval(timer);
      clearTimeout(sleep);
      document.removeEventListener("visibilitychange", power);
      ctx.close().catch(quiet);
    },
  };
}
