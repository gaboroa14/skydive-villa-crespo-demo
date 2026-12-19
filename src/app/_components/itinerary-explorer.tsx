"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";

import { RouteMap } from "~/app/_components/route-map";
import {
  getSource,
  sourceNumber,
  type Place,
  type SourceId,
} from "~/data/itinerary";
import {
  buildLegs,
  formatMeters,
  googlePlaceUrl,
  googleWalkingUrl,
  osmPlaceUrl,
  osmWalkingUrl,
  splitRoute,
  type Leg,
} from "~/lib/geo";

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
export const textLink = `rounded-md text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent ${focusRing}`;

interface ItineraryExplorerProps {
  routeName: string;
  places: Place[];
  visited: ReadonlySet<string>;
  storageOk: boolean;
  onToggleVisited: (id: string) => void;
  onResetVisited: (ids: string[]) => void;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Clic izquierdo sin teclas modificadoras: Ctrl/Cmd/Shift-clic conservan su comportamiento nativo. */
export function isPlainClick(event: MouseEvent) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function ItineraryExplorer({
  routeName,
  places,
  visited,
  storageOk,
  onToggleVisited,
  onResetVisited,
}: ItineraryExplorerProps) {
  const legs = useMemo(() => buildLegs(places), [places]);
  const [activeId, setActiveId] = useState(places[0]?.id ?? "");
  /** Activo mientras dura un desplazamiento iniciado por una selección. */
  const lockRef = useRef<{ cleanup: () => void } | null>(null);

  /** La tarjeta más cercana a una línea de lectura al 35 % de la ventana. */
  const nearestCardId = useCallback(() => {
    const line = window.innerHeight * 0.35;
    let best: { id: string; distance: number } | null = null;
    for (const place of places) {
      const el = document.getElementById(place.id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const distance =
        rect.top <= line && rect.bottom >= line
          ? 0
          : Math.min(Math.abs(rect.top - line), Math.abs(rect.bottom - line));
      if (!best || distance < best.distance) best = { id: place.id, distance };
    }
    return best?.id;
  }, [places]);

  const releaseLock = useCallback(
    (recompute: boolean) => {
      const lock = lockRef.current;
      if (!lock) return;
      lock.cleanup();
      lockRef.current = null;
      if (recompute) {
        const id = nearestCardId();
        if (id) setActiveId(id);
      }
    },
    [nearestCardId],
  );

  // Seguir la posición de lectura.
  useEffect(() => {
    const cards = places
      .map((p) => document.getElementById(p.id))
      .filter((el): el is HTMLElement => el !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        if (lockRef.current) return;
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveId(entry.target.id);
        }
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    cards.forEach((card) => observer.observe(card));
    return () => {
      observer.disconnect();
      releaseLock(false);
    };
  }, [places, releaseLock]);

  const selectStop = useCallback(
    (id: string, options: { updateHash?: boolean } = {}) => {
      const card = document.getElementById(id);
      if (!card) return;
      releaseLock(false);
      setActiveId(id);
      if (options.updateHash !== false) {
        const url = new URL(window.location.href);
        url.hash = id;
        window.history.replaceState(window.history.state, "", url);
      }

      // Mantener la selección hasta que termine el desplazamiento; si la persona
      // interrumpe (rueda, toque, teclado), se libera y se elige la tarjeta realmente visible.
      const onInterrupt = () => releaseLock(true);
      const timer = window.setTimeout(() => releaseLock(true), 1500);
      window.addEventListener("wheel", onInterrupt, { passive: true });
      window.addEventListener("touchstart", onInterrupt, { passive: true });
      window.addEventListener("keydown", onInterrupt);
      window.addEventListener("scrollend", onInterrupt);
      lockRef.current = {
        cleanup: () => {
          window.clearTimeout(timer);
          window.removeEventListener("wheel", onInterrupt);
          window.removeEventListener("touchstart", onInterrupt);
          window.removeEventListener("keydown", onInterrupt);
          window.removeEventListener("scrollend", onInterrupt);
        },
      };

      card.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start",
      });
      card
        .querySelector<HTMLElement>("[data-stop-heading]")
        ?.focus({ preventScroll: true });
    },
    [releaseLock],
  );

