# FUENTES — catálogo de fuentes de empleo para job_agent

Investigación consolidada (4 agentes en paralelo, verificación contra
docs oficiales, late-2026). Cobertura objetivo: **EEUU + Europa, EN/ES,
PT para Talmai**. Re-verificar límites free tier al implementar — cambian.

Tiers: **T1** = API/feed oficial o público documentado (construir) ·
**T2** = oficial con fricción/ToS condicional · **T3** = scrape-only o
prohibido (no construir salvo flag explícita).

---

## T1 — Conectores prioritarios

### ATS públicos (el filón: APIs JSON documentadas, sin auth)

Todos exponen endpoints públicos que alimentan sus propias páginas de
empleo. **No son scraping** — son API surface oficial.

| ATS | Endpoint | Auth | Notas |
| :--- | :--- | :--- | :--- |
| **Greenhouse** | `boards-api.greenhouse.io/v1/boards/{token}/jobs` (+`?content=true`, `?pay_transparency=true`) | Ninguna (GET) | El más simple: 1 request = board entero. Token = slug de `boards.greenhouse.io/{token}`. |
| **Lever** | `api.lever.co/v0/postings/{site}?mode=json` (EU: `api.eu.lever.co`) | Ninguna | `workplaceType` remoto/híbrido/onsite, `salaryRange`, descripciones completas. **robots.txt: Crawl-delay 1s** — respetar. ToS explícita permite scraping. |
| **Ashby** | `api.ashbyhq.com/posting-api/job-board/{name}` (+`?includeCompensation=true`) | Ninguna | Campos más ricos: `isRemote`, `workplaceType`, `compensation`, `descriptionPlain`+HTML, `secondaryLocations`. Saltar `isListed:false`. |
| **Workable** | `apply.workable.com/api/v1/widget/accounts/{subdomain}?details=true` | Ninguna | Endpoint widget no documentado (usable pero vigilar). **1 fila por ubicación** → dedupe por `shortcode`. |
| **Teamtailor** | `{co}.teamtailor.com/jobs.json` (JSON Feed 1.1) | Ninguna | Trivial; metadatos escasos (sin remote flag salvo tag TELECOMMUTE). |
| **Recruitee** | `{co}.recruitee.com/api/offers/` | Ninguna **hoy** | ⚠️ **Feb 2027**: sin token `X-Careers-Sites-Token` → 401. Plan B: XML feed `/api/feeds/offers.xml` (exento). |
| **SmartRecruiters** | `api.smartrecruiters.com/v1/companies/{id}/postings` | Ninguna | Lista sin descripción → N+1 detail calls. Filtros `locationType=REMOTE`. |
| **Rippling** | `ats.rippling.com/api/v2/board/{slug}/jobs` | Ninguna | Endpoint migró v1→v2 (misma ruta same-origin); vendor inestable, pinear y monitorear. |
| **Personio** | `{co}.jobs.personio.de/xml?language=en` | Ninguna | XML no JSON, opt-in del employer, buenos campos salary. |

**Descubrimiento de boards (el problema real):** ningún ATS publica
directorio. Recursos seed:

- `kalebconfer-sys.github.io/job-board-directory` — **12.244 boards
  confirmados** (8 ATS) en CSV/JSON con URL + endpoint API por fila
- `wordhalm.github.io/ats-job-board-finder` — ~25.787 empresas → slugs
- `moonie0201/ats-directory` (GitHub) — JSONL verificado en vivo
- Estrategia propia: watchlist de empresas objetivo + probe una vez +
  guardar `(provider, slug)` en DB

**Prioridad ATS:** Greenhouse + Lever + Ashby primero (documentados,
1 call/board, campos ricos) → Recruitee/Teamtailor/Workable →
SmartRecruiters/Rippling/Personio si las empresas target los usan.

### Agregadores con API/feed libre

