import { ThemeControl } from "~/app/_components/theme-control";
import { WalkApp } from "~/app/_components/walk-app";
import {
  OFFICIAL_MAP_URL,
  OFFICIAL_PAGE_URL,
  places,
  presetRoutes,
  sources,
} from "~/data/itinerary";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const linkClass = `rounded-sm font-medium text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent ${focus}`;

function NewTab() {
  return <span className="sr-only"> (se abre en una pestaña nueva)</span>;
}

const tips = [
  {
    title: "Consultá horarios",
    body: "Clubes, salas, bares y comercios fijan sus propios días y horarios, y cambian. Revisá los canales de cada lugar el mismo día.",
  },
  {
    title: "No des por hecho el acceso",
    body: "Que un lugar figure acá no significa que se pueda entrar. Varias paradas se disfrutan desde la vereda; para funciones o visitas, consultá antes.",
  },
  {
    title: "Los murales cambian",
    body: "Se repintan, se tapan o aparecen nuevos. Lo que encuentres en la pared puede no coincidir con la descripción.",
  },
  {
    title: "Seguí calles reales",
    body: "El mapa es esquemático. Para caminar, usá los enlaces de Google Maps u OpenStreetMap y cruzá por las esquinas.",
  },
];

export default function Home() {
  return (
    <>
      <a
        href="#rutas"
        className="bg-atlanta text-on-atlanta sr-only z-50 rounded-full px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Saltar a las rutas
      </a>

      <header className="bg-hero text-on-hero relative isolate overflow-hidden">
        {/* Franja con los colores de Atlanta: abajo en celular y tableta, a la derecha en escritorio, nunca detrás del texto. */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 -z-10 h-3 bg-[repeating-linear-gradient(135deg,var(--color-club-yellow)_0_18px,var(--color-club-blue)_18px_36px)] lg:inset-y-0 lg:right-0 lg:left-[max(46rem,calc(50%+10rem))] lg:h-auto lg:bg-[repeating-linear-gradient(135deg,var(--color-club-yellow)_0_28px,var(--color-club-blue)_28px_56px)] lg:[mask-image:linear-gradient(to_right,transparent,black_35%)]"
        />
        <div className="mx-auto max-w-6xl px-4 pt-5 pb-12 sm:px-8 sm:pb-14 lg:pb-16">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-atlanta text-xs font-bold tracking-[0.2em] uppercase">
              Buenos Aires · Comuna 15
            </p>
            <div className="bg-hero rounded-full">
              <ThemeControl />
            </div>
          </div>

          <h1 className="font-display mt-8 max-w-2xl text-5xl leading-[0.95] sm:mt-10 sm:text-7xl">
            Villa Crespo{" "}
            <span className="text-atlanta whitespace-nowrap italic">a pie</span>
          </h1>
          <p className="text-on-hero/90 mt-5 max-w-xl text-lg leading-relaxed">
            Rutas para caminar el barrio: tango y cafés notables, salas de
            teatro independiente y el amarillo y azul de Atlanta. Elegí una ruta
            sugerida o armá la tuya con {places.length} lugares verificados en
            fuentes públicas.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#rutas"
              className="bg-atlanta text-on-atlanta focus-visible:outline-atlanta inline-flex min-h-12 items-center rounded-full px-6 font-semibold transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
            >
              Elegí una ruta
            </a>
            <a
              href="#armar"
              className="border-on-hero/50 text-on-hero hover:border-on-hero focus-visible:outline-atlanta inline-flex min-h-12 items-center rounded-full border px-6 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
            >
              Armá tu ruta
            </a>
          </div>

          <p className="text-on-hero/80 mt-7 max-w-xl text-sm leading-relaxed">
            <strong className="text-on-hero font-semibold">
              Antes de salir, consultá los horarios de cada lugar.
            </strong>{" "}
            Acá no los publicamos porque cambian; la propia página oficial
            aconseja revisar los canales de cada uno. {presetRoutes.length}{" "}
            rutas temáticas, sin cuenta ni descargas.
          </p>
        </div>
      </header>

      <main>
        <WalkApp />

        <section aria-labelledby="tips-heading">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
            <h2
              id="tips-heading"
              className="font-display text-fg text-3xl sm:text-4xl"
            >
              Antes de salir
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {tips.map((tip) => (
                <li
                  key={tip.title}
                  className="border-fg/10 bg-surface rounded-2xl border p-5"
                >
                  <h3 className="text-fg font-semibold">{tip.title}</h3>
                  <p className="text-fg/80 mt-2 text-sm leading-relaxed">
                    {tip.body}
                  </p>
                </li>
              ))}
            </ul>
            <p className="text-muted mt-6 max-w-3xl text-sm">
              ¿Querés más? El{" "}
              <a
                href={OFFICIAL_MAP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                mapa oficial de Turismo en Barrios
                <NewTab />
              </a>{" "}
              tiene el circuito completo de Villa Crespo.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="sources-heading"
          className="border-fg/10 bg-surface border-t"
        >
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
            <h2
              id="sources-heading"
              className="font-display text-fg text-3xl sm:text-4xl"
            >
              Fuentes
            </h2>
            <p className="text-muted mt-2 max-w-3xl">
              Las paradas, direcciones y posiciones salen de la{" "}
              <a
                href={OFFICIAL_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                página oficial de Villa Crespo
                <NewTab />
              </a>{" "}
              de la Ciudad de Buenos Aires y de su mapa, contrastadas con las
              fuentes de abajo. Cada dato se atribuye en el texto a la fuente
              que lo dice. Contenido verificado en diciembre de 2026.
            </p>
            <ol className="mt-8 space-y-3">
              {sources.map((source, i) => (
                <li
                  key={source.id}
                  id={`fuente-${i + 1}`}
                  className="target:bg-atlanta/25 grid scroll-mt-6 gap-1 rounded-2xl p-3 sm:grid-cols-[3rem_1fr]"
                >
                  <span className="font-display text-accent text-xl">
                    [{i + 1}]
                  </span>
                  <div className="min-w-0">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${linkClass} break-words`}
                    >
                      {source.title}
                      <NewTab />
                    </a>
                    <p className="text-fg/75 text-sm">{source.publisher}</p>
                    <p className="text-muted mt-1 text-sm">
                      Se usa para: {source.usedFor}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="bg-hero text-on-hero/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-10 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>
            Demo independiente, no afiliada al Gobierno de la Ciudad de Buenos
            Aires ni a ningún lugar de la lista.
          </p>
          <p>Tus rutas y tu progreso se guardan solo en este navegador.</p>
        </div>
      </footer>
    </>
  );
}
