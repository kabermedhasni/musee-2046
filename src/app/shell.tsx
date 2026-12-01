import type { Viewport } from "next";
import { Big_Shoulders, Newsreader } from "next/font/google";
import type { Lang } from "@/content/visit";
import "lenis/dist/lenis.css";
import "./globals.css";

// The page and its <html>, shared by the French (/) and English (/en) root layouts.

// Big Shoulders comes from Chicago's wayfinding signs: museum signage. Newsreader carries the wall texts.
const display = Big_Shoulders({ subsets: ["latin"], variable: "--font-display", axes: ["opsz"], display: "swap" });
const text = Newsreader({ subsets: ["latin"], variable: "--font-text", style: ["normal", "italic"], axes: ["opsz"], display: "swap" });

export const viewport: Viewport = {
  themeColor: "#060a24",
  colorScheme: "dark",
};

export function Shell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    // "calm" is the no-JavaScript reading layout; the engine lifts it once the 3D world is ready.
    // The narrator reads lang to pick its recordings (public/voice/<lang>) and its fallback voice.
    <html lang={lang} className={`${display.variable} ${text.variable} calm booting`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
