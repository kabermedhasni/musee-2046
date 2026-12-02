// The rules of the four repair games (Repair.tsx), pure so `npm run check` can test them in Node.

// Salle 1: slide the guide RNA along the strand. It must pair letter by letter, and Cas9 also needs "NGG" right after.
// The strand holds a decoy with the guide's own letters, a perfect pairing with no NGG, and the real cut site.
export const STRAND = "CTGGATGACCTACCAGACCTATGG";
export const GUIDE = "CUGGAU";
const PAIR: Record<string, string> = { A: "T", U: "A", C: "G", G: "C" };
export const LAST = STRAND.length - GUIDE.length;
export const CUT_AT = 15;
export const pairsAt = (i: number) => [...GUIDE].map((g, k) => PAIR[g] === STRAND[i + k]);
/** What Cas9 does with the guide at i: cuts, finds no NGG, or how many letters pair ("copy": the guide's own letters). */
export const cutAt = (i: number): "cut" | "noPam" | "copy" | number => {
  const n = pairsAt(i).filter(Boolean).length;
  if (n === 6) return STRAND.slice(i + 7, i + 9) === "GG" ? "cut" : "noPam";
  return STRAND.slice(i, i + 6) === GUIDE.replaceAll("U", "T") ? "copy" : n;
};

// Salle 2: a radio "waterfall", frequency down, time across. Space delays low frequencies (dispersion), so the burst
// is a curve; undoing the right delay (Lorimer's burst: DM 375) stands it upright. Earth's interference is straight from the start.
export const DM = 375;
export const ROWS = 16;
export const COLS = 48;
export const lagOf = (row: number, dm: number) => {
  const f = 1.5 - (row * 0.3) / (ROWS - 1); // Parkes, 1.5 down to 1.2 GHz
  return ((dm / 1000) * 90 * (1 / f ** 2 - 1 / 1.5 ** 2)) / (1 / 1.2 ** 2 - 1 / 1.5 ** 2);
};
const hash = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** The recording at one frequency row and time: noise, the dispersed burst (t = 12) and Earth's interference (t = 38). */
export const sky = (row: number, t: number) => 0.5 * hash(row, Math.floor(t)) + 0.75 * Math.exp(-((t - 12 - lagOf(row, DM)) ** 2)) + 0.6 * Math.exp(-((t - 38) ** 2) / 0.8);
export const straight = (dm: number) => Math.abs(dm - DM) <= 15;

// Salle 3: the eight telescopes of the 2017 campaign; only four fit. Resolution grows with the distance between
// sites, so two dishes on one mountain add nothing, and the South Pole never sees M87 (declination +12°).
export const SCOPES: [string, number, number][] = [
  ["SPT", -90, 0],
  ["ALMA", -23.03, -67.75],
  ["APEX", -23.03, -67.75],
  ["LMT", 18.99, -97.31],
  ["SMT", 32.7, -109.89],
  ["JCMT", 19.82, -155.48],
  ["SMA", 19.82, -155.48],
  ["IRAM", 37.07, -3.39],
];
const RAD = Math.PI / 180;
const km = (a: number, b: number) => {
  const [, la, lo] = SCOPES[a];
  const [, lb, lob] = SCOPES[b];
  const c = Math.sin(la * RAD) * Math.sin(lb * RAD) + Math.cos(la * RAD) * Math.cos(lb * RAD) * Math.cos((lo - lob) * RAD);
  return Math.acos(Math.min(1, c)) * 6371;
};
// The sharpest four (Chile, Hawaii, Spain, Arizona) sum 54 679 km of baselines; 50 000 also lets Mexico in for Arizona.
const BEST = 54679;
export const SHARP = 50000 / BEST;
export const sharpness = (on: boolean[]) => {
  const seen = new Set<string>();
  const useful = on.flatMap((x, i) => {
    const key = `${SCOPES[i][1]},${SCOPES[i][2]}`;
    if (!x || i === 0 || seen.has(key)) return [];
    seen.add(key);
    return [i];
  });
  let sum = 0;
  for (const a of useful) for (const b of useful) if (a < b) sum += km(a, b);
  return { s: Math.min(1, sum / BEST), useful };
};

// Salle 4: tension the sunshield's five layers one at a time. Hold to pull, release in the gold zone; past it the layer tears.
// The pull speeds up as it goes, each zone is narrower than the last, and each layer pulls faster.
export const LAYERS = 5;
export const zoneOf = (k: number) => {
  const lo = 0.58 + ((k * 0.37) % 0.2);
  return [lo, lo + 0.18 - k * 0.02];
};
/** How fast the tension rises, per second, on layer k at tension p. */
export const pullRate = (k: number, p: number) => (0.3 + k * 0.05) * (0.5 + 1.5 * p);
