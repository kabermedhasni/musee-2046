import type { Metadata } from "next";
import { Shell } from "../shell";

export { viewport } from "../shell";

export const metadata: Metadata = {
  title: "Museum 2046, Humanity's achievements",
  description: "A journey through space and time across forty years of discoveries, inventions and human adventures, from 2006 to 2046.",
  openGraph: {
    title: "Museum 2046, Humanity's achievements",
    description: "Type anything, leave for 2046 and visit the museum of Humanity's achievements.",
    locale: "en_GB",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <Shell lang="en">{children}</Shell>;
}
