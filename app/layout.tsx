import type { Metadata } from "next";
import localFont from "next/font/local";
import { loadSite } from "@/lib/site";
import "./globals.css";

// Archivo, with its width axis: the section headings use a slightly wider cut.
const archivo = localFont({
  src: [
    { path: "./fonts/archivo-latin-wdth-normal.woff2", style: "normal" },
    { path: "./fonts/archivo-latin-wdth-italic.woff2", style: "italic" },
  ],
  variable: "--font-archivo",
  weight: "100 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

const site = loadSite();

export const metadata: Metadata = {
  metadataBase: new URL("https://www.tanyaradzwagozhora.com"),
  title: "Tanyaradzwa Gozhora",
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: "Tanyaradzwa Gozhora",
    description: site.description,
    type: "website",
    url: "/",
  },
};

// Runs before the page is drawn, so the saved theme never flashes the wrong colours.
const setTheme = `(function(){var t;try{t=localStorage.getItem("theme")}catch(e){}if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" className={archivo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: setTheme }} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
