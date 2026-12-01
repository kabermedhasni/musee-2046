import type { ShapeName } from "./path";

// Every exhibit is the same cloud of N points, rearranged. Seeded so it looks identical on every visit.
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Put = (i: number, x: number, y: number, z: number) => void;
type Gen = (n: number, put: Put, r: () => number, g: () => number) => void;

const TAU = Math.PI * 2;

const onSphere = (r: () => number) => {
  const u = r() * 2 - 1;
  const a = r() * TAU;
  const s = Math.sqrt(1 - u * u);
  return [s * Math.cos(a), u, s * Math.sin(a)];
};

const galaxy: Gen = (n, put, r, g) => {
  for (let i = 0; i < n; i++) {
    if (i % 7 === 0) {
      put(i, g() * 5, g() * 3, g() * 5); // bulge
      continue;
    }
    const arm = i % 3;
    const rad = 70 * Math.pow(r(), 0.6);
    const a = rad * 0.085 + (arm * TAU) / 3 + g() * 0.32 * (1.1 - rad / 70);
    put(i, Math.cos(a) * rad, g() * (0.6 + 3 * (1 - rad / 70)), Math.sin(a) * rad);
  }
};

// One ring per gallery around a bright core: the museum seen as an orrery.
const orrery: Gen = (n, put, r, g) => {
  const rings = [12, 18, 24, 30, 36, 42];
  for (let i = 0; i < n; i++) {
    if (i % 10 === 0) {
      put(i, g() * 2.2, g() * 2.2, g() * 2.2);
      continue;
    }
    const k = i % rings.length;
    const tilt = (k - 2.5) * 0.16;
    const node = k * 1.1;
    const planet = i % 9 === 0;
    const a = planet ? node * 2.3 + g() * 0.04 : r() * TAU;
    const rad = rings[k] + g() * (planet ? 0.9 : 0.18);
    let x = Math.cos(a) * rad;
    let y = planet ? g() * 0.9 : g() * 0.15;
    let z = Math.sin(a) * rad;
    [y, z] = [y * Math.cos(tilt) - z * Math.sin(tilt), y * Math.sin(tilt) + z * Math.cos(tilt)];
    [x, z] = [x * Math.cos(node) - z * Math.sin(node), x * Math.sin(node) + z * Math.cos(node)];
    put(i, x, y, z);
  }
};

const helix: Gen = (n, put, r, g) => {
  const H = 80;
  const R = 9;
  const turns = 3.5;
  const rungs = 42;
  for (let i = 0; i < n; i++) {
    if (i % 4 === 0) {
      const k = Math.floor(r() * rungs);
      const t = (k + 0.5) / rungs;
      const a = t * turns * TAU;
      const m = r();
      const ax = Math.cos(a) * R;
      const az = Math.sin(a) * R;
      put(i, ax * (1 - 2 * m) + g() * 0.15, (t - 0.5) * H + g() * 0.15, az * (1 - 2 * m) + g() * 0.15);
      continue;
    }
    const t = r();
    const a = t * turns * TAU + (i % 2) * Math.PI;
    put(i, Math.cos(a) * R + g() * 0.45, (t - 0.5) * H + g() * 0.3, Math.sin(a) * R + g() * 0.45);
  }
};

// A fast radio burst as shells of a pulse leaving its source.
const pulse: Gen = (n, put, r, g) => {
  const shells = [5, 11, 17, 23, 29, 35];
  for (let i = 0; i < n; i++) {
    if (i % 12 === 0) {
      put(i, g() * 1.4, g() * 1.4, g() * 1.4);
      continue;
    }
    const rad = shells[i % shells.length] * (1 + g() * 0.012);
    const [x, y, z] = onSphere(r);
    put(i, x * rad, y * rad * 0.82, z * rad);
  }
};

