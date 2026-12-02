import * as THREE from "three";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import Lenis from "lenis";
import { Path, newPose, smooth } from "./path";
import { createScene } from "./scene";
import { reachOf, swipeStarts } from "./swipe";

gsap.registerPlugin(SplitText, ScrambleTextPlugin);

export interface Engine {
  goTo(stop: number): void;
  launch(): void;
  stage(): number;
  setCalm(on: boolean): void;
  /** How far a fragile room's memory is repaired, 0..1; 1 snaps its sculpture back together. */
  mend(stage: number, progress: number): void;
  /** Rewrites the closing particle words. */
  write(text: string): void;
  /** Call once React has drawn the plates again in another language: their new text takes their place. */
  retext(): void;
  destroy(): void;
}

interface Plate {
  el: HTMLElement;
  stage: number;
  kind: string;
  ax: number;
  ay: number;
  axm: number;
  aym: number;
  d: number;
  ry: number;
  rz: number;
  win: [number, number];
  pass: number;
  year: number;
  tl: gsap.core.Timeline | null;
  split: SplitText | null;
  lines: SplitText | null;
  last: number;
  focusables: HTMLElement[];
  live: boolean;
  scramble: { el: HTMLElement; text: string }[];
  scrambled: boolean;
}

const num = (v: string | undefined, d: number) => (v === undefined || v === "" ? d : Number(v));
const DEG = Math.PI / 180;

// Same matrix maths as three's CSS3DRenderer, but on markup React already owns, so no node ever moves.
const eps = (v: number) => (Math.abs(v) < 1e-10 ? 0 : v);
function cameraCSS(m: THREE.Matrix4) {
  const e = m.elements;
  return `matrix3d(${eps(e[0])},${eps(-e[1])},${eps(e[2])},${eps(e[3])},${eps(e[4])},${eps(-e[5])},${eps(e[6])},${eps(e[7])},${eps(e[8])},${eps(-e[9])},${eps(e[10])},${eps(e[11])},${eps(e[12])},${eps(-e[13])},${eps(e[14])},${eps(e[15])})`;
}
function objectCSS(m: THREE.Matrix4) {
  const e = m.elements;
  return `matrix3d(${eps(e[0])},${eps(e[1])},${eps(e[2])},${eps(e[3])},${eps(-e[4])},${eps(-e[5])},${eps(-e[6])},${eps(-e[7])},${eps(e[8])},${eps(e[9])},${eps(e[10])},${eps(e[11])},${eps(e[12])},${eps(e[13])},${eps(e[14])},${eps(e[15])})`;
}

const idle: Engine = { goTo() {}, launch() {}, stage: () => 0, setCalm() {}, mend() {}, write() {}, retext() {}, destroy() {} };

