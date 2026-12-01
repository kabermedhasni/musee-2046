"use client";

import { useState } from "react";
import type { Lang } from "@/content/visit";
import "./repair.css";

// Each fragile room's memory comes back once the visitor redoes its discovery.
type Report = (progress: number, say?: string) => void;
type Play = (p: { done: boolean; report: Report; t: Text }) => React.ReactNode;

const FR = {
  lead: (ask: string) => `Ce souvenir s'efface. ${ask} pour le réparer.`,
  dna: {
    ask: ["L'ARN guide cherche ", ". Touchez ce morceau pour que Cas9 coupe."],
    group: "Brin d'ADN",
    miss: (s: string) => `${s} : l'ARN guide ne s'y accroche pas.`,
  },
  burst: {
    ask: "Fouillez les enregistrements de 2001 jusqu'à voir l'éclair.",
    read: ["Un éclair !", "Quelque chose approche…", "Bruit de fond"],
  },
  scopes: {
    ask: "Allumez les huit radiotélescopes : plus la Terre participe, plus l'image est nette.",
    group: "Radiotélescopes",
    sites: ["pôle Sud", "Chili", "Chili", "Mexique", "Arizona", "Hawaï", "Hawaï", "Espagne"],
    count: (n: number) => `${n} télescope${n > 1 ? "s" : ""} sur 8.`,
  },
  webb: {
    ask: "Plié pour tenir dans la fusée, le télescope doit se déployer dans le bon ordre.",
    group: "Déploiement",
    steps: ["Déplier le pare-soleil", "Déployer le miroir secondaire", "Ouvrir les ailes du miroir principal"],
    early: ["Trop tôt : sans pare-soleil, le Soleil chaufferait les miroirs.", "Trop tôt : le miroir secondaire se déploie d'abord."],
    did: (step: string) => `${step} : fait.`,
  },
  games: {
    3: { ask: "Coupez l'ADN", done: "Coupé net. L'ADN se recolle, et le souvenir avec lui." },
    4: { ask: "Trouvez le signal", done: "Là ! Un éclair de quelques millisecondes, venu d'une autre galaxie." },
    5: { ask: "Reliez la Terre entière", done: "Huit télescopes, une seule Terre : l'image du trou noir revient." },
    6: { ask: "Déployez le télescope", done: "Déployé ! Le miroir d'or s'ouvre sur les premières galaxies." },
  } as Record<number, { ask: string; done: string }>,
};
type Text = typeof FR;

const EN: Text = {
  lead: (ask) => `This memory is fading. ${ask} to repair it.`,
  dna: {
    ask: ["The guide RNA is looking for ", ". Tap that piece so that Cas9 cuts."],
    group: "DNA strand",
    miss: (s) => `${s}: the guide RNA doesn't latch on.`,
  },
  burst: {
    ask: "Search the 2001 recordings until you see the burst.",
    read: ["A burst!", "Something is coming…", "Background noise"],
  },
  scopes: {
    ask: "Switch on all eight radio telescopes: the more of the Earth takes part, the sharper the image.",
    group: "Radio telescopes",
    sites: ["South Pole", "Chile", "Chile", "Mexico", "Arizona", "Hawaii", "Hawaii", "Spain"],
    count: (n) => `${n} telescope${n === 1 ? "" : "s"} out of 8.`,
  },
  webb: {
    ask: "Folded to fit in the rocket, the telescope must unfold in the right order.",
    group: "Deployment",
    steps: ["Unfold the sunshield", "Deploy the secondary mirror", "Open the primary mirror's wings"],
    early: ["Too early: without the sunshield, the Sun would heat the mirrors.", "Too early: the secondary mirror deploys first."],
    did: (step) => `${step}: done.`,
  },
  games: {
    3: { ask: "Cut the DNA", done: "A clean cut. The DNA mends, and the memory with it." },
    4: { ask: "Find the signal", done: "There! A flash a few milliseconds long, from another galaxy." },
    5: { ask: "Link the whole Earth", done: "Eight telescopes, one Earth: the black hole's image comes back." },
    6: { ask: "Deploy the telescope", done: "Deployed! The golden mirror opens onto the first galaxies." },
  },
};
const TEXT: Record<Lang, Text> = { fr: FR, en: EN };

// Salle 1: find the stretch of DNA the guide RNA is looking for.
const DNA = ["TTAGCA", "CCGATG", "ATTGCC", "GACCTA", "GGTACA", "CTAGGT"];
const TARGET = "GACCTA";
const Crispr: Play = ({ done, report, t }) => {
  const [miss, setMiss] = useState("");
  return (
    <>
      <p className="repair__ask">
        {t.dna.ask[0]}
        <b className="repair__code">{TARGET}</b>
        {t.dna.ask[1]}
      </p>
      <div className="repair__row" role="group" aria-label={t.dna.group}>
        {DNA.map((s) => (
          <button
            key={s}
            type="button"
            className="repair__dna"
            aria-label={s.split("").join(" ")}
            aria-pressed={done && s === TARGET}
            data-miss={miss === s || undefined}
            onClick={() => {
              if (done) return;
              if (s === TARGET) return report(1, t.games[3].done);
              setMiss(s);
              setTimeout(() => setMiss(""), 450);
              report(0, t.dna.miss(s));
            }}
          >
            {s}
          </button>
        ))}
      </div>
    </>
  );
};

