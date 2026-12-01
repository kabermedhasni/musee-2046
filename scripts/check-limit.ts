// Self-check for the request limit: run with `npm run check`.
import assert from "node:assert/strict";
import { limiter } from "../src/chat/limit.ts";

const check = limiter(2, 3);
const start = Date.now();
const from = (ip: string, seconds: number) =>
  check(new Request("http://x", { headers: { "x-forwarded-for": `${ip}, 10.0.0.1` } }), start + seconds * 1000);

assert.equal(from("a", 0), null);
assert.equal(from("a", 0), null);
assert.equal(from("a", 30)?.status, 429, "visitor cap");
assert.equal(from("a", 30)?.headers.get("Retry-After"), "30");
assert.equal(from("b", 30), null, "refused requests do not use up the shared cap");
assert.equal(from("c", 30)?.status, 429, "shared cap");
assert.equal(from("a", 60), null, "a new minute starts over");
console.log("limit: ok");
