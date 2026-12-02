"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Lang } from "@/content/visit";
import { COLS, CUT_AT, DM, GUIDE, LAST, LAYERS, ROWS, SCOPES, SHARP, STRAND, cutAt, lagOf, pairsAt, pullRate, sharpness, sky, straight, zoneOf } from "./rules";
import "./repair.css";

// Each fragile room's memory comes back once the visitor redoes its discovery: a small puzzle built on the real science.
type Report = (progress: number, say?: string) => void;
type Play = (p: { done: boolean; report: Report; t: Text }) => React.ReactNode;

const FR = {
  lead: (ask: string) => `Ce souvenir s'efface. ${ask} pour le réparer.`,
  dna: {
    ask: ["L'ARN guide ", " doit s'apparier à l'ADN lettre à lettre : A avec U, T avec A, C avec G. Et Cas9 ne coupe que si les trois lettres suivantes finissent par GG. Faites glisser le guide, puis coupez."],
    slide: "Faire glisser l'ARN guide",
    at: (n: number) => `position ${n}`,
    cut: "Couper",
    slip: (n: number) => `${n} lettre${n > 1 ? "s" : ""} sur 6 s'apparie${n > 1 ? "nt" : ""} : l'ARN guide glisse.`,
    copy: "Les mêmes lettres ne s'apparient pas : chacune veut sa partenaire, A avec U, C avec G.",
    noPam: "Parfaitement apparié, mais pas de GG juste après : Cas9 n'a pas de prise ici.",
  },
  burst: {
    ask: "En traversant l'espace, l'éclair arrive étalé : ses fréquences basses traînent, il dessine une courbe. Redressez-la jusqu'à ce qu'elle ressorte du bruit. Une ligne déjà droite vient de la Terre : c'est un parasite.",
    label: "Corriger le retard",
    axes: ["aigu", "grave", "temps →"],
  },
  scopes: {
    ask: "Ce souvenir n'a de place que pour quatre télescopes. Choisissez les quatre qui donnent l'image la plus nette du trou noir de M87 : plus ils sont éloignés, plus le détail est fin.",
    group: "Radiotélescopes",
    sites: ["pôle Sud", "Chili", "Chili", "Mexique", "Arizona", "Hawaï", "Hawaï", "Espagne"],
    full: "Déjà quatre : éteignez-en un pour en essayer un autre.",
    pole: "Depuis le pôle Sud, M87 ne se lève jamais au-dessus de l'horizon : SPT ne peut pas la voir.",
    twin: (a: string, b: string) => `${a} et ${b} partagent la même montagne : ensemble, ils n'ajoutent presque rien.`,
    blurry: "Encore flou : écartez davantage les quatre télescopes sur la Terre.",
  },
  webb: {
    ask: "Son pare-soleil compte cinq couches, fines comme un cheveu. Maintenez le bouton pour tendre une couche, et relâchez dans la zone dorée. Trop fort, elle se déchire.",
    hold: "Maintenir pour tendre",
    layer: (n: number) => `Couche ${n} sur 5`,
    tear: "Trop tendu : la couche se déchire. Doucement, recommencez.",
    slack: "Trop lâche : le câble glisse.",
    taut: (n: number) => `Couche ${n} tendue.`,
  },
  games: {
    3: { ask: "Coupez l'ADN", done: "Coupé net. L'ADN se recolle, et le souvenir avec lui." },
    4: { ask: "Trouvez le signal", done: "Là ! Un éclair de quelques millisecondes, venu d'une autre galaxie." },
    5: { ask: "Reliez la Terre entière", done: "Répartis sur la planète, ils forment une antenne grande comme la Terre : l'anneau du trou noir revient." },
    6: { ask: "Tendez le pare-soleil", done: "Les cinq couches sont tendues ! À l'ombre, le miroir d'or se déploie sur les premières galaxies." },
  } as Record<number, { ask: string; done: string }>,
};
type Text = typeof FR;