export async function start(
  root: HTMLElement,
  family: string,
  startCalm: boolean,
  alive: () => boolean,
  onSection: (plate: HTMLElement | null) => void, // the text now in view, or null in flight
): Promise<Engine> {
  const html = document.documentElement;
  const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const canvas = $<HTMLCanvasElement>("canvas.scene");
  const world = $<HTMLElement>(".world");
  const camEl = $<HTMLElement>(".cam");
  const track = $<HTMLElement>(".track");
  const hudYear = $<HTMLElement>("[data-hud=year]");
  const cue = $<HTMLElement>(".cue");
  const hudActions = $<HTMLElement>(".hud__actions");
  const meter = $<HTMLElement>(".meter");

  await Promise.race([document.fonts.load(`800 100px ${family}`), new Promise((r) => setTimeout(r, 2500))]);
  // React dev mode mounts twice; the first mount must not touch the DOM.
  if (!alive()) return idle;

  const path = new Path();
  let scene: ReturnType<typeof createScene> | null = null;
  try {
    scene = createScene(canvas, family);
  } catch {
    html.classList.add("no-webgl");
  }
  let calm = startCalm || !scene;
  const camera = scene?.camera ?? new THREE.PerspectiveCamera();

  // Plates: real DOM text placed inside the 3D world. Collected again when the language changes them.
  const collect = (): Plate[] => [...root.querySelectorAll<HTMLElement>(".plate")].map((el) => {
    const d = el.dataset;
    const stage = num(d.stage, 0);
    const kind = d.kind ?? "plate";
    const heads = [...el.querySelectorAll<HTMLElement>("[data-split]")];
    const split = heads.length ? new SplitText(heads, { type: "words,chars", wordsClass: "w", charsClass: "c" }) : null;
    // Body lines slide out of a mask at full opacity, so text never sits half-faded and grey.
    const body = [...el.querySelectorAll<HTMLElement>("[data-lines]")];
    const lines = body.length ? new SplitText(body, { type: "lines", mask: "lines", linesClass: "l" }) : null;
    const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
    if (split) tl.from(split.chars, { opacity: 0, z: -340, rotationX: -100, yPercent: 50, duration: 0.55, stagger: { each: 0.014, from: "random" } }, 0);
    if (lines) tl.from(lines.lines, { yPercent: 110, duration: 0.45, stagger: 0.06 }, 0.15);
    const rise = el.querySelectorAll("[data-rise]");
    if (rise.length) tl.from(rise, { opacity: 0, z: -160, y: 30, duration: 0.45, stagger: 0.07 }, split ? 0.18 : 0);
    const win: [number, number] = [num(d.in, stage - 0.75), num(d.out, stage + 0.6)];
    el.classList.add("is-live"); // matches live: true below, so the first frame really settles both (a plate drawn again has neither)
    return {
      el,
      stage,
      kind,
      ax: num(d.ax, 0),
      ay: num(d.ay, 0),
      axm: num(d.axm, 0),
      aym: num(d.aym, num(d.ay, 0)),
      d: num(d.d, 40),
      ry: num(d.ry, 0) * DEG,
      rz: num(d.rz, 0) * DEG,
      win,
      pass: num(d.pass, 0),
      year: num(d.year, 0),
      tl: tl.duration() ? tl : null,
      split,
      lines,
      last: -1,
      focusables: [...el.querySelectorAll<HTMLElement>("a,button,input,summary")],
      live: true,
      // data-text keeps the real words for the narrator while the letters are scrambled.
      scramble: [...el.querySelectorAll<HTMLElement>("[data-scramble]")].map((s) => ({ el: s, text: (s.dataset.text = s.textContent ?? "") })),
      scrambled: false,
    };
  });
  let plates = collect();
  let cards = plates.filter((p) => p.kind === "card");
  // Rooms whose memory starts broken: 0 = scattered, 1 = whole.
  const mends = new Map(plates.filter((p) => p.el.dataset.fragile !== undefined).map((p) => [p.stage, { v: 0 }]));
  const brokenOf = (k: number) => 1 - (mends.get(k)?.v ?? 1);
  // A mended plate swaps its puzzle for its cartel and changes height: centre it again once the cartel shows.
  // Only the cartel is watched, so feedback lines growing under the puzzle never shift it under the visitor's finger.
  const resized = new ResizeObserver((entries) => entries.forEach((e) => plates.forEach((p) => p.el.contains(e.target) && place(p))));
  const watchFragile = () => plates.forEach((p) => p.el.dataset.fragile !== undefined && p.el.querySelector(".cartel") && resized.observe(p.el.querySelector(".cartel")!));
  watchFragile();

  // One swipe goes at most to the next room or titled section, so none is skipped; the next swipe leaves it at once.
  const stops = plates.filter((p) => p.kind !== "giga" && p.kind !== "card").map((p) => path.scrollOf(p.stage));
  const starts = swipeStarts();
  let reach: [number, number] | null = null; // screens the current swipe may travel between
  // Pulls a smoothed scroll back inside the swipe's reach; native scrolling (keyboard) is left alone.
  function hold() {
    if (!reach || lenis.isScrolling !== "smooth") return;
    const y = Math.min(reach[1] * unit, Math.max(reach[0] * unit, lenis.targetScroll));
    if (Math.abs(y - lenis.targetScroll) > 0.5) lenis.scrollTo(y, { programmatic: false, lerp: lenis.options.lerp });
  }
  function onSwipe({ deltaY, event }: { deltaY: number; event: WheelEvent | TouchEvent }) {
    // Two fingers, or a page already zoomed in, belong to the browser.
    if ("touches" in event && (event.touches.length > 1 || (window.visualViewport?.scale ?? 1) > 1.01)) return false;
    if (calm || lenis.isLocked) return true;
    if (event.type === "touchstart") reach = reachOf(stops, lenis.scroll / unit);
    else if (event.type === "wheel" && deltaY && starts(deltaY, event.timeStamp)) {
      hold(); // events since the last frame may have run past the old limit: settle that before setting the next
      reach = reachOf(stops, lenis.targetScroll / unit);
    }
    return true;
  }
  // syncTouch lets the same limit hold a phone's momentum, which native scrolling would carry past a room.
  const lenis = new Lenis({ autoRaf: false, lerp: 0.075, wheelMultiplier: 0.9, smoothWheel: !calm, syncTouch: !calm, virtualScroll: onSwipe });

  // Layout
  // The DOM world's perspective origin is the viewport centre: measure the real viewport, not innerWidth.
  const viewW = () => document.documentElement.clientWidth || window.innerWidth;
  let W = viewW();
  let H = window.innerHeight;
  let unit = H;
  // On a phone, the band of screen between the top buttons and the year counter, in px from the top.
  let free: [number, number] = [0, H];
  const probe = new THREE.PerspectiveCamera();
  const probePose = newPose();
  const m4 = new THREE.Matrix4();
  const tilt = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();

  function aim(cam: THREE.PerspectiveCamera, stage: number, rolled = true) {
    path.pose(stage, probePose);
    cam.position.copy(probePose.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(probePose.target);
    if (rolled) cam.rotateZ(probePose.roll);
    cam.fov = probePose.fov;
    cam.updateMatrixWorld();
    return probePose;
  }

  function place(p: Plate) {
    const el = p.el;
    let ox = el.offsetWidth / 2;
    let oy = el.offsetHeight / 2;
    const fovPx = (stage: number) => H / 2 / Math.tan((aim(probe, stage).fov * DEG) / 2);
    if (p.kind === "giga") {
      // Anchored on the flight path itself, so the camera passes exactly through the zero.
      const zero = el.querySelector<HTMLElement>(".zero")!;
      ox = zero.offsetLeft + zero.offsetWidth / 2;
      oy = zero.offsetTop + zero.offsetHeight * 0.52;
      const px = fovPx(p.stage);
      const from = probe.position.clone();
      aim(probe, p.pass);
      const scale = (from.distanceTo(probe.position) / px) * ((0.9 * W) / el.offsetWidth);
      m4.compose(probe.position, probe.quaternion, s3.setScalar(scale));
    } else {
      const narrow = W < 760;
      const px = fovPx(p.stage);
      const halfH = p.d * Math.tan((probe.fov * DEG) / 2);
      const halfW = halfH * (W / H);
      // A side plate hugs its gutter so it never touches the screen edge, whatever the width.
      const side = Math.sign(narrow ? p.axm : p.ax);
      const ax = side * Math.max(0, 1 - (2 * Math.max(24, W * 0.06) + el.offsetWidth) / W);
      // A plate too tall for a phone's free band is centred in it, and shrunk if it still would not fit.
      let ay = narrow ? p.aym : p.ay;
      let fit = 1;
      if (narrow) {
        fit = Math.min(1, (free[1] - free[0]) / el.offsetHeight);
        const mid = (H / 2) * (1 - ay);
        const half = (el.offsetHeight * fit) / 2;
        if (mid - half < free[0] || mid + half > free[1]) ay = 1 - (free[0] + free[1]) / H;
      }
      v3.set(ax * halfW, ay * halfH, -p.d).applyQuaternion(probe.quaternion).add(probe.position);
      tilt.copy(probe.quaternion).multiply(new THREE.Quaternion().setFromEuler(euler.set(0, p.ry, p.rz)));
      m4.compose(v3, tilt, s3.setScalar((fit * p.d) / px));
    }
    el.style.transformOrigin = `${ox}px ${oy}px`;
    el.style.transform = `translate(${-ox}px,${-oy}px) ${objectCSS(m4)}`;
  }

  function layout(keepStage: boolean) {
    const before = lenis.scroll / unit;
    W = viewW();
    H = window.innerHeight;
    unit = H;
    scene?.resize(W, H);
    camera.aspect = W / H;
    probe.aspect = W / H;
    path.aspect = W / H;
    camEl.style.width = `${W}px`;
    camEl.style.height = `${H}px`;
    track.style.height = `${path.total * unit + H}px`;
    // Offsets, not bounding boxes: the HUD may still be sliding in. Both are fixed to the viewport.
    free = [hudActions.offsetTop + hudActions.offsetHeight + 12, Math.min(H, meter.offsetTop) - 12];
    plates.forEach(place);
    if (keepStage && !calm) lenis.scrollTo(before * unit, { immediate: true, force: true });
  }

  let resizeTimer = 0;
  let lastW = W;
  const onResize = () => {
    clearTimeout(resizeTimer);
    // Phones resize as the URL bar slides; only a real change re-lays the world.
    if (viewW() === lastW && Math.abs(window.innerHeight - H) < 120) {
      scene?.resize(viewW(), window.innerHeight);
      return;
    }
    resizeTimer = window.setTimeout(() => {
      lastW = viewW();
      layout(true);
    }, 120);
  };
  window.addEventListener("resize", onResize);
  // Older engines without overflow: clip still let focus scroll the world; pin it back.
  const onWorldScroll = () => {
    if (!calm && (world.scrollTop || world.scrollLeft)) world.scrollTo(0, 0);
  };
  world.addEventListener("scroll", onWorldScroll);

  // Pointer parallax
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mouse.x = (e.clientX / W) * 2 - 1;
    mouse.y = (e.clientY / H) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointer);

  // Calm mode follows the plate in view.
  const ratios = new Map<Element, number>();
  let calmTarget = 0;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) ratios.set(e.target, e.intersectionRatio);
      let best = 0;
      for (const p of plates) {
        const r = ratios.get(p.el) ?? 0;
        if (r > best && p.kind !== "giga") {
          best = r;
          calmTarget = p.stage;
        }
      }
    },
    { threshold: [0, 0.25, 0.5, 0.75, 1] },
  );
  plates.forEach((p) => io.observe(p.el));

  const state = { intro: 0, flash: 0, burst: 0 };
  let stage = 0;
  let speed = 0;
  let lastYear = -1;
  let lastFovPx = 0;
  let first = true;
  const pose = newPose();
  const prev = new THREE.Vector3();
  const vel = new THREE.Vector3();

  function setCalm(on: boolean) {
    const from = stage;
    calm = on || !scene;
    html.classList.toggle("calm", calm);
    lenis.options.smoothWheel = !calm;
    lenis.options.syncTouch = !calm;
    reach = null;
    try {
      localStorage.setItem("musee-calm", calm ? "1" : "0");
    } catch {}
    for (const p of plates) p.last = -1;
    layout(false);
    lenis.resize(); // the page just changed height; Lenis must know before it jumps
    if (calm) {
      const target = plates.find((p) => p.kind !== "giga" && p.stage >= Math.round(from) - 0.01) ?? plates[0];
      lenis.scrollTo(target.el.getBoundingClientRect().top + window.scrollY - 80, { immediate: true, force: true });
      calmTarget = target.stage;
    } else {
      lenis.scrollTo(path.scrollOf(Math.round(calmTarget)) * unit, { immediate: true, force: true });
    }
  }

  function updatePlates(s: number) {
    for (const p of plates) {
      if (calm) {
        if (p.last !== 1) {
          p.tl?.progress(1);
          p.el.style.setProperty("--p", "1");
          p.el.style.opacity = "";
          p.focusables.forEach((f) => (f.tabIndex = 0));
          p.scramble.forEach((x) => (x.el.textContent = x.text));
          p.last = 1;
        }
        continue;
      }
      if (p.kind === "giga") {
        const o = smooth(p.win[0], p.win[0] + 0.18, s) * (1 - smooth(p.win[1] - 0.08, p.win[1], s));
        if (Math.abs(o - p.last) > 0.002) {
          p.el.style.opacity = o.toFixed(3);
          p.el.style.visibility = o > 0 ? "visible" : "hidden";
          p.last = o;
        }
        continue;
      }
      // Letters assemble on the way in and scatter on the way out, whichever way you scroll.
      const rise = p.stage - (p.stage - p.win[0]) * 0.12;
      const fall = p.stage + (p.win[1] - p.stage) * 0.3;
      let a = smooth(p.win[0], rise, s) * (1 - smooth(fall, p.win[1], s));
      if (p.stage === 0) a *= state.intro;
      if (Math.abs(a - p.last) < 0.0015) continue;
      p.tl?.progress(a);
      p.el.style.setProperty("--p", a.toFixed(3));
      const live = a > 0.35;
      if (live !== p.live) {
        p.live = live;
        p.el.classList.toggle("is-live", live);
        p.focusables.forEach((f) => (f.tabIndex = live ? 0 : -1));
      }
      if (a > 0.6 && !p.scrambled && p.scramble.length) {
        p.scrambled = true;
        p.scramble.forEach((x, i) =>
          gsap.to(x.el, { duration: 1.6, delay: i * 0.12, scrambleText: { text: x.text, chars: "░▒▓<>/\\_", revealDelay: 0.3, speed: 0.45 } }),
        );
      }
      if (a < 0.05) p.scrambled = false;
      p.last = a;
    }
  }

  // The text in view: the readable plate nearest the camera, kept until it has faded well away.
  let inView: Plate | null = null;
  function updateSection(s: number) {
    let next: Plate | null = null;
    if (calm) next = plates.find((p) => p.kind !== "giga" && p.stage === calmTarget) ?? null;
    else {
      for (const p of plates) if (p.kind !== "giga" && p.last > 0.7 && (!next || Math.abs(p.stage - s) < Math.abs(next.stage - s))) next = p;
      if (!next && inView && inView.last > 0.35) next = inView;
    }
    if (next === inView) return;
    inView = next;
    onSection(next?.el ?? null);
  }

  function updateHud(s: number, t: number) {
    let year = pose.year;
    if (s > 7 && s < 8 && cards.length) {
      year = cards.reduce((b, c) => (Math.abs(c.stage - s) < Math.abs(b.stage - s) ? c : b)).year;
    }
    if (year !== lastYear) {
      hudYear.textContent = String(year);
      lastYear = year;
    }
    cue.style.opacity = calm ? "0" : String(Math.max(0, 1 - t * 3));
  }

  let calmStage = 0;
  let glide: { from: number; to: number; y0: number; y1: number } | null = null;
  const tick = (time: number, deltaMs: number) => {
    // Held before the frame is drawn, so a swipe lands on its stop without overshooting and bouncing back.
    hold();
    lenis.raf(time * 1000);
    const t = lenis.scroll / unit;
    if (calm) {
      calmStage += (calmTarget - calmStage) * Math.min(1, deltaMs * 0.0022);
      stage = calmStage;
    } else {
      // A jump maps scroll straight to stage, so the flight never pauses on the stops it passes.
      stage = glide ? glide.from + (glide.to - glide.from) * Math.min(1, Math.max(0, (lenis.scroll - glide.y0) / (glide.y1 - glide.y0 || 1))) : path.stageAt(t);
      calmStage = stage;
    }

    path.pose(stage, pose, !!glide);
    mouse.sx += (mouse.x - mouse.sx) * 0.05;
    mouse.sy += (mouse.y - mouse.sy) * 0.05;
    camera.position.copy(pose.pos);
    camera.up.set(0, 1, 0);
    camera.lookAt(pose.target);
    if (!calm) camera.rotateZ(pose.roll);
    camera.translateX(mouse.sx * 1.8);
    camera.translateY(-mouse.sy * 1.1);
    if (camera.fov !== pose.fov) {
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();

    if (first) {
      prev.copy(camera.position);
      first = false;
    }
    vel.subVectors(camera.position, prev).multiplyScalar(16.667 / Math.max(deltaMs, 1));
    prev.copy(camera.position);
    speed += (vel.length() - speed) * 0.2;

    const tunnel = smooth(8.15, 8.75, stage) * (1 - smooth(9.55, 9.95, stage));
    const k = Math.floor(stage);
    const f = stage - k;
    const broken = brokenOf(k) * (1 - smooth(0.3, 1, f)) + brokenOf(k + 1) * smooth(0, 0.7, f) + state.burst;
    scene?.frame({ pose, time, vel, speed, tunnel, calm, flash: state.flash, broken }, deltaMs);

    // Move the DOM world with the WebGL camera
    if (!calm) {
      const fovPx = camera.projectionMatrix.elements[5] * (H / 2);
      if (fovPx !== lastFovPx) {
        world.style.perspective = `${fovPx}px`;
        lastFovPx = fovPx;
      }
      camEl.style.transform = `translateZ(${fovPx}px) ${cameraCSS(camera.matrixWorldInverse)} translate(${W / 2}px,${H / 2}px)`;
    }
    updatePlates(stage);
    updateSection(stage);
    updateHud(stage, t);
  };

  html.classList.toggle("calm", calm);
  layout(false);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  // One orchestrated entrance: the boot veil lifts, then the title assembles.
  requestAnimationFrame(() => {
    html.classList.remove("booting");
    gsap.to(state, { intro: 1, duration: 2.2, delay: 0.35, ease: "power2.out" });
  });

  let liftoff: gsap.core.Tween | null = null;
  let wrote = false; // a visitor's star title holds the closing words, whatever the language
  const goTo = (stop: number, duration?: number) => {
    liftoff?.kill(); // a newer jump cancels a launch still waiting on its flash
    glide = null;
    reach = null; // a jump crosses as many stops as it needs
    if (calm) {
      const target = plates.find((p) => Math.abs(p.stage - stop) < 1e-3 && p.kind !== "giga"); // a room, or a timeline card (its stage is rounded)
      if (target) lenis.scrollTo(target.el, { offset: -80, duration: 1.2 });
      return;
    }
    const y = path.scrollOf(stop) * unit;
    const screens = Math.abs(y - lenis.scroll) / unit;
    if (duration) {
      // The launch: a long cruise that starts at once and settles softly.
      lenis.scrollTo(y, { duration, easing: (x) => 1 - Math.pow(1 - x, 3), lock: true });
      return;
    }
    // Jumps: full speed from the first frame, straight through every stop, soft landing.
    glide = { from: stage, to: stop, y0: lenis.scroll, y1: y };
    lenis.scrollTo(y, {
      duration: Math.min(8, 2 + screens * 0.24),
      easing: (x) => 1 - Math.pow(1 - x, 3),
      lock: true,
      onComplete: () => (glide = null),
    });
  };

  return {
    goTo,
    launch() {
      const flash = gsap.timeline().to(state, { flash: 1, duration: 0.12, ease: "power2.in" }).to(state, { flash: 0, duration: 1.1, ease: "power2.out" });
      liftoff?.kill();
      liftoff = gsap.delayedCall(flash.duration(), () => goTo(2, calm ? undefined : 7.5));
    },
    setCalm,
    mend(at, progress) {
      const m = mends.get(at);
      if (!m) return;
      const whole = progress >= 1;
      // Slow and even, so the eye follows the grains flowing back into shape (the shader staggers them).
      gsap.to(m, { v: progress, duration: whole ? 3.2 : 0.8, ease: whole ? "power2.inOut" : "power2.out", overwrite: true });
      if (!whole) return;
      gsap.timeline().to(state, { flash: 0.3, duration: 0.1, ease: "power2.in" }).to(state, { flash: 0, duration: 0.9, ease: "power2.out" });
    },
    write(text) {
      wrote = true;
      scene?.write(text);
      gsap.fromTo(state, { burst: 1.2 }, { burst: 0, duration: 2.4, ease: "power3.out" });
    },
    retext() {
      // React has replaced the old plates (their split letters with them): nothing to revert, only to forget.
      for (const p of plates) {
        p.tl?.kill();
        io.unobserve(p.el);
      }
      plates = collect();
      cards = plates.filter((p) => p.kind === "card");
      resized.disconnect();
      watchFragile();
      plates.forEach((p) => io.observe(p.el));
      layout(true);
      updatePlates(calm ? calmTarget : stage);
      if (!wrote) scene?.write(html.lang === "en" ? "Your turn" : "À vous");
    },
    stage: () => (calm ? calmTarget : stage),
    destroy() {
      gsap.ticker.remove(tick);
      lenis.destroy();
      io.disconnect();
      resized.disconnect();
      window.removeEventListener("resize", onResize);
      world.removeEventListener("scroll", onWorldScroll);
      window.removeEventListener("pointermove", onPointer);
      plates.forEach((p) => {
        p.tl?.kill();
        p.split?.revert();
        p.lines?.revert();
      });
      gsap.killTweensOf(state);
      mends.forEach((m) => gsap.killTweensOf(m));
      liftoff?.kill();
      scene?.dispose();
    },
  };
}
