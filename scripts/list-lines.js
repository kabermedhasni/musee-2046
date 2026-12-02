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
      .replace(/\b[ACGTU]{6}\b/g, (dna) => dna.split("").join(" "))
      .replace(/ᵉ/g, "e")
      .trim();
  const script = (blocks) =>
    blocks
      .map(spoken)
      .filter(Boolean)
      .map((b) => (/[.!?…:]$/.test(b) ? b : `${b}.`))
      .join("\n")
      .replace(/ :\n/g, " : ");
  // The feedback lines of the repair games (src/components/Repair.tsx), in the order each game can say them.
  const say = {
    fr: {
      slip: (n) => `${n} lettre${n > 1 ? "s" : ""} sur 6 s'apparie${n > 1 ? "nt" : ""} : l'ARN guide glisse.`,
      copy: "Les mêmes lettres ne s'apparient pas : chacune veut sa partenaire, A avec U, C avec G.",
      noPam: "Parfaitement apparié, mais pas de GG juste après : Cas9 n'a pas de prise ici.",
      full: "Déjà quatre : éteignez-en un pour en essayer un autre.",
      pole: "Depuis le pôle Sud, M87 ne se lève jamais au-dessus de l'horizon : SPT ne peut pas la voir.",
      twin: (a, b) => `${a} et ${b} partagent la même montagne : ensemble, ils n'ajoutent presque rien.`,
      blurry: "Encore flou : écartez davantage les quatre télescopes sur la Terre.",
      tear: "Trop tendu : la couche se déchire. Doucement, recommencez.",
      slack: "Trop lâche : le câble glisse.",
      taut: (n) => `Couche ${n} tendue.`,
      done: [
        "Coupé net. L'ADN se recolle, et le souvenir avec lui.",
        "Là ! Un éclair de quelques millisecondes, venu d'une autre galaxie.",
        "Répartis sur la planète, ils forment une antenne grande comme la Terre : l'anneau du trou noir revient.",
        "Les cinq couches sont tendues ! À l'ombre, le miroir d'or se déploie sur les premières galaxies.",
      ],
    },
    en: {
      slip: (n) => `${n} of 6 letters pair: the guide RNA slips off.`,
      copy: "Same letters don't pair: each one needs its partner, A with U, C with G.",
      noPam: "A perfect fit, but no GG right after: Cas9 can't take hold here.",
      full: "Four already: switch one off to try another.",
      pole: "From the South Pole, M87 never rises above the horizon: SPT can't see it.",
      twin: (a, b) => `${a} and ${b} share the same mountain: together they add almost nothing.`,
      blurry: "Still blurry: spread the four telescopes farther apart across the Earth.",
      tear: "Too tight: the layer tears. Gently, try again.",
      slack: "Too loose: the cable slips back.",
      taut: (n) => `Layer ${n} taut.`,
      done: [
        "A clean cut. The DNA mends, and the memory with it.",
        "There! A flash a few milliseconds long, from another galaxy.",
        "Spread across the planet, they act as one Earth-sized dish: the black hole's ring comes back.",
        "All five layers taut! In the shade, the golden mirror unfolds onto the first galaxies.",
      ],
    },
  }[lang];
  const extra = {
    3: [...[0, 1, 2, 3, 4, 5].map(say.slip), say.copy, say.noPam, say.done[0]],
    4: [say.done[1]],
    5: [say.full, say.pole, say.twin("ALMA", "APEX"), say.twin("JCMT", "SMA"), say.blurry, say.done[2]],
    6: [say.tear, say.slack, ...[1, 2, 3, 4].map(say.taut), say.done[3]],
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