// Disk, thin inner ring and the lensed photon ring standing upright behind the shadow.
const blackhole: Gen = (n, put, r, g) => {
  for (let i = 0; i < n; i++) {
    const k = i % 10;
    if (k < 2) {
      const a = r() * TAU;
      const rad = 9.2 + g() * 0.28;
      put(i, Math.cos(a) * rad, Math.sin(a) * rad, g() * 0.2);
    } else if (k === 2) {
      const a = r() * TAU;
      put(i, Math.cos(a) * 9.9, g() * 0.08, Math.sin(a) * 9.9);
    } else {
      const a = r() * TAU;
      const rad = 10.5 + 30 * Math.pow(r(), 1.7);
      put(i, Math.cos(a) * rad, g() * 0.22 * (rad / 10), Math.sin(a) * rad);
    }
  }
};

// Eighteen hexagonal segments, like the James Webb primary mirror, plus its secondary on struts.
const mirror: Gen = (n, put, r, g) => {
  const s = 6;
  const centres: [number, number][] = [];
  for (let q = -2; q <= 2; q++)
    for (let rr = -2; rr <= 2; rr++) {
      const d = Math.max(Math.abs(q), Math.abs(rr), Math.abs(-q - rr));
      if (d === 0 || d > 2) continue;
      centres.push([s * Math.sqrt(3) * (q + rr / 2), s * 1.5 * rr]);
    }
  const half = (s * Math.sqrt(3)) / 2;
  for (let i = 0; i < n; i++) {
    const k = i % 25;
    if (k === 0) {
      const t = r();
      const a = Math.floor(r() * 3) * (TAU / 3) + Math.PI / 2;
      put(i, Math.cos(a) * 21 * (1 - t), Math.sin(a) * 21 * (1 - t), 28 * t);
      continue;
    }
    if (k === 1) {
      put(i, g() * 1.4, g() * 1.4, 28 + g() * 0.2);
      continue;
    }
    const [cx, cy] = centres[i % centres.length];
    let px = 0;
    let py = 0;
    for (;;) {
      px = (r() * 2 - 1) * half;
      py = (r() * 2 - 1) * s;
      if (Math.abs(py) <= s - Math.abs(px) / Math.sqrt(3)) break;
    }
    const x = cx + px * 0.93;
    const y = cy + py * 0.93;
    put(i, x, y, -(x * x + y * y) * 0.008 + g() * 0.1);
  }
};

const river: Gen = (n, put, r, g) => {
  const stops = 14;
  for (let i = 0; i < n; i++) {
    if (i % 5 < 2) {
      const x = -150 + (300 * Math.floor(r() * stops)) / (stops - 1);
      put(i, x + g() * 2.2, Math.sin(x * 0.04) * 6 + g() * 2.2, Math.cos(x * 0.03) * 4 + g() * 2.2);
      continue;
    }
    const x = -175 + r() * 350;
    put(i, x, Math.sin(x * 0.04) * 6 + g() * 1.3, Math.cos(x * 0.03) * 4 + g() * 2.4);
  }
};

const light: Gen = (n, put, r, g) => {
  for (let i = 0; i < n; i++) {
    if (i % 5 < 3) {
      put(i, g() * 2.4, g() * 2.4, g() * 2.4);
      continue;
    }
    const [x, y, z] = onSphere(r);
    const rad = 6 + Math.pow(r(), 2) * 16;
    put(i, x * rad, y * rad, z * rad);
  }
};

const gear = (R: number, teeth: number, phase: number) => (t: number) => {
  const tooth = (((t * teeth) / TAU + phase) % 1 + 1) % 1 < 0.5 ? 2.6 : 0;
  return R + tooth;
};

const gears: Gen = (n, put, r, g) => {
  const set = [
    { cx: -13, cy: 2, R: 15, teeth: 12, ph: 0 },
    { cx: 16.6, cy: -6, R: 10, teeth: 8, ph: 0.25 },
  ];
  for (let i = 0; i < n; i++) {
    const G = set[i % 5 < 3 ? 0 : 1];
    const edge = gear(G.R, G.teeth, G.ph);
    const k = i % 10;
    const a = r() * TAU;
    let rad: number;
    if (k < 5) rad = edge(a) - r() * 1.2;
    else if (k < 7) rad = G.R * 0.32 + g() * 0.2;
    else if (k < 9) {
      const spoke = Math.floor(r() * 5);
      const sa = (spoke * TAU) / 5;
      const t = G.R * (0.32 + r() * 0.5);
      put(i, G.cx + Math.cos(sa) * t + g() * 0.3, G.cy + Math.sin(sa) * t + g() * 0.3, g() * 0.5);
      continue;
    } else rad = G.R * (0.82 + g() * 0.02);
    put(i, G.cx + Math.cos(a) * rad, G.cy + Math.sin(a) * rad, g() * 0.6);
  }
};

