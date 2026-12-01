"use client";

import { useEffect, useRef, useState } from "react";
import { ask, suggest, type Msg } from "@/chat/ask";
import { createOrb } from "@/chat/orb";
import { sentences } from "@/chat/speech";
import { useMic } from "@/chat/useMic";
import "./guide.css";

const CHIPS_KEY = "lune-chips";
// First visit: these. Afterwards: the follow-ups Lune proposed last time, remembered in this browser.
const SUGGESTIONS = ["Que s'est-il passé en 2012 ?", "Raconte-moi la salle 6", "Comment marche ce musée ?", "Une invention de 2046 ?"];
const STATUS_TEXT = { idle: "Guide du musée · en ligne", thinking: "Lune réfléchit…", speaking: "Lune répond…" };
type Status = keyof typeof STATUS_TEXT;
const MIC_NOTE = { starting: "Autorisez le micro…", recording: "J'écoute… appuyez à nouveau pour terminer.", transcribing: "Transcription en cours…" };
const THOUGHTS = ["Lune réfléchit", "Elle fouille ses souvenirs de 2046", "Elle consulte les archives du musée", "Elle rassemble ses idées"];

// Waiting for the first word: bouncing moons and a line that changes while the model reasons.
function Thinking() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((x) => (x + 1) % THOUGHTS.length), 2600);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="guide__wait">
      <span className="guide__dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <p key={n} className="guide__thinking">
        {THOUGHTS[n]}
      </p>
    </div>
  );
}

// The model may use **bold** and "- " lists; render just those, everything else stays plain text.
function Rich({ text }: { text: string }) {
  return text
    .replace(/^[-*] /gm, "• ")
    .split(/(\*\*[^*\n]+\*\*)/)
    .map((part, i) => (part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part));
}

