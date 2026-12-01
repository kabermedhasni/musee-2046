"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Star } from "@/app/api/stars/route";
import "./sky.css";

const MINE = "musee-mes-etoiles";
const KEPT = "musee-souvenirs";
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

export default function Sky({ onLit }: { onLit: (title: string) => void }) {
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
          if (list) setStars(list);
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

  const light = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = hope.trim();
    if (text.length < 3 || busy) return;
    setBusy(true);
    setSay("Lune rédige le cartel de votre réussite…");
    try {
      const res = await fetch("/api/stars", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hope: text }) });
      if (!res.ok) throw new Error(await res.text());
      const star: Star = await res.json();
      setStars((s) => [star, ...s.filter((x) => x.id !== star.id)]);
      setNow(Date.now());
      const next = [...mine, star.id];
      setMine(next);
      save(MINE, next);
      setPick(star);
      setHope("");
      onLit(star.title);
      setSay(`Votre étoile « ${star.title} » est allumée. Retrouvez-la dans le ciel des visiteurs.`);
    } catch (err) {
      setSay((err as Error).message || "Le ciel est voilé, réessayez.");
    } finally {
      setBusy(false);
    }
  };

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
          Et vous, quelle réussite espérez-vous d&apos;ici 2046 ?
        </label>
        <div className="wish__field">
          <input
            id="wish"
            value={hope}
            maxLength={140}
            autoComplete="off"
            placeholder="Plus personne ne meurt du paludisme…"
            onChange={(e) => setHope(e.target.value)}
          />
          <button type="submit" className="pill pill--moon" disabled={busy || hope.trim().length < 3}>
            Allumer mon étoile
          </button>
        </div>
        <p className="wish__say" aria-live="polite">
          {say}
        </p>
        <button type="button" className="pill" aria-haspopup="dialog" onClick={show}>
          Voir le ciel des visiteurs{count ? ` (${count})` : ""}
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
                <h2 id="ciel-titre">Le ciel des visiteurs</h2>
                <p className="sky__sub">Chaque étoile est une réussite espérée par un visiteur. Elle pâlit si personne ne s&apos;en souvient.</p>
              </div>
              <button type="button" className="sheet__close" aria-label="Fermer le ciel" onClick={() => skyRef.current?.close()}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            {count === 0 ? (
              <p className="sky__empty">Le ciel est encore vide. Allumez la première étoile.</p>
            ) : (
              <ul className="sky__field" aria-label={`${count} étoiles`}>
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
                <p className="sky__eyebrow">{mine.includes(pick.id) ? "Votre étoile" : "Souvenir d'un visiteur"}</p>
                <h3>{pick.title}</h3>
                <p>{pick.label}</p>
                <p className="sky__hope">Espéré en 2026 : « {pick.hope} »</p>
                <div className="sky__actions">
                  <button type="button" className="pill pill--moon" disabled={kept.includes(pick.id)} onClick={() => remember(pick)}>
                    {kept.includes(pick.id) ? "Vous vous en souvenez" : "Je m'en souviens"}
                  </button>
                  <span className="sky__count">
                    {pick.remembered} visiteur{pick.remembered > 1 ? "s s'en souviennent" : " s'en souvient"}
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
