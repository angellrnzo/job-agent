# Diseño web — job_agent

Sistema de diseño de la app (web app Next.js + Tailwind + TS, dark-first).
Destilado de las normas de app de NexusLib (`master_nexuslib/NexusLib/docs/DISENO.md`
y `docs/standards/`), adaptado al stack React/Tailwind. **Este documento es la
fuente de verdad visual** de job_agent: todo cambio de UI debe respetarlo; si una
decisión se desvía, documentarla aquí.

Última actualización: 2026-12 (creación — extracción de normas NexusLib).

---

## 1. Qué normas de NexusLib aplican y cuáles no

### Aplican (principios y patrones, agnósticos de stack)

- **Dark-first** — todo fondo de la familia oscura; nunca bloques claros.
- **Activo = superficie tintada, no bloque sólido** — fondo oscuro tintado con
  el color de la entidad + borde del mismo color + glow sutil. Los fondos
  accent sólidos se reservan para CTAs primarios.
- **El color tiene significado** — cada entidad (persona, fuente, estado)
  expone su color como custom property / token semántico.
- **Las formas no cambian entre estados** — inactivo/hover/activo solo varían
  color, borde y sombra.
- **Aire interno, no externo** — `gap`/`padding` generosos dentro de tarjetas;
  contenedores externos compactos con separación uniforme.
- **Un esqueleto por familia** — las tarjetas de ofertas comparten el mismo
  detalle (ver §5.1); no inventar layouts por pantalla.
- **Jerarquía por peso visual, no por ruido** — 3 niveles de lectura
  (título+score → chips de estado/fuente/persona → metadatos).
- **Un solo borde por superficie** — el contenedor padre lleva el borde; los
  hijos internos no llevan bordes propios.
- **`color-mix` con tokens**, nunca `rgba()` hardcodeado.
- **Motion solo en `transform`/`opacity`**, duraciones tokenizadas,
  `prefers-reduced-motion` respetado.
- **Breakpoints y reglas responsive** (§6).
- **Accesibilidad**: `:focus-visible` visible, zoom no bloqueado, inputs
  `font-size:16px` en móvil, touch targets ≥44px en `pointer:coarse`.

### NO aplican (específicas del stack vanilla de NexusLib)

| Norma NexusLib | Equivalente en job_agent |
| :--- | :--- |
| `t()`/`tf()` + diccionario ES/EN | **Decidir**: app personal ES-first; si se añade i18n usar `next-intl` con paridad de claves ES=EN (NORMS §3) |
| `data-act`/`data-args` + dispatcher único | Props/handlers de React — prohibición de `onclick` inline ya es natural |
| SVG sprite `<use href="#i-*">` | Componentes de iconos (elegir librería o sprite propio; sin emojis en UI) |
| Bump `CACHE_NAME` del service worker | No aplica — Next.js gestiona assets; verificar build/preview |
| `overflow-x: clip` en html/body | Mantener la idea: nunca `overflow-x:hidden` en contenedores con `position:sticky` |
| `color-mix()` + CSS vars manual | Tokens en `globals.css` (`:root`) consumidos por Tailwind theme |
| Escapar innerHTML manual | React escapa por defecto; `dangerouslySetInnerHTML` prohibido salvo sanitización |
| `localStorage` como estado | Estado en servidor (Postgres/Drizzle); React Query/SWR para fetch |

### Referencia sin adaptación necesaria

- `master_nexuslib/NexusLib/docs/standards/guia_diseno_ui_ux.md` — patrones de
  interacción (búsqueda, cierre por `pointerdown`+`Escape`, jerarquía visual).
- `master_nexuslib/NexusLib/docs/standards/POR-FLUJO.md` — standards por flujo;
  útil al diseñar los flujos de job_agent (lista de ofertas, detalle, filtros).
- `master_nexuslib/NexusLib/MOVIL.md` — equivalencias web→nativo si algún día
  job_agent pasa a app (PWA primero).

---

## 2. Tokens (`globals.css` → `:root`)

Paleta base heredada de NexusLib (misma familia dark + cyan):

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `--bg` | `#0b0e14` | Fondo de app |
| `--ink` | `#000000` | Superficies profundas / sombras |
| `--panel` | `#1b2838` | Paneles base |
| `--panel-deep` | `#101824` | Fondos de tarjetas, tintes de activo |
| `--accent` | `#66c0f4` | Acento principal (celeste) |
| `--accent-text` | `#9fd0f7` | Texto accent sobre oscuro |
| `--muted` | `#a0aec0` | Texto secundario / inactivo |
| `--bright` | `#ffffff` | Texto principal sobre oscuro |
| `--text` | `#c7d5e0` | Texto cuerpo |
| `--on-accent` | `#0b0e14` | Texto sobre fondos accent CLAROS (CTAs) |
| `--success` / `--success-text` | `#5ba32b` / `#8fe35e` | Éxito |
| `--danger` / `--danger-text` | `#c93b3b` / `#ff8585` | Error/peligro |
| `--warning` / `--warning-text` | `#d6a918` / `#f4d03f` | Avisos |
| `--gold` | `#ffd700` | Match score alto, logros |
| `--links` | `#7ee0a3` | Vínculos / `apply_url` |
| `--discord` | `#5865f2` | Marca Discord (badge de notificación) |
| `--angel-color` | `#f59e0b` | Persona Angel (ámbar) |
| `--talmai-color` | `#f472b6` | Persona Talmai (rosa) |

