import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { buildShapes, writeShape } from "./shapes";
import type { Pose, ShapeName } from "./path";

const STAR_BOX = 900;

const cloudVert = /* glsl */ `
uniform float uMorph, uTime, uSize, uPR, uScatter, uBroken;
attribute vec3 aFrom, aTo;
attribute vec4 aRand;
varying float vMix, vAlpha;
void main() {
  vec3 p = mix(aFrom, aTo, uMorph);
  float burst = sin(3.14159 * uMorph);
  p += aRand.xyz * burst * uScatter * (0.35 + aRand.w);
  // A fading memory: the sculpture drifts apart and flickers until the visitor repairs it.
  // Each grain comes home at its own moment and spirals in, so a repair flows into shape instead of snapping.
  float lag = fract(aRand.w * 5.17) * 0.55;
  float b = smoothstep(lag, lag + 0.45, uBroken);
  vec3 off = aRand.xyz * 15.0 * (0.4 + aRand.w) * (1.0 + 0.08 * sin(uTime * 2.3 + aRand.w * 70.0));
  float twist = b * 2.6;
  off.xz = mat2(cos(twist), sin(twist), -sin(twist), cos(twist)) * off.xz;
  p += off * b;
  p += aRand.xyz * sin(uTime * 0.7 + aRand.w * 40.0) * 0.12;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = uSize * (0.35 + aRand.w * aRand.w * 1.7);
  gl_PointSize = clamp(size * uPR * (110.0 / -mv.z), 1.3 * uPR, 40.0 * uPR);
  vMix = fract(aRand.w * 7.31);
  float twinkle = 0.7 + 0.3 * sin(uTime * 1.6 + aRand.w * 60.0);
  // fade sprites that brush the lens so fly-throughs stay clean
  vAlpha = smoothstep(1.5, 9.0, -mv.z) * twinkle * (1.0 + burst * 0.6) * (1.0 - b * 0.45 * step(0.6, fract(aRand.w * 11.0 + uTime * 0.9)));
}`;

const cloudFrag = /* glsl */ `
uniform vec3 uColA, uColB, uColC;
uniform float uOpacity;
varying float vMix, vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a = a * a + smoothstep(0.12, 0.0, d);
  vec3 col = vMix < 0.6 ? mix(uColA, uColB, vMix / 0.6) : mix(uColB, uColC, (vMix - 0.6) / 0.4);
  gl_FragColor = vec4(col, a * vAlpha * uOpacity);
}`;

const starHead = /* glsl */ `
uniform vec3 uCam, uVel;
uniform float uBox, uPR, uTime, uStretch;
attribute vec4 aStar;
varying float vAlpha, vTint;
vec3 wrapStar(vec3 p) { return mod(p - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam; }
`;

const starVert = /* glsl */ `${starHead}
void main() {
  vec3 p = wrapStar(aStar.xyz);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float s = fract(aStar.w * 13.7);
  gl_PointSize = (0.6 + s * s * 2.6) * uPR * clamp(220.0 / -mv.z, 0.6, 3.0);
  float edge = 1.0 - smoothstep(uBox * 0.32, uBox * 0.5, length(p - uCam));
  vAlpha = edge * (0.45 + 0.55 * sin(uTime * (0.6 + s * 2.0) + aStar.w * 90.0) * 0.5 + 0.5);
  vTint = fract(aStar.w * 3.1);
}`;

const streakVert = /* glsl */ `${starHead}
attribute float aTail;
void main() {
  vec3 p = wrapStar(aStar.xyz) - uVel * aTail;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float edge = 1.0 - smoothstep(uBox * 0.25, uBox * 0.45, length(p - uCam));
  vAlpha = edge * uStretch * (1.0 - aTail * 0.85);
  vTint = fract(aStar.w * 3.1);
}`;

const starFrag = /* glsl */ `
uniform vec3 uColA, uColB;
varying float vAlpha, vTint;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d);
  vec3 col = vTint < 0.75 ? vec3(0.91, 0.93, 0.97) : (vTint < 0.9 ? uColA : uColB);
  gl_FragColor = vec4(col, a * vAlpha);
}`;

const streakFrag = /* glsl */ `
uniform vec3 uColA;
varying float vAlpha, vTint;
void main() {
  vec3 col = vTint < 0.8 ? vec3(0.85, 0.9, 1.0) : uColA;
  gl_FragColor = vec4(col, vAlpha);
}`;

// Deep night with slow cobalt haze, so the dark has depth instead of flat black.
const skyVert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const skyFrag = /* glsl */ `
varying vec3 vDir;
uniform vec3 uBase, uHaze;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.1; a *= 0.5; } return v; }
void main() {
  float n = fbm(vDir * 2.2 + vec3(0.0, 0.0, 3.0));
  float band = smoothstep(0.55, 0.0, abs(vDir.y + 0.15 * sin(vDir.x * 3.0)));
  vec3 col = uBase + uHaze * pow(n, 2.2) * (0.5 + band);
  gl_FragColor = vec4(col, 1.0);
}`;

const tunnelVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const tunnelFrag = /* glsl */ `
varying vec2 vUv;
uniform float uTime, uOpacity;
uniform vec3 uColA, uColB;
void main() {
  float rings = pow(0.5 + 0.5 * sin(vUv.y * 110.0 + uTime * 5.0), 16.0);
  float lanes = pow(0.5 + 0.5 * sin(vUv.x * 6.28318 * 18.0 + vUv.y * 30.0 - uTime * 0.8), 40.0);
  float ends = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
  // Moon rings over cobalt lanes, never blended: a blue-yellow mix blooms into lilac.
  vec3 col = uColB * rings * 0.9 + uColA * (lanes * 0.45 + 0.05);
  gl_FragColor = vec4(col, 1.0) * ends * uOpacity;
}`;

const finalShader = {
  uniforms: {
    tDiffuse: { value: null },
    uAberr: { value: 0 },
    uTime: { value: 0 },
    uFlash: { value: 0 },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uAberr, uTime, uFlash;
varying vec2 vUv;
void main() {
  vec2 c = vUv - 0.5;
  float r = length(c);
  vec2 off = c * uAberr * r * 2.0;
  vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
  col *= 1.0 - smoothstep(0.38, 0.95, r) * 0.55;
  col = mix(col, vec3(1.0, 0.96, 0.86), uFlash);
  gl_FragColor = vec4(col, 1.0);
}`,
};

export interface FrameInput {
  pose: Pose;
  time: number;
  vel: THREE.Vector3; // camera motion per 60fps frame, world units
  speed: number;
  tunnel: number; // 0..1 how much the wormhole shows
  calm: boolean;
  flash: number;
  broken: number; // 0..1 how far the current exhibit has come apart
}

export function createScene(canvas: HTMLCanvasElement, family: string) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setClearColor(0x050920, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 5000);

  const cobalt = new THREE.Color("#3d6bff");
  const moon = new THREE.Color("#f2d46b");

  // Sky
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(2000, 48, 24),
    new THREE.ShaderMaterial({
      vertexShader: skyVert,
      fragmentShader: skyFrag,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uBase: { value: new THREE.Color("#040719") },
        uHaze: { value: new THREE.Color("#173aa8").multiplyScalar(0.55) },
      },
    }),
  );
  sky.renderOrder = -1;
  scene.add(sky);

  // Stars: an endless box that wraps around the camera, plus streaks that stretch with speed.
  const STARS = small ? 3500 : 6000;
  const STREAKS = small ? 1200 : 2400;
  const starData = new Float32Array(STARS * 4);
  for (let i = 0; i < STARS; i++) {
    starData[i * 4] = (Math.random() - 0.5) * STAR_BOX;
    starData[i * 4 + 1] = (Math.random() - 0.5) * STAR_BOX;
    starData[i * 4 + 2] = (Math.random() - 0.5) * STAR_BOX;
    starData[i * 4 + 3] = Math.random();
  }
  const starUniforms = {
    uCam: { value: new THREE.Vector3() },
    uVel: { value: new THREE.Vector3() },
    uBox: { value: STAR_BOX },
    uPR: { value: 1 },
    uTime: { value: 0 },
    uStretch: { value: 0 },
    uColA: { value: cobalt.clone() },
    uColB: { value: moon.clone() },
  };
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("aStar", new THREE.BufferAttribute(starData, 4));
  starGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(STARS * 3), 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.ShaderMaterial({ vertexShader: starVert, fragmentShader: starFrag, uniforms: starUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  stars.frustumCulled = false;
  scene.add(stars);

  const streakStar = new Float32Array(STREAKS * 2 * 4);
  const tail = new Float32Array(STREAKS * 2);
  for (let i = 0; i < STREAKS; i++) {
    for (let k = 0; k < 4; k++) {
      streakStar[i * 8 + k] = starData[i * 4 + k];
      streakStar[i * 8 + 4 + k] = starData[i * 4 + k];
    }
    tail[i * 2 + 1] = 1;
  }
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute("aStar", new THREE.BufferAttribute(streakStar, 4));
  streakGeo.setAttribute("aTail", new THREE.BufferAttribute(tail, 1));
  streakGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(STREAKS * 6), 3));
  const streaks = new THREE.LineSegments(
    streakGeo,
    new THREE.ShaderMaterial({ vertexShader: streakVert, fragmentShader: streakFrag, uniforms: starUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  streaks.frustumCulled = false;
  scene.add(streaks);

  // The exhibit cloud
  const N = small ? 14000 : 26000;
  const shapes = buildShapes(N, family);
  const cloudGeo = new THREE.BufferGeometry();
  const from = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
  const to = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
  from.setUsage(THREE.DynamicDrawUsage);
  to.setUsage(THREE.DynamicDrawUsage);
  const rand = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(Math.random());
    rand.set([v.x, v.y, v.z, Math.random()], i * 4);
  }
  cloudGeo.setAttribute("aFrom", from);
  cloudGeo.setAttribute("aTo", to);
  cloudGeo.setAttribute("aRand", new THREE.BufferAttribute(rand, 4));
  cloudGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const cloudUniforms = {
    uMorph: { value: 0 },
    uTime: { value: 0 },
    uSize: { value: small ? 1.6 : 2.2 },
    uPR: { value: 1 },
    uScatter: { value: 16 },
    uBroken: { value: 0 },
    uColA: { value: new THREE.Color() },
    uColB: { value: new THREE.Color() },
    uColC: { value: new THREE.Color() },
    uOpacity: { value: 1 },
  };
  const cloud = new THREE.Points(
    cloudGeo,
    new THREE.ShaderMaterial({ vertexShader: cloudVert, fragmentShader: cloudFrag, uniforms: cloudUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  cloud.frustumCulled = false;
  scene.add(cloud);
  let pairA: ShapeName | "" = "";
  let pairB: ShapeName | "" = "";

  // Wormhole between 2026 and the remembered future
  const tunnelUniforms = { uTime: { value: 0 }, uOpacity: { value: 0 }, uColA: { value: cobalt.clone() }, uColB: { value: moon.clone() } };
  const tunnelGeo = new THREE.CylinderGeometry(18, 18, 420, 96, 1, true);
  tunnelGeo.rotateX(Math.PI / 2);
  const tunnel = new THREE.Mesh(
    tunnelGeo,
    new THREE.ShaderMaterial({ vertexShader: tunnelVert, fragmentShader: tunnelFrag, uniforms: tunnelUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
  tunnel.position.set(0, 0, -2700);
  scene.add(tunnel);

  // Post
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.95, 0.6, 0.02);
  composer.addPass(bloom);
  const final = new ShaderPass(finalShader);
  composer.addPass(final);
  composer.addPass(new OutputPass());

  let pr = 1;
  function resize(w: number, h: number, ratio = Math.min(window.devicePixelRatio, small ? 1.4 : 1.75)) {
    pr = ratio;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    cloudUniforms.uPR.value = pr;
    starUniforms.uPR.value = pr;
  }

  // Drop quality once if the machine can't hold the frame rate, instead of stuttering all night.
  let frames = 0;
  let slow = 0;
  let degraded = 0;
  function watch(dt: number) {
    frames++;
    if (frames < 90) return;
    slow += dt > 24 ? 1 : 0;
    if (frames % 120 !== 0) return;
    if (slow > 70 && degraded < 2) {
      degraded++;
      if (degraded === 1) resize(document.documentElement.clientWidth, window.innerHeight, 1);
      else bloom.enabled = false;
    }
    slow = 0;
  }

  function frame(f: FrameInput, dt: number) {
    const { pose, time } = f;
    if (camera.fov !== pose.fov) {
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
    }
    sky.position.copy(camera.position);

    if (pairA !== pose.shapeA || pairB !== pose.shapeB) {
      (from.array as Float32Array).set(shapes[pose.shapeA]);
      (to.array as Float32Array).set(shapes[pose.shapeB]);
      from.needsUpdate = true;
      to.needsUpdate = true;
      pairA = pose.shapeA;
      pairB = pose.shapeB;
    }
    cloud.position.copy(pose.anchor);
    cloud.rotation.set(pose.rot.x, pose.rot.y + Math.sin(time * 0.18) * pose.spin, pose.rot.z);
    cloudUniforms.uMorph.value = pose.morph;
    cloudUniforms.uBroken.value = f.broken;
    cloudUniforms.uTime.value = time;
    cloudUniforms.uColA.value.copy(pose.colors[0]);
    cloudUniforms.uColB.value.copy(pose.colors[1]);
    cloudUniforms.uColC.value.copy(pose.colors[2]);

    starUniforms.uCam.value.copy(camera.position);
    starUniforms.uTime.value = time;
    const stretch = f.calm ? 0 : THREE.MathUtils.smoothstep(f.speed, 0.6, 5);
    starUniforms.uStretch.value = stretch;
    starUniforms.uVel.value.copy(f.vel).multiplyScalar(2.4).clampLength(0, 70);

    tunnelUniforms.uTime.value = time;
    tunnelUniforms.uOpacity.value = f.tunnel;
    tunnel.visible = f.tunnel > 0.001;

    final.uniforms.uTime.value = time;
    final.uniforms.uAberr.value = f.calm ? 0 : Math.min(f.speed * 0.0045, 0.04) + f.flash * 0.06;
    final.uniforms.uFlash.value = f.flash * 0.85;
    bloom.strength = 0.95 + Math.min(f.speed * 0.05, 0.5) + f.flash;

    composer.render();
    watch(dt);
  }

  function dispose() {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      (m.material as THREE.Material | undefined)?.dispose();
    });
    composer.dispose();
    renderer.dispose();
  }

  function write(text: string) {
    shapes.words = writeShape(N, family, text);
    pairA = ""; // reload the buffers next frame
  }

  return { renderer, camera, resize, frame, write, dispose };
}
