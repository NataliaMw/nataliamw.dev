import type { Metadata, Viewport } from "next";
import "./globals.css";
import { asset } from "@/lib/asset";

export const metadata: Metadata = {
  title: "Natalia Mawyin. Chart No. 1, Estero Salado",
  description:
    "Portfolio of Natalia Mawyin, AI engineer and painter from Guayaquil, drawn as a survey chart of the Estero Salado: nine case studies as charted features, each with what failed.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6ecc8",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href={asset("/fonts/imfell-english.woff2")} as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href={asset("/fonts/newsreader-text.woff2")} as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