const EN: Text = {
  lead: (ask) => `This memory is fading. ${ask} to repair it.`,
  dna: {
    ask: ["The guide RNA ", " must pair with the DNA letter by letter: A with U, T with A, C with G. And Cas9 only cuts if the next three letters end in GG. Slide the guide, then cut."],
    slide: "Slide the guide RNA",
    at: (n) => `position ${n}`,
    cut: "Cut",
    slip: (n) => `${n} of 6 letters pair: the guide RNA slips off.`,
    copy: "Same letters don't pair: each one needs its partner, A with U, C with G.",
    noPam: "A perfect fit, but no GG right after: Cas9 can't take hold here.",
  },
  burst: {
    ask: "Crossing space, the flash arrives smeared: its low frequencies lag behind, so it draws a curve. Straighten it until it stands out from the noise. A line that is already straight comes from Earth: interference.",
    label: "Correct the delay",
    axes: ["high", "low", "time →"],
  },
  scopes: {
    ask: "This memory only has room for four telescopes. Choose the four that give the sharpest image of the black hole in M87: the farther apart they are, the finer the detail.",
    group: "Radio telescopes",
    sites: ["South Pole", "Chile", "Chile", "Mexico", "Arizona", "Hawaii", "Hawaii", "Spain"],
    full: "Four already: switch one off to try another.",
    pole: "From the South Pole, M87 never rises above the horizon: SPT can't see it.",
    twin: (a, b) => `${a} and ${b} share the same mountain: together they add almost nothing.`,
    blurry: "Still blurry: spread the four telescopes farther apart across the Earth.",
  },
  webb: {
    ask: "Its sunshield has five layers, each as thin as a hair. Hold the button to tension a layer and let go in the gold zone. Too far and it tears.",
    hold: "Hold to tension",
    layer: (n) => `Layer ${n} of 5`,
    tear: "Too tight: the layer tears. Gently, try again.",
    slack: "Too loose: the cable slips back.",
    taut: (n) => `Layer ${n} taut.`,
  },
  games: {
    3: { ask: "Cut the DNA", done: "A clean cut. The DNA mends, and the memory with it." },
    4: { ask: "Find the signal", done: "There! A flash a few milliseconds long, from another galaxy." },
    5: { ask: "Link the whole Earth", done: "Spread across the planet, they act as one Earth-sized dish: the black hole's ring comes back." },
    6: { ask: "Tension the sunshield", done: "All five layers taut! In the shade, the golden mirror unfolds onto the first galaxies." },
  },
};
const TEXT: Record<Lang, Text> = { fr: FR, en: EN };

const Crispr: Play = ({ done, report, t }) => {
  const [at, setAt] = useState(done ? CUT_AT : 0);
  const [tried, setTried] = useState(done ? CUT_AT : -1); // the pairs of the last cut stay marked until the guide moves
  const move = (i: number) => {
    if (done) return;
    setAt(Math.max(0, Math.min(LAST, i)));
    setTried(-1);
  };
  const cut = () => {
    if (done) return;
    setTried(at);
    const r = cutAt(at);
    if (r === "cut") return report(1, t.games[3].done);
    if (r === "noPam") return report(0.5, t.dna.noPam);
    report(0, r === "copy" ? t.dna.copy : t.dna.slip(r));
  };
  const marks = tried === at ? pairsAt(at) : null;
  return (
    <>
      <p className="repair__ask">
        {t.dna.ask[0]}
        <b className="repair__code">{GUIDE}</b>
        {t.dna.ask[1]}
      </p>
      <div className="repair__helix" aria-hidden="true" style={{ "--n": STRAND.length } as React.CSSProperties}>
        {[...STRAND].map((b, i) => (
          <span
            key={i}
            className="repair__base"
            data-win={i >= at && i < at + 6 ? "" : undefined}
            data-pam={i >= at + 6 && i < at + 9 ? "" : undefined}
            style={{ gridRow: 1 }}
            onClick={() => move(i)}
          >
            {b}
          </span>
        ))}
        {[...GUIDE].map((g, k) => (
          <span key={`g${k}`} className="repair__base repair__base--rna" data-ok={marks ? String(marks[k]) : undefined} style={{ gridRow: 2, gridColumn: at + k + 1 }}>
            {g}
          </span>
        ))}
      </div>
      <div className="repair__bar">
        <input
          className="repair__range"
          type="range"
          data-lenis-prevent-horizontal
          min={0}
          max={LAST}
          value={at}
          aria-label={t.dna.slide}
          aria-valuetext={t.dna.at(at + 1)}
          onChange={(e) => move(Number(e.target.value))}
        />
        <button type="button" className="repair__btn" aria-pressed={done} onClick={cut}>
          {t.dna.cut}
        </button>
      </div>
    </>
  );
};

