# job_agent — reglas del proyecto

Suman a `NORMS.md` y `AGENTS.md` del workspace.

## Contexto

App web de búsqueda de empleo para agente IA. Ver `docs/PLAN.md` para la
arquitectura completa (esquema de datos, herramientas MCP, roadmap por
fases). **`docs/PLAN.md` es la fuente de verdad del diseño** — si el
stack o el esquema cambian, actualizarlo ahí.

## Normas obligatorias

- **Stack:** TypeScript full-stack — Next.js (App Router + Tailwind) +
  Drizzle ORM + Postgres (Supabase o Neon) + MCP server TS
  (`@modelcontextprotocol/sdk`). Elegido por velocidad de desarrollo.
- **CVs:** `cvs/CV-AngelLorenzo.html` y `cvs/CV-TalmaiBetancourt.html`
  son la fuente maestra para el matching (HTML → texto plano al ingestar
  en contexto del agente).
- **Notificaciones:** matches relevantes → **servidor Discord propio de
  job_agent** (proyecto separado de NexusLib). Bot = el de NexusLib
  (token en `master_nexuslib/_local/discord_bot_token.txt`, id
  `1576775357464449097`). Estructura de canales: **uno por tipo de
  empleo × persona** para matches + **un canal conjunto** con todo —
  ver `docs/PLAN.md` §8. Nunca pegar el token en repo ni chat.
- **Flujo acordado (PLAN.md §8):** ingesta → match por persona → canales
  Discord (por tipo×persona + conjunto) → **el agente lee las listas,
  filtra y mejora/adapta los CVs** de los matches que valgan la pena →
  humano postula. Sin postulación automática.
- **Principio del plan:** el agente NUNCA hace scraping ni llama APIs
  externas de pago en tiempo real — siempre consulta la BD sincronizada
  por workers. Cualquier conector nuevo respeta `JobSourceAdapter`.
- **Deduplicación:** `fingerprint` SHA-256 obligatorio en `jobs` —
  ninguna ingesta inserta sin él.
- **Seguridad:** endpoints del agente protegidos por `MCP_API_KEY`
  (Bearer). Cero postulación automática — el agente puntúa y nota,
  el humano postula.
- **Markdown:** normas `.md` del workspace aplican (markdownlint).
- **Diseño web (obligatorio leer antes de tocar UI):**
  `docs/DISENO.md` — sistema de diseño destilado de NexusLib adaptado al
  stack Next.js/Tailwind. Fuente de verdad visual; incluirla en el mismo
  commit cuando nazca de una decisión nueva.
