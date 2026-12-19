# Villa Crespo a pie

Self-guided **walking routes for Villa Crespo, Buenos Aires**: a single-page web app built on the
[T3 Stack](https://create.t3.gg/) (Next.js App Router, TypeScript, tRPC, Tailwind CSS). The whole
interface is in rioplatense Spanish (`lang="es-AR"`). It needs **no login, no database and no API
keys**: everything a visitor saves stays in their own browser.

- **Three themed routes**, each built from public sources: _cultural_, _teatral_ and _deportiva_.
- **A route builder**: pick from the 23 registered places, reorder them, and save named routes on the device.
- **Walking directions** in Google Maps (exact street addresses) and OpenStreetMap.
- **Two themes**: pink light ("Claro"), night ("Noche"), or follow the system setting.

> Opening times and interior access are deliberately **not** included. Venues set their own days
> and hours, so the app asks visitors to check each place's channels before going, as the city's
> own page advises.

## Features

- **Route chooser**: native radio cards for the three presets plus any saved custom routes.
  `?ruta=cultural|teatro|deportes|mi-<id>` deep-links to a route, and `#<place-id>` to a stop.
- **Schematic overview map** (SVG, north up):
  - numbered markers you can click and focus
  - street lines traced from official and OSM points, plus a scale bar
  - overlapping stops spread apart automatically
  - dotted lines labelled as _order only, not the walking path_
- **Selected-stop panel** (desktop): walk to the next stop, walk from the previous one, and the
  OpenStreetMap leg.
- **Stop cards** with:
  - category, exact address and address notes
  - a sourced summary and what to look for
  - an access badge: "consultá días y horarios" or "al aire libre"
  - a programme link for theatres
  - numbered source links
- **Walking links (no API keys)**:
  - per leg: Google Maps and OpenStreetMap (OSRM foot)
  - full route: Google Maps, split into parts of at most 5 stops so it works in mobile browsers
    (3 waypoints), plus a single desktop link
- **Route builder** (`#armar`):
  - theme filters and add/remove toggles
  - ↑ ↓ ✕ reordering that keeps keyboard focus, with live-region announcements
  - "Ordenar por cercanía" (nearest-neighbour order)
  - a name field, 2–12 stops
  - save, open, edit and delete (with confirmation)
  - split Google Maps links
  - "Personalizar esta ruta" starts a copy of any preset
- **Local persistence only** (`localStorage`):
  - `villa-crespo-walk:custom-routes:v1` holds saved routes, validated with Zod on load; places
    that no longer exist are dropped
  - `villa-crespo-walk:visited:v1` holds the "visitada" progress
  - `villa-crespo-walk:theme` holds the theme preference
  - other tabs stay in sync through the `storage` event
  - the UI states plainly that routes live only in this browser and device
- **Accessibility**:
  - skip link, landmarks and a logical heading order
  - visible focus rings and focus moved to the target heading
  - `aria-current`, `aria-pressed` and `aria-live` where they apply
  - "se abre en una pestaña nueva" hints
  - `prefers-reduced-motion` respected
  - WCAG AA contrast in both themes
  - touch targets of at least 44 px
  - modifier-clicks keep native link behaviour
- **Responsive**: tested at 320/360 px (phone), 768 px (tablet) and 1280 px (desktop) with no
  horizontal overflow.

## Routes

### Ruta cultural — 9 stops, ≈ 2.4 km, ≈ 30 min

| #   | Stop                                              | Address                                    |
| --- | ------------------------------------------------- | ------------------------------------------ |
| 1   | Club Villa Malcolm                                | Av. Córdoba 5064                           |
| 2   | Patio Malcolm                                     | Gurruchaga 1040                            |
| 3   | Convento San José y Parroquia Santa Clara de Asís | Gurruchaga 1060                            |
| 4   | Mural de Hyuro y Jaz                              | Thames 909                                 |
| 5   | Mural de Ever                                     | Thames 839                                 |
| 6   | Café San Bernardo                                 | Av. Corrientes 5436                        |
| 7   | Monumento a Osvaldo Pugliese                      | Av. Corrientes y Av. Raúl Scalabrini Ortiz |
| 8   | Antigua Farmacia del Águila                       | Av. Corrientes 5000                        |
| 9   | Mural Atlanta Popular                             | Julián Álvarez 415                         |

### Ruta teatral — 7 stops, ≈ 1.5 km, ≈ 20 min

| #   | Stop                    | Address                     |
| --- | ----------------------- | --------------------------- |
| 1   | Patio de Actores        | Lerma 568                   |
| 2   | El Excéntrico de la 18º | Lerma 420                   |
| 3   | El Jufré Teatro Bar     | Jufré 444                   |
| 4   | Velazco Disquería & Bar | Juan Ramírez de Velasco 492 |
| 5   | Nün Teatro Bar          | Juan Ramírez de Velasco 419 |
| 6   | Club V                  | Av. Corrientes 5008         |
| 7   | Casa Brandon            | Luis María Drago 236        |

### Ruta deportiva — 5 stops, ≈ 1.9 km, ≈ 25 min

| #   | Stop                                                     | Address             |
| --- | -------------------------------------------------------- | ------------------- |
| 1   | Mural Atlanta Popular                                    | Julián Álvarez 415  |
| 2   | Peluquería de Julio Pan                                  | Julián Álvarez 313  |
| 3   | Café San Bernardo                                        | Av. Corrientes 5436 |
| 4   | Sede Social “Ezequiel Kristal” del Club Atlético Atlanta | Humboldt 540        |
| 5   | Estadio León Kolbowski                                   | Humboldt 374        |

Extra places available only in the builder: Club Fulgor de Villa Crespo (Loyola 828), Parroquia San Bernardo Abad (Gurruchaga 165), Mural “Gatos y Comunismo” (Serrano 982), Aristipo Libros (Av. Raúl Scalabrini Ortiz 605).

## Sources

Content was checked in December 2026. Each fact in the app is credited to the source that states it.

1. [Villa Crespo — Turismo en barrios: circuitos a pie](https://turismo.buenosaires.gob.ar/es/turismo-en-barrios/barrio-villa-crespo), Buenos Aires Ciudad, sitio oficial de turismo
2. [Villa Crespo | Turismo en Barrios (mapa interactivo)](https://www.google.com/maps/d/viewer?mid=1uETI3et4Oq2hZS_kqjzdQGfgDGOqb3Fk), Buenos Aires Ciudad, mapa incluido en la página oficial
3. [Villa Crespo: mapa y audioguía (Barrios Creativos)](https://static.buenosaires.gob.ar/sites/default/files/media/document/2019/05/21/ebbbac7fc5263e03471f5a4ef86f445bbcb5f23e.pdf), Buenos Aires Ciudad, Ministerio de Cultura, 2019
4. [Up-and-coming neighbourhoods: Villa Crespo](https://turismo.buenosaires.gob.ar/en/article/and-coming-neighbourhoods-villa-crespo), Buenos Aires Ciudad, sitio oficial de turismo (en inglés)
5. [8.30pm | Tango class and a neighbourhood milonga](https://turismo.buenosaires.gob.ar/en/atractivo/830pm-tango-class-and-neighbourhood-milonga), Buenos Aires Ciudad, sitio oficial de turismo (en inglés)
6. [7.00pm | Independent theatre](https://turismo.buenosaires.gob.ar/en/atractivo/700pm-independent-theatre), Buenos Aires Ciudad, sitio oficial de turismo (en inglés)
7. [Café San Bernardo](https://turismo.buenosaires.gob.ar/es/otros-establecimientos/san-bernardo), Buenos Aires Ciudad, sitio oficial de turismo
8. [Boticarios. La Estrella, Suiza y Del Águila: un paseo por las tres farmacias más antiguas de Buenos Aires](https://www.lanacion.com.ar/revista-lugares/boticarios-la-estrella-suiza-y-del-aguila-un-paseo-por-las-tres-farmacias-mas-antiguas-de-buenos-nid26082021/), La Nación (Revista Lugares), 26 de agosto de 2021
9. [El “maestro” Pugliese vuelve a brillar](https://www.diariodecuyo.com.ar/noticias/el-maestro-pugliese-vuelve-a-brillar-409935.html), Diario de Cuyo, 17 de diciembre de 2017
10. [Malabia – Osvaldo Pugliese (Buenos Aires Underground)](<https://en.wikipedia.org/wiki/Malabia_-_Osvaldo_Pugliese_(Buenos_Aires_Underground)>), Wikipedia (en inglés)
11. [Estadio León Kolbowski](https://caatlanta.com.ar/estadio-leon-kolbowski/), Club Atlético Atlanta, sitio oficial
12. [Sede Social Ezequiel Kristal](https://caatlanta.com.ar/sede-social/), Club Atlético Atlanta, sitio oficial
13. [Estadio Don León Kolbowski](https://en.wikipedia.org/wiki/Estadio_Don_Le%C3%B3n_Kolbowski), Wikipedia (en inglés)
14. [Patio de Actores](https://www.alternativateatral.com/espacio94-patio-de-actores), Alternativa Teatral
15. [El Excéntrico de la 18º](https://www.alternativateatral.com/espacio43-el-excentrico-de-la-18), Alternativa Teatral
16. [El Jufré Teatro Bar](https://www.alternativateatral.com/espacio5886-el-jufre-teatro-bar), Alternativa Teatral
17. [Nün Teatro Bar](https://www.alternativateatral.com/espacio5131-nn-teatro-bar), Alternativa Teatral

**Accuracy policy**

- Facts that only one source states are credited to that source in the text.
- Where sources differ, the app says so. For example, the official map pins the Pugliese monument
  at Luis María Drago 438.
- Closed or unconfirmed venues are left out. These were omitted:
  - **El Arenal** (Velasco 444): Google lists it as permanently closed, and Alternativa Teatral
    lists no current shows.
  - **Teatro del Perro** and **Espacio Sísmico**: both are listed as closed.
- Atlanta's **Sede Social "Ezequiel Kristal"** (Humboldt 540) and its **Estadio León Kolbowski**
  (Humboldt 374) are kept as separate stops, each with its own address and source.
- Distances are estimates along the street grid, not routed paths. For real directions, use the
  map links.

This is an independent demo. It is not affiliated with the Government of the City of Buenos Aires
or any venue listed.

## Tech stack

- [Next.js 15](https://nextjs.org) (App Router; `/` is statically prerendered)
- [React 19](https://react.dev), [TypeScript](https://www.typescriptlang.org)
- [Tailwind CSS v4](https://tailwindcss.com), with semantic colour tokens and a `.dark` class variant
- [tRPC 11](https://trpc.io) + [Zod](https://zod.dev)
- Fonts: Geist and Fraunces via `next/font/google`, self-hosted at build time

No packages were added beyond what `create-t3-app` 7.40.0 generated.

## Project structure

```
src/
  app/
    page.tsx                      # Hero (theme control), tips, sources, footer
    layout.tsx                    # es-AR metadata, fonts, pre-paint theme script
    icon.svg
    _components/
      walk-app.tsx                # Client root: selected route, storage, ?ruta= sync
      route-chooser.tsx           # Preset + saved route radio cards
      itinerary-explorer.tsx      # Map, selected stop, progress, directions, stop cards
      route-map.tsx               # Schematic SVG map
      route-builder.tsx           # Build / reorder / save / edit / delete custom routes
      theme-control.tsx           # Claro / Noche / Sistema
    api/trpc/[trpc]/route.ts
  data/itinerary.ts               # Places, preset routes, sources, map streets (all content)
  lib/geo.ts                      # Distances, ordering, route splitting, map URLs, projection
  lib/storage.ts                  # localStorage keys and Zod validation for saved routes
  server/api/routers/itinerary.ts # tRPC: rutas, ruta, lugares, lugar, fuentes
  styles/globals.css              # Theme tokens (pink light + night)
```

To edit content, change `src/data/itinerary.ts` and keep every fact credited to an entry in `sources`.

## Local setup

Requirements: **Node.js 18.18 or newer** (developed on Node 24) and npm.

```bash
npm ci            # exact versions from package-lock.json
npm run dev       # http://localhost:3000
```

Production build and local preview:

```bash
npm run build
npm run start     # http://localhost:3000
```

No environment variables are required (`.env` is git-ignored). Set `NEXT_TELEMETRY_DISABLED=1` to
opt out of Next.js telemetry.

## Checks

```bash
npm run typecheck     # tsc --noEmit
npm run lint          # ESLint (next lint)
npm run format:check  # Prettier
npm run build         # production build (also type-checks and lints)
```

API smoke test against a running server:

```bash
curl -I http://localhost:3000/
curl "http://localhost:3000/api/trpc/itinerary.rutas"
curl "http://localhost:3000/api/trpc/itinerary.ruta?input=%7B%22json%22%3A%7B%22id%22%3A%22teatro%22%7D%7D"
curl "http://localhost:3000/api/trpc/itinerary.lugar?input=%7B%22json%22%3A%7B%22id%22%3A%22estadio-kolbowski%22%7D%7D"
curl "http://localhost:3000/api/trpc/itinerary.lugar?input=%7B%22json%22%3A%7B%22id%22%3A%22nope%22%7D%7D"  # 404
```

## Deployment (Vercel)

No extra configuration is needed. Vercel detects the Next.js preset, and there's no `vercel.json`
and no environment variables.

- **From GitHub (recommended):** push the repository, then in Vercel choose **Add New → Project →
  Import** and accept the defaults. Every push to `main` deploys to production, and other branches
  get preview URLs.
- **From the CLI:** run `vercel` for a preview deployment, then `vercel --prod`.

## Publishing to GitHub

The repository is meant to be published as a **private** repository named `skydive-villa-crespo-demo`:

```bash
gh repo create skydive-villa-crespo-demo --private --source . --remote origin --push
```
