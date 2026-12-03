"use client";

import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/content/visit";
import { useNet, type Net } from "@/net";

const TEXT = {
  fr: {
    offline: "Hors ligne. La visite continue : salles, frise et énigmes sont sur votre appareil. Lune répond avec les archives du musée, et votre étoile s'allumera au retour du réseau.",
    degraded: "Réseau faible. La visite est déjà sur votre appareil ; seule Lune peut répondre plus lentement.",
    back: "De retour en ligne. Lune et le ciel des visiteurs sont de nouveau là.",
  },
  en: {
    offline: "Offline. The visit goes on: rooms, timeline and puzzles are on your device. Lune answers from the museum's archives, and your star will light up when the signal returns.",
    degraded: "Weak signal. The visit is already on your device; only Lune may answer more slowly.",
    back: "Back online. Lune and the visitors' sky are here again.",
  },
};

/** Keeps the museum on the device (service worker) and says plainly what the network changes. */
export default function Offline({ lang }: { lang: Lang }) {
  const net = useNet();
  const [back, setBack] = useState(false);
  const prev = useRef<Net>("online");

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => {
          // Scripts and recordings fetched before the worker took over: hand it the list to keep.
          const urls = performance
            .getEntriesByType("resource")
            .map((e) => e.name)
            .filter((u) => u.startsWith(location.origin) && /\/_next\/static\/|\/voice\//.test(u));
          reg.active?.postMessage({ cache: urls });
        })
        .catch(() => undefined);
    } else {
      // A worker left over from a production run would serve stale pages to `next dev`.
      navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
    }
  }, []);

  useEffect(() => {
    const was = prev.current;
    prev.current = net;
    if (net !== "online" || was === "online") return;
    setBack(true);
    const id = setTimeout(() => setBack(false), 5000);
    return () => clearTimeout(id);
  }, [net]);

  const t = TEXT[lang];
  const text = net === "offline" ? t.offline : net === "degraded" ? t.degraded : back ? t.back : "";
  return (
    <p className="net" data-net={net} role="status" aria-live="polite" hidden={!text}>
      <span className="net__dot" aria-hidden="true" />
      {text}
    </p>
  );
}