### Color por entidad (`--pc`)

Cada entidad expone su color como custom property inline y los componentes
la consumen con fallback a `--accent`:

- **Personas**: `--angel-color` / `--talmai-color` (ya definidos — coinciden
  con los colores de vínculo de los CVs).
- **Fuentes** (ATS/agregadores): asignar paleta fija al implementar badges —
  mismo patrón que las categorías de NexusLib (una tabla cerrada, color por
  fuente, documentada aquí al crearla).
- **Estados de oferta**: `new` → muted/accent · `shortlisted` →
  `--warning-text` · `applied` → `--links`/success · `archived` → muted.
  Refinar al construir el componente de estados.

### Movimiento, radios, sombras, capas

Misma escala que NexusLib:

| Grupo | Valores |
| :--- | :--- |
| Duraciones | `--t-micro` 100ms · `--t-fast` 150ms · `--t-base` 220ms · `--t-slow` 320ms · `--t-pop` 260ms |
| Easings | `--ease-out` `cubic-bezier(0.22,1,0.36,1)` · `--ease-inout` `cubic-bezier(0.4,0,0.2,1)` · `--ease-spring` `cubic-bezier(0.34,1.56,0.64,1)` |
| Radios | `--radius-sm/base/lg/pill` = 8 / 12 / 16px / 9999px |
| Sombras | `--shadow-sm/base/popover/glow` |
| Capas | `--layer-sticky` 600 · `--layer-dropdown` 900 · `--layer-toast` 1000 · `--layer-modal` 10000 — **todo z-index nuevo = token `--layer-*`, prohibidos literales** |

---

## 3. Principios (resumen operativo)

1. **Dark-first** — fondos `--bg` → `--panel-deep`; nunca bloques claros.
2. **Superficie tintada, no bloque sólido** — el estado activo/seleccionado
   es `color-mix(in srgb, var(--pc, var(--accent)) 16%, var(--panel-deep))`
   + `border-color` al 60% + glow sutil; textos `--bright`/`--text`.
   Fondo accent sólido SOLO para CTA primario (`--on-accent`).
3. **El color tiene significado** — entidad vía `--pc`; estados vía tokens
   semánticos. Nunca un color "porque queda bien".
4. **Formas estables** — inactivo/hover/activo varían color/borde/sombra;
   nunca tamaño, radio ni posición (micro `translateY(-1px)` permitido en
   activos de barra).
5. **Aire interno** — tarjetas con `gap`/`padding` generosos; secciones
   externas separadas ~10px.
6. **Un esqueleto por familia** — ver §5.1.

---

## 4. Patrones de componentes

### 4.1 Tarjeta de oferta (esqueleto único)

Toda oferta (lista, detalle resumido, resultados de búsqueda) comparte:

```text
[header: título (peso alto) + match_score badge + estado chip]
[fila de chips: fuente (badge de marca) + ubicación + work_mode + published_at]
[persona match: dot color --pc + score por persona si aplica]
[acciones: apply_url (CTA ghost/links) + acciones secundarias]
```

- Título: `font-weight 600-700`, `--text`, ellipsis si excede.
- Chips: pill `border-radius:999px`, `font-size:11-12px`, `font-weight:700`,
  fondo `color-mix(in srgb, var(--token) 12-16%, transparent)` + borde 35-60%
  del mismo token. Sin borde propio si van dentro de una superficie que ya
  tiene borde.
- `match_score`: badge con color por umbral (≥75 gold/`--gold`, 40-74
  `--warning-text`, <40 muted). Score por persona usa el color de la persona.
- `overflow-wrap:anywhere` en textos largos (descripciones, empresas).

### 4.2 Botones

- **Selector/toggle** (filtros, estados, fuentes): superficie tintada como
  §3.2 — nunca bloque claro (esconde iconos/textos).
- **CTA primario** (p. ej. "Aplicar" → `apply_url`, "Guardar perfil"):
  fondo `--accent` sólido + `color: var(--on-accent)` — es el único caso de
  fondo claro.
- **Ghost/secondary**: `color-mix(in srgb, var(--bright) 4%, transparent)` +
  `--muted`; hover `bright 8%` + `--bright`.
- **Danger**: `danger 14%` + `--danger-text` + borde `danger 35%`; hover
  `danger 24%` + borde `--danger`.
- **Activo destructivo suave** (p. ej. limpiar filtros): tinte `--danger`.

### 4.3 Formularios e inputs

- Altura unificada 38-44px según contexto; `border-radius` 10-14px.
- Focus: `border-color: var(--accent)` + ring `0 0 0 3px
  color-mix(in srgb, var(--accent) 16%, transparent)`.