| Fuente | Endpoint | Auth | Cobertura | Notas |
| :--- | :--- | :--- | :--- | :--- |
| **InfoJobs** ⭐ES | `api.infojobs.net/api/1/offer` | Basic (app registration self-serve en developer.infojobs.net) | España privada, el mayor board ES | `q` con operadores `puesto:`/`poblacion:`/`empresa:`, `province`, `category`, paginación. ToS: cacheo permitido, no republicar como portal, no datos de usuario. **Conector #1 España.** |
| **Adzuna** ⭐multi | `api.adzuna.com/v1/api/jobs/{cc}/search/{page}?app_id&app_key` | Key gratis self-serve | 19 países: `es us gb de fr it nl br mx`… (**no PT**) | `what`, `where`, `max_days_old`, salary, remote flag. ToS permite explícitamente "personal job search". Descripciones truncadas (~500 chars). ~250 calls/día. |
| **Jooble** | `POST {cc}.jooble.org/api/{key}` | Key por país (formulario email) | Multi-país incl. `es`/`br`/`pt`/`us` | 100 req/día/key. Agregador de miles de sitios — buen discovery. Snippet + link, sin descripción completa. |
| **JSearch** (RapidAPI) | `jsearch.p.rapidapi.com/search-v2` | RapidAPI key | Google for Jobs index, `country` param | **Solo 200 req/mes** free — usar para queries ES puntuales, no bulk. |
| **Himalayas** ⭐remote | `himalayas.app/jobs/api` + `/search` | Ninguna (key gratis → 60/min, 10k/día) | Remote global, filtro `country`/timezone | Mejor API remote documentada. ToS permite backfill de board propio. |
| **Jobicy** ⭐remote | `jobicy.com/api/jobs` | Ninguna | Remote global | JSON con salaryMin/Max, filtros location/category/level. |
| **RemoteOK** | `remoteok.com/api` + `/remote-jobs.rss` | Ninguna | Remote global | ~100 últimos. **Elemento [0] = aviso legal — skip.** Crawl-delay 1s. HTML entities en títulos (limpiar). ToS: link-back + nombrar fuente. |
| **WeWorkRemotely** | `weworkremotely.com/remote-jobs.rss` + feeds por categoría | Ninguna | Remote global | **Feed oficial documentado.** Descripción HTML completa + `expires_at` en items. |
| **Working Nomads** | `workingnomads.com/api/exposed_jobs/` | Ninguna | Remote global | JSON newest-first, `location_eligibility` por job. |
| **Remotive** | `remotive.com/api/remote-jobs` | Ninguna | Remote global | **ToS restrictiva**: ≤4 fetches/día, 24h delay, link-back obligatorio. Usar 1-2×/día. |
| **Arbeitnow** | `arbeitnow.com/api/job-board-api` | Ninguna | EU (DE/UK/FR/CH/NL — sin España nativa, sí remote-EU) | 300/page, paginación. Crawl-delay, link-back si se muestra. Sin salary. |
| **The Muse** | `themuse.com/api/public/jobs` | Ninguna (key opcional sube límites) | US/UK curado | 500 req/h anónimo. Inventario fino, prioridad baja. |
| **Landing.jobs** ⭐PT | `landing.jobs/api/v1/jobs?limit&offset` | Ninguna (endpoints jobs/companies abiertos) | **Portugal + EU tech** | JSON con salary gross, remote flag, descripciones completas. **Conector #1 portugués.** |
| **USAJobs** | `data.usajobs.gov/api/Search` | Key gratis + User-Agent=email registrado | Solo empleo federal USA | Nicho pero oficial y estable. Solo si interesan roles federales remotos. |
| **Junta Andalucía** | `datos.juntadeandalucia.es/api/v0/job-offering-public-sector` | Ninguna | Andalucía público/SAE | Open Data oficial, daily, JSON/CSV/XML. Alto valor para Córdoba. |

### Gupy (Brasil) — ❌ verificado: requiere auth

`api.gupy.io/api/v2/jobs` devuelve **401 sin token** (test en vivo
2026-12-02). No es API pública de lectura — queda como T3 salvo que se
consiga credencial partner. Brasil depende entonces de: Adzuna `br`,
Jooble `br`, DatumBR (de pago) o scrape flaggeado.

---

## T2 — Con condiciones / fricción

