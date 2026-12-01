"use client";

import { useState } from "react";
import "./repair.css";

// Each fragile room's memory comes back once the visitor redoes its discovery.
type Report = (progress: number, say?: string) => void;
type Play = (p: { done: boolean; report: Report }) => React.ReactNode;
type Game = { ask: string; done: string; Play: Play };

// Salle 1: find the stretch of DNA the guide RNA is looking for.
const DNA = ["TTAGCA", "CCGATG", "ATTGCC", "GACCTA", "GGTACA", "CTAGGT"];
const TARGET = "GACCTA";
const Crispr: Play = ({ done, report }) => {
  const [miss, setMiss] = useState("");
  return (
    <>
      <p className="repair__ask">
        L&apos;ARN guide cherche <b className="repair__code">{TARGET}</b>. Touchez ce morceau pour que Cas9 coupe.
      </p>
      <div className="repair__row" role="group" aria-label="Brin d'ADN">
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
              if (s === TARGET) return report(1, GAMES[3].done);
              setMiss(s);
              setTimeout(() => setMiss(""), 450);
              report(0, `${s} : l'ARN guide ne s'y accroche pas.`);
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
const Burst: Play = ({ done, report }) => {
  const [v, setV] = useState(done ? SPOT : 8);
  const near = Math.max(0, 1 - Math.abs(v - SPOT) / 22);
  const hit = Math.abs(v - SPOT) <= 1;
  const said = hit ? "Un éclair !" : near > 0.55 ? "Quelque chose approche…" : "Bruit de fond";
  return (
    <>
      <label className="repair__ask" htmlFor="archives-2001">
        Fouillez les enregistrements de 2001 jusqu&apos;à voir l&apos;éclair.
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
        min={0}
        max={100}
        value={v}
        aria-valuetext={said}
        onChange={(e) => {
          const x = Number(e.target.value);
          setV(x);
          if (done) return;
          if (Math.abs(x - SPOT) <= 1) report(1, GAMES[4].done);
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
const SCOPES = [
  ["SPT", "pôle Sud"],
  ["ALMA", "Chili"],
  ["APEX", "Chili"],
  ["LMT", "Mexique"],
  ["SMT", "Arizona"],
  ["JCMT", "Hawaï"],
  ["SMA", "Hawaï"],
  ["IRAM", "Espagne"],
];
const Scopes: Play = ({ done, report }) => {
  const [on, setOn] = useState<boolean[]>(() => SCOPES.map(() => done));
  return (
    <>
      <p className="repair__ask">Allumez les huit radiotélescopes : plus la Terre participe, plus l&apos;image est nette.</p>
      <div className="repair__grid" role="group" aria-label="Radiotélescopes">
        {SCOPES.map(([name, site], i) => (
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
              report(n / SCOPES.length, n === SCOPES.length ? GAMES[5].done : `${n} télescope${n > 1 ? "s" : ""} sur 8.`);
            }}
          >
            <b>{name}</b>
            <span>{site}</span>
          </button>
        ))}
      </div>
    </>
  );
};

// Salle 4: deploy James-Webb in the real order; the buttons are shown shuffled.
const STEPS = ["Déplier le pare-soleil", "Déployer le miroir secondaire", "Ouvrir les ailes du miroir principal"];
const SHOWN = [2, 0, 1];
const Webb: Play = ({ done, report }) => {
  const [next, setNext] = useState(done ? 3 : 0);
  return (
    <>
      <p className="repair__ask">Plié pour tenir dans la fusée, le télescope doit se déployer dans le bon ordre.</p>
      <div className="repair__steps" role="group" aria-label="Déploiement">
        {SHOWN.map((k) => (
          <button
            key={k}
            type="button"
            className="repair__step"
            aria-pressed={k < next}
            onClick={() => {
              if (done || k < next) return;
              if (k !== next) return report(next / 3, next === 0 ? "Trop tôt : sans pare-soleil, le Soleil chaufferait les miroirs." : "Trop tôt : le miroir secondaire se déploie d'abord.");
              setNext(k + 1);
              report((k + 1) / 3, k === 2 ? GAMES[6].done : `${STEPS[k]} : fait.`);
            }}
          >
            {STEPS[k]}
          </button>
        ))}
      </div>
    </>
  );
};

const GAMES: Record<number, Game> = {
  3: { ask: "Coupez l'ADN", done: "Coupé net. L'ADN se recolle, et le souvenir avec lui.", Play: Crispr },
  4: { ask: "Trouvez le signal", done: "Là ! Un éclair de quelques millisecondes, venu d'une autre galaxie.", Play: Burst },
  5: { ask: "Reliez la Terre entière", done: "Huit télescopes, une seule Terre : l'image du trou noir revient.", Play: Scopes },
  6: { ask: "Déployez le télescope", done: "Déployé ! Le miroir d'or s'ouvre sur les premières galaxies.", Play: Webb },
};

export const FRAGILE = Object.keys(GAMES).map(Number);

export default function Repair({ stage, done, onMend }: { stage: number; done: boolean; onMend: (progress: number) => void }) {
  const [say, setSay] = useState("");
  const game = GAMES[stage];
  if (!game) return null;
  const { Play } = game;
  const report: Report = (progress, line) => {
    onMend(progress);
    if (line) setSay(line);
  };
  return (
    <>
      <div className="repair" data-rise>
        <p className="repair__lead">
          <span className="repair__dot" aria-hidden="true" />
          Ce souvenir s&apos;efface. {game.ask} pour le réparer.
        </p>
        <Play done={done} report={report} />
      </div>
      <p className="repair__say" data-rise aria-live="polite">
        {say}
      </p>
    </>
  );
}
