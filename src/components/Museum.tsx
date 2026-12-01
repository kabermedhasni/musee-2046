"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Engine } from "@/engine/start";
import { CARDS, INVENTIONS, ROOMS, SOURCES, STOPS } from "@/content/visit";
import Repair, { FRAGILE } from "./Repair";
import Sky from "./Sky";

const FICTION = "Souvenir du futur, reconstitué de mémoire";

export default function Museum() {
  const rootRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const planRef = useRef<HTMLDialogElement>(null);
  const sourcesRef = useRef<HTMLDialogElement>(null);
  const [here, setHere] = useState(0);
  const [calm, setCalm] = useState(false);
  const [mended, setMended] = useState<number[]>([]);

  useEffect(() => {
    let alive = true;
    let engine: Engine | null = null;
    let stored: string | null = null;
    try {
      stored = localStorage.getItem("musee-calm");
    } catch {}
    const pref = stored ? stored === "1" : window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "sans-serif";
    import("@/engine/start")
      .then(({ start }) => start(rootRef.current!, family, pref, () => alive))
      .then((e) => {
        if (!alive) return e.destroy();
        engine = e;
        engineRef.current = e;
        setCalm(pref || document.documentElement.classList.contains("no-webgl"));
      });
    return () => {
      alive = false;
      engine?.destroy();
      engineRef.current = null;
    };
  }, []);

  const goTo = (stop: number) => engineRef.current?.goTo(stop);
  const stops = STOPS.map((s) => s.stop);
  const nearest = () => {
    const s = engineRef.current?.stage() ?? 0;
    return stops.reduce((b, x) => (Math.abs(x - s) < Math.abs(b - s) ? x : b));
  };
  const openPlan = () => {
    setHere(nearest());
    planRef.current?.showModal();
  };
  const choose = (stop: number) => {
    planRef.current?.close();
    goTo(stop);
  };
  const step = (dir: 1 | -1) => {
    const s = engineRef.current?.stage() ?? 0;
    const target = dir > 0 ? stops.find((x) => x > s + 0.05) : [...stops].reverse().find((x) => x < s - 0.05);
    if (target !== undefined) goTo(target);
  };
  // A click on the dimmed backdrop (the dialog box itself, outside its content) closes the sheet.
  const lightDismiss = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) e.currentTarget.close();
  };
  const toggleCalm = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = !calm;
    const swap = () => {
      flushSync(() => setCalm(next));
      engineRef.current?.setCalm(next);
    };
    const html = document.documentElement;
    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return swap();
    // The new mode opens as a circle of moonlight from the button that was pressed.
    const r = e.currentTarget.getBoundingClientRect();
    html.style.setProperty("--vx", `${r.left + r.width / 2}px`);
    html.style.setProperty("--vy", `${r.top + r.height / 2}px`);
    document.startViewTransition(swap).ready.catch(() => {}); // an aborted animation still applies the switch
  };

  const mend = (stage: number, progress: number) => {
    engineRef.current?.mend(stage, progress);
    if (progress >= 1) setMended((m) => (m.includes(stage) ? m : [...m, stage]));
  };

  const cardStage = (i: number) => 7.28 + (i * 0.68) / (CARDS.length - 1);

  return (
    <div ref={rootRef} className="museum">
      <a className="skip" href="#plan-titre" onClick={(e) => (e.preventDefault(), openPlan())}>
        Ouvrir le plan de la visite
      </a>
      <canvas className="scene" aria-hidden="true" />

      <header className="hud">
        <a
          className="brand"
          href="#titre"
          onClick={(e) => {
            e.preventDefault();
            goTo(0);
          }}
        >
          <span className="brand__mark" aria-hidden="true" />
          Musée 2046
        </a>
        <div className="hud__actions">
          <button type="button" className="pill" aria-haspopup="dialog" aria-label="Plan de la visite" onClick={openPlan}>
            Plan<span className="wide">&nbsp;de la visite</span>
          </button>
          <button type="button" className="pill" aria-pressed={calm} aria-label="Mode calme" onClick={toggleCalm}>
            <span className="wide">Mode calme</span>
            <span className="narrow">Calme</span>
          </button>
        </div>
      </header>

      <main className="world" id="visite">
        <div className="cam">
          <section className="plate plate--hero" data-stage="0" data-d="30" aria-labelledby="titre">
            <h1 id="titre" className="hero__title" data-split>
              Musée des réussites de l&apos;Humanité
            </h1>
            <p className="hero__dates" data-rise>
              2006 – 2046
            </p>
            <div className="launch" data-rise>
              <button type="button" className="pill pill--moon" onClick={() => engineRef.current?.launch()}>
                Lancer le voyage
              </button>
            </div>
          </section>

          <div className="plate plate--giga" data-kind="giga" data-stage="0.22" data-pass="0.62" data-in="0.04" data-out="0.6" aria-hidden="true">
            2<span className="zero">0</span>46
          </div>

          <section className="plate plate--room" data-stage="2" data-ax="-0.4" data-ry="8" data-aym="-0.12" aria-labelledby="bienvenue">
            <h2 id="bienvenue" data-split>
              Bienvenue en 2046
            </h2>
            <p className="wall" data-rise>
              Vous voici projeté vingt ans dans le futur, au Musée des réussites de l&apos;Humanité. Six salles, quarante ans
              d&apos;inventions, de découvertes et d&apos;aventures humaines.
            </p>
            <p className="wall wall--moon" data-rise>
              Vos souvenirs du futur s&apos;effacent déjà. Dans chaque salle, refaites la découverte pour sauver le souvenir.
            </p>
          </section>

          {ROOMS.map((r) => (
            <section
              key={r.stage}
              className="plate plate--room"
              data-stage={r.stage}
              data-ax={r.ax}
              data-ay={r.ay}
              data-ry={r.ry}
              data-aym="-0.12"
              data-fragile={FRAGILE.includes(r.stage) ? "" : undefined}
              data-mended={mended.includes(r.stage) ? "1" : "0"}
              aria-labelledby={`salle-${r.stage}`}
            >
              <p className="room" data-rise>
                <span className="room__n">{r.room}</span> <span className="room__name">{r.name}</span>
              </p>
              <h2 id={`salle-${r.stage}`} data-split>
                {r.title}
              </h2>
              <p className="wall" data-rise>
                {r.text}
              </p>
              <Repair stage={r.stage} done={mended.includes(r.stage)} onMend={(p) => mend(r.stage, p)} />
              <dl className="cartel" data-rise>
                {r.facts.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}

          <section className="plate plate--room" data-stage="7" data-out="7.2" data-ax="0.36" data-ry="-8" data-aym="-0.12" aria-labelledby="frise">
            <h2 id="frise" data-split>
              Vingt ans de réussites
            </h2>
            <p className="wall" data-rise>
              De 2006 à 2026, ce que l&apos;Humanité a vraiment accompli. Continuez à défiler, les années passent.
            </p>
          </section>

          {CARDS.map((c, i) => {
            const s = cardStage(i);
            return (
              <article
                key={c.title}
                className="plate plate--card"
                data-kind="card"
                data-stage={s.toFixed(4)}
                data-in={(s - 0.09).toFixed(4)}
                data-out={(s + 0.09).toFixed(4)}
                data-year={c.year}
                data-ay={i % 2 ? 0.3 : -0.3}
                data-aym={i % 2 ? 0.34 : -0.3}
                data-d={i % 3 === 0 ? 30 : 36}
                data-ry={i % 2 ? -16 : 16}
              >
                <p className="card__year" data-split>
                  {c.year}
                </p>
                <h3 data-split>{c.title}</h3>
                <p data-lines>{c.text}</p>
              </article>
            );
          })}

          <section className="plate plate--room" data-stage="9" data-ax="0.38" data-ry="-10" data-aym="-0.12" aria-labelledby="passage">
            <h2 id="passage" data-split>
              Passage vers 2046
            </h2>
            <p className="wall" data-rise>
              Tout ce qui précède s&apos;est vraiment produit. Au-delà de ce tunnel commencent vos souvenirs du futur : des fictions reconstituées de mémoire, déjà floues.
            </p>
          </section>

          <section className="plate plate--room" data-stage="10" data-ax="-0.4" data-ry="10" data-aym="-0.12" aria-labelledby="salle-10">
            <p className="room" data-rise>
              <span className="room__n">Salle 5</span> <span className="room__name">Inventeurs du dimanche</span>
            </p>
            <h2 id="salle-10" data-split>
              Trois inventions dont vous vous souvenez à peine
            </h2>
            <p className="tag" data-rise>
              {FICTION}
            </p>
            <ul className="inventions">
              {INVENTIONS.map((x) => (
                <li key={x.year} data-rise>
                  <span className="inventions__year">{x.year}</span>
                  <strong>{x.title}</strong>
                  <span data-scramble>{x.text}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="plate plate--room" data-stage="11" data-ax="0.4" data-ry="-10" data-aym="-0.12" aria-labelledby="salle-11">
            <p className="room" data-rise>
              <span className="room__n">Salle 6</span> <span className="room__name">La Terre en 2046</span>
            </p>
            <h2 id="salle-11" data-split>
              Une planète qui a tenu bon
            </h2>
            <p className="tag" data-rise>
              {FICTION}
            </p>
            <p className="wall" data-rise data-scramble>
              Malgré des années terribles, l&apos;Humanité a appris à vivre plus intelligemment : électricité de fusion sur le réseau, océans en partie restaurés, et cet anneau en orbite qui
              récupère nos débris spatiaux. Ce souvenir s&apos;efface déjà.
            </p>
          </section>

          <section className="plate plate--end" data-stage="12" data-ay="-0.42" data-aym="-0.3" data-out="99" aria-labelledby="fin">
            <h2 id="fin" data-split>
              La suite s&apos;écrit cette nuit
            </h2>
            <p className="wall" data-rise>
              Vous voilà de retour en 2026, avec quelques souvenirs du futur. Chacune de ces réussites a commencé par une idée un peu folle, une équipe et beaucoup de nuits blanches. À vous de
              jouer.
            </p>
            <Sky onLit={(title) => engineRef.current?.write(title)} />
            <div className="end__actions" data-rise>
              <button type="button" className="pill pill--moon" onClick={() => goTo(0)}>
                Recommencer la visite
              </button>
              <button type="button" className="pill" aria-haspopup="dialog" onClick={() => sourcesRef.current?.showModal()}>
                Voir les sources
              </button>
            </div>
            <p className="credits" data-rise>
              Projet libre sous licence MIT, conçu pour la Nuit de l&apos;Info 2026. Polices Big Shoulders et Newsreader sous licence SIL OFL. Tout le décor 3D est généré par le code.
            </p>
          </section>
        </div>
      </main>

      <div className="track" aria-hidden="true" />

      <div className="meter" aria-hidden="true">
        <span className="meter__year" data-hud="year">
          2026
        </span>
        <span className="meter__mem">
          Souvenirs sauvés {mended.length}/{FRAGILE.length}
        </span>
      </div>
      <p className="cue" aria-hidden="true">
        Faites défiler pour voyager
      </p>

      <nav className="stepper" aria-label="Étapes de la visite">
        <button type="button" className="stepper__btn" aria-label="Étape précédente" onClick={() => step(-1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 15l6-6 6 6" />
          </svg>
        </button>
        <button type="button" className="stepper__btn" aria-label="Étape suivante" onClick={() => step(1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </nav>

      <dialog ref={planRef} className="sheet" data-lenis-prevent aria-labelledby="plan-titre" onClick={lightDismiss}>
        <div className="sheet__head">
          <h2 id="plan-titre">Plan de la visite</h2>
          <button type="button" className="sheet__close" aria-label="Fermer le plan" onClick={() => planRef.current?.close()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <ol className="sheet__list">
          {STOPS.map((s, i) => (
            <li key={s.stop} style={{ "--i": i } as React.CSSProperties}>
              <button type="button" className="sheet__stop" aria-current={s.stop === here ? "step" : undefined} onClick={() => choose(s.stop)}>
                {s.name}
              </button>
            </li>
          ))}
        </ol>
      </dialog>

      <dialog ref={sourcesRef} className="sheet" data-lenis-prevent aria-labelledby="sources-titre" onClick={lightDismiss}>
        <div className="sheet__head">
          <h2 id="sources-titre">Sources des cartels</h2>
          <button type="button" className="sheet__close" aria-label="Fermer les sources" onClick={() => sourcesRef.current?.close()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <ul className="sheet__list">
          {SOURCES.map(([name, url], i) => (
            <li key={url} style={{ "--i": i } as React.CSSProperties}>
              <a className="sheet__link" href={url} target="_blank" rel="noreferrer">
                {name}
              </a>
            </li>
          ))}
        </ul>
      </dialog>

      <div className="boot" aria-hidden="true">
        <span className="boot__text">Ouverture de la brèche</span>
        <span className="boot__bar" />
      </div>
    </div>
  );
}