| Fuente | Estado |
| :--- | :--- |
| **EURES** (portal empleo UE) | Endpoint público no oficial `POST europa.eu/eures/api/jv-searchengine/public/jv-search/search` cubre 31 países (~1.300 vacantes ES). **ToS prohíbe extracción automatizada a no-partners** — usable para uso personal bajo riesgo propio, NO republicar. Alternativa legal: pedir acceso como partner vía SEPE/NCO. Alto valor (ofertas oficiales SES). |
| **Tecnoempleo** | API partner-only: pedir acceso por email (`tecnoempleo.com/api-integraciones.php`) — devuelven XML/JSON. Mayor board tech de España. **Acción: enviar solicitud.** |
| **Careerjet** | API pensada para publishers afiliados: exige `user_ip`/`user_agent` por request y prohíbe construir DB propia. **Skip** salvo encaje legal raro. |
| **EURAXESS** | RSS `euraxess.ec.europa.eu/job-feed` posiblemente vivo (sin verificar). Solo relevante para roles investigación/PhD — marginal. |
| **CareerOneStop/NLx** | USA: ya no aceptan registros API nuevos; requests vía NLx Research Hub (investigación). No planificar. |
| **Jooble límites** | Free tier documentado inconsistentemente (100/día vs 500 lifetime) — verificar al registrarse. |
| **Jooble PT/BR keys** | Keys separadas por dominio (`pt.jooble.org`, `br.jooble.org`) — una key no sirve para todos. |

---

## Plataformas agregadoras de terceros (cubren las grandes)

Los gigantes sin API (LinkedIn, Indeed, Glassdoor, Catho, Computrabajo…)
sí son accesibles vía **APIs de terceros que hacen la recolección por
ti** — tú consumes su JSON, no scrapeas nada. Riesgo ToS lo asume el
proveedor; escala personal = riesgo práctico bajo.

| Proveedor | Plataformas cubiertas | Precio | Notas |
| :--- | :--- | :--- | :--- |
| **api.sh** ⭐ | LinkedIn dedicado + Catho (BR) | **1.000 créditos/mes gratis**; luego ~$1/1k calls | REST simple, filtros `posted=24h/week/month`, detalle con salary/applicants. La mejor para LinkedIn puro a volumen personal. |
| **JobsPipe** ⭐ | LinkedIn first-class + Indeed + ATS, ~31 países | 1.000 créditos únicos gratis; $19.6/mo→10k/mes (créditos reciclan) | Mejor DX/filtros (fecha, ciudad, país, salary, remote, dedup, ghost-job score). `source_or:["linkedin"]`. Sandbox sin key. |
| **Apify actors** | LinkedIn job search (harvestapi/bebity/cursor) | ~$1-1.5/1k resultados; **$5/mo crédito gratis** ≈5k resultados | Por resultado, on-demand. Solo actors que NO piden sesión/cookies (los que sí = riesgo ban de cuenta). |
| **Techmap/JobDataFeeds** (RapidAPI) | **270+ fuentes**: LinkedIn, Indeed, Glassdoor, Xing, careerjet, ATS | 100 req=1k jobs/mes gratis; $29/mo→30k | El agregador más amplio por registro; LinkedIn no aislado. JSON-LD JobPosting schema. |
| **JSearch** (RapidAPI) | Google for Jobs → incluye LinkedIn/Indeed/etc como apply_options | 200 req/mes gratis; $75/mo Pro | Ya en Ola 2 — cubre "big platforms" indirectamente vía Google. |
| **Fantastic.jobs** | LinkedIn (9M+/mes de su índice) + wellfound/YC | $45/mo mínimo 5k; trial 500 | EN se refresca hourly, otros países con delay — frescura ES/PT sin verificar. |
| **Bright Data Scraper API** | LinkedIn Jobs dedicado | ~$1.50/1k PAYG; ~5k registros/mes gratis | Infra anti-bot más seria; overkill pero cero mantenimiento. |
| **Oxylabs / Smartproxy** | Web Scraper API genérico (tú apuntas a URLs de LinkedIn) | desde $0.50/1k, trials 2k | Menos turnkey que los dedicados. |
| **DataForSEO Google Jobs** ⭐ | Los 3 vía índice Google (`via`+`apply_options`) | **~$0.60/1k resultados**, depth 200, PAYG $50 min | **El más barato por registro** de los Google-engines. `gl`/`hl`/`location_code` completo. Lag del índice Google (horas-días), `posted_at` granularidad gruesa. |
| **SerpApi** (`engine=google_jobs`) | Los 3 vía Google | 250 búsquedas/mes gratis; $25/mo→1k | Bug conocido: usar `google_jobs` no `google_jobs_listing` (éste omite `apply_options`). ~10 resultados/búsqueda. |
| **SearchAPI.io** (`engine=google_jobs`) | Los 3 vía Google | $40/mo→10k búsquedas, solo éxitos facturan | Alternativa SerpApi, más barata a volumen. Sin free tier real. |
| **TheirStack** ⭐ | **Afirma LinkedIn+Indeed+ATS directos**, 377k fuentes, 195 países | 200 créditos/mes gratis; $19/mo→1.5k | **Única fuente directa con licencia limpia (B2B)**. Webhooks new/closed jobs, `discovered_at` para dedup. **Verificar cobertura LinkedIn empíricamente antes de pagar** (buscar un puesto solo-LinkedIn). |
| **OpenWeb Ninja** (RapidAPI) | LinkedIn+Indeed+Glassdoor endpoints separados | Free tier; $25/mo | "Una API = los 3" — verificar frescura real por fuente antes de confiar. |
| **ZenRows / ScraperAPI / ScrapingBee** | DIY contra páginas públicas | $16-49/mo, créditos por request | LinkedIn=30 créditos/req en ScraperAPI (~$0.015/req). Anti-bot propio — último recurso. |
| **LinkUp (linkupapi.com)** ⚠️ | Indeed+LinkedIn (v1 crawler); v2 usa TU cuenta LinkedIn | Créditos / $55/mo+ | **Alto riesgo ToS**: v2 requiere sesiones LinkedIn reales (riesgo ban). Descartable salvo necesidad. |
| **Neuvoo/Talent.com** | Probablemente incluye LinkedIn (litigios previos), sin campo `via` | Vía api.sh ~$1/1k | Sin provenance por listing — tratar como "probablemente LinkedIn". |