- `font-size:16px` en inputs móviles (evita auto-zoom iOS).
- Selects/dropdowns: mismo estilo que triggers; menú opaco con
  `--layer-dropdown`.

### 4.4 Superficies

- Fondo tarjeta: `linear-gradient(180deg, var(--panel) 95%, var(--panel-deep) 95%)`
  o tinte `color-mix(in srgb, var(--ink) 35-45%, transparent)` para sub-bloques.
- Jerarquía por oscuridad (`panel` app → `panel-deep` tarjeta → `ink` sub-bloque),
  no por bordes llamativos.
- Marcos de contenido (gráficas, listados densos): fondo tinte `ink`,
  `border-radius` 10-12px.

### 4.5 Badges de fuente / estado

- Mismo patrón que `.cal-badge-*` de NexusLib: tokens semánticos de datos
  (`--source-greenhouse`, etc. — crear tabla al definir las fuentes) con
  `background: color-mix(in srgb, var(--x) N%, transparent)` + borde + color.
- Prohibido emoji; iconos SVG del set de iconos elegido.

---

## 5. Responsive y breakpoints

| Ancho | Comportamiento |
| :--- | :--- |
| `≥960px` | Layout split si aplica: lista de ofertas izquierda + detalle sticky derecha (`matchMedia('(min-width:960px)')` — breakpoint JS y CSS deben coincidir) |
| `≤768px` | Modales/sheets como bottom-sheet: `border-radius:16px 16px 0 0`, entrada `translateY(48px)→0` con `--ease-drawer`, `padding-bottom` con `env(safe-area-inset-bottom)`, handle de arrastre único 36×4px |
| `≤640px` | Grids a 1 columna, paddings reducidos |
| `pointer: coarse` | Touch targets ≥44px; hover desactivado donde estorbe |
| `prefers-reduced-motion` | Kill-switch global: animaciones/transiciones ~0 |

Reglas duras:

- `overflow-x: clip` (no `hidden`) en html/body — `hidden` crea scroll
  container y mata `position: sticky`.
- Scrollbar oculta globalmente una sola vez (`scrollbar-width:none` +
  `::-webkit-scrollbar{display:none}`); prohibido re-añadir por elemento.
- Modales: `max-height:90dvh`, `overscroll-behavior:contain`,
  `min-width:0` en grids internos.
- Cierre de paneles/sheets: `pointerdown` fuera + `Escape`. Prohibido cerrar
  por `scroll`/`touchmove` con umbrales arbitrarios.
- `history.pushState` solo para vistas reales con botón Atrás — nunca en
  focus de inputs de búsqueda.

---

## 6. Motion

- Solo `transform`/`opacity` (compositor). Prohibido animar
  `width/height/top/left` en caliente.
- Duraciones solo vía tokens `--t-*`; easing vía `--ease-*`.
- Interacciones: `:active { transform: scale(0.94-0.97) }` con `--t-micro`.
- Listados: entrada escalonada sutil en tarjetas (`animation-delay` por
  índice), respetando `prefers-reduced-motion`.

---

## 7. Accesibilidad e i18n

- `:focus-visible` con outline o box-shadow visible en todo interactivo.
- Zoom del usuario NO bloqueado (`user-scalable=no` prohibido).
- Contraste AA mínimo; `outline:none` solo con reemplazo visible.
- **i18n:** pendiente de decisión. Si se implementa: `next-intl`, paridad
  de claves ES=EN en el mismo cambio, cero texto visible hardcodeado,
  locales dinámicos en `toLocaleString`/`toLocaleDateString`.

---

## 8. Reglas duras (checklist por cambio visual)

1. Colores solo vía tokens `var(--*)`; `color-mix()` en vez de `rgba()`.
2. Activo = tinte de entidad (`--pc`), nunca bloque claro; CTA primario
   es el único fondo accent sólido.
3. Todo `z-index` nuevo = token `--layer-*`; todo color de marca de
   terceros = token semántico.
4. Un solo borde por superficie contenedora; hijos internos sin borde.
5. Iconos SVG (sin emojis); un icono = un significado.
6. Motion en `transform`/`opacity`, duraciones tokenizadas,
   `prefers-reduced-motion` respetado.
7. Touch targets ≥44px en `pointer:coarse`; inputs `16px` en móvil.
8. Breakpoints documentados en §5 compartidos JS↔CSS.
9. Sin `dangerouslySetInnerHTML` con datos de usuario; React escapa por
   defecto — no pelearlo.
10. Estados de oferta/fuente/persona con mapas canónicos internos
    (nunca comparación de strings sensible a idioma/variante).

---

## 9. Decisiones pendientes de diseño

- Librería de iconos (lucide-react vs sprite propio).
- Librería de componentes base (shadcn/ui vs propio sobre Tailwind).
- Paleta de badges por fuente (crear tabla al definir conectores).
- i18n: sí/no y librería.
- Estética del `match_score` (badge vs barra de progreso).
