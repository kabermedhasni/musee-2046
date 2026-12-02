// Self-check for the repair games' rules (src/components/rules.ts): run with `npm run check`.
import assert from "node:assert/strict";
import { COLS, CUT_AT, DM, LAST, LAYERS, ROWS, SCOPES, SHARP, cutAt, lagOf, pullRate, sharpness, sky, straight, zoneOf } from "../src/components/rules.ts";

// CRISPR: one cut site, and each trap answers as designed.
const verdicts = Array.from({ length: LAST + 1 }, (_, i) => cutAt(i));
assert.deepEqual(verdicts.flatMap((v, i) => (v === "cut" ? [i] : [])), [CUT_AT]);
assert.equal(cutAt(0), "copy"); // the guide's own letters
assert.equal(cutAt(6), "noPam"); // pairs perfectly, no NGG after

// Burst: the loudest column is Earth's straight interference at DM 0, the burst once the delay is undone.
const loudest = (dm: number) => {
  const sum = Array.from({ length: COLS }, (_, x) => Array.from({ length: ROWS }, (_, r) => sky(r, x + lagOf(r, dm))).reduce((a, b) => a + b));
  return sum.indexOf(Math.max(...sum));
};
assert.equal(loudest(0), 38);
assert.equal(loudest(DM), 12);
assert.ok(straight(DM) && !straight(0) && !straight(DM + 20));

// Telescopes: the winning fours are Chile, Hawaii and Spain plus Mexico or Arizona, never the South Pole.
const wins: string[] = [];
for (let m = 0; m < 1 << SCOPES.length; m++) {
  const on = SCOPES.map((_, i) => !!(m & (1 << i)));
  if (on.filter(Boolean).length === 4 && sharpness(on).s >= SHARP) wins.push(SCOPES.filter((_, i) => on[i]).map(([n]) => n).join(" "));
}
assert.equal(wins.length, 8); // ALMA|APEX × LMT|SMT × JCMT|SMA, with IRAM
for (const w of wins) assert.match(w, /^(ALMA|APEX) (LMT|SMT) (JCMT|SMA) IRAM$/);

// Webb: each layer takes a moment to reach its zone, and its zone stays open long enough for a hand (60 fps).
for (let k = 0; k < LAYERS; k++) {
  const [lo, hi] = zoneOf(k);
  let p = 0;
  let t = 0;
  let enter = 0;
  while (p <= hi) {
    p += pullRate(k, p) / 60;
    t += 1 / 60;
    if (!enter && p >= lo) enter = t;
  }
  assert.ok(enter > 0.8, `layer ${k + 1} reaches its zone too fast`);
  assert.ok(t - enter >= 0.1, `layer ${k + 1}: zone open only ${Math.round((t - enter) * 1000)} ms`);
}
console.log("repair ok");
