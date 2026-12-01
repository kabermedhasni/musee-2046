import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Newsreader } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";

// Big Shoulders comes from Chicago's wayfinding signs: museum signage. Newsreader carries the wall texts.
const display = Big_Shoulders({ subsets: ["latin"], variable: "--font-display", axes: ["opsz"], display: "swap" });
const text = Newsreader({ subsets: ["latin"], variable: "--font-text", style: ["normal", "italic"], axes: ["opsz"], display: "swap" });

export const metadata: Metadata = {
  title: "Musée 2046, les réussites de l'Humanité",
  description: "Un voyage dans l'espace et le temps à travers quarante ans de découvertes, d'inventions et d'aventures humaines, de 2006 à 2046.",
  openGraph: {
    title: "Musée 2046, les réussites de l'Humanité",
    description: "Écrivez n'importe quoi, partez en 2046 et visitez le musée des réussites de l'Humanité.",
    locale: "fr_FR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#060a24",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // "calm" is the no-JavaScript reading layout; the engine lifts it once the 3D world is ready.
    <html lang="fr" className={`${display.variable} ${text.variable} calm booting`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