const CELL = 6;
const PROFILE = 40;
const Burst: Play = ({ done, report, t }) => {
  const [v, setV] = useState(done ? DM : 0);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, COLS * CELL, ROWS * CELL + PROFILE);
    const sum = new Array(COLS).fill(0);
    for (let r = 0; r < ROWS; r++)
      for (let x = 0; x < COLS; x++) {
        const i = sky(r, x + lagOf(r, v));
        sum[x] += i / ROWS;
        ctx.fillStyle = `rgba(140, 170, 255, ${Math.min(1, i).toFixed(2)})`;
        ctx.fillRect(x * CELL, r * CELL, CELL - 1, CELL - 1);
      }
    ctx.fillStyle = "#f2d46b";
    for (let x = 0; x < COLS; x++) {
      const h = Math.min(1, sum[x]) * (PROFILE - 4);
      ctx.fillRect(x * CELL, ROWS * CELL + PROFILE - h, CELL - 1, h);
    }
  }, [v]);
  return (
    <>
      <p className="repair__ask">{t.burst.ask}</p>
      <div className="repair__waterfall" aria-hidden="true">
        <canvas ref={canvas} width={COLS * CELL} height={ROWS * CELL + PROFILE} />
        <span className="repair__axis repair__axis--hi">{t.burst.axes[0]}</span>
        <span className="repair__axis repair__axis--lo">{t.burst.axes[1]}</span>
        <span className="repair__axis repair__axis--t">{t.burst.axes[2]}</span>
      </div>
      <label className="repair__label" htmlFor="archives-2001">
        {t.burst.label}
      </label>
      <div className="repair__bar">
        <input
          id="archives-2001"
          className="repair__range"
          type="range"
          data-lenis-prevent-horizontal
          min={0}
          max={600}
          step={5}
          value={v}
          aria-valuetext={`DM ${v}`}
          onChange={(e) => {
            const x = Number(e.target.value);
            if (done) return;
            setV(x);
            if (straight(x)) report(1, t.games[4].done);
          }}
        />
        <span className="repair__value" aria-hidden="true">
          DM {v}
        </span>
      </div>
    </>
  );
};

