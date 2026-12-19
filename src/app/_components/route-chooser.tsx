"use client";

import { useMemo } from "react";

import { presetRoutes, routePlaces } from "~/data/itinerary";
import { buildLegs, formatKm, summarizeRoute } from "~/lib/geo";
import type { CustomRoute } from "~/lib/storage";

interface RouteChooserProps {
  selection: string;
  customRoutes: CustomRoute[];
  customPrefix: string;
  onChoose: (id: string) => void;
  onNewRoute: () => void;
}

const card =
  "relative flex min-h-full cursor-pointer flex-col rounded-2xl border bg-surface p-4 transition-colors motion-reduce:transition-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent sm:p-5";

function stats(placeIds: readonly string[]) {
  const summary = summarizeRoute(buildLegs(routePlaces(placeIds)));
  return `${placeIds.length} paradas · ≈ ${formatKm(summary.km)} · ≈ ${summary.minutes} min`;
}

/** Selector de rutas: un único grupo de radios nativos (flechas del teclado para recorrerlo). */
export function RouteChooser({
  selection,
  customRoutes,
  customPrefix,
  onChoose,
  onNewRoute,
}: RouteChooserProps) {
  const presetStats = useMemo(
    () => new Map(presetRoutes.map((r) => [r.id, stats(r.placeIds)])),
    [],
  );

  return (
    <div className="mt-6 space-y-6">
      <fieldset>
        <legend className="text-fg text-sm font-semibold">
          Rutas sugeridas
        </legend>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {presetRoutes.map((route) => {
            const checked = selection === route.id;
            return (
              <label
                key={route.id}
                className={`${card} ${checked ? "border-accent ring-accent ring-2" : "border-fg/20 hover:border-fg/55"}`}
              >
                <input
                  type="radio"
                  name="ruta"
                  value={route.id}
                  checked={checked}
                  onChange={() => onChoose(route.id)}
                  className="sr-only"
                />
                <span className="flex items-start justify-between gap-3">
                  <span className="font-display text-fg text-xl">
                    {route.name}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`mt-1 grid size-5 shrink-0 place-items-center rounded-full border-2 ${
                      checked ? "border-accent bg-accent" : "border-fg/55"
                    }`}
                  >
                    {checked && (
                      <span className="bg-on-accent size-2 rounded-full" />
                    )}
                  </span>
                </span>
                <span className="text-fg/80 mt-1 text-sm">{route.tagline}</span>
                <span className="text-muted mt-3 text-xs font-semibold tabular-nums">
                  {presetStats.get(route.id)}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-fg text-sm font-semibold">
          Tus rutas{" "}
          <span className="text-muted font-normal">
            (guardadas solo en este navegador)
          </span>
        </legend>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {customRoutes.map((route) => {
            const value = `${customPrefix}${route.id}`;
            const checked = selection === value;
            return (
              <label
                key={route.id}
                className={`${card} ${checked ? "border-accent ring-accent ring-2" : "border-fg/20 hover:border-fg/55"}`}
              >
                <input
                  type="radio"
                  name="ruta"
                  value={value}
                  checked={checked}
                  onChange={() => onChoose(value)}
                  className="sr-only"
                />
                <span className="flex items-start justify-between gap-3">
                  <span className="font-display text-fg min-w-0 text-lg [overflow-wrap:anywhere]">
                    {route.name}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`mt-1 grid size-5 shrink-0 place-items-center rounded-full border-2 ${
                      checked ? "border-accent bg-accent" : "border-fg/55"
                    }`}
                  >
                    {checked && (
                      <span className="bg-on-accent size-2 rounded-full" />
                    )}
                  </span>
                </span>
                <span className="text-muted mt-2 text-xs font-semibold tabular-nums">
                  {stats(route.placeIds)}
                </span>
              </label>
            );
          })}
          <button
            type="button"
            onClick={onNewRoute}
            className="border-fg/40 text-fg hover:border-accent hover:text-accent focus-visible:outline-accent flex min-h-24 flex-col justify-center rounded-2xl border-2 border-dashed p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none sm:p-5"
          >
            <span className="font-semibold">
              <span aria-hidden="true">＋ </span>Armar una ruta nueva
            </span>
            <span className="text-muted mt-1 text-sm">
              {customRoutes.length === 0
                ? "Todavía no guardaste ninguna en este dispositivo."
                : "Elegí lugares y ordenalos a tu gusto."}
            </span>
          </button>
        </div>
      </fieldset>
    </div>
  );
}
