// What the narrator says, worked out from what a plate shows. Pure, so the self-check can run it in Node.

/** Ranks the installed voices for a language: natural online voices sound far better than the old system ones. */
export function bestVoice<V extends { name: string; lang: string }>(voices: V[], lang: string): V | undefined {
  const base = lang.slice(0, 2).toLowerCase();
  const home: Record<string, string> = { fr: "fr-fr", en: "en-gb" };
  const score = (v: V) =>
    (/natural|neural/i.test(v.name) ? 8 : /google|premium|enhanced|siri/i.test(v.name) ? 4 : 0) + (v.lang.replace("_", "-").toLowerCase() === home[base] ? 2 : 0);
  return voices.filter((v) => v.lang.toLowerCase().startsWith(base)).sort((a, b) => score(b) - score(a))[0];
}

/** Turns on-screen typography into something a voice reads properly. */
export const spoken = (text: string, lang = "fr") =>
  text
    .replace(/\s+/g, " ")
    .replace(/(\d) ?– ?(\d)/g, lang === "en" ? "$1 to $2" : "$1 à $2")
    .replace(/\b[ACGTU]{6}\b/g, (dna) => dna.split("").join(" "))
    .replace(/ᵉ/g, "e")
    .trim();

/** A line's recording goes by a fingerprint of its text (FNV-1a): edit the text and it needs a new one. */
export const clipName = (line: string) => {
  let h = 2166136261;
  for (const c of line) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return (h >>> 0).toString(16).padStart(8, "0");
};

/** One line per block, each ending in punctuation so the voice pauses between them. */
export const script = (blocks: string[], lang = "fr") =>
  blocks
    .map((b) => spoken(b, lang))
    .filter(Boolean)
    .map((b) => (/[.!?…:]$/.test(b) ? b : `${b}.`))
    .join("\n")
    .replace(/ :\n/g, " : "); // a label and its value are one sentence
