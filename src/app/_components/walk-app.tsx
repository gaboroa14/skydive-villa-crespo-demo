"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  focusRing,
  ItineraryExplorer,
  textLink,
} from "~/app/_components/itinerary-explorer";
import {
  RouteBuilder,
  type BuilderDraft,
} from "~/app/_components/route-builder";
import { RouteChooser } from "~/app/_components/route-chooser";
import {
  getPresetRoute,
  getSource,
  places,
  presetRoutes,
  routePlaces,
  sourceNumber,
} from "~/data/itinerary";
import { buildLegs, formatKm, summarizeRoute } from "~/lib/geo";
import {
  CUSTOM_ROUTES_STORAGE_KEY,
  VISITED_STORAGE_KEY,
  newRouteId,
  parseCustomRoutes,
  readJson,
  writeJson,
  type CustomRoute,
} from "~/lib/storage";

const DEFAULT_ROUTE = "cultural";
const CUSTOM_PREFIX = "mi-";
const knownPlaceIds: ReadonlySet<string> = new Set(places.map((p) => p.id));

const emptyDraft: BuilderDraft = { editingId: null, name: "", placeIds: [] };

/** Desplaza hasta una sección y enfoca su título (sin un segundo salto). */
function scrollToSection(sectionId: string, headingId: string) {
  const section = document.getElementById(sectionId);
  if (!section) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  section.scrollIntoView({
    behavior: reduce ? "auto" : "smooth",
    block: "start",
  });
  document.getElementById(headingId)?.focus({ preventScroll: true });
}

