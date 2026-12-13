# job_agent

Web app de búsqueda de empleo para agente IA: motor de ingesta, normalización y almacenamiento de ofertas, con panel web + capa MCP/REST para que un agente (Claude u otro) consulte, puntúe y gestione vacantes.

- **Plan de arquitectura:** `docs/PLAN.md` (fuente de verdad del diseño)
- **Fuentes de empleo:** `docs/FUENTES.md` (catálogo de APIs/feeds por tier, endpoints, auth, ToS y prioridad de conectores)
- **Reglas del proyecto:** `AGENTS.md` (suman a `NORMS.md` y `AGENTS.md` del workspace)
- **Sistema de diseño:** `docs/DISENO.md` (destilado de normas NexusLib, adaptado a Next.js/Tailwind)
- **Pendientes del usuario (cuentas, keys, decisiones):** `docs/PENDIENTES.md`

## Stack

TypeScript full-stack: **Next.js 16 (App Router + Tailwind CSS v4) + Drizzle ORM + Postgres** (Supabase propio). MCP server TS en Fase 3. Workers de ingesta vía **GitHub Actions** (cron).

## Estructura

```
src/
├── app/            ← layout, page, globals.css (tokens DISENO.md §2)
├── db/
│   ├── index.ts    ← cliente Supabase JS (@supabase/supabase-js, REST/HTTP)
│   ├── schema.ts   ← search_profiles, jobs, job_persona_match
│   └── supabase.ts ← helpers Supabase JS (insert, upsert, select)
├── lib/
│   ├── ingest.ts           ← motor de ingesta: buildAdapters + runIngest
│   ├── matching.ts         ← motor de match keywords (0-100) vs perfiles
│   ├── normalize.ts        ← fingerprint SHA-256, stripHtml, detectWorkMode
│   ├── search-profiles.ts  ← perfiles Angel/Talmai con keywords ES+EN
│   └── discord-notify.ts   ← notificación a canales Discord (por tipo×persona + #matches)
└── scripts/
    ├── ingest.ts       ← punto de entrada de ingesta (carga .env local / secrets CI)
    └── test-discord.ts ← prueba de conexión a Discord
drizzle/            ← migraciones SQL generadas (drizzle-kit)
src/lib/sources/    ← conectores de fuentes de empleo
  ├── arbeitnow.ts   (sin clave)
  ├── greenhouse.ts  (sin clave)
  ├── jooble.ts      (clave JOOBLE_KEY_ES)
  ├── hismalayas.ts  (clave HIMALAYAS_API_KEY)
  ├── jsearch.ts     (clave JSEARCH_API_KEY)
  ├── lever.ts       (sin clave)
  └── remotive.ts    (sin clave)
docs/               ← PLAN.md, FUENTES.md, DISENO.md, PENDIENTES.md
cvs/                ← CVs HTML maestra (Angel, Talmai)
.github/workflows/  ← ingest.yml (cron lun/mie/vie 09:00), test-discord.yml (manual)
```

## Estado

**Fase 2 en curso:** conectores con y sin clave funcionando. Ingesta automática desplegada en GitHub Actions.

### Conectores implementados

| Fuente | Clave requerida | Estado | Variables de entorno |
|--------|----------------|--------|----------------------|
| Arbeitnow | No | ✅ Activo | — |
| Remotive | No | ✅ Activo | — |
| Greenhouse | No | ⚠️ Sin boards configurados | `GREENHOUSE_BOARDS` |
| Lever | No | ⚠️ Sin companies configuradas | `LEVER_COMPANIES` |
| Jooble ES | Sí | ✅ Activo | `JOOBLE_KEY_ES` |
| Himalayas | Sí | ✅ Activo | `HIMALAYAS_API_KEY` |
| JSearch (RapidAPI) | Sí | ✅ Activo | `JSEARCH_API_KEY` |
| InfoJobs | Sí | ⚠️ App registration cerrado | `INFOJOBS_APP_ID` / `INFOJOBS_APP_SECRET` |
| Adzuna | Sí | ⚠️ Sin clave | `ADZUNA_APP_ID` / `ADZUNA_APP_KEY` |
| Jooble PT/BR | Sí | ⚠️ Sin clave | `JOOBLE_KEY_PT` / `JOOBLE_KEY_BR` |
| USAJobs | Sí | ⚠️ Sin clave | `USAJOBS_API_KEY` / `USAJOBS_EMAIL` |
| Tecnoempleo | Sí | ⚠️ Pendiente solicitud | `TECNOEMPLEO_ACCESS` |

