// Where one swipe may travel. Pure, so the self-check can run it in Node.
const PAUSE_MS = 200; // wheel events further apart than this belong to separate swipes
const SETTLE_MS = 300; // a swipe still gathering speed is jittery: no new push is looked for before this
const SLACK = 0.15; // screens: this close to a stop already counts as being there

/** Tells whether a wheel event starts a new swipe. A trackpad keeps sending events as it coasts, so a pause is not the only sign. */
export function swipeStarts() {
  let at = -Infinity;
  let began = 0;
  let way = 0;
  let peak = 0;
  let low = 0;
  return (delta: number, now: number) => {
    const size = Math.abs(delta);
    // New after a pause, on a change of direction, or on a fresh push while the last one was dying away.
    const pushed = now - began > SETTLE_MS && low < peak / 2 && size > low * 2.5 + 6;
    const fresh = now - at > PAUSE_MS || Math.sign(delta) !== way || pushed;
    at = now;
    way = Math.sign(delta);
    if (fresh) began = now;
    if (fresh || size >= peak) peak = low = size;
    else low = Math.min(low, size);
    return fresh;
  };
}

/** The furthest a swipe starting at `at` may go each way: the previous stop and the next one, in screens. */
export const reachOf = (stops: number[], at: number): [number, number] => [
  stops.filter((s) => s < at - SLACK).at(-1) ?? 0,
  stops.find((s) => s > at + SLACK) ?? Infinity,
];
