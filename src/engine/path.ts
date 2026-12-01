import * as THREE from "three";

export type ShapeName =
  | "galaxy"
  | "orrery"
  | "helix"
  | "pulse"
  | "blackhole"
  | "mirror"
  | "river"
  | "light"
  | "gears"
  | "earth"
  | "words";

type V3 = [number, number, number];

export interface Key {
  label: string;
  anchor: V3; // where the particle sculpture sits
  cam: V3; // where the camera sits at rest
  look?: V3; // offset added to the anchor to get the look-at point
  fov: number;
  roll: number; // radians, cumulative so barrel rolls stay continuous
  shape: ShapeName;
  rot?: V3;
  spin?: number;
  year: number;
  colors: [string, string, string];
  travel: number; // screens of scroll spent flying in from the previous key
  hold: number; // screens of scroll spent resting here
  linear?: boolean; // constant speed flight (the timeline truck)
}

const TAU = Math.PI * 2;
const MOON = "#f2d46b";
const COBALT = "#3d6bff";
const STAR = "#e9eef7";
const EMBER = "#ff8a3d";

// The whole visit. Each key is a stop; the scroll flies the camera between them.
export const KEYS: Key[] = [
  { label: "Accueil", anchor: [0, 0, -300], cam: [0, 24, 40], fov: 50, roll: 0, shape: "galaxy", rot: [0.95, 0, 0.2], spin: 0.15, year: 2026, colors: [COBALT, STAR, MOON], travel: 0, hold: 0.15 },
  { label: "La brèche", anchor: [0, 0, -300], cam: [0, 4, -262], fov: 78, roll: -0.35, shape: "galaxy", rot: [0.95, 0, 0.2], spin: 0.15, year: 2046, colors: [COBALT, STAR, MOON], travel: 1.0, hold: 0 },
  { label: "Bienvenue", anchor: [0, 0, -620], cam: [-30, 26, -540], look: [-14, 0, 0], fov: 48, roll: 0.12, shape: "orrery", rot: [0.35, 0, 0], spin: 0.25, year: 2046, colors: [MOON, STAR, COBALT], travel: 0.7, hold: 0.25 },
  { label: "Salle 1, savants un peu fous", anchor: [110, 20, -930], cam: [144, 26, -900], look: [0, 4, 0], fov: 38, roll: -0.28, shape: "helix", rot: [0, 0, 0.35], spin: 0.6, year: 2012, colors: [COBALT, STAR, COBALT], travel: 0.7, hold: 0.25 },
  { label: "Salle 2, hasards heureux", anchor: [-60, -30, -1300], cam: [-20, -10, -1100], look: [16, 0, -2.5], fov: 22, roll: 0, shape: "pulse", spin: 0.2, year: 2007, colors: [STAR, COBALT, MOON], travel: 0.7, hold: 0.25 },
  { label: "Salle 3, collectifs passionnés", anchor: [50, 70, -1650], cam: [64, 162, -1600], look: [15.4, 0, -4.3], fov: 52, roll: Math.PI, shape: "blackhole", rot: [0.25, 0, 0], spin: 0.3, year: 2019, colors: [EMBER, MOON, STAR], travel: 0.7, hold: 0.25 },
  { label: "Salle 4, équipes engagées", anchor: [-40, 10, -2000], cam: [-40, 10, -1900], look: [20, 0, 0], fov: 42, roll: TAU, shape: "mirror", spin: 0.12, year: 2021, colors: [MOON, MOON, STAR], travel: 0.7, hold: 0.25 },
  { label: "Vingt ans de réussites", anchor: [0, 0, -2350], cam: [-150, 14, -2290], look: [-150, 0, 0], fov: 50, roll: TAU, shape: "river", year: 2006, colors: [STAR, COBALT, MOON], travel: 0.7, hold: 0.2 },
  { label: "Vingt ans de réussites", anchor: [0, 0, -2350], cam: [150, 14, -2290], look: [150, 0, 0], fov: 50, roll: TAU, shape: "river", year: 2026, colors: [STAR, COBALT, MOON], travel: 5.2, hold: 0.1, linear: true },
  { label: "Passage vers 2046", anchor: [0, 0, -2950], cam: [0, 0, -2470], fov: 66, roll: TAU, shape: "light", year: 2026, colors: [STAR, MOON, COBALT], travel: 0.7, hold: 0.25 },
  { label: "Salle 5, inventeurs du dimanche", anchor: [0, -4, -3240], cam: [16, -6, -3160], look: [-11.6, 0, 2.8], fov: 44, roll: 2 * TAU, shape: "gears", spin: 0.18, year: 2034, colors: [MOON, COBALT, STAR], travel: 0.9, hold: 0.3 },
  { label: "Salle 6, la Terre en 2046", anchor: [0, -40, -3620], cam: [-72, -18, -3560], look: [10.2, 0, 12.3], fov: 40, roll: 2 * TAU - 0.15, shape: "earth", rot: [0.2, 0, 0], spin: 0.3, year: 2046, colors: [COBALT, STAR, MOON], travel: 0.8, hold: 0.3 },
  { label: "Sortie", anchor: [0, 0, -3950], cam: [0, 0, -3830], look: [0, -18, 0], fov: 45, roll: 2 * TAU, shape: "words", year: 2026, colors: [MOON, MOON, STAR], travel: 0.8, hold: 0.3 },
];

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface Pose {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  anchor: THREE.Vector3;
  rot: THREE.Vector3;
  fov: number;
  roll: number;
  spin: number;
  year: number;
  shapeA: ShapeName;
  shapeB: ShapeName;
  morph: number;
  colors: [THREE.Color, THREE.Color, THREE.Color];
}

