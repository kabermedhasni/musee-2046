"use client";

import { useSyncExternalStore } from "react";

export type Net = "online" | "degraded" | "offline";

// One probe for the whole page, shared by every component that asks.
// navigator.onLine stays true on a phone with no signal (in a tunnel, say), so ask the server itself:
// no answer is offline, a slow one is a weak signal. HEAD is never served by the service worker.
let state: Net = "online";
const listeners = new Set<() => void>();
const set = (next: Net) => {
  if (next === state) return;
  state = next;
  listeners.forEach((l) => l());
};

async function probe() {
  if (!navigator.onLine) return set("offline");
  const t0 = performance.now();
  try {
    await fetch("/", { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(6000) });
    set(performance.now() - t0 > 2500 ? "degraded" : "online");
  } catch {
    set("offline");
  }
}

let started = false;
function start() {
  if (started) return;
  started = true;
  probe();
  setInterval(probe, 10000);
  addEventListener("online", probe);
  addEventListener("offline", () => set("offline"));
}

export function useNet(): Net {
  return useSyncExternalStore(
    (l) => {
      start();
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => "online",
  );
}

/** Ask the server again now, e.g. right after a request failed. */
export const recheck = () => probe();