### Perfiles de búsqueda

6 perfiles (3 Angel + 3 Talmai) con keywords en **español e inglés**:

| Perfil | Persona | jobType | Keywords ejemplo |
|--------|---------|---------|------------------|
| Angel - BIM Estructural | angel | bim-estructural | revit, bim, structural, modeler, clash detection, steel, concrete, quantities |
| Angel - GIS Geomática | angel | gis-geomatica | qgis, arcgis, geomatics, remote sensing, dem, satellite, python, postgis |
| Angel - Datos Ambientales | angel | datos-ambientales | GHG, IPCC, UNFCCC, environmental data, greenhouse gases, climate change, sustainability |
| Talmai - BIM Estructural | talmai | bim-estructural | revit, bim, structural, modeler, parametric, interoperability, architecture |
| Talmai - GIS Geomática | talmai | gis-geomatica | qgis, arcgis, geomatics, remote sensing, satellite imagery, dem, postgis |
| Talmai - Datos Ambientales | talmai | datos-ambientales | GHG, IPCC, UNFCCC, environmental data, greenhouse gases, sustainability, lca |

Umbral de match: **40%** (keywords encontradas / total keywords del perfil × 100).

### Canales de Discord

Un canal por tipo de empleo × persona + canal conjunto `#matches`:

- `#match-angel-bim-estructural`, `#match-talmai-bim-estructural`
- `#match-angel-gis-geomatica`, `#match-talmai-gis-geomatica`
- `#match-angel-datos-ambientales`, `#match-talmai-datos-ambientales`
- `#matches` (conjunto)

Bot: servidor propio de job_agent (token de NexusLib `1576775357464449097`, invitado al servidor).

## Automatización (GitHub Actions)

El workflow **`.github/workflows/ingest.yml`** ejecuta `npm run ingest` los **lunes, miércoles y viernes a las 09:00 (hora España)** en los runners de GitHub Actions. No es necesario dejar la PC encendida.

También se puede lanzar manualmente desde la pestaña "Actions" de GitHub.

### Variables de entorno necesarias en GitHub Actions (Settings > Secrets and variables > Actions)

| Secreto | Valor de ejemplo | Obligatorio |
|---------|-----------------|-------------|
| `SUPABASE_URL` | `https://zwehvgvaxgusegpxzwcy.supabase.co` | Sí |
| `SUPABASE_SERVICE_ROLE_KEY` | `sb_secret_...` | Sí |
| `JOOBLE_KEY_ES` | `686d0d38-...` | Sí (para Jooble ES) |
| `HIMALAYAS_API_KEY` | `hml_9e07...` | Sí (para Himalayas) |
| `JSEARCH_API_KEY` | `f00bd16d...` | Sí (para JSearch) |
| `DISCORD_BOT_TOKEN` | `MTU3Njc3...` | Sí |
| `DISCORD_GUILD_ID` | `1579138564728295444` | Sí |

El archivo `.env` local (gitignored) contiene los mismos valores para pruebas en la PC.

## Cómo probar

```powershell
# En la PC local
cd C:\Users\angellrnzo\Documents\Workspace\job_agent
npm run ingest
```

```powershell
# Probar conexión a Discord (solo si se quiere verificar el bot)
npx tsx src/scripts/test-discord.ts
```

## Reglas importantes

- **Cero postulación automática:** el agente filtra, puntúa y notifica; el humano postula.
- **Deduplicación:** fingerprint SHA-256 obligatorio (empresa_normalizada + título_normalizado + ubicación).
- **No scraping en tiempo real:** la ingesta consulta la BD sincronizada por workers, nunca APIs externas de pago en tiempo real desde el agente.
- **Endpoints del agente** protegidos por `MCP_API_KEY` (Fase 3, pendiente).

## Próximos pasos

1. Activar Greenhouse/Lever con boards/companies reales.
2. Solicitar acceso a Tecnoempleo (email a api-integraciones.php).
3. Configurar InfoJobs cuando reabran el registro de apps.
4. Fase 3: servidor MCP TS + `MCP_API_KEY`.
5. Fase 4: panel web (Next.js) + despliegue (Vercel o similar).