export const newPose = (): Pose => ({
  pos: new THREE.Vector3(),
  target: new THREE.Vector3(),
  anchor: new THREE.Vector3(),
  rot: new THREE.Vector3(),
  fov: 50,
  roll: 0,
  spin: 0,
  year: 2026,
  shapeA: "galaxy",
  shapeB: "galaxy",
  morph: 0,
  colors: [new THREE.Color(), new THREE.Color(), new THREE.Color()],
});

export class Path {
  readonly keys = KEYS;
  readonly total: number; // scroll length in screens
  aspect = 1.5;
  private holdStart: number[] = [];
  private holdEnd: number[] = [];
  private camCurve: THREE.CatmullRomCurve3;
  private lookCurve: THREE.CatmullRomCurve3;
  private anchorCurve: THREE.CatmullRomCurve3;
  private colors = KEYS.map((k) => k.colors.map((c) => new THREE.Color(c)));

  constructor() {
    let t = 0;
    for (const k of KEYS) {
      t += k.travel;
      this.holdStart.push(t);
      t += k.hold;
      this.holdEnd.push(t);
    }
    this.total = t;
    const v = (a: V3) => new THREE.Vector3(...a);
    // Centripetal keeps the flight from looping or overshooting between close keys.
    this.camCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => v(k.cam)), false, "centripetal");
    this.anchorCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => v(k.anchor)), false, "centripetal");
    this.lookCurve = new THREE.CatmullRomCurve3(
      KEYS.map((k) => v(k.anchor).add(v(k.look ?? [0, 0, 0]))),
      false,
      "centripetal",
    );
  }

  /** Scroll position (in screens) to stage: integers are rests at a key, fractions are flights. */
  stageAt(t: number): number {
    const n = KEYS.length;
    if (t <= this.holdEnd[0]) return 0;
    for (let i = 1; i < n; i++) {
      if (t < this.holdStart[i]) return i - 1 + (t - this.holdEnd[i - 1]) / KEYS[i].travel;
      if (t <= this.holdEnd[i]) return i;
    }
    return n - 1;
  }

  /** Scroll position (in screens) where a stage is reached; integer stages land mid-rest. */
  scrollOf(stage: number): number {
    const i = Math.floor(stage);
    const f = stage - i;
    if (f === 0 || i >= KEYS.length - 1) {
      const k = Math.min(i, KEYS.length - 1);
      return (this.holdStart[k] + this.holdEnd[k]) / 2;
    }
    return this.holdEnd[i] + f * KEYS[i + 1].travel;
  }

  /** glide: fly through every stop at constant speed (used by jumps from the plan and step buttons). */
  pose(stage: number, out: Pose, glide = false): Pose {
    const n = KEYS.length;
    const s = Math.min(Math.max(stage, 0), n - 1);
    const i = Math.min(Math.floor(s), n - 2);
    const f = s - i;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    // A key with no hold is flown through: the camera keeps its speed instead of braking there.
    const restA = a.hold > 0 && !b.linear;
    const restB = b.hold > 0 && !b.linear;
    const e = glide ? f : restA && restB ? smoother(f) : restA ? f * f : restB ? 1 - (1 - f) * (1 - f) : f;
    const u = (i + e) / (n - 1);
    this.camCurve.getPoint(u, out.pos);
    this.lookCurve.getPoint(u, out.target);
    this.anchorCurve.getPoint(u, out.anchor);
    const fov = lerp(a.fov, b.fov, e);
    // Portrait screens widen the lens so each sculpture keeps its framing instead of being cropped.
    out.fov = this.aspect >= 1.5 ? fov : (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.pow(1.5 / this.aspect, 0.6)) * 180) / Math.PI;
    out.roll = lerp(a.roll, b.roll, e);
    out.spin = lerp(a.spin ?? 0, b.spin ?? 0, e);
    out.year = Math.round(lerp(a.year, b.year, e));
    const ra = a.rot ?? [0, 0, 0];
    const rb = b.rot ?? [0, 0, 0];
    out.rot.set(lerp(ra[0], rb[0], e), lerp(ra[1], rb[1], e), lerp(ra[2], rb[2], e));
    out.shapeA = a.shape;
    out.shapeB = b.shape;
    // Shapes hold still at rest and dissolve into the next one mid-flight.
    out.morph = a.shape === b.shape ? 0 : smooth(0.15, 0.85, f);
    for (let c = 0; c < 3; c++) out.colors[c].copy(this.colors[i][c]).lerp(this.colors[i + 1][c], out.morph);
    return out;
  }
}
