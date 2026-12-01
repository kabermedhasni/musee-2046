import { limiter } from "../../../chat/limit.ts"; // relative, so the self-check can load this file with plain Node

// Runs on the server only: the Groq key never reaches the browser.
const limit = limiter(10, 60); // requests per minute: one visitor, everyone
const MODEL = "whisper-large-v3-turbo";
const MAX_BYTES = 4 * 1024 * 1024; // far above a one-minute question
const EXTENSIONS: Record<string, string> = { "audio/webm": "webm", "audio/mp4": "mp4", "audio/ogg": "ogg" };

export async function POST(req: Request) {
  const refused = limit(req);
  if (refused) return refused;
  const key = process.env.GROQ_API_KEY;
  if (!key) return new Response("GROQ_API_KEY manquante côté serveur.", { status: 500 });

  // Refuse an oversized upload before reading it (the margin covers the multipart wrapping).
  if (Number(req.headers.get("content-length")) > MAX_BYTES + 10_000) return new Response("Enregistrement trop long.", { status: 413 });

  const audio = (await req.formData().catch(() => null))?.get("audio");
  if (!(audio instanceof Blob) || !audio.size) return new Response("Requête invalide.", { status: 400 });
  if (audio.size > MAX_BYTES) return new Response("Enregistrement trop long.", { status: 413 });
  const extension = EXTENSIONS[audio.type.split(";")[0]];
  if (!extension) return new Response("Format audio non pris en charge.", { status: 415 });

  const body = new FormData();
  body.set("file", audio, `question.${extension}`); // Groq reads the format from the file name
  body.set("model", MODEL); // no language set: Whisper detects the visitor's
  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body,
    signal: req.signal,
  }).catch(() => null);
  const data = res?.ok ? await res.json().catch(() => null) : null;
  if (typeof data?.text !== "string") {
    console.error("Groq transcription:", res?.status);
    return new Response("La transcription a échoué.", { status: 502 });
  }
  return new Response(data.text.trim(), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
