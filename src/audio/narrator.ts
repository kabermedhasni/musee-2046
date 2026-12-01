import { clipName, script } from "./script";

// Everything a visitor reads on a plate, in order. Controls, feedback lines and the credits stay silent.
const BLOCKS = "h1, h2, h3, p:not(.room):not(.repair__say):not(.repair__read):not(.wish__say):not(.credits), .room > span, .inventions li > *, dt, dd, label";
const FADE_MS = 350; // how long a voice takes to die away when the visitor moves on
// A fraction of a second of nothing, played during a tap so that later recordings may start on their own.
const SILENCE = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQQAAAAAAAAA";

/**
 * The text of the blocks that are actually shown (a broken room hides its cartel), in the pieces that are
 * recorded separately: the wall text, the repair gesture, the cartel.
 */
export const textOf = (el: Element) => {
  const pieces = new Map<Element, string[]>();
  for (const n of el.querySelectorAll<HTMLElement>(BLOCKS)) {
    if (n.closest("button") || !(n.checkVisibility?.({ visibilityProperty: true }) ?? true)) continue;
    const piece = n.closest(".repair, .cartel") ?? el;
    // Split and scrambled text is read from the untouched copy kept on the element.
    const text = n.tagName === "DT" ? `${n.textContent} :` : (n.getAttribute("aria-label") ?? n.dataset.text ?? n.textContent ?? "");
    pieces.set(piece, [...(pieces.get(piece) ?? []), text]);
  }
  const lang = document.documentElement.lang || "fr";
  return [...pieces.values()].map((blocks) => script(blocks, lang)).filter(Boolean);
};

export interface Narrator {
  /** The plate now in view, or null in flight. Reading stops at once and restarts on the new one. */
  show(plate: Element | null): void;
  setOn(on: boolean): void;
  /** Silences the narrator while something else needs the floor. */
  hush(quiet: boolean): void;
  /** Reads one-off lines, such as the answer to a repair gesture. */
  say(lines: () => string[]): void;
  /** Call from the visitor's first tap or key press: starts the reading a browser had refused so far. */
  unlock(wait: number): void;
  destroy(): void;
}

export function createNarrator(onSpeaking: (speaking: boolean) => void): Narrator {
  const player = new Audio();
  let plate: Element | null = null;
  let on = false;
  let quiet = false;
  let timer = 0;
  let heard = false; // whether the browser has let any line be heard yet
  let queue: string[] = []; // the lines being read
  let finish: (() => void) | null = null; // what to do when they have all been read
  // Plates read to the end are not read again (coming back to the tab, closing Lune), until the voice is switched back on.
  let finished = new WeakSet<Element>();

  // A voice that is cut off sounds like a fault: when the visitor moves on it dies away over a third of a second.
  // iOS keeps its volume fixed, and a hidden tab runs timers too slowly to fade: both stop at once.
  const canFade = (() => {
    const probe = new Audio();
    probe.volume = 0.5;
    return probe.volume === 0.5;
  })();
  let fading = 0;
  const fadeOut = () => {
    clearInterval(fading);
    if (!canFade || player.paused || document.hidden) return player.pause();
    const from = player.volume;
    const began = performance.now();
    fading = window.setInterval(() => {
      const k = Math.min(1, (performance.now() - began) / FADE_MS);
      player.volume = from * (1 - k) ** 2;
      if (k < 1) return;
      clearInterval(fading);
      player.pause();
      player.volume = 1;
    }, 25);
  };

  const stop = () => {
    clearTimeout(timer);
    if (queue.length) fadeOut();
    queue = [];
    finish = null;
    onSpeaking(false);
  };

  // Plays the recording of one line, then moves on. A reading that was stopped no longer owns `queue`.
  const play = (mine: string[], i: number) => {
    if (mine !== queue) return;
    if (i >= mine.length) {
      finish?.();
      return stop();
    }
    clearInterval(fading); // a new line cuts short whatever was still dying away
    player.volume = 1;
    player.onplaying = () => (heard = true);
    player.onended = () => play(mine, i + 1);
    player.onerror = () => skip(mine, i);
    player.src = `/voice/${document.documentElement.lang || "fr"}/${clipName(mine[i])}.mp3`;
    player.play().catch((e: Error) => e.name === "NotAllowedError" && mine === queue && stop());
    onSpeaking(true);
  };

  // A line with no recording, such as a text edited since, stays silent: the browser's own voices sound robotic.
  const skip = (mine: string[], i: number) => {
    if (mine !== queue) return;
    const lang = document.documentElement.lang || "fr";
    console.warn(`Voix : pas d'enregistrement pour ${JSON.stringify(mine[i])} (src/audio/lines.${lang}.json, puis npm run voice -- --lang=${lang}).`);
    play(mine, i + 1);
  };

  // The wait lets a fast scroll pass by without blurting.
  const later = (wait: number, lines: () => string[], done: (() => void) | null = null) => {
    stop();
    if (!on || quiet || document.hidden) return;
    timer = window.setTimeout(() => {
      queue = lines();
      finish = done;
      play(queue, 0);
    }, wait);
  };
  const read = (wait = 500) => {
    const now = plate;
    if (now && !finished.has(now)) later(wait, () => textOf(now), () => finished.add(now));
    else stop();
  };

  const onVisibility = () => (document.hidden ? stop() : read());
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", stop);

  return {
    show(next) {
      if (next === plate) return;
      plate = next;
      read();
    },
    setOn(next) {
      on = next;
      if (on) finished = new WeakSet();
      if (on) read();
      else stop();
    },
    hush(next) {
      quiet = next;
      if (quiet) stop();
      else read();
    },
    say: (lines) => later(FADE_MS + 50, lines),
    unlock(wait) {
      if (heard) return;
      // iOS only allows sound that a tap started: the player is opened during this one.
      stop();
      clearInterval(fading);
      player.volume = 1;
      player.onplaying = player.onended = player.onerror = null;
      player.src = SILENCE;
      player.play().catch(() => {});
      read(wait);
    },
    destroy() {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", stop);
    },
  };
}
