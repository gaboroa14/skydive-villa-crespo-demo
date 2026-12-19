"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

import {
  ExternalIcon,
  focusRing,
  textLink,
} from "~/app/_components/itinerary-explorer";
import {
  places,
  routePlaces,
  themeLabels,
  type ThemeId,
} from "~/data/itinerary";
import {
  buildLegs,
  formatKm,
  formatMeters,
  googleWalkingUrl,
  orderByProximity,
  splitRoute,
  summarizeRoute,
} from "~/lib/geo";
import {
  MAX_CUSTOM_STOPS,
  MAX_ROUTE_NAME,
  MIN_CUSTOM_STOPS,
  type CustomRoute,
} from "~/lib/storage";

export interface BuilderDraft {
  /** Ruta guardada que se está editando, o null si es nueva. */
  editingId: string | null;
  name: string;
  placeIds: string[];
}

interface RouteBuilderProps {
  draft: BuilderDraft;
  onDraftChange: (draft: BuilderDraft) => void;
  customRoutes: CustomRoute[];
  storageOk: boolean;
  selection: string;
  customPrefix: string;
  onSave: (
    name: string,
    placeIds: string[],
  ) => { ok: boolean; route: CustomRoute };
  onOpen: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => boolean;
  /** Empieza una ruta nueva; devuelve false si la persona canceló. */
  onNew: () => boolean;
  /** Cambia cuando el armador pasa a otra ruta. */
  session: number;
}

type Filter = "todas" | ThemeId;
const FILTERS: { value: Filter; label: string }[] = [
  { value: "todas", label: "Todos" },
  { value: "cultural", label: themeLabels.cultural },
  { value: "teatro", label: themeLabels.teatro },
  { value: "deportes", label: themeLabels.deportes },
];

const smallButton = `inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-fg/55 px-3 text-sm font-semibold text-fg transition hover:border-fg disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none ${focusRing}`;
const primaryButton = `inline-flex min-h-11 items-center justify-center rounded-full bg-fg px-5 text-sm font-semibold text-canvas transition hover:bg-fg/90 motion-reduce:transition-none ${focusRing}`;

function countText(n: number) {
  if (n === 0) return "Tu ruta quedó vacía.";
  if (n === 1) return "Ahora tenés 1 parada.";
  return `Ahora tenés ${n} paradas.`;
}

