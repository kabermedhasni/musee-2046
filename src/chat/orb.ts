// Lune, the museum guide: one fragment shader draws the glass moon, its nebula, its eyes, ring and satellite.
// Everything is a signed distance, so blinking, squinting and looking around all blend continuously.

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uT;      // seconds
uniform float uS;      // swirl phase, integrated in JS so speed changes never jump
uniform vec2 uLook;    // where the eyes look, -1..1, y up
uniform float uOpen;   // 0 closed .. 1 open (blink), >1 wide
uniform float uHappy;  // 0..1, eyes become ^ ^
uniform float uE;      // energy 0..1
uniform float uThink;  // 0..1

float hash(vec2 p){ vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float seg(vec2 p, vec2 a, vec2 b){
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
float eye(vec2 p){
  float h = 0.07 * uOpen;
  float cap = seg(p, vec2(0.0, -h), vec2(0.0, h)) - 0.048 * min(1.0, 0.55 + uOpen);
  vec2 q = p - vec2(0.0, -0.035);
  float rr = 0.068, th = 0.021;
  float arc = q.y > 0.0 ? abs(length(q) - rr) - th : min(length(q - vec2(rr, 0.0)), length(q + vec2(rr, 0.0))) - th;
  return mix(cap, arc, uHappy);
}

void main(){
  float px = 2.0 / min(uRes.x, uRes.y);
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
  float R = 0.6;
  float d = length(uv);
  float z = sqrt(max(1.0 - d * d / (R * R), 0.0));
  vec3 N = vec3(uv / R, z);

  vec3 deep = vec3(0.02, 0.035, 0.14);
  vec3 cob  = vec3(0.24, 0.42, 1.0);
  vec3 vio  = vec3(0.56, 0.32, 1.0);
  vec3 moon = vec3(0.95, 0.83, 0.42);

  // Nebula inside the glass: lens-warped, with parallax toward the gaze.
  vec2 p = uv / R * (1.1 - z * 0.3) + uLook * 0.2 * z;
  p = rot(uS * 0.4) * p;
  vec2 w = vec2(fbm(p * 1.1 + uS), fbm(p * 1.1 - uS + 4.3));
  float f = fbm(p * 1.4 + w * 1.8 + vec2(uS * 0.6, -uS * 0.4));
  vec3 base = mix(vio, cob, smoothstep(-0.9, 0.9, (uv.y + uv.x * 0.3) / R));
  vec3 col = mix(deep, base, smoothstep(0.2, 0.7, f));
  col += moon * pow(smoothstep(0.42, 0.8, f) * smoothstep(0.3, 0.75, w.x), 1.5) * (0.75 + uE * 0.4);
  col += vec3(0.5, 0.7, 1.0) * pow(smoothstep(0.5, 0.9, w.y), 2.0) * 0.35;
  col = mix(col, col * vec3(0.7, 0.95, 1.5), uThink * 0.6);

  // The cursor is the light source.
  vec3 L = normalize(vec3(uLook * 0.8 + vec2(-0.3, 0.45), 1.0));
  float diff = max(dot(N, L), 0.0);
  float spec = pow(max(dot(reflect(-L, N), vec3(0.0, 0.0, 1.0)), 0.0), 48.0);
  float fres = pow(1.0 - z, 2.2);
  col *= 0.5 + 0.7 * diff;
  col += 0.12 * pow(diff, 6.0);
  col += fres * mix(vec3(0.42, 0.58, 1.0), vec3(0.75, 0.5, 1.0), smoothstep(0.3, -0.6, uv.y)) * (1.0 + uE * 0.7);
  col += spec * 0.9;
  col += moon * 0.16 * exp(-d * d * 9.0) * (0.7 + 0.3 * sin(uT * 2.2)) * (0.5 + uE * 0.6);
  col = min(col, vec3(1.0));

  // Eyes, glowing, sliding across the face toward the gaze.
  vec2 ep = uv - uLook * vec2(0.15, 0.11) - vec2(0.0, 0.03);
  float de = min(eye(ep - vec2(0.165, 0.0)), eye(ep + vec2(0.165, 0.0)));
  vec3 ec = vec3(1.0, 0.97, 0.9);
  col *= 1.0 - 0.5 * smoothstep(0.09, 0.0, de); // a soft shadow so the eyes always read
  col = mix(col, ec, smoothstep(px, -px, de));
  col += ec * 0.45 * exp(-max(de, 0.0) * 28.0);

  float a = smoothstep(R + px, R - px, d);
  vec3 rgb = col * a;
  float alpha = a;

  // Halo
  // fades to nothing before the canvas edge, or the square canvas would show
  float g = exp(-max(d - R, 0.0) * 6.0) * (0.35 + uE * 0.5) * (1.0 - a) * smoothstep(0.98, 0.7, d);
  rgb += mix(cob, moon, 0.25 + 0.25 * sin(uT * 0.7)) * g;
  alpha += g;

  // Tilted ring; its back half hides behind the moon.
  vec2 q = rot(-0.32) * uv;
  vec2 ab = vec2(0.9, 0.2);
  float k = length(q / ab);
  float rd = abs(k - 1.0) / max(length(q / (ab * ab)) / k, 1e-3);
  float vis = max(1.0 - a, step(q.y, 0.0));
  float rl = smoothstep(px * 1.4, 0.0, rd) * 0.5 * vis;
  rgb += vec3(0.75, 0.82, 1.0) * rl;
  alpha += rl;

  // A small satellite moon riding the ring, faster when Lune thinks.
  float ang = uS * 2.5;
  float sd = length(q - vec2(cos(ang), sin(ang)) * ab) - 0.034;
  float sv = max(1.0 - a, step(sin(ang), 0.0));
  float sat = smoothstep(px, -px, sd) * sv;
  rgb = mix(rgb, moon, sat);
  alpha = max(alpha, sat);
  float sg = exp(-max(sd, 0.0) * 22.0) * sv * 0.55;
  rgb += moon * sg;
  alpha += sg * 0.5;

  float edge = smoothstep(1.0, 0.92, max(abs(uv.x), abs(uv.y))); // nothing may touch the square canvas edge
  gl_FragColor = vec4(rgb, min(alpha, 1.0)) * edge;
}`;

export type OrbFrame = { t: number; s: number; look: [number, number]; open: number; happy: number; e: number; think: number };

export function createOrb(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const prog = gl.createProgram()!;
  try {
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  } catch (err) {
    console.warn("Lune: shader failed", err);
    return null;
  }
  gl.bindAttribLocation(prog, 0, "p");
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const U = { res: u("uRes"), t: u("uT"), s: u("uS"), look: u("uLook"), open: u("uOpen"), happy: u("uHappy"), e: u("uE"), think: u("uThink") };

  return {
    draw(f: OrbFrame) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(U.res, w, h);
      gl.uniform1f(U.t, f.t);
      gl.uniform1f(U.s, f.s);
      gl.uniform2f(U.look, f.look[0], f.look[1]);
      gl.uniform1f(U.open, f.open);
      gl.uniform1f(U.happy, f.happy);
      gl.uniform1f(U.e, f.e);
      gl.uniform1f(U.think, f.think);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
  // No loseContext() on unmount: a remount (StrictMode, fast refresh) gets this same canvas back and needs it alive.
}
