import { type LatLng, type Place } from "~/data/itinerary";

const METERS_PER_DEGREE = 111_320;
/** La cuadrícula de Villa Crespo está rotada unos 35° respecto del norte. */
const GRID_ROTATION_DEG = 35;
/** Paso tranquilo para estimar tiempos (unos 4,5 km/h). */
const WALK_METERS_PER_MINUTE = 75;
/** Google Maps admite hasta 3 puntos intermedios en navegadores móviles (9 en escritorio). */
export const MOBILE_SAFE_WAYPOINTS = 3;

function toLocalMeters(p: LatLng, origin: LatLng) {
  const kx = METERS_PER_DEGREE * Math.cos((origin.lat * Math.PI) / 180);
  return {
    x: (p.lng - origin.lng) * kx,
    y: (p.lat - origin.lat) * METERS_PER_DEGREE,
  };
}

/**
 * Distancia estimada a pie sobre la cuadrícula del barrio: suma de los desplazamientos
 * sobre los dos ejes de la cuadrícula (distancia "de manzanas"), no un trazado real.
 */
export function estimateStreetMeters(a: LatLng, b: LatLng): number {
  const { x, y } = toLocalMeters(b, a);
  const t = (GRID_ROTATION_DEG * Math.PI) / 180;
  const u = x * Math.cos(t) + y * Math.sin(t);
  const v = -x * Math.sin(t) + y * Math.cos(t);
  return Math.abs(u) + Math.abs(v);
}

export interface Leg {
  from: Place;
  to: Place;
  /** Redondeado a 50 m, mínimo 50 m. */
  meters: number;
}

export function buildLegs(places: Place[]): Leg[] {
  return places.slice(1).map((to, i) => {
    const from = places[i]!;
    const raw = estimateStreetMeters(from.position, to.position);
    return { from, to, meters: Math.max(50, Math.round(raw / 50) * 50) };
  });
}

export function summarizeRoute(legs: Leg[]) {
  const meters = legs.reduce((sum, leg) => sum + leg.meters, 0);
  const minutes =
    meters === 0
      ? 0
      : Math.max(5, Math.round(meters / WALK_METERS_PER_MINUTE / 5) * 5);
  return { meters, km: Math.round(meters / 100) / 10, minutes };
}

export function formatMeters(meters: number): string {
  return meters >= 1000
    ? `${(meters / 1000).toFixed(1).replace(".", ",")} km`
    : `${meters} m`;
}

export function formatKm(km: number): string {
  return `${km.toFixed(1).replace(".", ",")} km`;
}

/** Orden por cercanía: parte de la primera parada y elige siempre la más próxima. */
export function orderByProximity(places: Place[]): Place[] {
  if (places.length < 3) return places;
  const remaining = places.slice(1);
  const ordered = [places[0]!];
  while (remaining.length > 0) {
    const last = ordered[ordered.length - 1]!;
    let bestIndex = 0;
    let bestDistance = Infinity;
    remaining.forEach((p, i) => {
      const d = estimateStreetMeters(last.position, p.position);
      if (d < bestDistance) {
        bestDistance = d;
        bestIndex = i;
      }
    });
    ordered.push(remaining.splice(bestIndex, 1)[0]!);
  }
  return ordered;
}

/** Divide una ruta en tramos consecutivos que respetan el límite móvil de puntos intermedios. */
export function splitRoute<T>(items: T[]): T[][] {
  if (items.length < 2) return [];
  const size = MOBILE_SAFE_WAYPOINTS + 2;
  const parts: T[][] = [];
  for (let start = 0; start < items.length - 1; start += size - 1) {
    parts.push(items.slice(start, start + size));
  }
  return parts;
}

