import type { Metadata } from "next";
import { Shell } from "../shell";

export { viewport } from "../shell";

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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <Shell lang="fr">{children}</Shell>;
}