**No hacen lo que parecen (verificado):**
Serper.dev y ValueSERP **no tienen engine de jobs** (solo SERP orgánico).
Jooble **no indexa LinkedIn** (es agregador de boards/ATS con keys por
país y caps pequeños — API pensada para publishers, no data feed).
Careerjet free API inutilizable para pipelines (IP/UA de usuario final
obligatorios, redirects de tracking, sin storage). People Data Labs y
LinkUp clásico = solo career pages. jobdataapi = solo ATS. Sentrion =
meta-agregador sin los 3 grandes. JobSpy/jobdrop (GitHub MIT) = scrapeo
local propio, tú mantienes anti-bot e IP.

**Dato clave — Glassdoor:** **ningún agregador directo lo cubre**;
la única vía realista es el índice de Google Jobs (DataForSEO/SerpApi)
que sí devuelve Glassdoor en `apply_options`.

**Trampas verificadas:** CleanJobData, The Jobs API, jobdataapi,
VeritaHire, Gridlode = **NO incluyen LinkedIn/Indeed/Glassdoor** (solo
ATS propios de empresas; además caros o US-only). No confundir marketing.

**Recomendación big-platforms:**

- **LinkedIn puro** → api.sh (free tier probable) o JobsPipe
- **Los 3 grandes a la vez, barato** → **DataForSEO Google Jobs**
  (~$0.60/1k, única vía para Glassdoor)
- **Feed directo normalizado con licencia limpia** → TheirStack $19/mo
  (verificar cobertura LinkedIn primero)
- **Fallback calidad** → SerpApi free tier para probar el flujo
- Techmap como complemento del long tail

Todo como conectores opcionales de pago/credits — la base gratuita
(Ola 1+2) ya cubre ES/remote/PT sin ellas.

---

## T3 — No construir (ToS hostil / sin API)

