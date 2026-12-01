// Server only: caps how fast the routes can spend the Groq quota.
const WINDOW_MS = 60_000;

// Returns a check that answers with a 429 once a visitor, or everyone together, passes the per-minute cap.
// shortcut: counts live in memory, so each server instance has its own and a restart clears them; use a shared store if the site runs on several.
export function limiter(perVisitor: number, total: number) {
  let start = 0;
  let all = 0;
  const seen = new Map<string, number>(); // holds accepted requests only, so never more than `total` entries
  return (req: Request, now = Date.now()): Response | null => {
    if (now - start >= WINDOW_MS) {
      start = now;
      all = 0;
      seen.clear();
    }
    // The host's proxy sets this header. A client can fake it where no proxy overwrites it: `total` still holds then.
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    const used = seen.get(ip) ?? 0;
    if (used >= perVisitor || all >= total) {
      const wait = Math.ceil((start + WINDOW_MS - now) / 1000);
      return new Response("Trop de demandes à la fois.", { status: 429, headers: { "Retry-After": String(wait) } });
    }
    seen.set(ip, used + 1);
    all++;
    return null;
  };
}