  // Enlaces directos: abrir la parada indicada en el hash, también con atrás/adelante.
  useEffect(() => {
    const syncFromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (places.some((p) => p.id === id))
        selectStop(id, { updateHash: false });
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [places, selectStop]);

  const handleSelect = useCallback(
    (event: MouseEvent, id: string) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      selectStop(id);
    },
    [selectStop],
  );

  const routeParts = useMemo(() => splitRoute(places), [places]);
  const activeIndex = Math.max(
    0,
    places.findIndex((p) => p.id === activeId),
  );
  const activeStop = places[activeIndex];
  const visitedCount = places.filter((p) => visited.has(p.id)).length;
  const progress = places.length ? (visitedCount / places.length) * 100 : 0;
  const first = places[0];

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] xl:gap-16">
      {/* ---------- Columna de resumen ---------- */}
      <div className="min-w-0 [scrollbar-width:thin] lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:pr-1 lg:pb-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-display text-fg text-2xl sm:text-3xl">
              Mapa del recorrido
            </h3>
            <p className="text-muted mt-1 text-sm">
              Tocá un número para abrir esa parada.
            </p>
          </div>
          {first && (
            <a
              href={`#${first.id}`}
              onClick={(e) => handleSelect(e, first.id)}
              className={`bg-atlanta text-on-atlanta inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold lg:hidden ${focusRing}`}
            >
              Empezar por la parada 1 <span aria-hidden="true">↓</span>
            </a>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 md:items-start lg:grid-cols-1 lg:gap-4">
          <div className="mx-auto w-full max-w-[28rem] min-w-0 lg:order-2 lg:max-w-none">
            <RouteMap
              routeName={routeName}
              places={places}
              activeId={activeId}
              visited={visited}
              onSelect={handleSelect}
            />
          </div>

          <div className="min-w-0 space-y-4 lg:contents">
            {activeStop && (
              <SelectedStopPanel
                stop={activeStop}
                index={activeIndex}
                total={places.length}
                prev={activeIndex > 0 ? legs[activeIndex - 1] : undefined}
                next={legs[activeIndex]}
                onSelect={handleSelect}
              />
            )}

            {/* Progreso */}
            <div className="border-fg/10 bg-surface rounded-2xl border p-4 lg:order-3">
              <div className="flex items-center justify-between gap-3 text-sm">
                <p className="text-fg font-semibold" aria-live="polite">
                  {visitedCount} de {places.length} paradas visitadas
                </p>
                {visitedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onResetVisited(places.map((p) => p.id))}
                    className={`text-accent hover:bg-accent/10 inline-flex min-h-9 items-center rounded-full px-3 text-xs font-semibold ${focusRing}`}
                  >
                    Reiniciar
                  </button>
                )}
              </div>
              <div
                className="bg-fg/10 mt-3 h-2 overflow-hidden rounded-full"
                role="progressbar"
                aria-label="Progreso del recorrido"
                aria-valuemin={0}
                aria-valuemax={places.length}
                aria-valuenow={visitedCount}
              >
                <div
                  className="bg-accent h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-muted mt-2 text-xs">
                {storageOk
                  ? "Se guarda solo en este navegador."
                  : "El progreso vale solo para esta visita (el navegador no permite guardarlo)."}
              </p>
            </div>

            {/* Indicaciones de toda la ruta */}
            <section
              aria-label="Indicaciones a pie de toda la ruta"
              className="border-fg/10 bg-surface rounded-2xl border p-4 lg:order-4"
            >
              <p className="text-fg text-sm font-semibold">
                Indicaciones a pie en Google Maps
              </p>
              <p className="text-muted mt-1 text-xs leading-relaxed">
                Abren un recorrido paso a paso con la dirección exacta de cada
                parada.
                {routeParts.length > 1 &&
                  " La ruta se divide en tramos para que funcione en navegadores de celular."}
              </p>
              <div
                className={`mt-3 grid gap-2 ${routeParts.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}
              >
                {routeParts.map((part) => {
                  const from = part[0]!;
                  const to = part[part.length - 1]!;
                  const fromN = places.indexOf(from) + 1;
                  const toN = places.indexOf(to) + 1;
                  return (
                    <a
                      key={`${from.id}-${to.id}`}
                      href={googleWalkingUrl(part.map((p) => p.mapsQuery))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`bg-fg text-canvas hover:bg-fg/90 flex min-h-12 flex-col justify-center rounded-xl px-3 py-2 transition motion-reduce:transition-none ${focusRing}`}
                    >
                      <span className="text-sm font-semibold">
                        Paradas {fromN}–{toN} <span aria-hidden="true">↗</span>
                      </span>
                      <span className="text-canvas/80 truncate text-xs">
                        {from.name} → {to.name}
                      </span>
                      <span className="sr-only">
                        , indicaciones a pie desde {from.name} hasta {to.name},
                        se abre en una pestaña nueva
                      </span>
                    </a>
                  );
                })}
              </div>
              {routeParts.length > 1 && places.length <= 11 && (
                <a
                  href={googleWalkingUrl(places.map((p) => p.mapsQuery))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-2 inline-flex min-h-10 items-center text-xs font-medium ${textLink}`}
                >
                  Las {places.length} paradas en un solo recorrido (navegador de
                  escritorio) ↗
                  <span className="sr-only">
                    {" "}
                    (se abre en una pestaña nueva)
                  </span>
                </a>
              )}
            </section>

            {/* Índice de paradas */}
            <details className="group border-fg/10 bg-surface rounded-2xl border lg:order-5">
              <summary
                className={`text-fg flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden ${focusRing}`}
              >
                Las {places.length} paradas en orden
                <span
                  aria-hidden="true"
                  className="transition-transform group-open:rotate-180 motion-reduce:transition-none"
                >
                  ▾
                </span>
              </summary>
              <nav
                aria-label="Paradas en orden de recorrido"
                className="px-2 pb-2"
              >
                <ol className="space-y-1">
                  {places.map((place, i) => {
                    const isActive = place.id === activeId;
                    const isVisited = visited.has(place.id);
                    const leg = legs[i];
                    return (
                      <li key={place.id}>
                        <a
                          href={`#${place.id}`}
                          onClick={(e) => handleSelect(e, place.id)}
                          aria-current={isActive ? "location" : undefined}
                          className={`flex min-h-12 items-center gap-3 rounded-xl px-2 py-2 transition-colors motion-reduce:transition-none ${focusRing} ${
                            isActive ? "bg-fg text-canvas" : "hover:bg-fg/5"
                          }`}
                        >
                          <NumberBadge
                            order={i + 1}
                            visited={isVisited}
                            size="sm"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="sr-only">Parada {i + 1}, </span>
                            <span className="block text-sm font-semibold break-words">
                              {place.name}
                            </span>
                            <span
                              className={`block text-xs ${isActive ? "text-canvas/80" : "text-muted"}`}
                            >
                              {place.address}
                            </span>
                          </span>
                          {leg && (
                            <span
                              className={`shrink-0 text-xs tabular-nums ${isActive ? "text-canvas/80" : "text-muted"}`}
                            >
                              <span className="sr-only">, después unos </span>
                              {formatMeters(leg.meters)}
                              <span aria-hidden="true"> ↓</span>
                            </span>
                          )}
                          {isVisited && (
                            <span className="sr-only"> (visitada)</span>
                          )}
                        </a>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </details>
          </div>
        </div>
      </div>

      {/* ---------- Detalle de paradas ---------- */}
      <div className="min-w-0">
        <h3 className="sr-only">Detalle de las paradas</h3>
        <ol>
          {places.map((place, i) => (
            <li
              key={place.id}
              className="[--badge-center:2.25rem] sm:[--badge-center:3.25rem]"
            >
              <StopCard
                place={place}
                order={i + 1}
                isActive={place.id === activeId}
                isVisited={visited.has(place.id)}
                onToggleVisited={() => onToggleVisited(place.id)}
              />
              {legs[i] && <LegConnector leg={legs[i]} toOrder={i + 2} />}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* ---------- Piezas ---------- */

export function NumberBadge({
  order,
  visited,
  size,
}: {
  order: number;
  visited: boolean;
  size: "sm" | "lg";
}) {
  const box =
    size === "lg"
      ? "size-10 rounded-xl font-display text-xl sm:size-12 sm:rounded-2xl sm:text-2xl"
      : "size-8 rounded-full text-sm font-bold";
  const colors = visited
    ? "bg-accent text-on-accent"
    : "bg-atlanta text-on-atlanta";
  return (
    <span
      className={`relative grid shrink-0 place-items-center ${box} ${colors}`}
      aria-hidden="true"
    >
      {order}
      {visited && (
        <span className="bg-surface text-accent ring-accent absolute -right-1 -bottom-1 grid size-4 place-items-center rounded-full text-[10px] leading-none font-bold ring-2">
          ✓
        </span>
      )}
    </span>
  );
}

/** Escritorio: indicaciones de la parada seleccionada, siempre visibles arriba del mapa. */
function SelectedStopPanel({
  stop,
  index,
  total,
  prev,
  next,
  onSelect,
}: {
  stop: Place;
  index: number;
  total: number;
  prev: Leg | undefined;
  next: Leg | undefined;
  onSelect: (event: MouseEvent, id: string) => void;
}) {
  return (
    <section
      aria-labelledby="selected-stop-heading"
      className="border-fg/10 bg-surface hidden rounded-2xl border p-4 lg:order-1 lg:block"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h4
          id="selected-stop-heading"
          className="text-accent text-[11px] font-bold tracking-[0.12em] uppercase"
        >
          Parada seleccionada
        </h4>
        <p className="text-muted text-xs tabular-nums">
          {index + 1} de {total}
        </p>
      </div>
      <p className="font-display text-fg mt-1 text-xl leading-snug">
        <a
          href={`#${stop.id}`}
          onClick={(e) => onSelect(e, stop.id)}
          className={`rounded-md hover:underline ${focusRing}`}
        >
          {stop.name}
        </a>
      </p>
      <p className="text-muted text-sm">{stop.address}</p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {next ? (
          <a
            href={googleWalkingUrl([next.from.mapsQuery, next.to.mapsQuery])}
            target="_blank"
            rel="noopener noreferrer"
            className={`bg-fg text-canvas hover:bg-fg/90 flex min-h-12 flex-col justify-center rounded-xl px-3 py-2 transition motion-reduce:transition-none ${focusRing}`}
          >
            <span className="text-sm font-semibold">
              Ir a la parada {index + 2} <span aria-hidden="true">↗</span>
            </span>
            <span className="text-canvas/80 text-xs">
              Unos {formatMeters(next.meters)}
            </span>
            <span className="sr-only">
              , indicaciones de Google Maps hasta {next.to.name}, se abre en una
              pestaña nueva
            </span>
          </a>
        ) : (
          <p className="bg-atlanta/30 text-fg flex min-h-12 flex-col justify-center rounded-xl px-3 py-2">
            <span className="text-sm font-semibold">Última parada</span>
            <span className="text-fg/75 text-xs">Fin del recorrido</span>
          </p>
        )}
        {prev ? (
          <a
            href={googleWalkingUrl([prev.from.mapsQuery, prev.to.mapsQuery])}
            target="_blank"
            rel="noopener noreferrer"
            className={`border-fg/55 hover:border-fg flex min-h-12 flex-col justify-center rounded-xl border px-3 py-2 transition motion-reduce:transition-none ${focusRing}`}
          >
            <span className="text-fg text-sm font-semibold">
              Desde la parada {index} <span aria-hidden="true">↗</span>
            </span>
            <span className="text-muted text-xs">
              Unos {formatMeters(prev.meters)}
            </span>
            <span className="sr-only">
              , indicaciones de Google Maps desde {prev.from.name}, se abre en
              una pestaña nueva
            </span>
          </a>
        ) : (
          <a
            href={googlePlaceUrl(stop.mapsQuery)}
            target="_blank"
            rel="noopener noreferrer"
            className={`border-fg/55 hover:border-fg flex min-h-12 flex-col justify-center rounded-xl border px-3 py-2 transition motion-reduce:transition-none ${focusRing}`}
          >
            <span className="text-fg text-sm font-semibold">
              Ver el inicio <span aria-hidden="true">↗</span>
            </span>
            <span className="text-muted text-xs">Google Maps</span>
            <span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
        )}
      </div>
      {next && (
        <a
          href={osmWalkingUrl(next.from.position, next.to.position)}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-1 inline-flex min-h-10 items-center text-xs font-medium ${textLink}`}
        >
          Próximo tramo en OpenStreetMap ↗
          <span className="sr-only"> (se abre en una pestaña nueva)</span>
        </a>
      )}
    </section>
  );
}

function StopCard({
  place,
  order,
  isActive,
  isVisited,
  onToggleVisited,
}: {
  place: Place;
  order: number;
  isActive: boolean;
  isVisited: boolean;
  onToggleVisited: () => void;
}) {
  const headingId = `${place.id}-heading`;
  return (
    <article
      id={place.id}
      aria-labelledby={headingId}
      className={`bg-surface scroll-mt-8 rounded-2xl border p-4 transition-[border-color,box-shadow] duration-300 motion-reduce:transition-none sm:rounded-3xl sm:p-7 ${
        isActive
          ? "border-fg/35 shadow-[0_18px_40px_-24px_rgba(19,35,63,0.45)]"
          : "border-fg/10"
      }`}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <NumberBadge order={order} visited={isVisited} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-accent text-xs font-semibold tracking-[0.1em] uppercase">
            Parada {order} · {place.kind}
          </p>
          <h4
            id={headingId}
            data-stop-heading
            tabIndex={-1}
            className={`font-display text-fg mt-1 rounded-sm text-[1.375rem] leading-[1.15] text-balance focus-visible:outline-offset-4 sm:text-[1.75rem] ${focusRing}`}
          >
            {place.name}
          </h4>
          <p className="text-fg/80 mt-2 flex items-start gap-1.5 text-sm">
            <PinIcon />
            <span>
              <span className="font-semibold">{place.address}</span>
              {place.addressNote && (
                <span className="text-muted block">{place.addressNote}</span>
              )}
            </span>
          </p>
        </div>
      </div>

      <p
        className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
          place.access === "venue"
            ? "bg-atlanta/30 text-fg"
            : "bg-accent/10 text-accent"
        }`}
      >
        {place.access === "venue" ? (
          <>
            <ClockIcon /> Consultá días y horarios antes de ir
          </>
        ) : (
          <>
            <EyeIcon /> Al aire libre, se ve desde la calle
          </>
        )}
      </p>

      <p className="text-fg/90 mt-4 text-base leading-7 sm:text-[1.0625rem]">
        {place.summary}
      </p>

      <h5 className="text-fg mt-5 text-xs font-bold tracking-[0.1em] uppercase">
        Qué mirar
      </h5>
      <ul className="mt-2 space-y-2">
        {place.lookFor.map((item) => (
          <li key={item} className="text-fg/85 flex gap-3 text-base leading-6">
            <span
              className="bg-atlanta ring-atlanta/30 mt-2 size-1.5 shrink-0 rounded-full ring-2"
              aria-hidden="true"
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      {place.tip && (
        <aside className="border-accent bg-accent/[0.07] text-fg/85 mt-5 rounded-xl border-l-[3px] px-4 py-3 text-sm leading-relaxed">
          <span className="text-fg font-semibold">Cerca: </span>
          {place.tip}
        </aside>
      )}

      <div className="mt-5 grid grid-cols-2 gap-2 xl:flex xl:flex-wrap xl:items-center">
        <ExternalButton href={googlePlaceUrl(place.mapsQuery)}>
          Google Maps
        </ExternalButton>
        <ExternalButton href={osmPlaceUrl(place.position)}>
          OpenStreetMap
        </ExternalButton>
        {place.programUrl && (
          <ExternalButton href={place.programUrl} wide>
            Cartelera vigente
          </ExternalButton>
        )}
        <button
          type="button"
          onClick={onToggleVisited}
          aria-pressed={isVisited}
          aria-label={`Marcar ${place.name} como visitada`}
          className={`col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition motion-reduce:transition-none xl:ml-auto ${focusRing} ${
            isVisited
              ? "bg-accent text-on-accent hover:bg-accent/90"
              : "border-fg/55 text-fg hover:border-fg border"
          }`}
        >
          <span aria-hidden="true">{isVisited ? "✓" : "○"}</span>
          {isVisited ? "Visitada" : "Marcar como visitada"}
        </button>
      </div>

      <p className="border-fg/10 text-muted mt-5 flex flex-wrap items-center gap-x-1 gap-y-1 border-t pt-4 text-xs">
        <span className="mr-1 font-semibold">Fuentes:</span>
        {place.sources.map((id) => (
          <SourceLink key={id} id={id} />
        ))}
      </p>
    </article>
  );
}

function SourceLink({ id }: { id: SourceId }) {
  const source = getSource(id);
  const n = sourceNumber(id);
  return (
    <a
      href={`#fuente-${n}`}
      aria-label={`Fuente ${n}: ${source.title}, ${source.publisher}`}
      title={`${source.title} (${source.publisher})`}
      className={`text-accent hover:bg-accent/10 inline-flex min-h-7 min-w-7 items-center justify-center rounded-md px-1 font-semibold ${focusRing}`}
    >
      [{n}]
    </a>
  );
}

function LegConnector({ leg, toOrder }: { leg: Leg; toOrder: number }) {
  const label = `desde ${leg.from.name} hasta ${leg.to.name}, se abre en una pestaña nueva`;
  return (
    <div className="relative py-4 pl-[calc(var(--badge-center)+1.25rem)] sm:py-5">
      <span
        className="border-fg/45 absolute inset-y-0 left-[var(--badge-center)] -translate-x-1/2 border-l-2 border-dotted"
        aria-hidden="true"
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm">
        <span className="text-fg/80 basis-full font-semibold sm:basis-auto">
          <WalkIcon /> Unos {formatMeters(leg.meters)} hasta la parada {toOrder}
        </span>
        <a
          href={googleWalkingUrl([leg.from.mapsQuery, leg.to.mapsQuery])}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex min-h-10 items-center px-1 font-medium ${textLink}`}
        >
          Google Maps ↗
          <span className="sr-only">, indicaciones a pie {label}</span>
        </a>
        <a
          href={osmWalkingUrl(leg.from.position, leg.to.position)}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex min-h-10 items-center px-1 font-medium ${textLink}`}
        >
          OpenStreetMap ↗
          <span className="sr-only">, indicaciones a pie {label}</span>
        </a>
      </div>
    </div>
  );
}

export function ExternalButton({
  href,
  children,
  wide = false,
}: {
  href: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`border-fg/55 text-fg hover:border-fg hover:bg-fg/[0.04] inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition motion-reduce:transition-none sm:px-4 ${wide ? "col-span-2" : ""} ${focusRing}`}
    >
      {children}
      <ExternalIcon />
      <span className="sr-only">(se abre en una pestaña nueva)</span>
    </a>
  );
}

export function ExternalIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-3.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path
        d="M6 3h7v7M13 3 5 11M11 9v4H3V5h4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="text-accent mt-0.5 size-4 shrink-0"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 1.5a4.75 4.75 0 0 0-4.75 4.75c0 3.4 4.1 7.7 4.28 7.88a.65.65 0 0 0 .94 0c.18-.18 4.28-4.48 4.28-7.88A4.75 4.75 0 0 0 8 1.5Zm0 6.6a1.85 1.85 0 1 1 0-3.7 1.85 1.85 0 0 1 0 3.7Z" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.8V8l2.2 1.4" strokeLinecap="round" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
      <circle cx="8" cy="8" r="2" />
    </svg>
  );
}

function WalkIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="mr-1 inline size-4 -translate-y-px"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="9" cy="2.5" r="1.5" />
      <path d="M7.6 5.2 5.4 6.6a.8.8 0 0 0-.36.55l-.4 2.3a.75.75 0 0 0 1.48.26l.33-1.95.9-.57-.8 3.6-1.86 3.06a.75.75 0 1 0 1.28.78l1.95-3.2.12-.53 1.36 1.53.6 2.47a.75.75 0 1 0 1.46-.36l-.65-2.66a.8.8 0 0 0-.17-.33L9.3 9.94l.5-2.3.42.84c.1.2.27.34.48.4l1.7.5a.75.75 0 1 0 .42-1.44l-1.38-.4-.94-1.88a1.9 1.9 0 0 0-2.9-.46Z" />
    </svg>
  );
}