const earth: Gen = (n, put, r, g) => {
  const tilt = 0.36;
  for (let i = 0; i < n; i++) {
    const k = i % 20;
    if (k < 11) {
      const [x, y, z] = onSphere(r);
      put(i, x * 16, y * 16, z * 16);
    } else if (k < 18) {
      const a = r() * TAU;
      const rad = 24 + r() * 3.2;
      const x = Math.cos(a) * rad;
      const z = Math.sin(a) * rad;
      put(i, x, z * Math.sin(tilt) + g() * 0.12, z * Math.cos(tilt));
    } else {
      const [x, y, z] = onSphere(r);
      const rad = 19 + r() * 22;
      put(i, x * rad, y * rad * 0.5, z * rad);
    }
  }
};

function words(n: number, put: Put, r: () => number, g: () => number, family: string, text: string) {
  const W = 1024;
  const H = 480; // room above the line for a second one; the words stay centred on H / 2 as before
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Largest size that fits; a long text breaks onto two lines at the space nearest its middle.
  const fit = (lines: string[]) => {
    ctx.font = `800 250px ${family}`;
    const wide = Math.max(...lines.map((l) => ctx.measureText(l).width));
    return Math.min(250, (250 * W * 0.94) / wide, 288 / lines.length);
  };
  let lines = [text];
  let size = fit(lines);
  const cut = [...text.matchAll(/ /g)].map((m) => m.index).sort((a, b) => Math.abs(a - text.length / 2) - Math.abs(b - text.length / 2))[0];
  if (size < 150 && cut !== undefined) {
    const two = [text.slice(0, cut), text.slice(cut + 1)];
    if (fit(two) > size) size = fit((lines = two));
  }
  ctx.font = `800 ${size}px ${family}`;
  // The last line sits where a single one would; earlier lines stack upward, clear of the plate below.
  lines.forEach((l, k) => ctx.fillText(l, W / 2, H / 2 + 10 + (k - (lines.length - 1)) * size));
  const data = ctx.getImageData(0, 0, W, H).data;
  const hits: number[] = [];
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 128) hits.push(x, y);
  const count = hits.length / 2;
  for (let i = 0; i < n; i++) {
    if (count === 0) {
      put(i, g() * 30, g() * 10, g() * 4);
      continue;
    }
    const h = Math.floor(r() * count) * 2;
    put(i, ((hits[h] - W / 2) / W) * 118 + g() * 0.25, (-(hits[h + 1] - H / 2) / W) * 118 + g() * 0.25, g() * 1.2);
  }
}

function make(n: number, name: string, fill: (put: Put, r: () => number, g: () => number) => void) {
  const arr = new Float32Array(n * 3);
  const r = rng([...name].reduce((h, c) => h * 31 + c.charCodeAt(0), 7) + n);
  const g = () => (r() + r() + r() + r() - 2) * 1.732; // cheap gaussian, sd ~1
  fill((i, x, y, z) => {
    arr[i * 3] = x;
    arr[i * 3 + 1] = y;
    arr[i * 3 + 2] = z;
  }, r, g);
  return arr;
}

/** The closing words, rewritten with a visitor's own. */
export const writeShape = (n: number, family: string, text: string) => make(n, text, (put, r, g) => words(n, put, r, g, family, text));

export function buildShapes(n: number, family: string): Record<ShapeName, Float32Array> {
  const gens: Record<Exclude<ShapeName, "words">, Gen> = { galaxy, orrery, helix, pulse, blackhole, mirror, river, light, gears, earth };
  const out = {} as Record<ShapeName, Float32Array>;
  for (const [name, gen] of Object.entries(gens)) out[name as ShapeName] = make(n, name, (put, r, g) => gen(n, put, r, g));
  out.words = make(n, "words", (put, r, g) => words(n, put, r, g, family, document.documentElement.lang === "en" ? "Your turn" : "À vous"));
  return out;
}
