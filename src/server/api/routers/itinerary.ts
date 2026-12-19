import { TRPCError } from "@trpc/server";
import { z } from "zod";

import {
  getPlace,
  getPresetRoute,
  places,
  presetRoutes,
  routePlaces,
  sources,
} from "~/data/itinerary";
import { buildLegs, summarizeRoute } from "~/lib/geo";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

function routeDetail(id: string) {
  const route = getPresetRoute(id);
  if (!route) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `No existe la ruta "${id}"`,
    });
  }
  const stops = routePlaces(route.placeIds);
  const legs = buildLegs(stops);
  return {
    ...route,
    stops,
    legs: legs.map((leg) => ({
      from: leg.from.id,
      to: leg.to.id,
      meters: leg.meters,
    })),
    summary: summarizeRoute(legs),
  };
}

/** API de solo lectura sobre los datos estáticos (sin base de datos ni login). */
export const itineraryRouter = createTRPCRouter({
  rutas: publicProcedure.query(() =>
    presetRoutes.map((route) => {
      const legs = buildLegs(routePlaces(route.placeIds));
      return {
        id: route.id,
        name: route.name,
        tagline: route.tagline,
        placeIds: route.placeIds,
        summary: summarizeRoute(legs),
      };
    }),
  ),

  ruta: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(({ input }) => routeDetail(input.id)),

  lugares: publicProcedure.query(() => places),

  lugar: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(({ input }) => {
      const place = getPlace(input.id);
      if (!place) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: `No existe el lugar "${input.id}"`,
        });
      }
      return place;
    }),

  fuentes: publicProcedure.query(() => sources),
});
