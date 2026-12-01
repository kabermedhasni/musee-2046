// Paste into the browser console on a page of the museum (/ or /en) to list every line the narrator can say there,
// in the order of src/audio/lines.<lang>.json. Mirrors textOf (src/audio/narrator.ts) and script (src/audio/script.ts),
// with every piece shown: the broken and the mended state of each room. Then `npm run check` validates the file.
(() => {
  const lang = document.documentElement.lang;
  const BLOCKS = "h1, h2, h3, p:not(.room):not(.repair__say):not(.repair__read):not(.wish__say):not(.credits), .room > span, .inventions li > *, dt, dd, label";
  const spoken = (t) =>
    t
      .replace(/\s+/g, " ")
      .replace(/(\d) ?– ?(\d)/g, lang === "en" ? "$1 to $2" : "$1 à $2")
      .replace(/\b[ACGT]{6}\b/g, (dna) => dna.split("").join(" "))
      .replace(/ᵉ/g, "e")
      .trim();
  const script = (blocks) =>
    blocks
      .map(spoken)
      .filter(Boolean)
      .map((b) => (/[.!?…:]$/.test(b) ? b : `${b}.`))
      .join("\n")
      .replace(/ :\n/g, " : ");
  const say = {
    fr: {
      miss: (s) => `${s} : l'ARN guide ne s'y accroche pas.`,
      done: ["Coupé net. L'ADN se recolle, et le souvenir avec lui.", "Là ! Un éclair de quelques millisecondes, venu d'une autre galaxie.", "Huit télescopes, une seule Terre : l'image du trou noir revient.", "Déployé ! Le miroir d'or s'ouvre sur les premières galaxies."],
      count: (n) => `${n} télescope${n > 1 ? "s" : ""} sur 8.`,
      early: ["Trop tôt : sans pare-soleil, le Soleil chaufferait les miroirs.", "Trop tôt : le miroir secondaire se déploie d'abord."],
      did: ["Déplier le pare-soleil : fait.", "Déployer le miroir secondaire : fait."],
    },
    en: {
      miss: (s) => `${s}: the guide RNA doesn't latch on.`,
      done: ["A clean cut. The DNA mends, and the memory with it.", "There! A flash a few milliseconds long, from another galaxy.", "Eight telescopes, one Earth: the black hole's image comes back.", "Deployed! The golden mirror opens onto the first galaxies."],
      count: (n) => `${n} telescope${n === 1 ? "" : "s"} out of 8.`,
      early: ["Too early: without the sunshield, the Sun would heat the mirrors.", "Too early: the secondary mirror deploys first."],
      did: ["Unfold the sunshield: done.", "Deploy the secondary mirror: done."],
    },
  }[lang];
  const extra = {
    3: [...["TTAGCA", "CCGATG", "ATTGCC", "GGTACA", "CTAGGT"].map(say.miss), say.done[0]],
    4: [say.done[1]],
    5: [...Array.from({ length: 8 }, (_, n) => say.count(n)), say.done[2]],
    6: [...say.early, ...say.did, say.done[3]],
  };
  const lines = [];
  for (const plate of document.querySelectorAll(".plate")) {
    const pieces = new Map();
    for (const n of plate.querySelectorAll(BLOCKS)) {
      if (n.closest("button")) continue;
      const piece = n.closest(".repair, .cartel") ?? plate;
      const text = n.tagName === "DT" ? `${n.textContent} :` : (n.getAttribute("aria-label") ?? n.dataset.text ?? n.textContent ?? "");
      pieces.set(piece, [...(pieces.get(piece) ?? []), text]);
    }
    const [wall, repair, cartel] = [...pieces.values()].map(script);
    lines.push(wall);
    if (repair) lines.push(repair, ...(extra[plate.dataset.stage] ?? []).map((l) => script([l])));
    if (cartel) lines.push(cartel);
  }
  return JSON.stringify(lines.filter(Boolean), null, 2);
})();
