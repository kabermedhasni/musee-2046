"use client";

import { useEffect, useRef, useState } from "react";
import { ask, suggest, type Msg } from "@/chat/ask";
import { offlineAnswer } from "@/chat/offline";
import { recheck, useNet } from "@/net";
import { createOrb } from "@/chat/orb";
import { sentences } from "@/chat/speech";
import { bestVoice } from "@/audio/script";
import { useMic } from "@/chat/useMic";
import { placesOf, type Lang } from "@/content/visit";
import "./guide.css";

type Status = "idle" | "thinking" | "speaking";
const TEXT = {
  fr: {
    voice: "fr-FR",
    // First visit: these. Afterwards: the follow-ups Lune proposed last time, remembered in this browser.
    chips: ["Que s'est-il passé en 2012 ?", "Raconte-moi la salle 6", "Comment marche ce musée ?", "Une invention de 2046 ?"],
    // Two questions about the part of the visit in view, ahead of the remembered ones. Keys are the plan's stops.
    rooms: {
      3: ["Comment Cas9 trouve-t-il sa cible ?", "Qui a découvert CRISPR ?"],
      4: ["C'est quoi un sursaut radio rapide ?", "D'où viennent ces éclairs ?"],
      5: ["Comment photographier un trou noir ?", "Pourquoi relier des télescopes ?"],
      6: ["Pourquoi James-Webb voit-il si loin ?", "À quoi sert le pare-soleil ?"],
      7: ["Quelle réussite a tout changé ?", "Raconte-moi les vaccins à ARN"],
      9: ["Qu'est-ce qui est vrai, ou fictif ?", "Pourquoi un passage vers 2046 ?"],
      10: ["Raconte-moi le frigo d'argile", "Ces inventions existeront-elles ?"],
      11: ["Comment la Terre a-t-elle tenu bon ?", "C'est quoi l'anneau en orbite ?"],
      12: ["Comment allumer mon étoile ?", "C'est quoi le ciel des visiteurs ?"],
    } as Record<number, string[]>,
    hint: ["Bloqué ? ", "Lune", " a un indice pour vous."],
    hintAsk: "Un indice pour réparer ce souvenir ?",
    goto: (name: string) => `Y aller : ${name}`,
    offline: "Guide du musée · hors ligne, archives seulement",
    status: { idle: "Guide du musée · en ligne", thinking: "Lune réfléchit…", speaking: "Lune répond…" },
    mic: { starting: "Autorisez le micro…", recording: "J'écoute… appuyez à nouveau pour terminer.", transcribing: "Transcription en cours…" },
    thoughts: ["Lune réfléchit", "Elle fouille ses souvenirs de 2046", "Elle consulte les archives du musée", "Elle rassemble ses idées"],
    hello: ["Bonsoir ! Je suis ", ", votre guide. Une question sur le musée ?"],
    orb: ["Parler à Lune, le guide du musée", "Fermer Lune, le guide du musée"],
    panel: "Lune, guide du musée",
    reset: "Nouvelle conversation",
    close: "Fermer",
    eyebrow: "Guide du musée",
    welcome: "Bonsoir, voyageur du temps.",
    intro: "Posez-moi vos questions sur les salles, les dates ou les inventions de 2046.",
    listen: ["Écouter", "Arrêter"],
    label: "Votre question à Lune",
    placeholder: "Demandez n'importe quoi à Lune…",
    dictate: ["Dicter une question", "Arrêter l'enregistrement"],
    send: ["Envoyer", "Arrêter la réponse"],
    note: "Lune peut se tromper : vérifiez les faits importants. La voix dictée est envoyée à Groq.",
    // The server's own message is French: shown as is.
    lost: (message: string) => `${message || "La connexion avec 2046 s'est interrompue."} Réessayez dans un instant.`,
    cut: "Réponse interrompue.",
  },
  en: {
    voice: "en-GB",
    chips: ["What happened in 2012?", "Tell me about room 6", "How does this museum work?", "An invention from 2046?"],
    rooms: {
      3: ["How does Cas9 find its target?", "Who discovered CRISPR?"],
      4: ["What is a fast radio burst?", "Where do these flashes come from?"],
      5: ["How do you photograph a black hole?", "Why link telescopes together?"],
      6: ["Why does Webb see so far?", "What is the sunshield for?"],
      7: ["Which achievement changed everything?", "Tell me about mRNA vaccines"],
      9: ["What is real, and what is fiction?", "Why a passage to 2046?"],
      10: ["Tell me about the clay fridge", "Will these inventions exist?"],
      11: ["How did the Earth hold on?", "What is the ring in orbit?"],
      12: ["How do I light my star?", "What is the visitors' sky?"],
    } as Record<number, string[]>,
    hint: ["Stuck? ", "Lune", " has a hint for you."],
    hintAsk: "A hint to repair this memory?",
    goto: (name: string) => `Go to: ${name}`,
    offline: "Museum guide · offline, archives only",
    status: { idle: "Museum guide · online", thinking: "Lune is thinking…", speaking: "Lune is answering…" },
    mic: { starting: "Allow the microphone…", recording: "Listening… tap again to finish.", transcribing: "Transcribing…" },
    thoughts: ["Lune is thinking", "She is searching her memories of 2046", "She is checking the museum archives", "She is gathering her thoughts"],
    hello: ["Good evening! I'm ", ", your guide. Any questions about the museum?"],
    orb: ["Talk to Lune, the museum guide", "Close Lune, the museum guide"],
    panel: "Lune, museum guide",
    reset: "New conversation",
    close: "Close",
    eyebrow: "Museum guide",
    welcome: "Good evening, time traveller.",
    intro: "Ask me about the rooms, the dates or the inventions of 2046.",
    listen: ["Listen", "Stop"],
    label: "Your question for Lune",
    placeholder: "Ask Lune anything…",
    dictate: ["Dictate a question", "Stop recording"],
    send: ["Send", "Stop the answer"],
    note: "Lune can make mistakes: check important facts. Dictated speech is sent to Groq.",
    lost: () => "The connection with 2046 was lost. Try again in a moment.",
    cut: "Answer interrupted.",
  },
};

