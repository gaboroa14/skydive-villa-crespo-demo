import { z } from "zod";

/**
 * Everything the app remembers lives in this browser's localStorage only:
 * no accounts, no server, no sync between devices.
 */
export const THEME_STORAGE_KEY = "villa-crespo-walk:theme";
export const VISITED_STORAGE_KEY = "villa-crespo-walk:visited:v1";
export const CUSTOM_ROUTES_STORAGE_KEY = "villa-crespo-walk:custom-routes:v1";

export type ThemePreference = "light" | "dark" | "system";

export const MIN_CUSTOM_STOPS = 2;
export const MAX_CUSTOM_STOPS = 12;
export const MAX_ROUTE_NAME = 60;

const customRouteSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(MAX_ROUTE_NAME),
  placeIds: z
    .array(z.string().min(1))
    .min(MIN_CUSTOM_STOPS)
    .max(MAX_CUSTOM_STOPS),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export type CustomRoute = z.infer<typeof customRouteSchema>;

export function readJson(key: string): unknown {
  const raw = window.localStorage.getItem(key);
  return raw === null ? null : (JSON.parse(raw) as unknown);
}

export function writeJson(key: string, value: unknown) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

/** Parse saved custom routes, dropping anything malformed or pointing at unknown places. */
export function parseCustomRoutes(
  value: unknown,
  knownPlaceIds: ReadonlySet<string>,
): CustomRoute[] {
  if (!Array.isArray(value)) return [];
  const routes: CustomRoute[] = [];
  for (const item of value) {
    const parsed = customRouteSchema.safeParse(item);
    if (!parsed.success) continue;
    const placeIds = parsed.data.placeIds.filter((id) => knownPlaceIds.has(id));
    if (placeIds.length >= MIN_CUSTOM_STOPS) {
      routes.push({ ...parsed.data, placeIds });
    }
  }
  return routes;
}

export function newRouteId(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `r-${Date.now().toString(36)}-${random}`;
}
