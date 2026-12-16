import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: "Sluneční soustava ve 3D",
  description: "Interaktivní planetárium: skutečné polohy planet, přelety kamery, průlet atmosférou Země a česká encyklopedie.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#010207" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="cs" className={archivo.variable}>
      <body>{children}</body>
    </html>
  );
}