// Waiting for the first word: bouncing moons and a line that changes while the model reasons.
function Thinking({ thoughts }: { thoughts: string[] }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((x) => (x + 1) % thoughts.length), 2600);
    return () => clearInterval(id);
  }, [thoughts]);
  return (
    <div className="guide__wait">
      <span className="guide__dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <p key={n} className="guide__thinking">
        {thoughts[n]}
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

export default function Guide({ lang }: { lang: Lang }) {
  const t = TEXT[lang];
  const chipsKey = lang === "fr" ? "lune-chips" : `lune-chips-${lang}`;
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const net = useNet();
  const [draft, setDraft] = useState("");
  const [hello, setHello] = useState(false);
  // Quick questions belong to a language: switching mid-visit brings back that language's own (the conversation stays).
  const [saved, setSaved] = useState<{ lang: Lang; list: string[] } | null>(null);
  const [room, setRoom] = useState<number | null>(null); // the stage in view, kept while flying to the next
  const [hint, setHint] = useState(false); // a visitor stuck on a repair game: Lune offers help
  const chips = [...new Set([...(t.rooms[Math.floor(room ?? -1)] ?? []), ...(saved?.lang === lang ? saved.list : t.chips)])].slice(0, 4);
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
  const panelRef = useRef<HTMLElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  // Dictated text lands in the box, so the visitor can correct it before sending.
  const mic = useMic(lang, (text) => {
    setDraft((d) => (d.trim() ? `${d.trim()} ${text}` : text).slice(0, 2000));
    inputRef.current?.focus();
  });
  // What the animation loop reads every frame, without re-rendering.
  const live = useRef({ hover: false, boop: -1e9, status: "idle" as Status, hello: false, reading: false });

  useEffect(() => {
    live.current.status = status;
    live.current.hello = hello || hint;
    live.current.reading = reading !== null;
  }, [status, hello, hint, reading]);

  // The museum says which room is in view, and when a visitor is stuck on its repair game.
  useEffect(() => {
    const onRoom = (e: Event) => {
      const stage = (e as CustomEvent<number | null>).detail;
      if (stage !== null) setRoom(stage);
    };
    let hide = 0;
    const onHint = () => {
      setHint(true);
      clearTimeout(hide);
      hide = window.setTimeout(() => setHint(false), 14000);
    };
    window.addEventListener("museum-room", onRoom);
    window.addEventListener("lune-hint", onHint);
    return () => {
      clearTimeout(hide);
      window.removeEventListener("museum-room", onRoom);
      window.removeEventListener("lune-hint", onHint);
    };
  }, []);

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

  // On a phone the panel fills the screen. The keyboard shrinks only the visual viewport, so the panel follows
  // it: header and box stay in view instead of the page sliding under the keyboard.
  useEffect(() => {
    const vv = window.visualViewport;
    const panel = panelRef.current;
    if (!open || !vv || !panel) return;
    const fit = () => {
      panel.style.setProperty("--vv-h", `${vv.height}px`);
      panel.style.setProperty("--vv-top", `${vv.offsetTop}px`);
      if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
    };
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
    };
  }, [open]);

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
      u.lang = t.voice; // shortcut: the page's language, even when the visitor writes in another; detect it if visitors do
      u.voice = bestVoice(window.speechSynthesis.getVoices(), u.lang) ?? null;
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
    setHint(false);
    window.dispatchEvent(new CustomEvent("lune-open", { detail: next })); // the museum's sound makes way
    if (next) {
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(chipsKey) ?? "null");
        if (Array.isArray(saved) && saved.length && saved.every((x) => typeof x === "string")) setSaved({ lang, list: saved });
      } catch {}
    }
    // On a touch screen the keyboard would jump up over the opening panel: the visitor taps the box when ready.
    if (next && !window.matchMedia("(pointer: coarse)").matches) setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 120);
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
    let local = false;
    try {
      if (net === "offline") throw new TypeError("offline");
      for await (const chunk of ask(history, lang, room, ac.signal)) {
        setStatus("speaking");
        full += chunk;
      }
    } catch (err) {
      if (ac.signal.aborted) {
        // stopped by the visitor
      } else if (err instanceof TypeError && !full) {
        // No network (fetch itself failed): answer from the museum's texts instead of an error.
        local = true;
        recheck();
        setStatus("speaking");
        full = offlineAnswer(q, lang, room);
      } else {
        console.error("Lune:", err);
        failed = t.lost((err as Error).message);
      }
    } finally {
      ended = true;
      await reveal;
      patch((c) => c || failed || t.cut);
      setStatus("idle");
      abortRef.current = null;
    }
    // Then fresh quick questions from this answer, for the welcome screen next time (ignored if a newer turn started).
    if (!full.trim() || failed || local || ac.signal.aborted) return;
    const list = await suggest([...history, { role: "assistant", content: full }], lang, room);
    if (!list.length || turn !== turnRef.current) return;
    setSaved({ lang, list });
    try {
      localStorage.setItem(chipsKey, JSON.stringify(list));
    } catch {}
  };

  const reset = () => {
    abortRef.current?.abort();
    stopReading();
    mic.cancel();
    turnRef.current++;
    setMsgs([]);
    if (!window.matchMedia("(pointer: coarse)").matches) inputRef.current?.focus();
  };

  const busy = status !== "idle";
  const last = msgs.length - 1;
  const fly = (e: React.MouseEvent<HTMLButtonElement>) => {
    toggle(false);
    window.dispatchEvent(new CustomEvent("lune-goto", { detail: Number(e.currentTarget.dataset.stage) }));
  };
  // A year the visitor asked about that the museum shows: a button flies there.
  const placesAfter = (i: number) => {
    const q = msgs[i - 1]?.role === "user" ? msgs[i - 1].content : "";
    const years = [...new Set(q.match(/\b20[0-4]\d\b/g) ?? [])].map(Number);
    const all = years.flatMap((y) => placesOf(y, lang));
    return all.filter((p, k) => all.findIndex((x) => x.stage === p.stage) === k).slice(0, 3);
  };


  return (
    <div className="guide">
      <p
        className={`guide__hello${(hello || hint) && !open ? " is-on" : ""}${hint ? " guide__hello--hint" : ""}`}
        aria-hidden="true"
        onClick={() => {
          toggle(true);
          if (hint) send(t.hintAsk);
        }}
      >
        {hint ? t.hint[0] : t.hello[0]}
        <strong>Lune</strong>
        {hint ? t.hint[2] : t.hello[1]}
      </p>

      <button
        ref={orbRef}
        type="button"
        className={`guide__orb${open ? " is-open" : ""}${hint && !open ? " is-calling" : ""}`}
        aria-label={t.orb[open ? 1 : 0]}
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
        ref={panelRef}
        id="lune"
        className={`guide__panel${open ? " is-open" : ""}`}
        data-status={status}
        role="dialog"
        aria-label={t.panel}
        aria-hidden={!open}
        inert={!open}
        data-lenis-prevent
        onKeyDown={(e) => e.key === "Escape" && toggle(false)}
      >
        <header className="guide__head" style={{ "--i": 0 } as React.CSSProperties}>
          <span className="guide__mini" aria-hidden="true" />
          <div className="guide__who">
            <h2 className="guide__name">Lune</h2>
            <p className="guide__status">{status === "idle" && net === "offline" ? t.offline : t.status[status]}</p>
          </div>
          <button type="button" className="guide__icon" aria-label={t.reset} title={t.reset} onClick={reset} disabled={!msgs.length}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" />
            </svg>
          </button>
          <button type="button" className="guide__icon guide__icon--close" aria-label={t.close} onClick={() => toggle(false)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        <div ref={logRef} className="guide__log" role="log" aria-live="polite" aria-busy={busy} style={{ "--i": 1 } as React.CSSProperties}>
          {msgs.length === 0 ? (
            <div className="guide__empty">
              <p className="guide__eyebrow">{t.eyebrow}</p>
              <h3>{t.welcome}</h3>
              <p>{t.intro}</p>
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
                    <Thinking thoughts={t.thoughts} />
                  ) : (
                    <p>
                      <Rich text={m.content} />
                      {i === last && status === "speaking" && <span className="guide__caret" aria-hidden="true" />}
                    </p>
                  )}
                  {!(i === last && busy) &&
                    placesAfter(i).map((p) => (
                      <button key={p.stage} type="button" className="guide__goto" data-stage={p.stage} onClick={fly}>
                        {t.goto(p.name)}
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </button>
                    ))}
                  {m.content && !(i === last && busy) && "speechSynthesis" in window && (
                    <button type="button" className="guide__listen" onClick={() => readAloud(i, m.content)}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        {reading === i ? <rect x="7" y="7" width="10" height="10" rx="2" /> : <path d="M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 0 1 0 7" />}
                      </svg>
                      {t.listen[reading === i ? 1 : 0]}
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
              {t.label}
            </label>
            <textarea
              ref={inputRef}
              id="lune-q"
              rows={1}
              maxLength={2000}
              value={draft}
              placeholder={t.placeholder}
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
              aria-label={t.dictate[mic.state === "recording" ? 1 : 0]}
              onClick={() => {
                stopReading();
                mic.toggle();
              }}
              disabled={mic.state === "starting" || mic.state === "transcribing" || (net === "offline" && mic.state === "idle")}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {mic.state === "recording" ? <rect x="7" y="7" width="10" height="10" rx="2" /> : <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" />}
              </svg>
            </button>
            <button type="submit" className={`guide__send${busy ? " is-stop" : ""}`} aria-label={t.send[busy ? 1 : 0]} disabled={!busy && !draft.trim()}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {busy ? <rect x="7" y="7" width="10" height="10" rx="2" /> : <path d="M12 19V5M6 11l6-6 6 6" />}
              </svg>
            </button>
          </div>
          <p className="guide__note" role="status">
            {mic.state !== "idle" ? t.mic[mic.state] : mic.error || t.note}
          </p>
        </form>
      </section>
    </div>
  );
}
