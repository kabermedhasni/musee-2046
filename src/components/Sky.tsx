"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Star } from "@/app/api/stars/route";
import type { Lang } from "@/content/visit";
import { useNet } from "@/net";
import "./sky.css";

const TEXT = {
  fr: {
    ask: "Et vous, quelle réussite espérez-vous d'ici 2046 ?",
    placeholder: "Plus personne ne meurt du paludisme…",
    light: "Allumer mon étoile",
    writing: "Lune rédige le cartel de votre réussite…",
    lit: (title: string) => `Votre étoile « ${title} » est allumée. Retrouvez-la dans le ciel des visiteurs.`,
    // The server's own message is French: shown as is.
    failed: (status: number, message: string) => message || "Le ciel est voilé, réessayez.",
    queued: "Hors ligne : votre souhait est gardé sur cet appareil. Lune rédigera son cartel et l'allumera dès le retour du réseau.",
    see: "Voir le ciel des visiteurs",
    title: "Le ciel des visiteurs",
    sub: "Chaque étoile est une réussite espérée par un visiteur. Elle pâlit si personne ne s'en souvient.",
    close: "Fermer le ciel",
    empty: "Le ciel est encore vide. Allumez la première étoile.",
    stars: (n: number) => `${n} étoiles`,
    mine: "Votre étoile",
    theirs: "Souvenir d'un visiteur",
    hoped: (hope: string) => `Espéré en 2026 : « ${hope} »`,
    remember: "Je m'en souviens",
    remembered: "Vous vous en souvenez",
    count: (n: number) => `${n} visiteur${n > 1 ? "s s'en souviennent" : " s'en souvient"}`,
  },
  en: {
    ask: "And you, what achievement do you hope for by 2046?",
    placeholder: "Nobody dies of malaria any more…",
    light: "Light my star",
    writing: "Lune is writing the label for your achievement…",
    lit: (title: string) => `Your star "${title}" is lit. Find it in the visitors' sky.`,
    failed: (status: number) =>
      status === 422
        ? "Lune can't exhibit this memory. Try another achievement."
        : status === 400
          ? "Between 3 and 140 characters."
          : status === 429
            ? "Too many requests at once. Try again in a moment."
            : "The sky is clouded over, try again.",
    queued: "Offline: your wish is kept on this device. Lune will write its label and light it as soon as the signal returns.",
    see: "See the visitors' sky",
    title: "The visitors' sky",
    sub: "Each star is an achievement a visitor hopes for. It fades if nobody remembers it.",
    close: "Close the sky",
    empty: "The sky is still empty. Light the first star.",
    stars: (n: number) => `${n} stars`,
    mine: "Your star",
    theirs: "A visitor's memory",
    hoped: (hope: string) => `Hoped for in 2026: "${hope}"`,
    remember: "I remember this",
    remembered: "You remember this",
    count: (n: number) => `${n} visitor${n > 1 ? "s remember" : " remembers"} it`,
  },
};

class Refused extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const MINE = "musee-mes-etoiles";
const KEPT = "musee-souvenirs";
const SKY = "musee-ciel"; // the last sky seen, shown again offline
const PENDING = "musee-souhait-en-attente"; // a wish written offline, sent when the network returns
const HALF_LIFE_H = 6; // a star nobody remembers loses half its light every six hours

const read = (k: string): string[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(k) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};
const save = (k: string, v: string[]) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

// Same place in the sky for everyone, from the star's id.
function spot(id: string) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const u = (h >>> 0) / 2 ** 32;
  const v = (Math.imul(h ^ (h >>> 13), 2654435761) >>> 0) / 2 ** 32;
  return { left: `${6 + u * 88}%`, top: `${8 + v * 70}%` };
}

