import "~/styles/globals.css";

import { type Metadata, type Viewport } from "next";
import { Fraunces, Geist } from "next/font/google";

import { THEME_STORAGE_KEY } from "~/lib/storage";

export const metadata: Metadata = {
  title: "Villa Crespo a pie · Rutas para caminar el barrio",
  description:
    "Rutas autoguiadas para caminar Villa Crespo, Buenos Aires: cultural, teatral y deportiva, más un armador de rutas propias. Paradas verificadas con fuentes públicas y enlaces a indicaciones a pie.",
  openGraph: {
    title: "Villa Crespo a pie",
    description:
      "Rutas autoguiadas por Villa Crespo, Buenos Aires: cultural, teatral, deportiva o armada por vos. Con fuentes e indicaciones a pie.",
    type: "website",
    locale: "es_AR",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#501d38" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1222" },
  ],
};

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  style: ["normal", "italic"],
});

/** Applies the saved (or system) theme before first paint, avoiding a flash of the wrong theme. */
const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});var d=t==="dark"||((t!=="light")&&window.matchMedia("(prefers-color-scheme: dark)").matches);var e=document.documentElement;e.classList.toggle("dark",d);e.style.colorScheme=d?"dark":"light";}catch(_){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="es-AR"
      className={`${geist.variable} ${fraunces.variable} scroll-smooth motion-reduce:scroll-auto`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-canvas text-fg font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
