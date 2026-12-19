"use client";

import { useId, useMemo, type MouseEvent } from "react";

import { streets, type Place } from "~/data/itinerary";
import {
  clipLineToRect,
  createProjection,
  placeStreetLabel,
  spreadMarkers,
  type Point,
} from "~/lib/geo";

const WIDTH = 420;
const PAD_M = 130;
const MARKER_R = 14;
const ACTIVE_R = 17;
const MIN_MARKER_GAP = 34;

interface RouteMapProps {
  routeName: string;
  places: Place[];
  activeId: string;
  visited: ReadonlySet<string>;
  onSelect: (event: MouseEvent, id: string) => void;
}

export function RouteMap({
  routeName,
  places,
  activeId,
  visited,
  onSelect,
}: RouteMapProps) {
  const uid = useId().replace(/:/g, "");
  const layout = useMemo(() => {
    const projection = createProjection(
      places.map((p) => p.position),
      WIDTH,
      PAD_M,
    );
    const { width, height, project } = projection;
    const markers = spreadMarkers(
      places.map((p) => project(p.position)),
      MIN_MARKER_GAP,
      { width, height, margin: 24 },
    );

    // Rótulos de calles: lejos de los marcadores y entre sí.
    const avoid: Point[] = [...markers];
    const streetShapes = streets.flatMap((street) => {
      const seg = clipLineToRect(
        project(street.a),
        project(street.b),
        width,
        height,
      );
      if (!seg) return [];
      const fontSize = street.major ? 12.5 : 12;
      const labelLength = street.name.length * fontSize * 0.58;
      const at = placeStreetLabel(seg, avoid, labelLength);
      if (at) avoid.push(at);
      const [s, e] = seg;
      let angle = (Math.atan2(e.y - s.y, e.x - s.x) * 180) / Math.PI;
      if (angle > 90) angle -= 180;
      if (angle < -90) angle += 180;
      return [{ street, seg, at, angle, fontSize }];
    });
    return { ...projection, markers, streetShapes };
  }, [places]);

  const { width, height, scale, markers, streetShapes } = layout;
  const routePath = markers
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");
  const scaleBar = 200 * scale;
  const first = markers[0];
  const last = markers[markers.length - 1];
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;

  return (
    <figure className="border-fg/10 bg-map overflow-hidden rounded-3xl border shadow-[0_12px_32px_-18px_rgba(19,35,63,0.35)]">
      <figcaption className="border-fg/10 bg-surface/80 flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2.5 text-sm">
        <span className="text-fg inline-flex items-center gap-2 font-semibold">
          <span
            className="border-fg inline-block w-8 border-t-[3px] border-dotted"
            aria-hidden="true"
          />
          Línea punteada = solo el orden de las paradas
        </span>
        <span className="text-muted text-xs">
          Para caminar, usá las indicaciones de Google Maps u OpenStreetMap.
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="block h-auto w-full"
        role="group"
        aria-labelledby={titleId}
        aria-describedby={descId}
      >
        <title id={titleId}>{`Mapa esquemático: ${routeName}`}</title>
        <desc id={descId}>
          {`Esquema con el norte arriba de las ${places.length} paradas en orden de recorrido, desde ${places[0]?.name ?? "el inicio"} hasta ${places[places.length - 1]?.name ?? "el final"}. Elegí un número para ir a esa parada.`}
        </desc>
        <defs>
          <clipPath id={`${uid}-clip`}>
            <rect width={width} height={height} />
          </clipPath>
          <pattern
            id={`${uid}-dots`}
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1" cy="1" r="0.9" className="fill-fg/[0.08]" />
          </pattern>
        </defs>

        <rect width={width} height={height} fill={`url(#${uid}-dots)`} />

        {/* Calles */}
        <g clipPath={`url(#${uid}-clip)`} aria-hidden="true">
          {streetShapes.map(({ street, seg: [s, e] }) => (
            <line
              key={`line-${street.name}`}
              x1={s.x}
              y1={s.y}
              x2={e.x}
              y2={e.y}
              className="stroke-street"
              strokeWidth={street.major ? 13 : 7}
              strokeLinecap="round"
            />
          ))}
          {streetShapes.map(({ street, at, angle, fontSize }) =>
            at ? (
              <text
                key={`label-${street.name}`}
                x={at.x}
                y={at.y}
                dy="0.35em"
                transform={`rotate(${angle.toFixed(1)} ${at.x.toFixed(1)} ${at.y.toFixed(1)})`}
                textAnchor="middle"
                fontSize={fontSize}
                className={`fill-fg/75 ${street.major ? "font-semibold tracking-[0.06em] uppercase" : "font-medium italic"}`}
              >
                {street.name}
              </text>
            ) : null,
          )}
        </g>

        {/* Orden de paradas (esquemático: segmentos rectos) */}
        <path
          d={routePath}
          fill="none"
          className="stroke-street"
          strokeWidth={9}
          strokeLinejoin="round"
          strokeLinecap="round"
          aria-hidden="true"
        />
        <path
          d={routePath}
          fill="none"
          className="stroke-fg"
          strokeWidth={3}
          strokeDasharray="1 7"
          strokeLinejoin="round"
          strokeLinecap="round"
          aria-hidden="true"
        />

        {first && (
          <text
            x={first.x}
            y={first.y - ACTIVE_R - 8}
            textAnchor="middle"
            fontSize={12}
            className="fill-fg font-bold tracking-[0.1em] uppercase"
            aria-hidden="true"
          >
            Inicio
          </text>
        )}
        {last && places.length > 1 && (
          <text
            x={last.x}
            y={last.y + ACTIVE_R + 18}
            textAnchor="middle"
            fontSize={12}
            className="fill-fg font-bold tracking-[0.1em] uppercase"
            aria-hidden="true"
          >
            Final
          </text>
        )}

        {/* Marcadores */}
        {places.map((place, i) => {
          const p = markers[i]!;
          const isActive = place.id === activeId;
          const isVisited = visited.has(place.id);
          const r = isActive ? ACTIVE_R : MARKER_R;
          return (
            <a
              key={place.id}
              href={`#${place.id}`}
              onClick={(e) => onSelect(e, place.id)}
              aria-label={`Parada ${i + 1}: ${place.name}${isVisited ? " (visitada)" : ""}`}
              aria-current={isActive ? "location" : undefined}
              className="group cursor-pointer outline-none"
            >
              <circle cx={p.x} cy={p.y} r={20} className="fill-transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={r + 6}
                className="group-focus-visible:stroke-accent fill-transparent stroke-transparent"
                strokeWidth={3}
              />
              {isActive && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={r + 5}
                  className="fill-atlanta/35"
                />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={r}
                strokeWidth={3}
                className={
                  isActive
                    ? "fill-fg stroke-atlanta"
                    : isVisited
                      ? "fill-accent stroke-surface"
                      : "fill-atlanta stroke-on-atlanta group-hover:fill-surface transition-colors motion-reduce:transition-none"
                }
              />
              <text
                x={p.x}
                y={p.y}
                dy="0.36em"
                textAnchor="middle"
                fontSize={15}
                className={`pointer-events-none font-bold ${
                  isActive
                    ? "fill-atlanta dark:fill-canvas"
                    : isVisited
                      ? "fill-on-accent"
                      : "fill-on-atlanta dark:group-hover:fill-fg"
                }`}
              >
                {i + 1}
              </text>
            </a>
          );
        })}

        {/* Norte */}
        <g
          transform={`translate(${width - 30} ${height - 30})`}
          aria-hidden="true"
        >
          <circle r="17" className="fill-surface/85" />
          <path d="M0,-11 L5,3 L0,0 L-5,3 Z" className="fill-fg" />
          <text
            y="13"
            textAnchor="middle"
            fontSize={11}
            className="fill-fg font-bold"
          >
            N
          </text>
        </g>

        {/* Escala */}
        <g transform={`translate(16 ${height - 18})`} aria-hidden="true">
          <rect
            x={-6}
            y={-20}
            width={scaleBar + 12}
            height={30}
            rx={6}
            className="fill-surface/85"
          />
          <line
            x1={0}
            y1={0}
            x2={scaleBar}
            y2={0}
            className="stroke-fg"
            strokeWidth={2}
          />
          <line
            x1={0}
            y1={-4}
            x2={0}
            y2={4}
            className="stroke-fg"
            strokeWidth={2}
          />
          <line
            x1={scaleBar}
            y1={-4}
            x2={scaleBar}
            y2={4}
            className="stroke-fg"
            strokeWidth={2}
          />
          <text
            x={scaleBar / 2}
            y={-7}
            textAnchor="middle"
            fontSize={12}
            className="fill-fg font-semibold"
          >
            200 m
          </text>
        </g>
      </svg>
      <p className="border-fg/10 bg-surface/80 text-muted border-t px-4 py-2.5 text-xs leading-relaxed">
        Esquema con el norte arriba. Las paradas muy cercanas se separan un poco
        para que se puedan tocar. Posiciones: pines del mapa oficial de la
        Ciudad u OpenStreetMap.
      </p>
    </figure>
  );
}