// Rough continents on the same equirectangular grid (x = longitude + 180, y = 90 − latitude), just enough to place the sites.
const LAND = [
  "15,25 40,20 85,18 105,28 125,40 100,65 83,72 95,80 75,68 63,58 55,42 30,30",
  "100,80 120,80 145,97 140,112 122,128 112,145 105,135 109,108 99,95",
  "170,54 170,46 175,32 190,27 210,20 220,30 215,55 223,78 231,78 220,105 200,125 192,108 189,86 163,75 163,69 174,54",
  "220,30 240,20 280,13 320,18 360,22 340,30 320,40 302,60 288,80 280,75 260,82 252,70 238,65 228,60 215,55",
  "294,112 310,102 322,101 333,115 327,128 315,124 295,124",
  "0,165 360,165 360,180 0,180",
];
const xy = (i: number) => [SCOPES[i][2] + 180, Math.min(174, 90 - SCOPES[i][1])];
const Scopes: Play = ({ done, report, t }) => {
  const [on, setOn] = useState<boolean[]>(() => SCOPES.map((_, i) => done && [1, 4, 5, 7].includes(i)));
  const { s, useful } = sharpness(on);
  const toggle = (i: number) => {
    if (done) return;
    const count = on.filter(Boolean).length;
    if (!on[i] && count === 4) return report(s * 0.6, t.scopes.full);
    const next = on.map((x, k) => (k === i ? !x : x));
    setOn(next);
    const after = sharpness(next).s;
    let say: string | undefined;
    if (next[i] && i === 0) say = t.scopes.pole;
    else if (next[i]) {
      const twin = SCOPES.findIndex((x, k) => k !== i && next[k] && x[1] === SCOPES[i][1] && x[2] === SCOPES[i][2]);
      if (twin >= 0) say = t.scopes.twin(SCOPES[Math.min(i, twin)][0], SCOPES[Math.max(i, twin)][0]);
    }
    if (next.filter(Boolean).length === 4) {
      if (after >= SHARP) return report(1, t.games[5].done);
      say ??= t.scopes.blurry;
    }
    report(after * 0.6, say);
  };
  return (
    <>
      <p className="repair__ask">{t.scopes.ask}</p>
      <div className="repair__eht" aria-hidden="true">
        <svg className="repair__map" viewBox="0 0 360 180">
          {LAND.map((points) => (
            <polygon key={points} points={points} />
          ))}
          {[60, 120, 180, 240, 300].map((x) => (
            <line key={`x${x}`} x1={x} y1={0} x2={x} y2={180} />
          ))}
          {[30, 60, 90, 120, 150].map((y) => (
            <line key={`y${y}`} x1={0} y1={y} x2={360} y2={y} data-equator={y === 90 || undefined} />
          ))}
          {useful.flatMap((a) =>
            useful.filter((b) => b > a).map((b) => {
              const [x1, y1] = xy(a);
              const [x2, y2] = xy(b);
              return <line key={`${a}-${b}`} className="repair__baseline" x1={x1} y1={y1} x2={x2} y2={y2} />;
            }),
          )}
          {SCOPES.map((_, i) => {
            const [x, y] = xy(i);
            return <circle key={i} cx={x} cy={y} r={on[i] ? 7 : 4.5} data-on={on[i] || undefined} data-blind={(i === 0 && on[i]) || undefined} />;
          })}
        </svg>
        <svg className="repair__bh" viewBox="-50 -50 100 100" style={{ filter: `blur(${((1 - s) * 9).toFixed(1)}px)`, opacity: 0.35 + 0.65 * Math.min(1, s * 1.6) }}>
          <defs>
            <linearGradient id="bh-ring" x1="0" y1="0" x2="0.3" y2="1">
              <stop offset="0" stopColor="#ff8a3d" stopOpacity="0.35" />
              <stop offset="1" stopColor="#ffe08a" />
            </linearGradient>
          </defs>
          <circle r="24" fill="none" stroke="url(#bh-ring)" strokeWidth="11" />
        </svg>
      </div>
      <div className="repair__grid" role="group" aria-label={t.scopes.group}>
        {SCOPES.map(([name], i) => (
          <button key={name} type="button" className="repair__scope-btn" aria-pressed={on[i]} onClick={() => toggle(i)}>
            <b>{name}</b>
            <span>{t.scopes.sites[i]}</span>
          </button>
        ))}
      </div>
    </>
  );
};