export default function Sky({ lang, onLit }: { lang: Lang; onLit: (title: string) => void }) {
  const t = TEXT[lang];
  const [stars, setStars] = useState<Star[]>([]);
  const [now, setNow] = useState(0);
  const [hope, setHope] = useState("");
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState("");
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<Star | null>(null);
  // Only the portal (client-only) reads these, so the server's empty lists never meet the browser's.
  const [mine, setMine] = useState<string[]>(() => (typeof window === "undefined" ? [] : read(MINE)));
  const [kept, setKept] = useState<string[]>(() => (typeof window === "undefined" ? [] : read(KEPT)));
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const skyRef = useRef<HTMLDialogElement>(null);

  const load = useCallback(
    () =>
      fetch("/api/stars", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null)
        .then((list: Star[] | null) => {
          if (list) {
            setStars(list);
            try {
              localStorage.setItem(SKY, JSON.stringify(list));
            } catch {}
          } else {
            try {
              const old: unknown = JSON.parse(localStorage.getItem(SKY) ?? "null");
              if (Array.isArray(old)) setStars((s) => (s.length ? s : (old as Star[])));
            } catch {}
          }
          setNow(Date.now());
        }),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  // While the sky is open, other visitors' new stars appear on their own.
  useEffect(() => {
    if (!open) return;
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [open, load]);

  const light = (e: React.FormEvent) => {
    e.preventDefault();
    post(hope.trim());
  };

  const post = async (text: string) => {
    if (text.length < 3 || busy) return;
    setBusy(true);
    setSay(t.writing);
    try {
      const res = await fetch("/api/stars", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hope: text }) });
      if (!res.ok) throw new Refused(await res.text(), res.status);
      const star: Star = await res.json();
      setStars((s) => [star, ...s.filter((x) => x.id !== star.id)]);
      setNow(Date.now());
      const next = [...mine, star.id];
      setMine(next);
      save(MINE, next);
      setPick(star);
      setHope("");
      onLit(star.title);
      setSay(t.lit(star.title));
      try {
        localStorage.removeItem(PENDING);
      } catch {}
    } catch (err) {
      if (err instanceof TypeError) {
        // No network: keep the wish and light it later rather than losing what the visitor wrote.
        try {
          localStorage.setItem(PENDING, text);
        } catch {}
        setHope("");
        setSay(t.queued);
      } else {
        setSay(t.failed(err instanceof Refused ? err.status : 0, err instanceof Refused ? err.message : ""));
      }
    } finally {
      setBusy(false);
    }
  };

  // Back online with a wish kept from earlier: light it now.
  const net = useNet();
  useEffect(() => {
    if (net !== "online") return;
    let pending: string | null = null;
    try {
      pending = localStorage.getItem(PENDING);
    } catch {}
    if (pending) post(pending);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [net]);

  const remember = async (star: Star) => {
    if (kept.includes(star.id)) return;
    const next = [...kept, star.id];
    setKept(next);
    save(KEPT, next);
    const bright = { ...star, remembered: star.remembered + 1, last_seen: new Date().toISOString() };
    setNow(Date.now());
    setStars((s) => s.map((x) => (x.id === star.id ? bright : x)));
    setPick(bright);
    await fetch("/api/stars", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: star.id }) }).catch(() => null);
  };

  const show = () => {
    skyRef.current?.showModal();
    setOpen(true);
    load();
  };

  const glow = (s: Star) => 0.25 + 0.75 * 0.5 ** (Math.max(0, now - Date.parse(s.last_seen)) / 36e5 / HALF_LIFE_H);
  const count = stars.length;

  return (
    <>
      <form className="wish" data-rise onSubmit={light}>
        <label className="wish__ask" htmlFor="wish">
          {t.ask}
        </label>
        <div className="wish__field">
          <input
            id="wish"
            value={hope}
            maxLength={140}
            autoComplete="off"
            placeholder={t.placeholder}
            onChange={(e) => setHope(e.target.value)}
          />
          <button type="submit" className="pill pill--moon" disabled={busy || hope.trim().length < 3}>
            {t.light}
          </button>
        </div>
        <p className="wish__say" aria-live="polite">
          {say}
        </p>
        <button type="button" className="pill" aria-haspopup="dialog" onClick={show}>
          {t.see}
          {count ? ` (${count})` : ""}
        </button>
      </form>

      {mounted &&
        createPortal(
          <dialog
            ref={skyRef}
            className="sky"
            data-lenis-prevent
            aria-labelledby="ciel-titre"
            onClose={() => setOpen(false)}
            onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
          >
            <div className="sheet__head sky__head">
              <div>
                <h2 id="ciel-titre">{t.title}</h2>
                <p className="sky__sub">{t.sub}</p>
              </div>
              <button type="button" className="sheet__close" aria-label={t.close} onClick={() => skyRef.current?.close()}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            {count === 0 ? (
              <p className="sky__empty">{t.empty}</p>
            ) : (
              <ul className="sky__field" aria-label={t.stars(count)}>
                {stars.map((s, i) => (
                  <li key={s.id} style={{ ...spot(s.id), "--i": i, "--b": glow(s).toFixed(2), "--s": Math.min(9, Math.log2(2 + s.remembered) * 3) } as React.CSSProperties}>
                    <button
                      type="button"
                      className="star"
                      data-mine={mine.includes(s.id) || undefined}
                      aria-pressed={pick?.id === s.id}
                      onClick={() => setPick(s)}
                    >
                      <span className="star__name">{s.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {pick && (
              <article className="sky__card" aria-live="polite">
                <p className="sky__eyebrow">{mine.includes(pick.id) ? t.mine : t.theirs}</p>
                <h3>{pick.title}</h3>
                <p>{pick.label}</p>
                <p className="sky__hope">{t.hoped(pick.hope)}</p>
                <div className="sky__actions">
                  <button type="button" className="pill pill--moon" disabled={kept.includes(pick.id)} onClick={() => remember(pick)}>
                    {kept.includes(pick.id) ? t.remembered : t.remember}
                  </button>
                  <span className="sky__count">
                    {t.count(pick.remembered)}
                  </span>
                </div>
              </article>
            )}
          </dialog>,
          document.body,
        )}
    </>
  );
}
