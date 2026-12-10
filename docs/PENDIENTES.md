# Pendientes del usuario — job_agent

Todo lo que solo el usuario puede hacer (cuentas, keys, servidores,
decisiones de producto). Ordenado por cuándo se necesita. **Regla de
secretos:** ninguna key/token se pega en chat ni repo — se guardan en
`job_agent/.env` (gitignored) o variables de entorno; `.env.example`
documenta los nombres.

---

## 1. Base de datos — Supabase (hecho 2026-12-06)

- [x] Proyecto `angel_job-agent` (ref `zwehvgvaxgusegpxzwcy`, org nueva).
- [x] `DATABASE_URL` en `.env` — **session pooler**
  (`aws-1-us-east-2.pooler.supabase.com:5432`): la conexión directa es
  IPv6-only y esta PC no tiene IPv6 (TCP 5432 falla).
- [x] `npm run db:migrate` aplicado (`drizzle/0000`) — migración verde.
- [x] `SUPABASE_URL` + `SUPABASE_ANON_KEY` +
  `SUPABASE_SERVICE_ROLE_KEY` + `SUPABASE_ACCESS_TOKEN` en `.env`.
- [ ] **Rotar claves** — publishable/secret/access token se compartieron
  por chat una vez; rotar en Supabase (Settings → API / Access Tokens)
  y actualizar `.env` + config global MCP de Kilo.

## 2. Discord — servidor y canales (necesario para notificaciones)

- [ ] Crear servidor Discord propio `job_agent` (nombre libre).
- [ ] Estructura de canales (PLAN.md §8):
  - Un canal por **tipo de empleo × persona** — primero hay que definir
    los tipos. Sugerencia inicial: `#match-angel-tech`,
    `#match-talmai-tech`, `#match-angel-ops`, `#match-talmai-ops`…
    **Decidir la taxonomía de `job_types` contigo antes de crear los
    canales** (queda en `search_profiles.job_types` y `jobs.job_type`).
  - Un canal conjunto `#matches` con todo.
- [ ] Invitar el bot de NexusLib (`1576775357464449097`) al servidor y
  darle permisos: Ver canal, Enviar mensajes, Insertar enlaces,
  Adjuntar archivos (para CVs adaptados si se comparten).
- [ ] Pasar el **guild ID** del servidor nuevo (modo desarrollador →
  clic derecho en el servidor) — el token del bot ya está en
  `master_nexuslib/_local/discord_bot_token.txt`.

## 3. Keys de fuentes de empleo (Fase 2 — conectores)

Todas gratis/self-serve salvo indicación. Guardar en `job_agent/.env`:

| Variable | Dónde se saca | Fuente |
| :--- | :--- | :--- |
| `INFOJOBS_APP_ID` / `INFOJOBS_APP_SECRET` | Registro self-serve en developer.infojobs.net | InfoJobs (ES, conector #1 España) |
| `ADZUNA_APP_ID` / `ADZUNA_APP_KEY` | Registro gratis en developer.adzuna.com | Adzuna (19 países, no PT) |
| `JOOBLE_KEY_ES` / `JOOBLE_KEY_PT` / `JOOBLE_KEY_BR` | Formulario por dominio (es/pt/br.jooble.org) — una key por país | Jooble (descubrimiento multi-país) |
| `HIMALAYAS_API_KEY` | Registro gratis en himalayas.app | Himalayas (remote global, 60 req/min) |
| `JSEARCH_API_KEY` | RapidAPI → JSearch | Google Jobs (solo 200 req/mes — uso puntual) |
| `USAJOBS_API_KEY` + email | datos.usajobs.gov | Solo si interesan roles federales USA (opcional) |
| `TECHNOEMPLEO_ACCESS` | Solicitud por email a tecnoempleo.com/api-integraciones.php | Mayor board tech ES — **tarda en responder, pedir pronto** |

Sin key (conectores directos, Fase 2 puede empezar ya): Greenhouse,
Lever, Ashby, Workable, SmartRecruiters, Rippling, Jobicy, RemoteOK,
Working Nomads, Remotive, Arbeitnow, Landing.jobs, Junta Andalucía.

De pago (decidir más adelante, no bloquea): api.sh (LinkedIn),
JobsPipe, DataForSEO, TheirStack, Apify — ver `docs/FUENTES.md`.

## 4. Decisiones de producto pendientes

- [ ] **Taxonomía de `job_types`** — qué tipos de empleo importan
  (define canales Discord y `jobs.job_type`). Propuesta base: derivar
  de los perfiles de búsqueda de cada persona.
- [ ] **Geo** — ¿España only, Portugal (Landing.jobs), remoto global,
  Brasil? Afecta qué keys hacen falta y qué conectores activar.
- [ ] **Perfil de búsqueda inicial** — keywords/ubicaciones/modo de
  Angel y Talmai (se cargan en `search_profiles` desde el panel o SQL).
- [ ] **i18n del panel** — ¿ES-only o ES/EN? (DISENO.md §9).
- [ ] **Librería de iconos y componentes** — puedo decidir yo
  (sugerencia: `lucide-react` + componentes propios sobre Tailwind;
  shadcn/ui si prefieres base lista). Confirmar o delegar.

## 5. Cuando esté todo lo anterior (pre-Fase 4)

- [ ] Decidir hosting del panel (Vercel hobby sirve; o `next start` en
  la PC si es uso personal — el MCP puede ser local por stdio).
- [ ] Dominio (opcional).

---

**Nota:** el scaffold ya compila (`npm run dev` levanta el placeholder).
Nada de esto bloquea seguir con Fase 2 (conectores ATS sin key) salvo
la base de datos — la ingesta necesita `DATABASE_URL` sí o sí.
