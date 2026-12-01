// Records each line of src/audio/lines.fr.json that has no recording yet: `npm run voice` (ElevenLabs).
// `npm run voice -- --lang=en` does the same for the English visit (src/audio/lines.en.json, public/voice/en).
// `npm run voice -- --all` records everything again, after a change of voice.
// Clips are gathered in .voice-new and only moved into public/voice/<lang> once all are done, so a refusal part-way
// (quota) never leaves two voices mixed, and a rerun resumes where it stopped.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { clipName } from "../src/audio/script.ts";

// Daniel, a steady broadcaster among the voices a free plan may use. ELEVENLABS_VOICE_ID in .env picks another.
const VOICE = process.env.ELEVENLABS_VOICE_ID || "onwK4e9ZLuTAKqWW03F9";
const SETTINGS = { stability: 0.7, similarity_boost: 0.8, style: 0, speed: 0.85 }; // steady and unhurried
const key = process.env.ELEVENLABS_API_KEY;
if (!key) throw new Error("ELEVENLABS_API_KEY manque dans .env");

const lang = process.argv.find((a) => a.startsWith("--lang="))?.slice(7) ?? "fr";
if (!/^[a-z]{2}$/.test(lang)) throw new Error(`--lang=${lang} : deux lettres attendues, comme fr ou en`);
const lines: string[] = JSON.parse(readFileSync(new URL(`../src/audio/lines.${lang}.json`, import.meta.url), "utf8"));
const staging = new URL(lang === "fr" ? "../.voice-new/" : `../.voice-new-${lang}/`, import.meta.url);
const folder = new URL(`../public/voice/${lang}/`, import.meta.url);
mkdirSync(staging, { recursive: true });
mkdirSync(folder, { recursive: true });

const file = (dir: URL, line: string) => new URL(`${clipName(line)}.mp3`, dir);
const wanted = process.argv.includes("--all") ? lines : lines.filter((line) => !existsSync(file(folder, line)));
const missing = wanted.filter((line) => !existsSync(file(staging, line)));
console.log(`${missing.length} lines to record, ${missing.join("").length} characters`);

const elevenLabs = (line: string) =>
  fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_64`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ text: line, model_id: "eleven_multilingual_v2", voice_settings: SETTINGS }),
  });

for (const [i, line] of missing.entries()) {
  const res = await elevenLabs(line);
  if (!res.ok) {
    // Filling silent lines replaces no older voice: what is done goes live now. With --all it waits, so voices never mix.
    const done = process.argv.includes("--all") ? [] : wanted.filter((l) => existsSync(file(staging, l)));
    for (const l of done) copyFileSync(file(staging, l), file(folder, l));
    if (done.length) console.log(`${done.length} recordings already in public/voice/${lang}`);
  }
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}\n${wanted.length - missing.length + i} lines kept in ${staging.pathname.split("/").at(-2)}: rerun the same command to finish.`);
  writeFileSync(file(staging, line), Buffer.from(await res.arrayBuffer()));
  console.log(`${i + 1}/${missing.length} ${line.split("\n")[0]}`);
}

for (const line of wanted) copyFileSync(file(staging, line), file(folder, line));
rmSync(staging, { recursive: true });
console.log(`${wanted.length} recordings in public/voice/${lang}`);
