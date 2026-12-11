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

- [x] Servidor Discord creado: https://discord.gg/3uxWFJNUr
- [x] `DISCORD_GUILD_ID=1579138564728295444` guardado en `job_agent/.env`
- [x] Taxonomía de `job_types` definida:
  `bim-estructural`, `gis-geomatica`, `datos-ambientales`.
- [x] Canales creados (confirmado por el usuario):
  `#match-angel-bim-estructural`, `#match-talmai-bim-estructural`,
  `#match-angel-gis-geomatica`, `#match-talmai-gis-geomatica`,
  `#match-angel-datos-ambientales`, `#match-talmai-datos-ambientales`,
  `#matches`.
- [x] Bot de NexusLib (`1576775357464449097`) invitado y autorizado en el servidor.
- [ ] Código de notificación integrado con la ingesta (ver
  `src/lib/discord-notify.ts` y `src/lib/ingest.ts`).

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
  (define canales Discord y `jobs.job_type`). Taxonomía definida:
  `bim-estructural`, `gis-geomatica`, `datos-ambientales`.
- [ ] **Preferencia remoto** — ambos perfiles indican "Venezuela · Remoto"
  en sus CVs. Al crear los `search_profiles`, poner
  `workMode = 'remote'` como valor por defecto para Angel y Talmai, para
  que la ingesta filtre/priorice trabajos 100% remotos.
- [ ] **Geo** — ¿España only, Portugal (Landing.jobs), remoto global,
  Brasil? Afecta qué keys hacen falta y qué conectores activar.
- [ ] **Perfil de búsqueda inicial** — keywords/ubicaciones/modo de
  Angel y Talmai (se cargan en `search_profiles` desde el panel o SQL).
- [ ] **i18n del panel** — ¿ES-only o ES/EN? (DISENO.md §9).
- [ ] **Librería de iconos y componentes** — puedo decidir yo
  (sugerencia: `lucide-react` + componentes propios sobre Tailwind;
  shadcn/ui si prefieres base lista). Confirmar o delegar.

## 5. Ingesta semanal automatizada (lunes 09:00)

- [x] `scripts/run-weekly-ingest.ps1` — script de PowerShell para ejecutar
  `npm run ingest` con placeholders para las API keys de fuentes con auth.
- [x] `scripts/run-weekly-ingest.bat` — wrapper de doble clic.
- [x] `scripts/setup-weekly-task.ps1` — crea tarea programada de Windows
  (lunes 09:00). Ejecutar como Administrador una sola vez.

### Cómo activar la ingesta semanal

1. Edita `job_agent/scripts/run-weekly-ingest.ps1` y reemplaza los
   placeholders `TU_..._AQUI` con tus propias API keys (InfoJobs, Adzuna,
   Jooble, Himalayas, JSearch). Las consigues en los portales indicados en
   cada comentario del script.
2. Ejecuta `scripts/setup-weekly-task.ps1` como Administrador para crear
   la tarea programada (lunes 09:00).
3. O ejecuta manualmente `scripts/run-weekly-ingest.bat` cuando quieras
   probar la ingesta.

### Fuentes con clave (agregar al script)

| Variable | Portal | Fuente |
| :--- | :--- | :--- |
| `INFOJOBS_APP_ID` / `INFOJOBS_APP_SECRET` | developer.infojobs.net | InfoJobs (ES) |
| `ADZUNA_APP_ID` / `ADZUNA_APP_KEY` | developer.adzuna.com | Adzuna (19 países) |
| `JOOBLE_KEY_ES` / `JOOBLE_KEY_PT` / `JOOBLE_KEY_BR` | jooble.org | Jooble (ES/PT/BR) |
| `HIMALAYAS_API_KEY` | himalayas.app | Remoto global |
| `JSEARCH_API_KEY` | rapidapi.com | Google Jobs (200 req/mes) |

### Fuentes sin clave (ya funcionan)

Greenhouse, Lever, Remotive, Arbeitnow — ya integradas en
`src/lib/sources/`.

---

## 6. Cuando esté todo lo anterior (pre-Fase 4)

- [ ] Decidir hosting del panel (Vercel hobby sirve; o `next start` en
  la PC si es uso personal — el MCP puede ser local por stdio).
- [ ] Dominio (opcional).

---

**Nota:** el scaffold ya compila (`npm run dev` levanta el placeholder).
Nada de esto bloquea seguir con Fase 2 (conectores ATS sin key) salvo
la base de datos — la ingesta necesita `DATABASE_URL` sí o sí.
