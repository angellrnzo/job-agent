# Plan de Arquitectura: Web App de Búsqueda de Empleo para Agente IA (Claude)

## 1. Objetivo y Enfoque
Construir una aplicación web que actúe como **motor de ingesta, normalización y almacenamiento de ofertas de empleo**, exponiendo una interfaz limpia (**Servidor MCP + API REST**) para que un agente de IA (como Claude Desktop, Claude Code o un flujo automatizado) consulte, filtre y evalúe vacantes sin realizar *scraping* en tiempo real ni saturar su ventana de contexto.

---

## 2. Arquitectura del Sistema

```text
+-----------------------+       +-------------------------+
| Fuentes Externas      |       | Panel Web (Frontend)    |
| - APIs Agregadoras    |       | - Búsquedas guardadas   |
| - Feeds ATS Públicos  |       | - Tablero de vacantes   |
| - Conectores/Apify    |       | - Gestión de API Keys   |
+-----------+-----------+       +------------+------------+
            |                                |
            v                                v
+-----------+--------------------------------+------------+
| Backend & Workers (Ingesta, Normalización, Deduplicación) |
+---------------------------+-----------------------------+
                            |
                            v
              +-------------+-------------+
              | Base de Datos (PostgreSQL)|
              +-------------+-------------+
                            |
                            v
              +-------------+-------------+
              | Capa de Agente (MCP + API)|
              +-------------+-------------+
                            |
                            v
              +-------------+-------------+
              | Agente IA (Claude)        |
              +---------------------------+
```

### Componentes Principales
1. **Panel Web (Frontend):** Interfaz para configurar criterios de búsqueda (palabras clave, ubicación, modalidad, rango salarial), explorar vacantes deduplicadas, revisar puntuaciones de afinidad y gestionar estados (`new`, `shortlisted`, `applied`, `archived`).
2. **Motor de Ingesta y Normalización (Backend + Workers):** Tareas programadas (cada 6–12 horas) que consultan fuentes estructuradas, estandarizan los campos a un esquema único y evitan duplicados.
3. **Base de Datos:** Almacena vacantes normalizadas, configuraciones de búsqueda, historial de ejecuciones y registros de auditoría del agente.
4. **Capa de Exposición para el Agente (MCP Server + REST API):** Provee herramientas acotadas y paginadas para que el agente busque, lea detalles y actualice estados bajo demanda.

---

## 3. Stack Tecnológico Recomendado

| Capa | Opción Full-Stack TypeScript | Opción Modular Python + Next.js |
| :--- | :--- | :--- |
| **Frontend** | Next.js (App Router) + Tailwind CSS | Next.js (App Router) + Tailwind CSS |
| **Backend / API** | Next.js Route Handlers / Hono | FastAPI (Python 3.12+) |
| **Base de Datos** | PostgreSQL (Supabase / Neon) + Drizzle ORM | PostgreSQL + SQLAlchemy / Alembic |
| **Workers / Cron** | Inngest / Trigger.dev / GitHub Actions | Celery / APScheduler / GitHub Actions |
| **Interfaz Agente** | `@modelcontextprotocol/sdk` (TypeScript) | `mcp` (Python SDK) |

---

## 4. Modelo de Datos (Esquema Base)

### Tabla `search_profiles` (Criterios de búsqueda)
* `id` (UUID, PK)
* `name` (VARCHAR): Ej. *"Backend Senior Remoto"*
* `keywords` (TEXT[]): Ej. `["Python", "FastAPI", "PostgreSQL"]`
* `locations` (TEXT[]): Ej. `["Remote", "LATAM", "Spain"]`
* `work_mode` (ENUM): `remote`, `hybrid`, `onsite`, `any`
* `is_active` (BOOLEAN)
* `last_run_at` (TIMESTAMP)

### Tabla `jobs` (Vacantes normalizadas)
* `id` (UUID, PK)
* `fingerprint` (VARCHAR, UNIQUE): Hash SHA-256 de `empresa_normalizada + titulo_normalizado + ubicacion` para deduplicación.
* `title` (VARCHAR)
* `company` (VARCHAR)
* `location` (VARCHAR)
* `work_mode` (ENUM): `remote`, `hybrid`, `onsite`, `unknown`
* `salary_min` (INTEGER, nullable)
* `salary_max` (INTEGER, nullable)
* `salary_currency` (VARCHAR, nullable)
* `description_clean` (TEXT): Texto limpio en Markdown sin HTML innecesario.
* `apply_url` (TEXT)
* `source` (VARCHAR): Ej. `jsearch`, `greenhouse`, `lever`, `adzuna`
* `published_at` (TIMESTAMP)
* `status` (ENUM): `new`, `shortlisted`, `applied`, `archived`
* `match_score` (INTEGER, nullable): Puntuación `0-100` asignada por el agente o reglas.
* `agent_notes` (TEXT, nullable): Resumen o motivo de descarte/selección generado por Claude.
* `created_at` (TIMESTAMP)

---

## 5. Especificación de Herramientas MCP para el Agente

Para optimizar el consumo de tokens y evitar alucinaciones, el servidor MCP debe exponer herramientas concretas y paginadas:

