// Self-check for where a swipe may travel: run with `npm run check`.
import assert from "node:assert/strict";
import { reachOf, swipeStarts } from "../src/engine/swipe.ts";

const stops = [0, 1.85, 2.8, 3.75];
assert.deepEqual(reachOf(stops, 0), [0, 1.85]); // from the top, no further than the first room
assert.deepEqual(reachOf(stops, 1.85), [0, 2.8]); // resting on a stop, the next swipe leaves it
assert.deepEqual(reachOf(stops, 1.8), [0, 2.8]); // almost there counts as there
assert.deepEqual(reachOf(stops, 2.3), [1.85, 2.8]); // between two, held by both
assert.deepEqual(reachOf(stops, 3.75), [2.8, Infinity]);

// Feeds [time, delta] events and returns the times at which a new swipe was seen.
const seen = (events: [number, number][]) => {
  const starts = swipeStarts();
  return events.filter(([t, d]) => starts(d, t)).map(([t]) => t);
};
const train = (from: number, deltas: number[], gap = 16): [number, number][] => deltas.map((d, i) => [from + i * gap, d]);

// One trackpad flick, speeding up with some jitter and then coasting, is a single swipe.
const flick = [4, 20, 8, 45, 80, 120, 110, 95, 80, 66, 54, 44, 36, 29, 23, 18, 14, 11, 9, 7, 6, 5, 4, 3, 2, 2, 1];
assert.deepEqual(seen(train(0, flick)), [0]);
// A second flick while the first is still coasting counts, without any pause.
assert.deepEqual(seen([...train(0, flick), ...train(flick.length * 16, [30, 70, 100])]), [0, flick.length * 16]);
// A mouse wheel spun without a break is one swipe; after a pause it is a new one.
assert.deepEqual(seen([...train(0, [90, 90, 90, 90, 90, 90], 80), [900, 90]]), [0, 900]);
// Turning back is a new swipe.
assert.deepEqual(seen([[0, 90], [50, -90]]), [0, 50]);

console.log("swipe ok");
