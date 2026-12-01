import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/content/visit";

const MAX_MS = 60_000;
export type MicState = "idle" | "starting" | "recording" | "transcribing";
// One attempt, from button press to text. Cancelling drops it, so its late callbacks know they are stale.
type Take = { abort: AbortController; rec?: MediaRecorder };
const ERRORS = {
  fr: {
    busy: "Trop de demandes à la fois. Réessayez dans un instant.",
    silent: "Je n'ai rien entendu. Réessayez.",
    failed: "La transcription a échoué. Réessayez ou tapez votre question.",
    noMic: "Micro indisponible. Vérifiez l'autorisation du navigateur.",
  },
  en: {
    busy: "Too many requests at once. Try again in a moment.",
    silent: "I didn't hear anything. Try again.",
    failed: "Transcription failed. Try again or type your question.",
    noMic: "Microphone unavailable. Check the browser's permission.",
  },
};

// Records a spoken question and hands back its transcription (src/app/api/transcribe/route.ts).
export function useMic(lang: Lang, onText: (text: string) => void) {
  const e = ERRORS[lang];
  const [state, setState] = useState<MicState>("idle");
  const [error, setError] = useState("");
  const takeRef = useRef<Take | null>(null);

  const end = useCallback((message = "") => {
    takeRef.current = null;
    setState("idle");
    setError(message);
  }, []);

  // Discards the recording: nothing is sent.
  const cancel = useCallback(() => {
    const take = takeRef.current;
    end();
    take?.abort.abort();
    if (take?.rec?.state === "recording") take.rec.stop();
  }, [end]);

  useEffect(() => cancel, [cancel]);

  // First press records, second press stops and transcribes.
  const toggle = async () => {
    const current = takeRef.current;
    if (current) {
      if (current.rec?.state === "recording") current.rec.stop();
      return;
    }
    const take: Take = { abort: new AbortController() };
    takeRef.current = take;
    setState("starting");
    setError("");
    let stream: MediaStream | undefined;
    const release = () => stream?.getTracks().forEach((t) => t.stop()); // turns the browser's mic light off
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (takeRef.current !== take) return release(); // cancelled while the permission prompt was up
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      const limit = setTimeout(() => rec.state === "recording" && rec.stop(), MAX_MS);
      rec.onstop = async () => {
        clearTimeout(limit);
        release();
        if (takeRef.current !== take) return;
        setState("transcribing");
        try {
          const body = new FormData();
          body.set("audio", new Blob(chunks, { type: rec.mimeType }));
          const res = await fetch("/api/transcribe", { method: "POST", body, signal: take.abort.signal });
          const text = await res.text();
          if (takeRef.current !== take) return;
          if (res.status === 429) return end(e.busy);
          if (!res.ok) throw new Error(text);
          end(text ? "" : e.silent);
          if (text) onText(text);
        } catch (err) {
          if (takeRef.current !== take) return;
          console.error("Micro:", err);
          end(e.failed);
        }
      };
      rec.start();
      take.rec = rec;
      setState("recording");
    } catch (err) {
      release();
      if (takeRef.current !== take) return;
      console.warn("Micro:", err); // usually a refused permission, not a bug
      end(e.noMic);
    }
  };

  return { state, error, toggle, cancel };
}