// Salle 2: scrub the 2001 recordings until the burst shows above the noise.
const SPOT = 73;
const noise = (x: number) => {
  const s = Math.sin(x * 12.9898) * 43758.5453;
  return 0.18 + 0.22 * (s - Math.floor(s));
};
const Burst: Play = ({ done, report, t }) => {
  const [v, setV] = useState(done ? SPOT : 8);
  const near = Math.max(0, 1 - Math.abs(v - SPOT) / 22);
  const hit = Math.abs(v - SPOT) <= 1;
  const said = t.burst.read[hit ? 0 : near > 0.55 ? 1 : 2];
  return (
    <>
      <label className="repair__ask" htmlFor="archives-2001">
        {t.burst.ask}
      </label>
      <div className="repair__scope" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => (
          <i key={i} style={{ height: `${(i === 12 ? Math.max(noise(v + i), near ** 3) : noise(v + i)) * 100}%` }} data-hot={i === 12 && hit ? "" : undefined} />
        ))}
      </div>
      <input
        id="archives-2001"
        className="repair__range"
        type="range"
        data-lenis-prevent-horizontal
        min={0}
        max={100}
        value={v}
        aria-valuetext={said}
        onChange={(e) => {
          const x = Number(e.target.value);
          setV(x);
          if (done) return;
          if (Math.abs(x - SPOT) <= 1) report(1, t.games[4].done);
          else report(Math.max(0, 1 - Math.abs(x - SPOT) / 22) * 0.5);
        }}
      />
      <p className="repair__read" aria-hidden="true">
        {said}
      </p>
    </>
  );
};

// Salle 3: the eight telescopes of the 2017 campaign, at six sites.
const SCOPES = ["SPT", "ALMA", "APEX", "LMT", "SMT", "JCMT", "SMA", "IRAM"];
const Scopes: Play = ({ done, report, t }) => {
  const [on, setOn] = useState<boolean[]>(() => SCOPES.map(() => done));
  return (
    <>
      <p className="repair__ask">{t.scopes.ask}</p>
      <div className="repair__grid" role="group" aria-label={t.scopes.group}>
        {SCOPES.map((name, i) => (
          <button
            key={name}
            type="button"
            className="repair__scope-btn"
            aria-pressed={on[i]}
            onClick={() => {
              if (done) return;
              const next = on.map((x, k) => (k === i ? !x : x));
              const n = next.filter(Boolean).length;
              setOn(next);
              report(n / SCOPES.length, n === SCOPES.length ? t.games[5].done : t.scopes.count(n));
            }}
          >
            <b>{name}</b>
            <span>{t.scopes.sites[i]}</span>
          </button>
        ))}
      </div>
    </>
  );
};

// Salle 4: deploy James-Webb in the real order; the buttons are shown shuffled.
const SHOWN = [2, 0, 1];
const Webb: Play = ({ done, report, t }) => {
  const [next, setNext] = useState(done ? 3 : 0);
  const steps = t.webb.steps;
  return (
    <>
      <p className="repair__ask">{t.webb.ask}</p>
      <div className="repair__steps" role="group" aria-label={t.webb.group}>
        {SHOWN.map((k) => (
          <button
            key={k}
            type="button"
            className="repair__step"
            aria-pressed={k < next}
            onClick={() => {
              if (done || k < next) return;
              if (k !== next) return report(next / 3, t.webb.early[next === 0 ? 0 : 1]);
              setNext(k + 1);
              report((k + 1) / 3, k === 2 ? t.games[6].done : t.webb.did(steps[k]));
            }}
          >
            {steps[k]}
          </button>
        ))}
      </div>
    </>
  );
};

const GAMES: Record<number, Play> = { 3: Crispr, 4: Burst, 5: Scopes, 6: Webb };

export const FRAGILE = Object.keys(GAMES).map(Number);

export default function Repair({ lang, stage, done, onMend }: { lang: Lang; stage: number; done: boolean; onMend: (progress: number, say?: string) => void }) {
  const [say, setSay] = useState("");
  const Play = GAMES[stage];
  if (!Play) return null;
  const t = TEXT[lang];
  const report: Report = (progress, line) => {
    onMend(progress, line);
    if (line) setSay(line);
  };
  return (
    <>
      <div className="repair" data-rise>
        <p className="repair__lead">
          <span className="repair__dot" aria-hidden="true" />
          {t.lead(t.games[stage].ask)}
        </p>
        <Play done={done} report={report} t={t} />
      </div>
      <p className="repair__say" data-rise aria-live="polite">
        {say}
      </p>
    </>
  );
}
