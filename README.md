# job_agent

Web app de búsqueda de empleo para agente IA: motor de ingesta,
normalización y almacenamiento de ofertas, con panel web + capa MCP/REST
para que un agente (Claude u otro) consulte, puntúe y gestione vacantes.

- **Plan de arquitectura:** `docs/PLAN.md` (fuente de verdad del diseño)
- **Fuentes de empleo:** `docs/FUENTES.md` (catálogo de APIs/feeds por
  tier, endpoints, auth, ToS y prioridad de conectores — investigación
  consolidada, endpoints Ola 1 verificados en vivo)
- Reglas del proyecto: `AGENTS.md` (suman a `NORMS.md` y `AGENTS.md` del workspace)
- Sistema de diseño: `docs/DISENO.md` (destilado de normas NexusLib,
  adaptado a Next.js/Tailwind)
- Pendientes del usuario (cuentas, keys, decisiones): `docs/PENDIENTES.md`

## Stack

TypeScript full-stack: **Next.js 16 (App Router + Turbopack) + Tailwind
CSS v4 + Drizzle ORM + Postgres** (proyecto Supabase propio, pendiente
de crear — misma org que NexusLib). MCP server TS en Fase 3.

## Estructura

```text
src/
├── app/            ← layout, page, globals.css (tokens DISENO.md §2)
└── db/
    ├── schema.ts   ← search_profiles, jobs, job_persona_match
    └── index.ts    ← cliente Drizzle (postgres.js)
drizzle/            ← migraciones SQL generadas (drizzle-kit)
docs/               ← PLAN.md (fuente de verdad), FUENTES.md, DISENO.md
cvs/                ← CVs HTML maestra (Angel, Talmai)
```

## Estado

**Fase 1 scaffold lista (2026-12-04):** Next.js + Tailwind + Drizzle +
schema propio con migración `0000` generada. `npm run typecheck` y
`npm run build` verdes. Pendiente: proyecto Supabase nuevo →
`DATABASE_URL` en `.env` (ver `.env.example`) → `npm run db:migrate`.
