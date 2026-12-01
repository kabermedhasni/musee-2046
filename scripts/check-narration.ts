// Self-check for what the narrator says and which voice says it: run with `npm run check`.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { bestVoice, clipName, script, spoken } from "../src/audio/script.ts";

assert.equal(spoken("2006 – 2046"), "2006 à 2046");
assert.equal(spoken("2006 – 2046", "en"), "2006 to 2046");
assert.equal(spoken("L'ARN guide cherche  GACCTA."), "L'ARN guide cherche G A C C T A.");
assert.equal(script(["Salle 1", "", "Année :", "2012", "Vraiment ?"]), "Salle 1.\nAnnée : 2012.\nVraiment ?");

const v = (name: string, lang: string) => ({ name, lang });
const voices = [v("Microsoft Zira", "en-US"), v("Microsoft Hortense", "fr-FR"), v("Google français", "fr-FR"), v("Microsoft Sylvie Online (Natural)", "fr-CA"), v("Microsoft Denise Online (Natural)", "fr-FR")];
assert.equal(bestVoice(voices, "fr")?.name, "Microsoft Denise Online (Natural)");
assert.equal(bestVoice(voices.slice(0, 3), "fr-FR")?.name, "Google français");
assert.equal(bestVoice(voices, "en")?.name, "Microsoft Zira");
assert.equal(bestVoice(voices.slice(0, 1), "fr"), undefined);

// A recording is found by its text: every listed line must be exactly what the narrator would build, once.
for (const lang of ["fr", "en"]) {
  const lines: string[] = JSON.parse(readFileSync(new URL(`../src/audio/lines.${lang}.json`, import.meta.url), "utf8"));
  for (const line of lines) assert.equal(script(line.split("\n"), lang), line);
  assert.equal(new Set(lines.map(clipName)).size, lines.length);
  const recorded = lines.filter((l) => existsSync(new URL(`../public/voice/${lang}/${clipName(l)}.mp3`, import.meta.url))).length;
  console.log(`narration ${lang} ok: ${recorded}/${lines.length} lines recorded`);
}