1. **`search_jobs`**
   * **Propósito:** Buscar vacantes almacenadas según filtros.
   * **Parámetros:** `query` (string), `work_mode` (enum), `status` (enum, default: `"new"`), `days_ago` (int, default: `7`), `limit` (int, max: `20`), `offset` (int).
   * **Retorno:** Lista resumida (`id`, `title`, `company`, `location`, `work_mode`, `published_at`, `match_score`) sin incluir la descripción completa.

2. **`get_job_details`**
   * **Propósito:** Obtener la descripción completa y enlace de una vacante específica para analizar requisitos frente al CV del usuario.
   * **Parámetros:** `job_id` (UUID).
   * **Retorno:** Objeto completo de la vacante (`description_clean`, `salary`, `apply_url`, `agent_notes`).

3. **`evaluate_and_update_job`**
   * **Propósito:** Guardar la evaluación del agente y actualizar el estado de revisión.
   * **Parámetros:** `job_id` (UUID), `status` (`"shortlisted"` | `"archived"`), `match_score` (0–100), `agent_notes` (string).
   * **Retorno:** Confirmación de actualización.

4. **`get_job_stats`**
   * **Propósito:** Dar contexto rápido al agente sobre el estado del tablero.
   * **Parámetros:** Ninguno.
   * **Retorno:** Conteo de vacantes por estado y fecha de última sincronización.

---

## 6. Hoja de Ruta por Fases (10 Días)

### Fase 1: Base de Datos y Esquema Normalizado (Días 1–2)
* Configurar proyecto base, PostgreSQL y migraciones.
* Implementar la lógica de normalización de texto y generación de `fingerprint` para garantizar idempotencia en la ingesta.

### Fase 2: Conectores de Ingesta y Workers (Días 3–5)
* Construir una interfaz común `JobSourceAdapter` con método `fetchJobs(profile): NormalizedJob[]`.
* Implementar 1 o 2 conectores iniciales basados en APIs estructuradas o *feeds* públicos de ATS (ej. Greenhouse/Lever API pública o agregadores como JSearch/Adzuna).
* Configurar el *worker* programado con manejo de *rate limits*, reintentos y logs de ejecución.

### Fase 3: Servidor MCP y Autenticación (Días 6–7)
* Desarrollar el servidor MCP (transporte HTTP/SSE para despliegue remoto o `stdio` para uso local).
* Proteger los *endpoints* mediante un token Bearer (`MCP_API_KEY`) configurable desde la web app.
* Probar el flujo completo en Claude Desktop: búsqueda → lectura de detalle → evaluación vs. CV → actualización de estado.

### Fase 4: Panel Web y Flujo Human-in-the-Loop (Días 8–10)
* Construir la vista principal de vacantes con filtros por estado, puntuación del agente y búsqueda por texto.
* Añadir vista de detalle con las notas de Claude y botón directo de postulación (`apply_url`).
* Incorporar pantalla de configuración para gestionar perfiles de búsqueda y rotar claves de acceso.

---

## 7. Principios de Seguridad y Operación
* **Cero postulación automática sin supervisión:** El agente descubre, filtra, puntúa y redacta notas; el usuario ejecuta la postulación final desde el enlace oficial.
* **Separación entre ingesta y consulta:** El agente nunca dispara llamadas directas a APIs externas de pago durante el chat; siempre consulta la base de datos local sincronizada.
* **Cumplimiento de Términos de Servicio:** Priorizar APIs oficiales de agregadores y *endpoints* públicos de sistemas ATS frente al *scraping* automatizado de plataformas cerradas.
---

## 8. Flujo de matching CV (añadido 2026-12-02)

Pipeline acordado con el usuario (actualizado 2026-12-04) — más simple que
el plan original:

1. **Ingesta** de ofertas (workers del plan original).
2. **Match contra CVs**: cada oferta se puntúa contra el CV de **Angel**
   y el de **Talmai** por separado (`match_score` + `agent_notes` por
   persona — requiere extender `jobs` o crear tabla `job_persona_match`).
3. **Notificación Discord**: las ofertas con match relevante se postean en
   el **servidor Discord propio de job_agent** (proyecto separado de
   NexusLib — bot = el de NexusLib `1576775357464449097`). Estructura de
   canales: **un canal por tipo de empleo × persona** para los matches
   (p. ej. `#match-angel-backend`, `#match-talmai-ux`) **+ un canal
   conjunto** con todo (`#matches`). Cada post indica persona, tipo,
   score y enlace a la oferta.
4. **Revisión del agente**: el agente (Devin/Claude) lee las listas de los
   canales, filtra los matches reales y, para los que valgan la pena,
   **mejora/adapta los CVs** a la oferta (bullet points reordenados/
   reescritos, keywords reflejadas). El agente se encarga de esa mejora.
5. **Postulación humana**: el humano revisa el CV adaptado y postula desde
   el enlace oficial.

**CVs fuente:** `cvs/CV-AngelLorenzo.html`, `cvs/CV-TalmaiBetancourt.html`
(versiones HTML maestra; PDFs en `_local/cvs/PDFs/` del workspace).

**Regla:** el agente filtra, adapta y notifica — el humano revisa y postula.
Sin postulación automática.
