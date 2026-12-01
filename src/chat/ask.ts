import type { Lang } from "@/content/visit";

export type Msg = { role: "user" | "assistant"; content: string };

// Streams Lune's answer from our server route (src/app/api/chat/route.ts), which holds the Groq key.
export async function* ask(history: Msg[], lang: Lang, signal: AbortSignal): AsyncGenerator<string> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: history, lang }),
    signal,
  });
  if (!res.ok || !res.body) throw new Error((await res.text().catch(() => "")) || `HTTP ${res.status}`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    yield decoder.decode(value, { stream: true });
  }
}

// Short follow-up questions for the quick-question chips; an empty list on any failure.
export async function suggest(history: Msg[], lang: Lang): Promise<string[]> {
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history, lang, suggest: true }),
    });
    const data = res.ok ? await res.json() : null;
    return Array.isArray(data?.suggestions) ? data.suggestions.filter((s: unknown) => typeof s === "string") : [];
  } catch {
    return [];
  }
}
