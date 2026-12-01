import { limiter } from "@/chat/limit";
import { CARDS, INVENTIONS, ROOMS } from "@/content/visit";

// Runs on the server only: the Groq key never reaches the browser.
const limit = limiter(20, 120); // requests per minute: one visitor, everyone (a question costs two, with its follow-ups)
const MODEL = "openai/gpt-oss-20b";
const MAX_TURNS = 20;
const MAX_CHARS = 2000;

const SYSTEM = `Tu es Lune, la guide du Musée des réussites de l'Humanité (2006–2046), un site créé pour la Nuit de l'Info 2026.
Le visiteur vient de 2026 et voyage vers 2046 en faisant défiler la page. Tu es chaleureuse, curieuse et un peu poétique, mais précise.
Réponds dans la langue du visiteur (français par défaut), en 2 à 5 phrases sauf si on te demande plus. Texte simple : pas de titres, pas de tableaux ; **gras** et listes à tirets seulement si utile.
Tout ce qui est daté après 2026 est une fiction du musée : dis-le quand tu en parles. Ne fabrique jamais de faits réels ; si tu ne sais pas, dis-le.

Le musée :
${ROOMS.map((r) => `- ${r.room} « ${r.name} » : ${r.title}. ${r.text} (${r.facts.map(([k, v]) => `${k} : ${v}`).join(" ; ")})`).join("\n")}
- Frise « Vingt ans de réussites » : ${CARDS.map((c) => `${c.year} ${c.title} (${c.text})`).join(" ")}
- Salle 5 « Inventeurs du dimanche » (fiction) : ${INVENTIONS.map((i) => `${i.year} ${i.title} (${i.text})`).join(" ")}
- Salle 6 « La Terre en 2046 » (fiction) : électricité de fusion sur le réseau, océans en partie restaurés, un anneau en orbite qui récupère les débris spatiaux.
- Fin : « La suite s'écrit cette nuit ». Le visiteur peut ouvrir le « Plan de la visite » en haut à droite, ou activer le « Mode calme » pour lire sans animation.
- Les souvenirs s'effacent : dans les salles 1 à 4, le visiteur répare le souvenir en refaisant la découverte (couper l'ADN au bon endroit, trouver l'éclair radio dans le bruit, allumer les huit télescopes, déployer James-Webb dans l'ordre). Le cartel revient alors.
- À la fin, le visiteur écrit une réussite qu'il espère d'ici 2046 : tu en écris le cartel, ses mots apparaissent en particules, et elle devient une étoile dans « le ciel des visiteurs », partagé par tous. Une étoile pâlit si personne ne clique sur « Je m'en souviens ».`;

// The English visit (/en): same museum, its words as the visitor sees them there.
const ENGLISH = `
Le visiteur suit la visite en anglais : réponds en anglais sauf s'il écrit dans une autre langue. Sur sa page, les boutons s'appellent « Map » (le plan), « Calm mode » et « I remember this », les salles « Room 1 » à « Room 6 ».`;

const SUGGEST = `Propose 4 questions très courtes (6 mots maximum chacune) que je pourrais te poser ensuite, dans ma langue, qui prolongent notre conversation et font découvrir le musée.
Une question par ligne, sans numéro, sans puce, sans guillemets, rien d'autre.`;

type Msg ={ role: "user" | "assistant"; content: string };

const valid = (m: unknown): m is Msg =>
  !!m &&
  typeof m === "object" &&
  ((m as Msg).role === "user" || (m as Msg).role === "assistant") &&
  typeof (m as Msg).content === "string" &&
  (m as Msg).content.length <= MAX_CHARS;

export async function POST(req: Request) {
  const refused = limit(req);
  if (refused) return refused;
  const key = process.env.GROQ_API_KEY;
  if (!key) return new Response("GROQ_API_KEY manquante côté serveur.", { status: 500 });

  const body = await req.json().catch(() => null);
  const messages: unknown = body?.messages;
  if (!Array.isArray(messages) || !messages.length || !messages.every(valid)) return new Response("Requête invalide.", { status: 400 });

  const system = body.lang === "en" ? SYSTEM + ENGLISH : SYSTEM;

  // Follow-up questions for the quick-question chips, from the conversation so far.
  if (body.suggest === true) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: system }, ...messages.slice(-MAX_TURNS), { role: "user", content: SUGGEST }],
        temperature: 0.8,
        max_completion_tokens: 700,
        reasoning_effort: "low",
      }),
      signal: req.signal,
    }).catch(() => null);
    const data = res?.ok ? await res.json().catch(() => null) : null;
    const content: string = data?.choices?.[0]?.message?.content ?? "";
    const suggestions = content
      .split("\n")
      .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").replace(/^["«\s]+|["»\s]+$/g, "").trim())
      .filter((l) => l.length > 3 && l.length <= 70)
      .slice(0, 4);
    return Response.json({ suggestions });
  }

  const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "system", content: system }, ...messages.slice(-MAX_TURNS)],
      temperature: 1,
      top_p: 1,
      max_completion_tokens: 2048,
      reasoning_effort: "medium",
      stream: true,
    }),
    signal: req.signal,
  }).catch(() => null);
  if (!upstream?.ok || !upstream.body) {
    console.error("Groq:", upstream?.status, await upstream?.text().catch(() => ""));
    return new Response("Lune n'arrive pas à joindre son cerveau.", { status: 502 });
  }

  // Groq streams OpenAI-style server-sent events; forward only the answer text, as plain text.
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  const text = upstream.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, out) {
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const data = line.startsWith("data:") ? line.slice(5).trim() : "";
          if (!data || data === "[DONE]") continue;
          try {
            const delta = JSON.parse(data).choices?.[0]?.delta?.content;
            if (delta) out.enqueue(encoder.encode(delta));
          } catch {} // a malformed event is skipped, not fatal
        }
      },
    }),
  );
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