const dateFormat = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function RouteBuilder({
  draft,
  onDraftChange,
  customRoutes,
  storageOk,
  selection,
  customPrefix,
  onSave,
  onOpen,
  onEdit,
  onDelete,
  onNew,
  session,
}: RouteBuilderProps) {
  const uid = useId();
  const [filter, setFilter] = useState<Filter>("todas");
  const [announcement, setAnnouncement] = useState("");
  const [status, setStatus] = useState<{
    tone: "ok" | "error";
    text: string;
    routeId?: string;
  } | null>(null);
  const pendingFocus = useRef<{
    placeId: string;
    action: "up" | "down" | "remove";
  } | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const listHeadingRef = useRef<HTMLHeadingElement>(null);
  const savedHeadingRef = useRef<HTMLHeadingElement>(null);

  // Al cambiar de ruta en el armador, el aviso de guardado anterior ya no aplica.
  useEffect(() => {
    setStatus(null);
  }, [session]);

  const selected = useMemo(() => routePlaces(draft.placeIds), [draft.placeIds]);
  const legs = useMemo(() => buildLegs(selected), [selected]);
  const summary = useMemo(() => summarizeRoute(legs), [legs]);
  const parts = useMemo(
    () => (selected.length >= 2 ? splitRoute(selected) : []),
    [selected],
  );
  const visiblePlaces = useMemo(
    () =>
      filter === "todas"
        ? places
        : places.filter((p) => p.themes.includes(filter)),
    [filter],
  );
  const editing = draft.editingId
    ? customRoutes.find((r) => r.id === draft.editingId)
    : undefined;
  const isFull = selected.length >= MAX_CUSTOM_STOPS;
  const hasDraft = draft.placeIds.length > 0 || draft.name.trim() !== "";

  // Devolver el foco al control correcto después de mover o quitar una parada.
  // Al mover, nunca cae en "Quitar".
  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;
    const item = listRef.current?.querySelector<HTMLElement>(
      `[data-place="${pending.placeId}"]`,
    );
    if (!item) return;
    // Las flechas usan aria-disabled (siguen enfocables): el foco se queda en la flecha
    // usada aunque llegue a un extremo, y otro Enter no hace nada.
    item
      .querySelector<HTMLButtonElement>(`[data-action="${pending.action}"]`)
      ?.focus();
  });

  const update = (placeIds: string[], message: string) => {
    onDraftChange({ ...draft, placeIds });
    setAnnouncement(message);
    setStatus(null);
  };

  const add = (id: string) => {
    if (draft.placeIds.includes(id) || isFull) return;
    const place = places.find((p) => p.id === id);
    update(
      [...draft.placeIds, id],
      `Agregaste ${place?.name}. ${countText(draft.placeIds.length + 1)}`,
    );
  };

  const remove = (id: string, from: "catalog" | "route" = "route") => {
    const index = draft.placeIds.indexOf(id);
    const next = draft.placeIds.filter((p) => p !== id);
    const place = places.find((p) => p.id === id);
    if (from === "route") {
      // Enfocar el botón Quitar de la parada que ocupa su lugar, o el título si no quedan.
      const neighbor = next[Math.min(index, next.length - 1)];
      if (neighbor)
        pendingFocus.current = { placeId: neighbor, action: "remove" };
      else requestAnimationFrame(() => listHeadingRef.current?.focus());
    }
    update(next, `Quitaste ${place?.name}. ${countText(next.length)}`);
  };

  const move = (id: string, delta: -1 | 1) => {
    const index = draft.placeIds.indexOf(id);
    const target = index + delta;
    if (target < 0 || target >= draft.placeIds.length) {
      const place = places.find((p) => p.id === id);
      setAnnouncement(
        `${place?.name} ya es la ${target < 0 ? "primera" : "última"} parada.`,
      );
      return;
    }
    const next = [...draft.placeIds];
    [next[index], next[target]] = [next[target]!, next[index]!];
    pendingFocus.current = { placeId: id, action: delta < 0 ? "up" : "down" };
    const place = places.find((p) => p.id === id);
    update(
      next,
      `${place?.name} ahora es la parada ${target + 1} de ${next.length}.`,
    );
  };

  const sortByProximity = () => {
    const ordered = orderByProximity(selected).map((p) => p.id);
    update(
      ordered,
      "Paradas ordenadas por cercanía, empezando por la primera.",
    );
  };

  const clear = () => {
    if (
      draft.placeIds.length > 0 &&
      !window.confirm("¿Vaciar la lista de paradas?")
    )
      return;
    update([], "Vaciaste la lista de paradas.");
  };

  const save = () => {
    if (selected.length < MIN_CUSTOM_STOPS) {
      setStatus({
        tone: "error",
        text: `Elegí al menos ${MIN_CUSTOM_STOPS} paradas para guardar la ruta.`,
      });
      return;
    }
    const name =
      draft.name.trim() || `Mi ruta ${customRoutes.length + (editing ? 0 : 1)}`;
    const { ok, route } = onSave(name, draft.placeIds);
    setStatus(
      ok
        ? {
            tone: "ok",
            text: editing
              ? `Guardaste los cambios de “${name}” en este dispositivo.`
              : `Guardaste “${name}” en este dispositivo.`,
            routeId: route.id,
          }
        : {
            tone: "error",
            text: "No se pudo guardar: este navegador no permite el almacenamiento local (por ejemplo, en algunos modos privados). La ruta queda disponible solo mientras no recargues la página.",
            routeId: route.id,
          },
    );
  };

  return (
    <div>
      <h2
        id="armar-heading"
        tabIndex={-1}
        className={`font-display text-fg rounded-md text-3xl sm:text-4xl ${focusRing}`}
      >
        Armá tu ruta
      </h2>
      <p className="text-muted mt-2 max-w-2xl">
        Elegí entre los {places.length} lugares registrados, ordenalos como
        quieras y abrí las indicaciones a pie en Google Maps.
      </p>

      <div
        role="note"
        className="border-accent/30 bg-accent/[0.07] text-fg mt-5 flex max-w-3xl gap-3 rounded-2xl border p-4 text-sm leading-relaxed"
      >
        <svg
          viewBox="0 0 20 20"
          className="text-accent mt-0.5 size-5 shrink-0"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M4 3.5A1.5 1.5 0 0 1 5.5 2h9A1.5 1.5 0 0 1 16 3.5v13a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 16.5v-13ZM10 14.2a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />
        </svg>
        <p>
          <strong className="font-semibold">
            Tus rutas se guardan solo en este navegador y dispositivo.
          </strong>{" "}
          No hace falta cuenta: no se suben a ningún servidor ni se sincronizan
          con otros dispositivos. Si borrás los datos del navegador o usás una
          ventana privada, se pierden.
          {!storageOk && (
            <span className="text-accent mt-1 block font-semibold">
              Ahora mismo este navegador no permite guardar: las rutas no se van
              a conservar al recargar.
            </span>
          )}
        </p>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
        {/* ---------- Lugares registrados ---------- */}
        <div className="min-w-0">
          <h3
            id="armar-lugares"
            tabIndex={-1}
            className={`text-fg scroll-mt-4 rounded-md text-lg font-semibold ${focusRing}`}
          >
            1. Elegí los lugares
          </h3>
          <a
            href="#armar-orden"
            className={`bg-fg text-canvas sticky top-2 z-10 mt-3 flex min-h-11 items-center justify-between rounded-full px-4 text-sm font-semibold shadow-lg lg:hidden ${focusRing}`}
          >
            Ver mi ruta ({selected.length}/{MAX_CUSTOM_STOPS})
            <span aria-hidden="true">↓</span>
          </a>
          <fieldset className="mt-3">
            <legend className="sr-only">Filtrar lugares por tema</legend>
            <div className="flex flex-wrap gap-2">
              {FILTERS.map((option) => {
                const checked = filter === option.value;
                return (
                  <label
                    key={option.value}
                    className={`has-[:focus-visible]:outline-accent inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 motion-reduce:transition-none ${
                      checked
                        ? "bg-accent text-on-accent"
                        : "border-fg/55 text-fg hover:border-fg border"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${uid}-filtro`}
                      value={option.value}
                      checked={checked}
                      onChange={() => setFilter(option.value)}
                      className="sr-only"
                    />
                    {option.label}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <ul
            className="divide-fg/10 border-fg/10 bg-canvas/60 @container mt-4 divide-y rounded-2xl border"
            aria-label="Lugares registrados"
          >
            {visiblePlaces.map((place) => {
              const position = draft.placeIds.indexOf(place.id);
              const inRoute = position >= 0;
              return (
                <li
                  key={place.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3 sm:px-4 @xs:flex-nowrap"
                >
                  <div className="min-w-0 flex-1 basis-full @xs:basis-auto">
                    <p className="text-fg font-semibold break-words">
                      {place.name}
                    </p>
                    <p className="text-muted text-xs">
                      {place.kind} · {place.address}
                    </p>
                    <p className="mt-1 flex flex-wrap gap-1">
                      {place.themes.map((t) => (
                        <span
                          key={t}
                          className="bg-fg/[0.07] text-fg/80 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        >
                          {themeLabels[t]}
                        </span>
                      ))}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      inRoute ? remove(place.id, "catalog") : add(place.id)
                    }
                    disabled={!inRoute && isFull}
                    aria-label={
                      inRoute
                        ? `Quitar ${place.name} de tu ruta (ahora es la parada ${position + 1})`
                        : `Agregar ${place.name} a tu ruta`
                    }
                    className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none ${focusRing} ${
                      inRoute
                        ? "bg-accent text-on-accent hover:bg-accent/90"
                        : "border-fg/55 text-fg hover:border-fg border"
                    }`}
                  >
                    {inRoute ? (
                      <>
                        <span aria-hidden="true">✓ {position + 1}</span>
                        <span className="hidden sm:inline" aria-hidden="true">
                          · Quitar
                        </span>
                      </>
                    ) : (
                      <>
                        <span aria-hidden="true">＋</span>
                        <span aria-hidden="true">Agregar</span>
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          {isFull && (
            <p className="text-muted mt-2 text-sm">
              Llegaste al máximo de {MAX_CUSTOM_STOPS} paradas por ruta.
            </p>
          )}
        </div>

        {/* ---------- Tu ruta ---------- */}
        <div className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <div className="border-fg/15 bg-canvas rounded-2xl border p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3
                ref={listHeadingRef}
                id="armar-orden"
                tabIndex={-1}
                className={`text-fg scroll-mt-4 rounded-md text-lg font-semibold ${focusRing}`}
              >
                2. Ordená tu ruta{" "}
                <span className="text-muted font-normal">
                  ({selected.length}/{MAX_CUSTOM_STOPS})
                </span>
              </h3>
              {editing && (
                <p className="text-accent max-w-full min-w-0 text-xs font-semibold [overflow-wrap:anywhere]">
                  Editando “{editing.name}”
                </p>
              )}
            </div>
            <a
              href="#armar-lugares"
              className={`mt-1 inline-flex min-h-10 items-center text-sm font-semibold lg:hidden ${textLink}`}
            >
              Volver a la lista de lugares ↑
            </a>

            {selected.length === 0 ? (
              <p className="border-fg/25 text-muted mt-3 rounded-xl border-2 border-dashed p-4 text-sm">
                Todavía no elegiste lugares. Agregá al menos {MIN_CUSTOM_STOPS}{" "}
                desde la lista.
              </p>
            ) : (
              <ol ref={listRef} className="@container mt-3 space-y-0">
                {selected.map((place, i) => (
                  <li key={place.id} data-place={place.id}>
                    <div className="bg-surface ring-fg/10 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl p-2 ring-1 @md:flex-nowrap">
                      <span
                        aria-hidden="true"
                        className="bg-atlanta text-on-atlanta grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold"
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1 basis-[calc(100%-2.75rem)] @md:basis-auto">
                        <p className="text-fg text-sm font-semibold break-words">
                          <span className="sr-only">Parada {i + 1}: </span>
                          {place.name}
                        </p>
                        <p className="text-muted truncate text-xs">
                          {place.address}
                        </p>
                      </div>
                      <div className="ml-11 flex shrink-0 gap-1 @md:ml-0">
                        <button
                          type="button"
                          data-action="up"
                          onClick={() => move(place.id, -1)}
                          aria-disabled={i === 0}
                          aria-label={`Subir ${place.name}`}
                          className={`${smallButton} px-0 aria-disabled:cursor-not-allowed aria-disabled:opacity-40`}
                        >
                          <span aria-hidden="true">↑</span>
                        </button>
                        <button
                          type="button"
                          data-action="down"
                          onClick={() => move(place.id, 1)}
                          aria-disabled={i === selected.length - 1}
                          aria-label={`Bajar ${place.name}`}
                          className={`${smallButton} px-0 aria-disabled:cursor-not-allowed aria-disabled:opacity-40`}
                        >
                          <span aria-hidden="true">↓</span>
                        </button>
                        <button
                          type="button"
                          data-action="remove"
                          onClick={() => remove(place.id)}
                          aria-label={`Quitar ${place.name}`}
                          className={`${smallButton} px-0`}
                        >
                          <span aria-hidden="true">✕</span>
                        </button>
                      </div>
                    </div>
                    {legs[i] && (
                      <p className="text-muted py-1.5 pl-[1.5rem] text-xs">
                        <span
                          aria-hidden="true"
                          className="border-fg/40 mr-2 inline-block h-3 border-l-2 border-dotted align-middle"
                        />
                        unos {formatMeters(legs[i].meters)}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}

            {selected.length >= 2 && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={sortByProximity}
                  className={smallButton}
                >
                  Ordenar por cercanía
                </button>
                <button type="button" onClick={clear} className={smallButton}>
                  Vaciar
                </button>
              </div>
            )}

            {selected.length >= 2 && (
              <p className="text-fg mt-4 text-sm">
                <span className="font-semibold">≈ {formatKm(summary.km)}</span>{" "}
                · <span className="font-semibold">≈ {summary.minutes} min</span>{" "}
                <span className="text-muted">
                  caminando, sin contar las paradas
                </span>
              </p>
            )}

            <div className="border-fg/10 mt-5 border-t pt-4">
              <h3 className="text-fg text-lg font-semibold">3. Guardala</h3>
              <label
                htmlFor={`${uid}-nombre`}
                className="text-fg mt-3 block text-sm font-semibold"
              >
                Nombre de la ruta
              </label>
              <input
                id={`${uid}-nombre`}
                type="text"
                value={draft.name}
                maxLength={MAX_ROUTE_NAME}
                onChange={(e) => {
                  onDraftChange({ ...draft, name: e.target.value });
                  setStatus(null);
                }}
                placeholder="Por ejemplo: Murales y café"
                autoComplete="off"
                className="border-fg/55 bg-surface text-fg placeholder:text-muted focus-visible:border-accent focus-visible:outline-accent mt-1 block min-h-11 w-full rounded-xl border px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-1"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={save}
                  className={primaryButton}
                  aria-describedby={`${uid}-local`}
                >
                  {editing ? "Guardar cambios" : "Guardar en este dispositivo"}
                </button>
                {(editing ?? hasDraft) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onNew()) {
                        setAnnouncement("Empezaste una ruta nueva.");
                        listHeadingRef.current?.focus();
                      }
                    }}
                    className={smallButton}
                  >
                    {editing ? "Nueva ruta" : "Descartar"}
                  </button>
                )}
              </div>
              <p id={`${uid}-local`} className="text-muted mt-2 text-xs">
                Se guarda solo en este navegador. Mínimo {MIN_CUSTOM_STOPS} y
                máximo {MAX_CUSTOM_STOPS} paradas.
              </p>

              <div role="status" aria-live="polite">
                {status && (
                  <div
                    className={`mt-3 rounded-xl p-3 text-sm ${
                      status.tone === "ok"
                        ? "bg-accent/10 text-fg"
                        : "bg-atlanta/30 text-fg"
                    }`}
                  >
                    <p className="font-semibold [overflow-wrap:anywhere]">
                      {status.text}
                    </p>
                    {status.routeId && status.tone === "ok" && (
                      <button
                        type="button"
                        onClick={() => onOpen(status.routeId!)}
                        className={`mt-1 inline-flex min-h-10 items-center text-sm font-semibold ${textLink}`}
                      >
                        Ver mapa y recorrido ↑
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {parts.length > 0 && (
              <div className="border-fg/10 mt-5 border-t pt-4">
                <h3 className="text-fg text-sm font-semibold">
                  Indicaciones a pie en Google Maps
                </h3>
                {parts.length > 1 && (
                  <p className="text-muted mt-1 text-xs">
                    Dividida en tramos para que funcione en navegadores de
                    celular.
                  </p>
                )}
                <ul className="mt-2 flex flex-wrap gap-2">
                  {parts.map((part) => {
                    const from = selected.indexOf(part[0]!) + 1;
                    const to = selected.indexOf(part[part.length - 1]!) + 1;
                    return (
                      <li key={`${part[0]!.id}-${to}`}>
                        <a
                          href={googleWalkingUrl(part.map((p) => p.mapsQuery))}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`bg-fg text-canvas hover:bg-fg/90 inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ${focusRing}`}
                        >
                          Paradas {from}–{to}
                          <ExternalIcon />
                          <span className="sr-only">
                            , desde {part[0]!.name} hasta{" "}
                            {part[part.length - 1]!.name}, se abre en una
                            pestaña nueva
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ---------- Rutas guardadas ---------- */}
      <div className="mt-12">
        <h3
          ref={savedHeadingRef}
          tabIndex={-1}
          className={`text-fg rounded-md text-xl font-semibold ${focusRing}`}
        >
          Guardadas en este dispositivo
        </h3>
        {customRoutes.length === 0 ? (
          <p className="text-muted mt-2 text-sm">
            Todavía no hay rutas guardadas en este navegador.
          </p>
        ) : (
          <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {customRoutes.map((route) => {
              const routeStops = routePlaces(route.placeIds);
              const routeSummary = summarizeRoute(buildLegs(routeStops));
              const isOpen = selection === `${customPrefix}${route.id}`;
              return (
                <li
                  key={route.id}
                  className="border-fg/15 bg-canvas flex flex-col rounded-2xl border p-4"
                >
                  <p className="font-display text-fg text-lg [overflow-wrap:anywhere]">
                    {route.name}
                    {isOpen && (
                      <span className="bg-accent/10 text-accent ml-2 inline-block rounded-full px-2 py-0.5 align-middle font-sans text-xs font-semibold">
                        En el mapa
                      </span>
                    )}
                  </p>
                  <p className="text-muted text-xs tabular-nums">
                    {routeStops.length} paradas · ≈ {formatKm(routeSummary.km)}{" "}
                    · actualizada el {dateFormat.format(route.updatedAt)}
                  </p>
                  <p className="text-fg/80 mt-2 line-clamp-2 text-sm">
                    {routeStops.map((p) => p.name).join(" → ")}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onOpen(route.id)}
                      aria-label={`Abrir ${route.name}`}
                      className={primaryButton}
                    >
                      Abrir
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(route.id)}
                      aria-label={`Editar ${route.name}`}
                      className={smallButton}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (onDelete(route.id)) {
                          setAnnouncement(`Eliminaste ${route.name}.`);
                          if (status?.routeId === route.id) setStatus(null);
                          savedHeadingRef.current?.focus();
                        }
                      }}
                      aria-label={`Eliminar ${route.name}`}
                      className={smallButton}
                    >
                      Eliminar
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