/** Búsqueda de Google Maps (sin clave de API) para una dirección exacta. */
export function googlePlaceUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** Indicaciones a pie en Google Maps (sin clave de API) entre direcciones, en orden. */
export function googleWalkingUrl(queries: string[]): string {
  const origin = queries[0];
  const destination = queries[queries.length - 1];
  if (!origin || !destination) return "https://www.google.com/maps";
  const waypoints = queries.slice(1, -1);
  if (waypoints.length > 9) {
    throw new Error("Google Maps admite como máximo 9 puntos intermedios");
  }
  const params = new URLSearchParams({
    api: "1",
    origin,
    destination,
    travelmode: "walking",
  });
  if (waypoints.length > 0) params.set("waypoints", waypoints.join("|"));
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

/** Vista de OpenStreetMap de un punto. */
export function osmPlaceUrl(p: LatLng): string {
  return `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=19/${p.lat}/${p.lng}`;
}

/** Indicaciones a pie en OpenStreetMap (OSRM) entre dos puntos. */
export function osmWalkingUrl(a: LatLng, b: LatLng): string {
  const route = encodeURIComponent(`${a.lat},${a.lng};${b.lat},${b.lng}`);
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${route}`;
}

/* ---------- Proyección del mapa esquemático ---------- */

export interface Point {
  x: number;
  y: number;
}

export interface Projection {
  width: number;
  height: number;
  /** Unidades SVG por metro. */
  scale: number;
  project: (p: LatLng) => Point;
}

/**
 * Proyección equirectangular con el norte arriba, ajustada a los puntos más un margen
 * (en metros) y con una extensión mínima para que dos paradas muy cercanas no se vean gigantes.
 */
export function createProjection(
  points: LatLng[],
  width: number,
  pad: number,
  minExtent = 500,
): Projection {
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const midLat = (minLat + maxLat) / 2;
  const kx = METERS_PER_DEGREE * Math.cos((midLat * Math.PI) / 180);
  const ky = METERS_PER_DEGREE;
  const spanX = (maxLng - minLng) * kx;
  const spanY = (maxLat - minLat) * ky;
  const padX = pad + Math.max(0, minExtent - spanX) / 2;
  const padY = pad + Math.max(0, minExtent - spanY) / 2;
  const widthM = spanX + padX * 2;
  const heightM = spanY + padY * 2;
  const scale = width / widthM;
  return {
    width,
    height: Math.round(heightM * scale),
    scale,
    project: (p) => ({
      x: ((p.lng - minLng) * kx + padX) * scale,
      y: ((maxLat - p.lat) * ky + padY) * scale,
    }),
  };
}

/**
 * Separa marcadores que se superponen (paradas en la misma cuadra) empujándolos
 * suavemente, sin sacarlos del lienzo.
 */
export function spreadMarkers(
  points: Point[],
  minDistance: number,
  bounds: { width: number; height: number; margin: number },
): Point[] {
  const out = points.map((p) => ({ ...p }));
  for (let iter = 0; iter < 60; iter++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i]!;
        const b = out[j]!;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= minDistance) continue;
        if (d < 0.01) {
          // Mismo punto: separarlos en diagonal de forma determinista.
          dx = 1;
          dy = j % 2 === 0 ? 1 : -1;
          d = Math.SQRT2;
        }
        const push = (minDistance - d) / 2 + 0.5;
        const ux = dx / d;
        const uy = dy / d;
        a.x -= ux * push;
        a.y -= uy * push;
        b.x += ux * push;
        b.y += uy * push;
        moved = true;
      }
    }
    for (const p of out) {
      p.x = Math.min(
        bounds.width - bounds.margin,
        Math.max(bounds.margin, p.x),
      );
      p.y = Math.min(
        bounds.height - bounds.margin,
        Math.max(bounds.margin, p.y),
      );
    }
    if (!moved) break;
  }
  return out;
}

/** Recorta la recta infinita que pasa por a y b al rectángulo [0,w]×[0,h]. */
export function clipLineToRect(
  a: Point,
  b: Point,
  w: number,
  h: number,
): [Point, Point] | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = -Infinity;
  let t1 = Infinity;
  const clip = (p: number, q: number) => {
    if (p === 0) return q >= 0;
    const r = q / p;
    if (p < 0) t0 = Math.max(t0, r);
    else t1 = Math.min(t1, r);
    return t0 <= t1;
  };
  if (
    clip(-dx, a.x) &&
    clip(dx, w - a.x) &&
    clip(-dy, a.y) &&
    clip(dy, h - a.y) &&
    Number.isFinite(t0) &&
    Number.isFinite(t1)
  ) {
    return [
      { x: a.x + t0 * dx, y: a.y + t0 * dy },
      { x: a.x + t1 * dx, y: a.y + t1 * dy },
    ];
  }
  return null;
}

/**
 * Elige dónde rotular una calle: el punto del segmento visible más alejado de los
 * marcadores y de los rótulos ya ubicados. Devuelve null si el tramo visible es muy corto.
 */
export function placeStreetLabel(
  seg: [Point, Point],
  avoid: Point[],
  labelLength: number,
): Point | null {
  const [s, e] = seg;
  const length = Math.hypot(e.x - s.x, e.y - s.y);
  if (length < labelLength + 24) return null;
  const margin = (labelLength / 2 + 12) / length;
  let best: { p: Point; score: number } | null = null;
  for (let i = 0; i <= 20; i++) {
    const t = margin + ((1 - 2 * margin) * i) / 20;
    const p = { x: s.x + (e.x - s.x) * t, y: s.y + (e.y - s.y) * t };
    const score = avoid.reduce(
      (min, q) => Math.min(min, Math.hypot(q.x - p.x, q.y - p.y)),
      Infinity,
    );
    if (!best || score > best.score) best = { p, score };
  }
  return best && best.score > 22 ? best.p : null;
}