const Webb: Play = ({ done, report, t }) => {
  const [layer, setLayer] = useState(done ? LAYERS : 0);
  const [pull, setPull] = useState(0);
  const [held, setHeld] = useState(false);
  const pullRef = useRef(0);
  const holding = useRef(false);
  const [lo, hi] = zoneOf(Math.min(layer, LAYERS - 1));
  const finished = layer >= LAYERS;
  const tear = useEffectEvent(() => report((layer / LAYERS) * 0.8, t.webb.tear));

  useEffect(() => {
    if (!held) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const n = pullRef.current + pullRate(layer, pullRef.current) * dt;
      if (n > zoneOf(layer)[1]) {
        holding.current = false;
        setHeld(false);
        pullRef.current = 0;
        setPull(0);
        tear();
        return;
      }
      pullRef.current = n;
      setPull(n);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [held, layer]);

  const press = () => {
    if (done || finished || holding.current) return;
    holding.current = true;
    setHeld(true);
  };
  const release = () => {
    if (!holding.current) return;
    holding.current = false;
    setHeld(false);
    const ok = pullRef.current >= lo;
    pullRef.current = 0;
    setPull(0);
    if (!ok) return report((layer / LAYERS) * 0.8, t.webb.slack);
    const next = layer + 1;
    setLayer(next);
    report(next === LAYERS ? 1 : (next / LAYERS) * 0.8, next === LAYERS ? t.games[6].done : t.webb.taut(next));
  };
  const keys = (e: React.KeyboardEvent, down: boolean) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (down && !e.repeat) press();
    if (!down) release();
  };

  return (
    <>
      <p className="repair__ask">{t.webb.ask}</p>
      <svg className="repair__webb" viewBox="0 0 200 120" aria-hidden="true" data-open={finished || undefined}>
        {Array.from({ length: LAYERS }, (_, k) => (
          <polygon key={k} className="repair__layer" points={`16,${96 - k * 5} 100,${80 - k * 5} 184,${96 - k * 5} 100,${112 - k * 5}`} data-taut={k < layer || undefined} data-now={(k === layer && held) || undefined} />
        ))}
        <line className="repair__tower" x1="100" y1="76" x2="100" y2="54" />
        <g className="repair__mirror">
          <polygon className="repair__wing repair__wing--l" points="54,32 82,24 82,52 54,44" />
          <polygon className="repair__wing repair__wing--r" points="146,32 118,24 118,52 146,44" />
          <polygon points="82,24 100,16 118,24 118,52 100,58 82,52" />
          <line className="repair__strut" x1="100" y1="38" x2="100" y2="6" />
        </g>
      </svg>
      <div className="repair__meter" role="progressbar" aria-label={t.webb.layer(Math.min(layer + 1, LAYERS))} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pull * 100)}>
        <i className="repair__zone" style={{ left: `${lo * 100}%`, width: `${(hi - lo) * 100}%` }} />
        <i className="repair__fill" style={{ width: `${pull * 100}%` }} />
      </div>
      <div className="repair__bar">
        <button
          type="button"
          className="repair__btn repair__btn--hold"
          data-lenis-prevent
          aria-pressed={finished}
          disabled={finished}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            press();
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onKeyDown={(e) => keys(e, true)}
          onKeyUp={(e) => keys(e, false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          {t.webb.hold}
        </button>
        <span className="repair__value" aria-hidden="true">
          {t.webb.layer(Math.min(layer + 1, LAYERS))}
        </span>
      </div>
    </>
  );
};

const GAMES: Record<number, Play> = { 3: Crispr, 4: Burst, 5: Scopes, 6: Webb };

export const FRAGILE = Object.keys(GAMES).map(Number);

export default function Repair({ lang, stage, done, onMend }: { lang: Lang; stage: number; done: boolean; onMend: (progress: number, say?: string) => void }) {
  const [say, setSay] = useState("");
  const [won, setWon] = useState(false); // solved, while the room waits a moment before showing its cartel
  // A visitor still at it 45 s after first touching the game, or after three answers that got them no further,
  // is offered Lune's help (src/components/Guide.tsx), once per room.
  const stuck = useRef({ clock: 0, misses: 0, best: 0, offered: false });
  useEffect(() => () => clearTimeout(stuck.current.clock), []);
  const Play = GAMES[stage];
  if (!Play) return null;
  const t = TEXT[lang];
  const help = () => {
    if (stuck.current.offered) return;
    stuck.current.offered = true;
    window.dispatchEvent(new Event("lune-hint"));
  };
  const touch = () => {
    if (!stuck.current.clock && !done) stuck.current.clock = window.setTimeout(help, 45000);
  };
  const report: Report = (progress, line) => {
    if (won) return;
    const s = stuck.current;
    if (progress >= 1) clearTimeout(s.clock);
    else if (line && progress <= s.best && ++s.misses >= 3) help();
    s.best = Math.max(s.best, progress);
    if (progress >= 1) setWon(true);
    onMend(progress, line);
    if (line) setSay(line);
  };
  return (
    <>
      <div className="repair" data-rise onPointerDownCapture={touch} onKeyDownCapture={touch}>
        <p className="repair__lead">
          <span className="repair__dot" aria-hidden="true" />
          {t.lead(t.games[stage].ask)}
        </p>
        <Play done={done || won} report={report} t={t} />
      </div>
      <p className="repair__say" data-rise aria-live="polite">
        {say}
      </p>
    </>
  );
}