export function WalkApp() {
  const [selection, setSelection] = useState(DEFAULT_ROUTE);
  const [customRoutes, setCustomRoutes] = useState<CustomRoute[]>([]);
  const [visited, setVisited] = useState<ReadonlySet<string>>(new Set());
  const [storageOk, setStorageOk] = useState(true);
  const [draft, setDraft] = useState<BuilderDraft>(emptyDraft);
  /** Cambia cada vez que el armador pasa a otra ruta (nueva, editar, personalizar). */
  const [draftSession, setDraftSession] = useState(0);
  const loaded = useRef(false);

  // Cargar lo guardado en este navegador y la ruta pedida en la URL (?ruta=).
  useEffect(() => {
    let routes: CustomRoute[] = [];
    try {
      routes = parseCustomRoutes(
        readJson(CUSTOM_ROUTES_STORAGE_KEY),
        knownPlaceIds,
      );
      const savedVisited = readJson(VISITED_STORAGE_KEY);
      if (Array.isArray(savedVisited)) {
        setVisited(
          new Set(
            savedVisited.filter(
              (id): id is string =>
                typeof id === "string" && knownPlaceIds.has(id),
            ),
          ),
        );
      }
    } catch {
      setStorageOk(false);
    }
    setCustomRoutes(routes);

    const requested = new URLSearchParams(window.location.search).get("ruta");
    if (requested) {
      const isPreset = presetRoutes.some((r) => r.id === requested);
      const isCustom =
        requested.startsWith(CUSTOM_PREFIX) &&
        routes.some((r) => `${CUSTOM_PREFIX}${r.id}` === requested);
      if (isPreset || isCustom) setSelection(requested);
    }
    loaded.current = true;

    // Mantener sincronizadas otras pestañas del mismo navegador.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== CUSTOM_ROUTES_STORAGE_KEY) return;
      try {
        setCustomRoutes(
          parseCustomRoutes(
            event.newValue ? (JSON.parse(event.newValue) as unknown) : null,
            knownPlaceIds,
          ),
        );
      } catch {
        // Ignorar datos ilegibles de otra pestaña.
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const persistRoutes = useCallback((routes: CustomRoute[]) => {
    setCustomRoutes(routes);
    try {
      writeJson(CUSTOM_ROUTES_STORAGE_KEY, routes);
      setStorageOk(true);
      return true;
    } catch {
      setStorageOk(false);
      return false;
    }
  }, []);

  const persistVisited = useCallback((next: Set<string>) => {
    setVisited(next);
    try {
      writeJson(VISITED_STORAGE_KEY, [...next]);
    } catch {
      setStorageOk(false);
    }
  }, []);

  const toggleVisited = useCallback(
    (id: string) => {
      const next = new Set(visited);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      persistVisited(next);
    },
    [visited, persistVisited],
  );

  const resetVisited = useCallback(
    (ids: string[]) => {
      if (
        !window.confirm("¿Desmarcar todas las paradas visitadas de esta ruta?")
      )
        return;
      const next = new Set(visited);
      ids.forEach((id) => next.delete(id));
      persistVisited(next);
    },
    [visited, persistVisited],
  );

  const choose = useCallback(
    (id: string, options: { scroll?: boolean } = {}) => {
      setSelection(id);
      const url = new URL(window.location.href);
      url.searchParams.set("ruta", id);
      url.hash = "";
      window.history.replaceState(window.history.state, "", url);
      if (options.scroll) {
        // Esperar a que se pinte la ruta nueva antes de desplazarse.
        requestAnimationFrame(() =>
          scrollToSection("recorrido", "recorrido-heading"),
        );
      }
    },
    [],
  );

  // Ruta elegida: preset o guardada en este dispositivo.
  const current = useMemo(() => {
    if (selection.startsWith(CUSTOM_PREFIX)) {
      const custom = customRoutes.find(
        (r) => `${CUSTOM_PREFIX}${r.id}` === selection,
      );
      if (custom) {
        return {
          kind: "custom" as const,
          custom,
          name: custom.name,
          description: "Ruta armada por vos y guardada solo en este navegador.",
          stops: routePlaces(custom.placeIds),
        };
      }
    }
    const preset = getPresetRoute(selection) ?? getPresetRoute(DEFAULT_ROUTE)!;
    return {
      kind: "preset" as const,
      preset,
      name: preset.name,
      description: preset.description,
      stops: routePlaces(preset.placeIds),
    };
  }, [selection, customRoutes]);

  const summary = useMemo(
    () => summarizeRoute(buildLegs(current.stops)),
    [current.stops],
  );

  const saveDraft = useCallback(
    (name: string, placeIds: string[]) => {
      const now = Date.now();
      let saved: CustomRoute;
      let next: CustomRoute[];
      const existing = draft.editingId
        ? customRoutes.find((r) => r.id === draft.editingId)
        : undefined;
      if (existing) {
        saved = { ...existing, name, placeIds, updatedAt: now };
        next = customRoutes.map((r) => (r.id === saved.id ? saved : r));
      } else {
        saved = {
          id: newRouteId(),
          name,
          placeIds,
          createdAt: now,
          updatedAt: now,
        };
        next = [saved, ...customRoutes];
      }
      const ok = persistRoutes(next);
      setDraft({ editingId: saved.id, name, placeIds });
      return { ok, route: saved };
    },
    [draft.editingId, customRoutes, persistRoutes],
  );

  const deleteRoute = useCallback(
    (id: string) => {
      const route = customRoutes.find((r) => r.id === id);
      if (!route) return false;
      if (
        !window.confirm(
          `¿Eliminar “${route.name}” de este dispositivo? No se puede deshacer.`,
        )
      ) {
        return false;
      }
      persistRoutes(customRoutes.filter((r) => r.id !== id));
      if (selection === `${CUSTOM_PREFIX}${id}`) choose(DEFAULT_ROUTE);
      if (draft.editingId === id) {
        // La ruta ya no existe: lo que quedó en el armador pasa a ser una ruta nueva sin guardar.
        setDraft({ ...draft, editingId: null });
        setDraftSession((n) => n + 1);
      }
      return true;
    },
    [customRoutes, persistRoutes, selection, choose, draft],
  );

  /** ¿Hay cambios en el armador que se perderían? */
  const draftIsDirty = useMemo(() => {
    const editing = draft.editingId
      ? customRoutes.find((r) => r.id === draft.editingId)
      : undefined;
    if (editing) {
      return (
        editing.name !== draft.name.trim() ||
        editing.placeIds.join() !== draft.placeIds.join()
      );
    }
    return draft.placeIds.length > 0 || draft.name.trim() !== "";
  }, [draft, customRoutes]);

  /** Única puerta para cambiar de ruta en el armador: pide confirmación si hay cambios sin guardar. */
  const replaceDraft = useCallback(
    (next: BuilderDraft, options: { scroll?: boolean } = {}) => {
      if (
        draftIsDirty &&
        !window.confirm(
          "Tenés cambios sin guardar en el armador. ¿Querés descartarlos?",
        )
      ) {
        return false;
      }
      setDraft(next);
      setDraftSession((n) => n + 1);
      if (options.scroll) {
        requestAnimationFrame(() => scrollToSection("armar", "armar-heading"));
      }
      return true;
    },
    [draftIsDirty],
  );

  const editRoute = useCallback(
    (id: string) => {
      const route = customRoutes.find((r) => r.id === id);
      if (!route) return;
      if (draft.editingId === id) {
        // Ya se está editando: conservar los cambios en curso.
        requestAnimationFrame(() => scrollToSection("armar", "armar-heading"));
        return;
      }
      replaceDraft(
        {
          editingId: route.id,
          name: route.name,
          placeIds: [...route.placeIds],
        },
        { scroll: true },
      );
    },
    [customRoutes, draft.editingId, replaceDraft],
  );

  const startFromPreset = useCallback(() => {
    if (current.kind !== "preset") return;
    replaceDraft(
      {
        editingId: null,
        name: `${current.preset.name} (mi versión)`,
        placeIds: [...current.preset.placeIds],
      },
      { scroll: true },
    );
  }, [current, replaceDraft]);

  const newRoute = useCallback(
    (options: { scroll?: boolean } = {}) => replaceDraft(emptyDraft, options),
    [replaceDraft],
  );

  const explorerKey = `${selection}:${current.stops.map((s) => s.id).join(",")}`;

  return (
    <>
      {/* ---------- Elegir ruta ---------- */}
      <section
        id="rutas"
        aria-labelledby="rutas-heading"
        className="mx-auto max-w-6xl scroll-mt-4 px-4 pt-12 sm:px-8 sm:pt-16"
      >
        <h2
          id="rutas-heading"
          tabIndex={-1}
          className={`font-display text-fg rounded-md text-3xl sm:text-4xl ${focusRing}`}
        >
          Elegí una ruta
        </h2>
        <p className="text-muted mt-2 max-w-2xl">
          Tres recorridos temáticos armados con fuentes públicas, o los que vos
          armes y guardes en este dispositivo.
        </p>
        <RouteChooser
          selection={selection}
          customRoutes={customRoutes}
          customPrefix={CUSTOM_PREFIX}
          onChoose={(id) => choose(id)}
          onNewRoute={() => newRoute({ scroll: true })}
        />
      </section>

      {/* ---------- Ruta elegida ---------- */}
      <section
        id="recorrido"
        aria-labelledby="recorrido-heading"
        className="mx-auto max-w-6xl scroll-mt-4 px-4 py-10 sm:px-8 sm:py-14"
      >
        <div className="border-fg/10 bg-surface rounded-3xl border p-5 sm:p-7">
          <p className="text-accent text-xs font-bold tracking-[0.14em] uppercase">
            {current.kind === "preset"
              ? "Ruta sugerida"
              : "Tu ruta · guardada en este dispositivo"}
          </p>
          <h2
            id="recorrido-heading"
            tabIndex={-1}
            className={`font-display text-fg mt-1 rounded-md text-3xl text-balance [overflow-wrap:anywhere] sm:text-4xl ${focusRing}`}
          >
            {current.name}
          </h2>
          <p className="text-fg/85 mt-2 max-w-3xl leading-relaxed">
            {current.description}
          </p>

          <dl className="bg-fg/10 mt-5 grid max-w-xl grid-cols-3 gap-px overflow-hidden rounded-2xl">
            {[
              { label: "Paradas", value: String(current.stops.length) },
              { label: "Distancia", value: `≈ ${formatKm(summary.km)}` },
              { label: "Caminando", value: `≈ ${summary.minutes} min` },
            ].map((item) => (
              <div key={item.label} className="bg-surface px-3 py-3 sm:px-4">
                <dt className="text-muted text-[11px] font-semibold tracking-[0.12em] uppercase">
                  {item.label}
                </dt>
                <dd className="font-display text-fg mt-0.5 text-lg whitespace-nowrap sm:text-2xl">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-muted mt-2 text-xs">
            Estimado por la cuadrícula de calles a paso tranquilo, sin contar el
            tiempo en cada parada.
          </p>

          {current.kind === "preset" ? (
            <div className="mt-4 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-fg/80">
                <span className="text-fg font-semibold">Para volver: </span>
                {current.preset.transit}{" "}
                {current.preset.transitSources.map((id) => (
                  <a
                    key={id}
                    href={`#fuente-${sourceNumber(id)}`}
                    aria-label={`Fuente ${sourceNumber(id)}: ${getSource(id).title}`}
                    className={`font-semibold ${textLink}`}
                  >
                    [{sourceNumber(id)}]
                  </a>
                ))}
              </p>
              <button
                type="button"
                onClick={startFromPreset}
                className={`border-fg/55 text-fg hover:border-fg inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border px-4 font-semibold ${focusRing}`}
              >
                Personalizar esta ruta
              </button>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => editRoute(current.custom.id)}
                className={`border-fg/55 text-fg hover:border-fg inline-flex min-h-11 items-center justify-center rounded-full border px-4 text-sm font-semibold ${focusRing}`}
              >
                Editar esta ruta
              </button>
            </div>
          )}
        </div>

        <div className="mt-10">
          <ItineraryExplorer
            key={explorerKey}
            routeName={current.name}
            places={current.stops}
            visited={visited}
            storageOk={storageOk}
            onToggleVisited={toggleVisited}
            onResetVisited={resetVisited}
          />
        </div>
      </section>

      {/* ---------- Armar ruta ---------- */}
      <section
        id="armar"
        aria-labelledby="armar-heading"
        className="border-fg/10 bg-surface scroll-mt-4 border-y"
      >
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
          <RouteBuilder
            draft={draft}
            onDraftChange={setDraft}
            customRoutes={customRoutes}
            storageOk={storageOk}
            selection={selection}
            customPrefix={CUSTOM_PREFIX}
            onSave={saveDraft}
            onOpen={(id) => choose(`${CUSTOM_PREFIX}${id}`, { scroll: true })}
            onEdit={editRoute}
            onDelete={deleteRoute}
            onNew={() => newRoute()}
            session={draftSession}
          />
        </div>
      </section>
    </>
  );
}