| Fuente | Motivo |
| :--- | :--- |
| **LinkedIn** (todos los países) | Sin API de lectura propia — **pero accesible vía agregadores de terceros** (ver sección anterior: api.sh, JobsPipe, Apify…). Self-scraping prohibido. |
| **Indeed** (todos) | Sin API de lectura — cubierto parcialmente por agregadores terceros (JobsPipe, Techmap) y Adzuna/Jooble. Self-scraping prohibido. |
| **Glassdoor** | Sin API — cubierto por Techmap/JobsPipe como fuente más. |
| **Infoempleo, Computrabajo, Turijobs** | Sin API/feed público; scrape-only. Cubiertos indirectamente por Adzuna/Jooble. |
| **SEPE/Empléate** | Sin API documentada; solicitud de open data pendiente en datos.gob.es. Las vacantes fluyen a EURES. |
| **Catho, Vagas.com.br, InfoJobs BR, Programathor, Trampos, Remotar BR** | BR: sin API pública (salvo wrappers de pago: api.sh, DatumBR semanal 16 portales). |
| **Expresso Emprego, Sapo Emprego, Net-Empregos, TechJobs.pt** | PT: scrape-only. Landing.jobs + Jooble PT cubren lo principal. |
| **FlexJobs, Dynamite, NoDesk, Remote.co, PowerToFly, Built In, Dice, Monster, ZipRecruiter, SimplyHired** | Sin API pública; scrape-only o de pago. |
| **AcademicPositions** | Cloudflare 403 a scrapers; JSON-LD en páginas. Solo si roles académicos EU importan → EURAXESS/EURES. |

**Atajo BR de pago (opcional):** `api.datumbr.com` — dataset semanal
de 16 portales BR (178k jobs, schema normalizado ES→PT). Solo si el
long tail BR justifica el coste.

---

## Estrategia de conectores propuesta (Phase 2)

### Ola 1 — sin registro, JSON/feed puro (empezar ya)

Verificado en vivo 2026-12-02 (HTTP 200 + payload real):
`Himalayas`, `Jobicy`, `RemoteOK`, `WWR RSS`, `Working Nomads`*,
`Arbeitnow`, `Landing.jobs`, `Remotive` (1-2×/día por ToS),
`Junta Andalucía`*, ATS: **Greenhouse + Lever + Ashby** sobre una
watchlist seed (descargar directorio CSV como registry inicial).
(* Working Nomads y Junta Andalucía sin test en vivo aún — endpoints
documentados, verificar al implementar.)

### Ola 2 — keys gratis (registro manual del usuario)

`Adzuna` (app_id/app_key — ES+US+BR), `InfoJobs` (app Basic auth —
conector ES principal), `Jooble` keys por país (es/br/pt/us),
`JSearch` (200/mes — queries ES puntuales), `USAJobs` (si aplica).

### Ola 3 — acciones/decisiones

- **Gupy**: ~~test en vivo~~ → **401 sin auth (verificado 2026-12-02)** —
  descartado salvo credencial partner
- **Tecnoempleo**: enviar solicitud de API partner
- **EURES**: decidir riesgo ToS (uso personal) vs solicitud partner
- **Discord bot**: crear servidor job_agent + canal (pendiente usuario)

### Notas de implementación

- Normalización común: `source`, `external_id`, `fingerprint` (SHA-256
  empresa+titulo+ubicación normalizados — cubre duplicados cross-source:
  InfoJobs/Jooble/EURES se solapan mucho)
- `raw_json` jsonb por si un conector necesita reprocesar
- Rate limits a respetar: Lever crawl-delay 1s, RemoteOK 1s,
  Remotive ≤4/día, EURES ~10s, Himalayas 60/min keyed
- Descripciones: Adzuna trunca → guardar `redirect_url`; el detalle
  completo se resuelve on-demand si el match lo amerita
- Workers diarios bastan para todo (6-12h del plan es conservador)
- Idiomas: `language` detectada por fuente/perfil — ES para InfoJobs/
  Adzuna-es/Junta, EN para remote boards, PT para Landing.jobs/Jooble-PT

## Registro de credenciales necesarias

| Key | Dónde se consigue | Estado |
| :--- | :--- | :--- |
| `ADZUNA_APP_ID` + `ADZUNA_APP_KEY` | developer.adzuna.com | pendiente |
| `INFOJOBS_CLIENT_ID` + `INFOJOBS_CLIENT_SECRET` | developer.infojobs.net | pendiente |
| `JOOBLE_{ES,BR,PT,US}_API_KEY` | jooble.org/api (form por país) | pendiente |
| `RAPIDAPI_KEY` (JSearch) | rapidapi.com | pendiente (opcional) |
| `USAJOBS_API_KEY` | usajobs.gov developer | opcional |
| `HIMALAYAS_API_KEY` | himalayas.app/api | opcional (sube límites) |
