// Self-check for the scroll choreography: run with `npm run check`.
import assert from "node:assert/strict";
import { KEYS, Path, newPose } from "../src/engine/path.ts";

const path = new Path();

// Every stop is reachable: landing on a stop's scroll position gives exactly that stop.
KEYS.forEach((_, i) => assert.equal(path.stageAt(path.scrollOf(i)), i, `stop ${i}`));

// Scrolling forward never moves the visit backward, and the camera never produces NaN.
const pose = newPose();
const last = newPose();
let prev = -1;
for (let t = 0; t <= path.total; t += 0.01) {
  const s = path.stageAt(t);
  assert.ok(s >= prev - 1e-9, `stage went back at t=${t}`);
  // No dead scroll: every step of the wheel moves the camera.
  if (t > 0 && t < path.total - 0.01) assert.ok(s > prev && path.pose(s, pose).pos.distanceTo(path.pose(prev, last).pos) > 1e-4, `camera stalled at t=${t}`);
  prev = s;
  path.pose(s, pose);
  assert.ok(Number.isFinite(pose.pos.x + pose.pos.y + pose.pos.z + pose.fov + pose.roll), `bad pose at t=${t}`);
}
assert.equal(path.stageAt(path.total + 5), KEYS.length - 1);

console.log(`path ok: ${KEYS.length} stops over ${path.total.toFixed(1)} screens`);
