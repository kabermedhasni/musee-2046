import { visit, type Lang } from "@/content/visit";

// Lune without a network: she answers from the museum's own texts (rooms, timeline, inventions),
// which are already on the device. Years, the room in view, then the words of the question.

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const TEXT = {
  fr: {
    tag: "Hors ligne · réponse tirée des archives du musée.",
    none: "Je suis hors ligne : je ne peux répondre qu'avec les archives du musée. Demandez-moi une année (de 2008 à 2046), une salle ou une découverte de la visite.",
  },
  en: {
    tag: "Offline · answer taken from the museum's archives.",
    none: "I'm offline, so I can only answer from the museum's archives. Ask me about a year (2008 to 2046), a room or a discovery from the visit.",
  },
};

export function offlineAnswer(question: string, lang: Lang, room: number | null): string {
  const { ROOMS, CARDS, INVENTIONS } = visit(lang);
  const t = TEXT[lang];
  const entries = [
    ...ROOMS.map((r) => ({ year: r.facts.map(([, v]) => v).join(" "), stage: r.stage, line: `${r.room}, ${r.title}. ${r.text}` })),
    ...CARDS.map((c) => ({ year: String(c.year), stage: -1, line: `${c.year} : ${c.title}. ${c.text}` })),
    ...INVENTIONS.map((x) => ({ year: String(x.year), stage: -1, line: `${x.year} : ${x.title}. ${x.text}` })),
  ];
  const reply = (lines: string[]) => `${lines.slice(0, 3).join("\n\n")}\n\n(${t.tag})`;

  const asked = fold(question).match(/\b(?:salle|room) ?(\d+)/);
  const named = asked && ROOMS.find((r) => fold(r.room).endsWith(` ${asked[1]}`));
  if (named) return reply([`${named.room}, ${named.title}. ${named.text}`]);

  const years = question.match(/\b20[0-4]\d\b/g) ?? [];
  const byYear = entries.filter((e) => years.some((y) => e.year.includes(y)));
  if (byYear.length) return reply(byYear.map((e) => e.line));

  // Score each text by the question's longer words it contains; words found almost everywhere ("salle") don't count.
  const words = fold(question)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3 && entries.filter((e) => fold(e.line).includes(w)).length < entries.length / 3);
  const scored = entries
    .map((e) => ({ e, score: words.filter((w) => fold(e.line).includes(w)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  if (scored.length) return reply(scored.map((x) => x.e.line));

  const here = room === null ? undefined : entries.find((e) => e.stage === Math.floor(room));
  if (here) return reply([here.line]);
  return t.none;
}