export default function Guide() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [draft, setDraft] = useState("");
  const [hello, setHello] = useState(false);
  const [chips, setChips] = useState(SUGGESTIONS);
  const [reading, setReading] = useState<number | null>(null); // index of the answer being read aloud
  // Holding the utterances also stops Chrome from garbage-collecting them before their end event.
  const speechRef = useRef<SpeechSynthesisUtterance[]>([]);
  const turnRef = useRef(0);
  const orbRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const floatRef = useRef<HTMLSpanElement>(null);
  const rippleRef = useRef<HTMLSpanElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  // Dictated text lands in the box, so the visitor can correct it before sending.
  const mic = useMic((text) => {
    setDraft((d) => (d.trim() ? `${d.trim()} ${text}` : text).slice(0, 2000));
    inputRef.current?.focus();
  });
  // What the animation loop reads every frame, without re-rendering.
  const live = useRef({ hover: false, boop: -1e9, status: "idle" as Status, hello: false, reading: false });

  useEffect(() => {
    live.current.status = status;
    live.current.hello = hello;
    live.current.reading = reading !== null;
  }, [status, hello, reading]);

  // The browser keeps talking after a reload unless told to stop.
  useEffect(() => {
    const hush = () => window.speechSynthesis?.cancel();
    window.addEventListener("pagehide", hush);
    return () => {
      window.removeEventListener("pagehide", hush);
      hush();
    };
  }, []);

  // The living orb: gaze follows the pointer, blinks, wanders when idle, leans toward a close cursor.
  useEffect(() => {
    const canvas = canvasRef.current!;
    const float = floatRef.current!;
    const orb = createOrb(canvas);
    if (!orb) {
      orbRef.current?.classList.add("is-flat");
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ptr = { x: 0, y: 0, last: -1e9, inside: false };
    const onMove = (e: PointerEvent) => {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.last = performance.now();
      ptr.inside = true;
    };
    const onLeave = () => (ptr.inside = false);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    const s = { lx: 0, ly: 0, open: 1, happy: 0, e: 0.15, think: 0, phase: 0, mx: 0, my: 0 };
    let blinkAt = performance.now() + 2200;
    let wander: [number, number] = [0, 0];
    let wanderAt = 0;
    let prev = performance.now();
    let raf = 0;
    const ease = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;
      const L = live.current;
      const r = canvas.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const thinking = L.status === "thinking" ? 1 : 0;
      const speaking = L.status === "speaking" || L.reading ? 1 : 0;

      let tx = 0;
      let ty = 0;
      let near = 0;
      let dir: [number, number] = [0, 0];
      const idle = !ptr.inside || now - ptr.last > 4000;
      if (!idle) {
        const dx = ptr.x - cx;
        const dy = cy - ptr.y;
        const dist = Math.hypot(dx, dy) || 1;
        const k = Math.min(dist / 260, 1);
        dir = [dx / dist, dy / dist];
        tx = dir[0] * k;
        ty = dir[1] * k;
        near = Math.max(0, 1 - dist / 220);
      } else if (!reduce) {
        if (now > wanderAt) {
          wander = Math.random() < 0.3 ? [0, 0] : [Math.random() * 1.2 - 0.6, Math.random() * 0.8 - 0.3];
          wanderAt = now + 1200 + Math.random() * 2600;
        }
        [tx, ty] = wander;
      }
      if (thinking && !reduce) [tx, ty] = [Math.sin(now / 600) * 0.6, 0.55]; // pondering, eyes up

      let blink = 1;
      if (now > blinkAt) {
        const k = (now - blinkAt) / 150;
        if (k >= 1) blinkAt = now + (Math.random() < 0.18 ? 90 : 1800 + Math.random() * 4200);
        else blink = Math.abs(1 - 2 * k);
      }
      const boop = Math.max(0, 1 - (now - L.boop) / 900);
      const happyT = (L.hover || L.hello || boop > 0 ? 1 : 0) * (1 - thinking);
      const openT = thinking ? 0.7 : 1 + near * 0.22;
      const eT = 0.15 + near * 0.25 + (L.hover ? 0.3 : 0) + thinking * 0.85 + speaking * 0.55 + boop * 0.5;

      s.lx = ease(s.lx, tx, 9, dt);
      s.ly = ease(s.ly, ty, 9, dt);
      s.happy = ease(s.happy, happyT, 10, dt);
      s.open = ease(s.open, openT, 10, dt);
      s.e = ease(s.e, Math.min(eT, 1), 4, dt);
      s.think = ease(s.think, thinking, 3, dt);
      s.phase += dt * (reduce ? 0.04 : 0.18 + s.e * 0.5);
      // Leans a few pixels toward a close cursor, and floats.
      s.mx = ease(s.mx, dir[0] * near * 9, 8, dt);
      s.my = ease(s.my, -dir[1] * near * 9, 8, dt);
      const bob = reduce ? 0 : Math.sin(now / 900) * 3;
      float.style.transform = `translate(${s.mx.toFixed(2)}px, ${(s.my + bob).toFixed(2)}px)`;

      const talk = speaking && !reduce ? 0.14 * (0.5 + 0.5 * Math.sin(now / 65)) : 0;
      orb.draw({ t: reduce ? 0 : now / 1000, s: s.phase, look: [s.lx, s.ly], open: s.open * blink * (1 - talk), happy: s.happy, e: s.e, think: s.think });
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // A one-time hello per visit, once the boot veil has lifted.
  useEffect(() => {
    try {
      if (sessionStorage.getItem("lune-hello")) return;
      sessionStorage.setItem("lune-hello", "1");
    } catch {}
    const show = setTimeout(() => setHello(true), 4500);
    const hide = setTimeout(() => setHello(false), 12000);
    return () => (clearTimeout(show), clearTimeout(hide));
  }, []);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [msgs]);

  const stopReading = () => {
    speechRef.current = [];
    window.speechSynthesis?.cancel();
    setReading(null);
  };

  const readAloud = (i: number, text: string) => {
    stopReading();
    if (reading === i) return;
    mic.cancel(); // the mic would record Lune's own voice
    const queue = sentences(text).map((s) => {
      const u = new SpeechSynthesisUtterance(s);
      u.lang = "fr-FR"; // shortcut: French voice even for other languages; detect the language if visitors use them
      return u;
    });
    if (!queue.length) return;
    speechRef.current = queue;
    for (const u of queue) {
      // Cancelled utterances report late; ignore any that no longer belong to the current reading.
      u.onend = () => speechRef.current === queue && u === queue.at(-1) && stopReading();
      u.onerror = () => speechRef.current === queue && stopReading();
      window.speechSynthesis.speak(u);
    }
    setReading(i);
  };

  const toggle = (next = !open) => {
    if (!next) {
      stopReading();
      mic.cancel();
    }
    setOpen(next);
    setHello(false);
    if (next) {
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(CHIPS_KEY) ?? "null");
        if (Array.isArray(saved) && saved.length && saved.every((x) => typeof x === "string")) setChips(saved);
      } catch {}
    }
    if (next) setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 120);
    else orbRef.current?.focus({ preventScroll: true });
  };

  const boop = () => {
    live.current.boop = performance.now();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    rippleRef.current?.animate(
      [
        { transform: "scale(0.7)", opacity: 0.9 },
        { transform: "scale(1.9)", opacity: 0 },
      ],
      { duration: 750, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
    canvasRef.current?.animate(
      [{ transform: "scale(1)" }, { transform: "scale(0.86, 0.9)" }, { transform: "scale(1.07, 1.03)" }, { transform: "scale(1)" }],
      { duration: 620, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" },
    );
  };

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || status !== "idle") return;
    stopReading();
    mic.cancel();
    const history: Msg[] = [...msgs, { role: "user", content: q }];
    setMsgs([...history, { role: "assistant", content: "" }]);
    setDraft("");
    setStatus("thinking");
    const turn = ++turnRef.current;
    const ac = new AbortController();
    abortRef.current = ac;
    // A reset mid-answer empties the list; then there is nothing left to patch.
    const patch = (fn: (s: string) => string) =>
      setMsgs((m) => (m.at(-1)?.role === "assistant" ? [...m.slice(0, -1), { role: "assistant", content: fn(m.at(-1)!.content) }] : m));
    // Typewriter: the network delivers text in bursts; the reveal writes it out at a steady pace that
    // speeds up when it falls behind, so it never lags far after the stream ends.
    let full = "";
    let shown = 0;
    let ended = false;
    const reveal = new Promise<void>((done) => {
      let prev = performance.now();
      const step = (now: number) => {
        const dt = Math.min((now - prev) / 1000, 1); // background tabs tick ~1/s; let them catch up
        prev = now;
        const backlog = full.length - shown;
        if (backlog > 0) {
          shown = Math.min(full.length, shown + Math.max(45, backlog * 2.5) * dt);
          const s = full.slice(0, Math.floor(shown));
          patch(() => s);
        }
        if (ac.signal.aborted || (ended && shown >= full.length)) return done();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    let failed = "";
    try {
      for await (const chunk of ask(history, ac.signal)) {
        setStatus("speaking");
        full += chunk;
      }
    } catch (err) {
      if (!ac.signal.aborted) {
        console.error("Lune:", err);
        failed = (err as Error).message || "La connexion avec 2046 s'est interrompue.";
      }
    } finally {
      ended = true;
      await reveal;
      patch((c) => c || (failed ? `${failed} Réessayez dans un instant.` : "Réponse interrompue."));
      setStatus("idle");
      abortRef.current = null;
    }
    // Then fresh quick questions from this answer, for the welcome screen next time (ignored if a newer turn started).
    if (!full.trim() || failed || ac.signal.aborted) return;
    const list = await suggest([...history, { role: "assistant", content: full }]);
    if (!list.length || turn !== turnRef.current) return;
    setChips(list);
    try {
      localStorage.setItem(CHIPS_KEY, JSON.stringify(list));
    } catch {}
  };

  const reset = () => {
    abortRef.current?.abort();
    stopReading();
    mic.cancel();
    turnRef.current++;
    setMsgs([]);
    inputRef.current?.focus();
  };

  const busy = status !== "idle";
  const last = msgs.length - 1;

  return (
    <div className="guide">
      <p className={`guide__hello${hello && !open ? " is-on" : ""}`} aria-hidden="true" onClick={() => toggle(true)}>
        Bonsoir ! Je suis <strong>Lune</strong>, votre guide. Une question sur le musée ?
      </p>

      <button
        ref={orbRef}
        type="button"
        className={`guide__orb${open ? " is-open" : ""}`}
        aria-label={open ? "Fermer Lune, le guide du musée" : "Parler à Lune, le guide du musée"}
        aria-expanded={open}
        aria-controls="lune"
        onClick={() => toggle()}
        onPointerDown={boop}
        onPointerEnter={() => (live.current.hover = true)}
        onPointerLeave={() => (live.current.hover = false)}
      >
        <span ref={floatRef} className="guide__float">
          <span className="guide__scale">
            <canvas ref={canvasRef} aria-hidden="true" />
            <span ref={rippleRef} className="guide__ripple" aria-hidden="true" />
          </span>
        </span>
      </button>

      <section
        id="lune"
        className={`guide__panel${open ? " is-open" : ""}`}
        data-status={status}
        role="dialog"
        aria-label="Lune, guide du musée"
        aria-hidden={!open}
        inert={!open}
        data-lenis-prevent
        onKeyDown={(e) => e.key === "Escape" && toggle(false)}
      >
        <header className="guide__head" style={{ "--i": 0 } as React.CSSProperties}>
          <span className="guide__mini" aria-hidden="true" />
          <div className="guide__who">
            <h2 className="guide__name">Lune</h2>
            <p className="guide__status">{STATUS_TEXT[status]}</p>
          </div>
          <button type="button" className="guide__icon" aria-label="Nouvelle conversation" title="Nouvelle conversation" onClick={reset} disabled={!msgs.length}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" />
            </svg>
          </button>
          <button type="button" className="guide__icon guide__icon--close" aria-label="Fermer" onClick={() => toggle(false)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        <div ref={logRef} className="guide__log" role="log" aria-live="polite" aria-busy={busy} style={{ "--i": 1 } as React.CSSProperties}>
          {msgs.length === 0 ? (
            <div className="guide__empty">
              <p className="guide__eyebrow">Guide du musée</p>
              <h3>Bonsoir, voyageur du temps.</h3>
              <p>Posez-moi vos questions sur les salles, les dates ou les inventions de 2046.</p>
              <div className="guide__chips">
                {chips.map((s, i) => (
                  <button key={s} type="button" className="guide__chip" style={{ "--i": i } as React.CSSProperties} onClick={() => send(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            msgs.map((m, i) =>
              m.role === "user" ? (
                <p key={i} className="guide__msg guide__msg--user">
                  {m.content}
                </p>
              ) : (
                <div key={i} className="guide__msg guide__msg--ai">
                  <span className="guide__mini guide__mini--s" aria-hidden="true" />
                  {i === last && status === "thinking" ? (
                    <Thinking />
                  ) : (
                    <p>
                      <Rich text={m.content} />
                      {i === last && status === "speaking" && <span className="guide__caret" aria-hidden="true" />}
                    </p>
                  )}
                  {m.content && !(i === last && busy) && "speechSynthesis" in window && (
                    <button type="button" className="guide__listen" onClick={() => readAloud(i, m.content)}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        {reading === i ? <rect x="7" y="7" width="10" height="10" rx="2" /> : <path d="M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 0 1 0 7" />}
                      </svg>
                      {reading === i ? "Arrêter" : "Écouter"}
                    </button>
                  )}
                </div>
              ),
            )
          )}
        </div>

        <form
          className="guide__composer"
          style={{ "--i": 2 } as React.CSSProperties}
          onSubmit={(e) => {
            e.preventDefault();
            if (busy) abortRef.current?.abort();
            else send(draft);
          }}
        >
          <div className="guide__field">
            <label htmlFor="lune-q" className="sr-only">
              Votre question à Lune
            </label>
            <textarea
              ref={inputRef}
              id="lune-q"
              rows={1}
              maxLength={2000}
              value={draft}
              placeholder="Demandez n'importe quoi à Lune…"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send(draft);
                }
              }}
            />
            <button
              type="button"
              className={`guide__mic${mic.state === "recording" ? " is-recording" : ""}`}
              aria-label={mic.state === "recording" ? "Arrêter l'enregistrement" : "Dicter une question"}
              onClick={() => {
                stopReading();
                mic.toggle();
              }}
              disabled={mic.state === "starting" || mic.state === "transcribing"}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {mic.state === "recording" ? <rect x="7" y="7" width="10" height="10" rx="2" /> : <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" />}
              </svg>
            </button>
            <button type="submit"className={`guide__send${busy ? " is-stop" : ""}`} aria-label={busy ? "Arrêter la réponse" : "Envoyer"} disabled={!busy && !draft.trim()}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {busy ? <rect x="7" y="7" width="10" height="10" rx="2" /> : <path d="M12 19V5M6 11l6-6 6 6" />}
              </svg>
            </button>
          </div>
          <p className="guide__note" role="status">
            {mic.state !== "idle" ? MIC_NOTE[mic.state] : mic.error || "Lune peut se tromper : vérifiez les faits importants. La voix dictée est envoyée à Groq."}
          </p>
        </form>
      </section>
    </div>
  );
}
