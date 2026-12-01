// Self-check for the transcription route (Groq is faked): run with `npm run check`.
import assert from "node:assert/strict";
import { POST } from "../src/app/api/transcribe/route.ts";

process.env.GROQ_API_KEY = "test";
let sent: File | undefined;
globalThis.fetch = async (_url, init) => {
  sent = (init!.body as FormData).get("file") as File;
  return Response.json({ text: " Bonjour " });
};

const post = (audio?: Blob) => {
  const body = new FormData();
  if (audio) body.set("audio", audio);
  return POST(new Request("http://x/api/transcribe", { method: "POST", body }));
};
const clip = (type: string, size = 10) => new Blob([new Uint8Array(size)], { type });

assert.equal((await post()).status, 400, "no audio");
assert.equal((await post(clip("audio/webm", 0))).status, 400, "empty");
assert.equal((await post(clip("text/plain"))).status, 415, "not audio");
assert.equal((await post(clip("audio/webm", 4 * 1024 * 1024 + 1))).status, 413, "too big");
assert.equal(sent, undefined, "rejected uploads never reach Groq");

const ok = await post(clip("audio/webm;codecs=opus"));
assert.equal(await ok.text(), "Bonjour");
assert.equal(sent!.name, "question.webm");
console.log("transcribe: ok");
