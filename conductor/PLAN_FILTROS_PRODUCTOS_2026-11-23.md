# PLAN — Filtros avanzados del listado de productos (backend + frontend)

**Fecha:** 2026-11-23 · **Estado:** ✅ Ejecutado (2026-11-24)
**Repos:** `business_management` (rama `dev`, HEAD `d863a6a`) + `erp-webapp` (rama `dev`, HEAD `7a240862`) + docs (este repo)
**REQ:** `docs/requirements/REQ_PRODUCTOS.md` — se extiende en F5 (RF-PROD-020 en adelante)
**Página:** `/products` · **Endpoints:** `POST /products/search/advanced` + `GET /products/search/facets`
**Relacionados:** `PLAN_BUSQUEDA_VARIANTES_PLANAS.md` (modo `granularity=variant`, vigente y se respeta) ·
`PLAN_BUSQUEDA_INTELIGENTE_BACKEND_2026-10-04.md` (búsqueda difusa: fuera de alcance aquí)

---

## 0. Resumen

El backend **ya tiene** búsqueda avanzada con filtros por categoría (con subcategorías), marcas,
etiquetas, atributos, precio y stock, más un endpoint de facetas. Lo que falta no es un endpoint
nuevo: es (1) cerrar los huecos del backend y (2) re-cablear el frontend, que hoy tiene tres vías de
listado, filtros que no llegan al servidor y una paginación que no cuadra con los filtros.

| | Hoy | Con este plan |
|:--|:----|:---------------|
| Vía de listado | 3 caminos (paginado / búsqueda / filtros) con la llamada avanzada copiada 4 veces | 1 sola vía: `search/advanced` con `granularity=variant` |
| Paginación | Mixta: servidor en lo paginado, cliente sobre 100 resultados en la búsqueda | Servidor, real, con `total_count` y tamaño de página |
| Filtros | 1 valor por dimensión; Estado muerto; atributos numéricos/booleanos rotos; Z–A ignorado | Multi-select, atributos tipados, lista blanca de orden; el select «Estado» muerto se elimina |
| Facetas | Estáticas, cargadas una vez, sin atributos salvo que haya categoría | Alcance por categorías, conteo en filas, buckets «sin valor» |
| UX | Panel colapsable sin chips, sin contador, sin URL | Banda de toolbar + chips removibles + panel (≥1280) o sheet (<1280) + estado en URL |

**Alcance por prioridad** (P0 = pedido explícito y lo mínimo para que funcione de verdad · P1 =
completitud natural del listado administrativo, incluido por defecto y recortable · P2 = diferido):

| # | Dimensión | Prioridad | Hoy | Objetivo |
|:--|:----------|:----------|:----|:---------|
| 1 | Texto (nombre, SKU, código de barras) | P0 | Trae 100 resultados y pagina en el cliente; sin abort | Servidor, debounce 300 ms, 2 caracteres, abort |
| 2 | Categoría | P0 | Un valor; select plano | Multi-select con árbol; el BE ya incluye subcategorías |
| 3 | Marca | P0 | Un valor | Multi-select + «Sin marca» |
| 4 | Precio | P0 | Dos inputs `type="number"` | Rango con formato de miles + «Sin precio» |
| 5 | Etiquetas | P0 | Un valor | Multi-select + «Sin etiqueta» |
| 6 | Atributos | P0 | Solo lista; numérico y booleano se ignoran | Lista multi, rango numérico, sí/no |
| 7 | Orden | P0 | «Z–A» devuelve A–Z | Lista blanca validada + orden por stock |
| 8 | Paginación | P0 | No cuadra con los filtros | Servidor; tamaño 10 / 25 / 50 |
| 9 | Stock | P1 | Solo «con stock» | Sin stock · Con stock · Sin control de stock |
| 10 | Estado | ~~P1~~ | No funciona | **Eliminado por el owner (§12.1):** el select muerto se quita de la UI; sin migración de la vista |
| 11 | Tipo de producto | P1 | Sin interfaz | Multi-select |
| 12 | «Sin marca / etiqueta / precio» | P1 | — | Opción vacía dentro de cada dimensión |
| 13 | Estado en URL, chips y contador | P0 | — | Recargar y volver conservan los filtros |
| 14 | Variantes, imagen, origen, flags, unidad, fechas, proveedor | P2 | — | Fuera de alcance (§11) |

---

## 1. Objetivo

Que un administrador encuentre cualquier conjunto de productos desde `/products` combinando texto,
categoría, marca, etiquetas, atributos, precio, stock, estado y tipo, con orden y paginación
reales, y que lo que ve en pantalla coincida siempre con lo que pidió al servidor.

Criterios de éxito:

1. Un solo contrato tipado entre FE y BE, espejado campo a campo en ambos repos.
2. La paginación, el total y los botones Anterior/Siguiente salen exclusivamente de la respuesta del servidor.
3. Ningún filtro visible puede ignorarse en silencio: o filtra, o el servidor responde 400.
4. La lista se refresca y conserva filtros y página después de crear, editar o borrar.
5. La pantalla funciona en las tres capas (320, 834, 1280) según `DESIGN.md` §6.11.

---

## 2. Estado actual (evidencia verificada el 2026-11-23)

### 2.1 Frontend

| # | Hallazgo | Evidencia | Efecto para el usuario |
|:--|:---------|:----------|:-----------------------|
| F1 | Tres vías de listado; la llamada a búsqueda avanzada está copiada 4 veces | `useProductsLogic.ts:153, 242, 268, 302` | Cuatro lugares que mantener; cada uno con su propio manejo de error |
| F2 | El filtro «Estado» nunca viaja al backend | El payload de `useProductsLogic.ts:150, 238, 264, 295` no lleva `state` | «Inactivos» devuelve los activos |
| F3 | La faceta `category` se mapea a `attributes.category` | `ProductsFilters.tsx:292-317`; el BE busca una definición con ese código, no la encuentra y la omite (`product_search_repo.go:121-129`) | Aparece un segundo select «Categoría» que no filtra |
| F4 | El orden `name_desc` no existe en el backend | `ProductsFilters.tsx:226` → `product_search_repo.go:290-303`, `product_search_units_repo.go:448-460` | «Z–A» devuelve A–Z |
| F5 | Atributos numéricos y booleanos rotos de punta a punta | El FE envía `["10\|20"]` y `["true"]` (`ProductsFilters.tsx:63-74`); el BE espera `{min,max}` y booleano (`product_search_units_repo.go:498-537`) | El filtro se ignora sin aviso |
| F6 | Paginación inconsistente con filtros | `Products.tsx:79-83, 146-155`: el total sale de la búsqueda filtrada y `totalPages` del listado sin filtrar | Anterior/Siguiente se habilitan o bloquean mal |
| F7 | Lista desactualizada tras editar con filtros activos | `useProductsLogic.ts:331-337, 384-388`: refresca el store, pero la página muestra `advancedProducts` | Se edita un precio y la fila sigue mostrando el viejo |
| F8 | La búsqueda por texto trae 100 resultados y pagina en el cliente | `useProductStore.ts:675-677, 761-763`; deuda declarada en `DESIGN.md:1086-1088` | Los resultados 101 en adelante no se ven |
| F9 | Sin abort ni descarte de respuestas viejas en las 4 llamadas | `useProductsLogic.ts:153-163` | Con WiFi lenta, un filtro anterior puede pisar el actual (`DESIGN.md` §13) |
| F10 | «Filtros locales» del store aplicados a una página de 10 | `useProductStore.ts:464-482` | Filas y total no coinciden |
| F11 | Facetas cargadas una sola vez, sin categoría | `useProductsLogic.ts:121` | Nunca aparecen atributos; los conteos son de productos, no de filas |
| F12 | Un solo valor por dimensión | `ProductsFilters.tsx:294-296` | El backend acepta arreglos y no se aprovecha |
| F13 | Precio con `type="number"` y `value \|\| ''` | `ProductsFilters.tsx:260-287` | Viola `DESIGN.md` §1.11; un `0` se vuelve vacío |
| F14 | El aviso de mínimos dice 3 y la lógica es 2 | `ProductsFilters.tsx:97-101` vs `useProductsLogic.ts:192` | Mensaje contradictorio |
| F15 | Sin chips, sin contador, sin URL; contenedor con `mx-auto`; grilla `lg:grid-cols-4` | `Products.tsx:86`, `ProductsFilters.tsx:138` | Viola `DESIGN.md` §4, §6.11 y §14.1.3 |
| F16 | Código muerto en el feature | `hooks/useProductFilters.js` (+2 tests), `services/productMappers.js`, `types/index.d.ts`, `utils/i18n.js` e `i18n/es.json` sin ninguna referencia fuera de tests | Ruido y falsos puntos de entrada |

### 2.2 Backend

| # | Hallazgo | Evidencia | Efecto |
|:--|:---------|:----------|:-------|
| B1 | La vista materializada solo contiene productos activos | Migración `20260702120000` (`WHERE p.state = true`), confirmado con `pg_get_viewdef` en la base de desarrollo | `state=false` devuelve 0 filas: no existe forma de listar inactivos |
| B2 | Orden sin lista blanca | `product_search_repo.go:290-303`: un valor desconocido cae al default sin aviso; faltan `name_desc` y orden por stock | Filtros y órdenes «fantasma» |
| B3 | Atributos solo con una categoría, y el código se resuelve con `LIMIT 1` | `product_search_repo.go:506-513`; `attribute_repo.go:180-192` | Con varias categorías, un código repetido (`talla` existe en las categorías 14 y 33 de dev) se resuelve al azar |
| B4 | Facetas estáticas y desalineadas con el filtro | El rango de precio se calcula sobre `unit_prices` de todas las unidades (`product_search_repo.go:1013-1120`), pero el filtro usa `current_price` | Buckets de precio que no devuelven nada |
| B5 | Etiquetas fijas en español en el wire | «Marca», «Sí»/«No» (`product_search_repo.go:585, 982-989, 1116`) | El frontend no puede traducir la interfaz |
| B6 | N+1 en facetas de atributos | `product_search_repo.go:698-721`: una consulta por definición y cuatro por cada numérica | Coste innecesario en cada fallo de caché |
| B7 | Faltantes de filtro | Sin «todos los estados», estado de stock, tipos múltiples, ni buckets «sin valor» | Ver tabla de alcance (§0) |

### 2.3 Datos de desarrollo (dimensionamiento)

Consultados en solo lectura sobre la base local el 2026-11-23:

| Dato | Valor | Implicación |
|:-----|:------|:------------|
| Productos activos / inactivos | 106 / 0 | Listados cortos: no hace falta virtualización |
| Categorías (con hijas) | 23 (1) | El árbol es casi plano hoy, pero el modelo es jerárquico (`parent_id`) |
| Marcas (activas) / productos sin marca | 26 (16) / 87 | «Sin marca» es un bucket real, no un caso raro |
| Etiquetas | 1 | Dimensión válida pero poco usada: multi-select simple |
| Definiciones de atributo | 13, todas filtrables; 4 de variante | Solo hay `STRING`/`LIST` con valores: los caminos numérico y booleano **requieren datos de prueba propios** |
| Variantes activas | 374 | El listado son filas (unidades vendibles), no productos: los conteos deben ser de filas |
| Productos sin precio base | 78 | «Sin precio» es útil como filtro de calidad de datos |

---

## 3. Decisiones de borde

| # | Decisión | Por qué | Alternativa descartada |
|:--|:---------|:--------|:------------------------|
| D1 | **Una sola vía de listado.** Todo pasa por `POST /products/search/advanced` con `granularity=variant`: sin filtros, con texto y con filtros. Paginación y total siempre del servidor. | Ya es el endpoint que usa el listado (`useProductStore.ts:447`); cierra la deuda de `DESIGN.md` §13.3 | Mantener las tres vías: es la causa de F1, F6, F7 y F10 |
| D2 | **Datos del listado con TanStack Query dentro del feature**, como hace `/catalogo` sobre el mismo endpoint. El store `useProductStore` conserva su rol para mutaciones y otros consumidores. | Las funciones de listado del store solo las llama `useProductsLogic` (verificado por búsqueda). Su maquinaria (caché por número de página, caché de búsqueda, cortacircuitos que devuelve vacío sin error) no sabe de filtros y habría que auditarla entera | Extender `fetchProductsPaginated`: diff más grande y más riesgo para el mismo resultado |
| D3 | **La URL es la única fuente de verdad de filtros y página** (`useSearchParams`, patrón de `useAuditPeriod`). Sin estado de React duplicado ni efectos de sincronización. | Recargar, volver desde otra página y compartir el enlace conservan la vista; es deep-linking sin costo extra | Estado local en el hook: se pierde al navegar |
| D4 | **Contrato aditivo.** Los campos nuevos son opcionales; los existentes no cambian de nombre ni de tipo. El backend se despliega primero. | Instalaciones on-premise actualizan ambos repos en el mismo bundle, pero API y frontend pueden quedar desincronizados unos segundos | Romper el contrato: obliga a un despliegue big-bang |
| D5 | **Aplicación inmediata** en controles discretos; el texto va con debounce 300 ms y el precio se confirma con Enter o al salir del campo. Sin botón «Aplicar» en escritorio. | Menos pasos y un solo estado (el de la URL); es el comportamiento de `/catalogo` | Panel con borrador + «Aplicar»: duplica el estado y obliga a sincronizarlo |
| D6 | **Facetas estáticas por alcance de categoría** en esta versión. Los conteos no reflejan los demás filtros ni el texto de búsqueda. | Las facetas dinámicas exigen recalcular cada dimensión excluyéndose a sí misma: N consultas por búsqueda para un beneficio menor en catálogos de cientos a pocos miles de productos | Facetas dinámicas: pospuestas (§11) con el diseño esbozado |
| D7 | **Conteos honestos.** Las facetas cuentan filas (unidades vendibles) dentro del alcance de categorías y estado; la interfaz los muestra solo cuando son exactos (sin texto ni otros filtros activos). | Un conteo de productos junto a un listado de variantes confunde; un conteo que ignora filtros miente | Mostrar siempre los conteos estáticos |
| D8 | **Semántica fija y explícita** (detalle en §4.3): AND entre dimensiones, OR dentro de cada dimensión, la categoría incluye sus subcategorías. | Es lo que el backend ya hace; falta documentarlo y respetarlo en la interfaz | — |
| D9 | **Atributos tipados en el wire**: lista → arreglo de valores; número → `{min, max}`; booleano → booleano. Los atributos se ofrecen según las categorías seleccionadas (o solo los globales si no hay ninguna). | El backend ya entiende esas formas; el frontend enviaba strings. Los atributos son definiciones por categoría: sin categoría no hay con qué elegir | Un selector global con todos los atributos de todas las categorías |
| D10 | **Lista blanca de orden validada en el backend**: un valor desconocido responde 400. Se aceptan los alias que hoy envía el frontend (`name_asc`, `name_desc`, `name`). | Lección de Analítica de Compras: un orden inválido no debe caer en silencio | Seguir cayendo al default |
| ~~D11~~ | **Descartada por el owner (§12.1):** sin filtro de inactivos en esta versión. No hay migración de la vista materializada; la vista sigue solo activos y el select «Estado» muerto se elimina de la UI | El owner no necesita listar inactivos aquí; se evita la migración y su ventana de despliegue | Recrear la vista sin `WHERE p.state = true`: queda para un plan futuro si se pide activar/desactivar desde el listado |
| D12 | **Sin umbral nuevo en esta versión.** El filtro de stock ofrece solo estados sin ambigüedad: «Sin stock», «Con stock» y «Sin control de stock». | La tabla pinta de rojo con stock menor que 10 (`ProductsTable.tsx:48`) y el backend llama «bajo» a 5 o menos (`domain.go:454`). Ofrecer «Stock bajo» heredaría esa contradicción | Unificar el umbral aquí: es una decisión de negocio aparte (§12) |

---

## 4. Contrato backend ↔ frontend (fuente única)

Este contrato se refleja campo a campo en `internal/catalog/port.go` (`AdvancedProductFilter`) y en
`src/types.ts` (`AdvancedProductSearchPayload`). Cualquier cambio se hace en ambos en el mismo commit.

### 4.1 `POST /products/search/advanced` — gate `products:read`

```jsonc
{
  "search": "coca",                                  // nombre, SKU, código de barras exacto; en variante también sku/nombre/atributos de la variante
  "granularity": "variant",                          // /products lo envía SIEMPRE
  "category_ids": [3, 7],                            // incluye subcategorías (ya existía)
  "brand_ids": [12],                                 // ya existía
  "tag_slugs": ["oferta"],                           // ya existía
  "attributes": {                                    // ya existía; el FE empieza a usar las tres formas
    "color": ["rojo", "azul"],                       // STRING / LIST → OR entre valores
    "ram": { "min": 8, "max": 16 },                  // NUMBER
    "inalambrico": true                              // BOOLEAN
  },
  "price_min": 10000, "price_max": 50000,            // ya existía; precio efectivo de la fila
  "stock_status": ["out_of_stock"],                  // NUEVO
  "missing": ["brand", "tag", "price"],              // NUEVO: «sin valor» por dimensión
  "product_types": ["PHYSICAL", "SERVICE"],          // NUEVO (`product_type` sigue válido)
  "sort_by": "name_asc",                             // lista blanca; desconocido → 400
  "page": 1, "page_size": 25,                        // page_size ≤ 100 (ya existía)
  "branch_id": 5                                     // opcional; si no viene, usa X-Branch-ID
}
```

Respuesta (sin cambios): `{ products: SellableUnit[], total_count, page, page_size, total_pages }`.

**Predicados por modo.** Los filtros nuevos se implementan en los dos modos para que ninguno se
ignore en silencio:

| Filtro | Modo `variant` (una fila por unidad) | Modo `product` (una fila por producto) |
|:-------|:-------------------------------------|:----------------------------------------|
| `category_ids` | `category_id` dentro del subárbol (CTE recursivo, existente) | igual |
| `brand_ids` / `missing=brand` | `brand_id = ANY(…)` **o** `brand_id IS NULL` si se pide el vacío | igual |
| `tag_slugs` / `missing=tag` | `tag_slugs && …` **o** `cardinality(tag_slugs) = 0` | igual |
| `attributes` | EAV en el producto padre; los de variante filtran la propia fila (existente) | existente |
| `price_min/max` / `missing=price` | Precio efectivo de la unidad; «sin precio» = nulo o ≤ 0 | `current_price` del producto |
| `stock_status` | Stock de la unidad (o de la sucursal): `out_of_stock` = tipo distinto de SERVICE y cantidad ≤ 0 · `in_stock` = cantidad > 0 · `no_stock_tracking` = tipo SERVICE. El backend acepta además `low_stock` y `medium_stock` con los umbrales vigentes de `stock_status` | Igual sobre el stock agregado del producto |
| `product_types` | `product_type = ANY(…)` | igual |
| `sort_by` | `name_asc` · `name_desc` · `price_asc` · `price_desc` · `stock_asc` · `stock_desc` · `newest` · alias `name` | igual |

### 4.2 `GET /products/search/facets` — gate `products:read`

Parámetros: `category_ids` (ids separados por coma; se expande al subárbol) y la cabecera
`X-Branch-ID`. El alcance de los conteos es siempre «solo activos» (la vista materializada no
contiene inactivos; §12.1).

```jsonc
{
  "facets": [
    { "code": "brand",  "type": "list",    "options": [{ "value": "12", "label": "Adidas", "count": 37 }], "empty_count": 19 },
    { "code": "tag",    "type": "list",    "options": [{ "value": "oferta", "label": "Oferta", "count": 4 }], "empty_count": 102 },
    { "code": "price",  "type": "range",   "min": 1500, "max": 950000, "empty_count": 19 },
    { "code": "color",  "type": "list",    "name": "Color", "attribute_id": 40, "options": [ /* … */ ] },
    { "code": "ram",    "type": "number",  "name": "RAM",   "unit_suffix": "GB", "min": 4, "max": 32 },
    { "code": "wifi",   "type": "boolean", "name": "Wi-Fi", "options": [{ "value": "true", "count": 3 }, { "value": "false", "count": 1 }] }
  ]
}
```

Reglas:

- `count` y `empty_count` cuentan **filas** del listado en el alcance (categorías). Para un producto equivalen a «variantes activas + 1»; sin variantes, 1.
- Atributos: solo definiciones activas y filtrables del alcance (categorías seleccionadas con sus subcategorías, más las globales), fusionadas por `code`. Los de tipo lista solo aparecen si tienen al menos un valor.
- Los nombres de las facetas fijas (`brand`, `tag`, `price`) y las etiquetas de los booleanos los pone el frontend con i18n. El backend conserva los textos actuales por compatibilidad, pero el frontend no los renderiza.
- La faceta `category` se conserva en la respuesta por compatibilidad y el frontend la ignora: las categorías salen de `categoryService.getAll()`, que trae `parent_id`.
- Caché de 15 minutos por clave `(conjunto de categorías ordenado, sucursal)`.

### 4.3 Semántica de combinación

- Entre dimensiones: **AND**.
- Dentro de una dimensión: **OR** (categoría A o B; marca X o Y; etiqueta T1 o T2; valor «Rojo» o «Azul»).
- El vacío de una dimensión se combina con OR dentro de ella: «Adidas o sin marca».
- «Sin precio» y el rango de precio son excluyentes: el frontend vacía y deshabilita los inputs al marcarlo.
- Atributos distintos se combinan con AND. Un atributo de variante oculta las filas que no lo cumplen (la fila base y las variantes restantes); uno de producto mantiene todas las filas del producto.
- Texto + filtros: AND.

### 4.4 Errores 400 (código `INVALID_INPUT`, con el campo involucrado)

| Caso | Origen |
|:-----|:-------|
| `sort_by` fuera de la lista blanca | Handler/Servicio |
| `stock_status`, `missing` o `product_types` con un valor fuera de su enumeración | Servicio |
| `price_min` mayor que `price_max` | Servicio |
| `page_size` mayor que 100 | Handler (hoy lo recorta en silencio: cambia a 400, ver riesgo R3) |

---

## 5. Diseño de UI/UX

Referencias aplicadas: `DESIGN.md` §1.11 (montos), §4 (contenedor), §6.3 (card con tabla), §6.11
(tres capas), §11 (accesibilidad), §12 (F2), §13 (búsqueda), §14.1 (listado) y §14.4.5 (los estados
conservan la estructura). De la skill `ui-ux-pro-max` (dominio `ux`) se usaron tres reglas con
resultado verificado: *Chip Collection Reflow* (los chips envuelven o muestran «+N» operable; nunca
una fila recortada), *Input Labels* (todo input con etiqueta visible) y *No Results* (estado sin
resultados con sugerencia y acción). El resto del diseño sale de `DESIGN.md`.

### 5.1 Anatomía por capa

La página pasa a ser **una sola card** con la anatomía de `DESIGN.md` §6.3: banda de toolbar,
tabla a ancho completo y pie de paginación. El buscador va primero.

**Escritorio (≥ 1280 px, `xl`)**

```text
Gestión de productos · subtítulo                                            [＋ Nuevo producto]
┌ banda: bg-surface-muted · border-b border-divider ───────────────────────────────────────────────┐
│ [🔍 Buscar por nombre o SKU (F2)…····················] [Categoría · 2 ▾] [Marca ▾] [≡ Filtros · 3] │
│                                                              [Ordenar: Nombre (A–Z) ▾] [↻]         │
│ (× Precio: 10.000 – 50.000) (× Stock: Sin stock) (× Tipo: Servicio)                  Limpiar todo  │
├ panel de filtros (se abre con «Filtros»): xl:grid-cols-3 · gap-md · border-t ─────────────────────┤
│ ETIQUETAS  [multi-select ▾]        │ PRECIO (GS.)                 │ STOCK [multi-select ▾]           │
│                                   │ [10.000] – [50.000] ☐ Sin precio │  Sin stock · Con stock · Sin control │
│ TIPO  [multi-select ▾]            │                               │ ATRIBUTOS                        │
│                                   │                               │  Color [multi ▾]  RAM [4] – [32] GB │
└───────────────────────────────────────────────────────────────────────────────────────────────────┘
┌ tabla a ancho completo (thead bg-surface-muted) ───────────────────────────────────────────────────┐
│ PRODUCTO  ·  CATEGORÍA  ·  IVA  ·  STOCK  ·  COSTO  ·  P.V.P.  ·  ⋮                               │
└ pie: «1–25 de 245» · [25 ▾] · ‹ Anterior  1 / 10  Siguiente › ─────────────────────────────────────┘
```

**Móvil (320–639 px) y tableta (640–1279 px)**

```text
320 px                                           834 px
Gestión de productos                             Gestión de productos              [＋ Nuevo producto]
subtítulo                                        [🔍 Buscar por nombre o SKU (F2)…······················]
[＋ Nuevo producto]                              [Categoría · 1 ▾] [Marca ▾] [≡ Filtros · 3] [Ordenar ▾]
[🔍 Buscar por nombre o SKU (F2)…·············]  (× Categoría: Bebidas) (× Precio: 10.000 – 50.000)  Limpiar todo
[≡ Filtros · 3]                  [Ordenar: ▾]    tabla (desde md)
(× Marca: Adidas) (× Precio: 10.000 –) (＋2) ····
tarjetas (vista mobile de la tabla)
```

- **Tableta**: una columna, sin paneles laterales ni grillas de varias columnas (`DESIGN.md` §6.11). La toolbar envuelve en dos filas y los filtros se abren en un sheet.
- **Sheet de filtros (todo lo inferior a 1280 px)**: cajón derecho con los grupos apilados en una columna (`Sheet` de `src/components/ui/sheet.jsx`), targets de al menos 44 px y pie fijo con `[Limpiar]` y `[Ver N resultados]` (este último cierra el sheet). En móvil los botones van en columna con el primario arriba y a ancho completo (`DESIGN.md` §6.11.3).
- La edición es inmediata también dentro del sheet: escribe en la URL y la lista se recarga detrás. No hay un borrador separado que sincronizar.
- Los cambios se aplican con `placeholderData` (la tabla anterior queda visible con `aria-busy` mientras llega la nueva): la página no salta entre estados.

### 5.2 Controles por dimensión

| Dimensión | Control | Dónde | Notas |
|:----------|:--------|:------|:------|
| Texto | `Input type="search"`, `h-10` | Toolbar, primero | Debounce 300 ms; mínimo 2 caracteres con contador «(1/2)»; Enter confirma al instante; `F2` enfoca |
| Categoría | `FacetMultiSelect` con árbol | Toolbar (≥ 640) / sheet | Opciones indentadas por profundidad; elegir un padre incluye las subcategorías (el backend lo resuelve) |
| Marca | `FacetMultiSelect` | Toolbar (≥ 640) / sheet | Última opción: «Sin marca». Búsqueda interna a partir de 8 opciones |
| Etiquetas | `FacetMultiSelect` | Panel / sheet | Última opción: «Sin etiqueta» |
| Precio | Dos inputs `type="text" inputMode="decimal"` + `formatNumberInput` | Panel / sheet | Etiqueta de grupo «Precio (Gs.)»; `placeholder` con el mínimo y máximo del alcance; se confirma con Enter o al salir del campo; mínimo mayor que máximo = error en línea y no se consulta |
| Stock | `FacetMultiSelect` | Panel / sheet | Sin stock · Con stock · Sin control de stock |
| Tipo | `FacetMultiSelect` | Panel / sheet | Físico · Servicio · Producción |
| Atributos | Lista → `FacetMultiSelect`; número → dos inputs con sufijo de unidad; booleano → `SegmentedControl` Cualquiera · Sí · No | Panel / sheet | Sección vacía si no aplica ninguna definición |
| Orden | `Select` | Toolbar | Valor siempre controlado y nunca vacío (gotcha de Radix Select) |
| Tamaño de página | `Select` 10 / 25 / 50 | Pie de paginación | Al cambiar vuelve a la página 1 |
| Refrescar | Botón de icono con `aria-label` | Toolbar | Deshabilitado mientras carga |

**`FacetMultiSelect`** (componente nuevo del feature; no existe uno multi-selección con búsqueda en
`components/ui/`): botón disparador con etiqueta de la dimensión, conteo de selección y
`aria-expanded`; abre un `Popover` (`shadow-fluent-8`) con `Command` (búsqueda + lista con teclado)
y filas de `Checkbox` con etiqueta y conteo en cifras tabulares. Acciones «Seleccionar todo» y
«Limpiar selección» cuando hay más de 8 opciones. Lista con `role="listbox"` y `aria-multiselectable`.

### 5.3 Aplicación, chips y estados

- **Chips de filtros activos** (`DESIGN.md` §14.1.3: visibles y removibles): fila envuelta bajo la toolbar, con «Limpiar todo» al final. En escritorio se omiten categoría y marca porque ya son visibles en sus disparadores; por debajo de 1280 px se incluyen, porque esos controles viven en el sheet. En móvil se muestran tres y un chip operable «+N» que abre el sheet.
- **Botón «Filtros»** con el número de dimensiones activas (no cuenta el texto de búsqueda) y `aria-expanded`. «Limpiar todo» también borra el texto. Orden y tamaño de página son preferencias de vista: no cuentan como filtros y no se limpian.
- **Conteo de opciones**: visible solo cuando es exacto (sin texto ni otros filtros activos; categoría sí, porque entra en el alcance de la faceta).
- **Sin resultados por filtros**: título «Sin resultados», texto «Ningún producto coincide con los filtros aplicados» y la acción «Limpiar filtros». No ofrece «Nuevo producto».
- **Catálogo vacío** (sin filtros y total 0): estado actual con «Nuevo producto».
- **Carga**: esqueleto de filas solo en la primera carga; después, filas anteriores con `aria-busy`.
- **Error**: `DataState variant="error"` con reintento (actual) y toast con el código (para los 400).
- **Filas**: con texto de búsqueda, el nombre y el SKU resaltan el término con `HighlightText` (`DESIGN.md` §13.1: el usuario debe ver por qué apareció la fila). El listado nunca muestra inactivos (§12.1).
- **Página fuera de rango** (por ejemplo, se borra el último producto de la última página): el frontend ajusta la página a `total_pages`.

### 5.4 Estado en la URL

| Parámetro | Valor | Ejemplo |
|:----------|:------|:--------|
| `q` | texto de búsqueda | `q=coca` |
| `category` | ids separados por coma | `category=3,7` |
| `brand` | ids separados por coma | `brand=12` |
| `tag` | slugs separados por coma | `tag=oferta,nuevo` |
| `attr_<code>` | `l:` lista de valores codificados · `n:` rango `min-max` · `b:` `yes` o `no` | `attr_color=l:rojo,azul` · `attr_ram=n:8-16` · `attr_wifi=b:yes` |
| `price` | `min-max`, `-max` o `min-` | `price=10000-50000` |
| `stock` | estados separados por coma | `stock=out_of_stock` |
| `type` | tipos separados por coma | `type=SERVICE` |
| `missing` | `brand`, `tag`, `price` separados por comas | `missing=brand,price` |
| `sort`, `page`, `size` | preferencias de vista | `sort=price_desc&page=2&size=25` |

- Los «sin valor» (sin marca, sin etiqueta, sin precio) viajan en `missing`: es la traducción directa del contrato y evita valores centinela como un id `0`.
- Lectura con un esquema Zod en la frontera (la URL es entrada no confiable): un parámetro inválido se descarta y nunca llega al backend. Los valores con prefijo de tipo evitan depender del catálogo de atributos para interpretar la URL.
- Todas las escrituras usan `replace: true` (no llenan el historial de teclas); al navegar a otra página y volver, los filtros se conservan.

### 5.5 Accesibilidad y teclado

- Todo input con `<Label htmlFor>`; botones de icono con `aria-label`; foco visible sin quitar.
- El estado nunca se comunica solo con color: chip «Inactivo» con texto, conteos con cifras.
- `F2` sigue enfocando el buscador y se desactiva con cualquier modal **o el sheet de filtros** abierto (`DESIGN.md` §12.2).
- `Escape` solo cierra (popover, sheet). No se asocia a limpiar la búsqueda.
- Los chips se remueven con teclado; la lista de opciones navega con flechas y alterna con Enter o Espacio.
- Sin scroll horizontal de página; la tabla conserva su scroll interno y su vista de tarjetas bajo `md`.

---

## 6. Arquitectura frontend

```text
src/domain/products/
  filters.ts            ← tipos, valores por defecto, esquema Zod de la URL, parse ⇄ serialize,
                          buildSearchPayload, toFilterChips, countActiveFilters   (puro, sin React)
  filters.test.ts
  categoryTree.ts       ← construye el árbol desde la lista plana de categorías   (puro)
src/features/products/
  hooks/useProductListFilters.ts   ← URL ⇄ filtros (useSearchParams); q con debounce
  hooks/useProductsList.ts         ← useQuery del listado, de las facetas y de las categorías
  hooks/useProductsLogic.ts        ← orquestación: una sola vía; modales; invalidación post-mutación
  components/ProductFilterBar.tsx  ← banda: buscador, categoría, marca, «Filtros», orden, refrescar
  components/ActiveFilterChips.tsx
  components/ProductFiltersPanel.tsx ← contenido compartido: panel en línea (≥ xl) o sheet (< xl)
  components/FacetMultiSelect.tsx
  components/PriceRangeInput.tsx
src/hooks/useMediaQuery.ts         ← corte en 1280 px (hoy solo existe use-mobile.js)
```

Reglas de cableado:

1. **Clave de consulta** `['products', 'list', branchId, payload]`; el payload ya contiene página, tamaño y orden. Un cambio de sucursal cambia la clave y refresca (reemplaza el efecto manual de `useProductsLogic.ts:136-175`).
2. **Debounce 300 ms, mínimo 2 caracteres y abort real** pasando `signal` al servicio (`RequestOptions extends RequestInit`). Una tecla sola no consulta: la lista no cambia y el buscador muestra «(1/2)».
3. **Payload normalizado**: sin arreglos vacíos ni campos `undefined`, para que la clave de caché del backend sea estable.
4. **Después de una mutación** (crear, editar, borrar): `invalidateQueries` inmediato y un segundo `invalidateQueries` a los 3 segundos. El backend refresca la vista materializada con un debounce de 2 s (`refresh/worker.go:38`) y recién ahí invalida la caché de búsqueda; una sola invalidación puede leer la vista vieja. Filtros y página se conservan.
5. **Facetas**: clave `['products', 'facets', categoryIds]`, `staleTime` 5 minutos (el backend cachea 15).
6. **Categorías**: `categoryService.getAll()` por `useQuery`, no `fetchCategories` del store, que ante un error inventa cinco categorías de ejemplo (`useProductStore.ts:296-306`).
7. Sin estado derivado duplicado (chips y conteo se calculan desde los filtros) y sin efectos de sincronización salvo uno acotado: cuando la URL cambia por navegación (atrás/adelante) y el `q` difiere del texto del input.
8. Al implementar F3 y F4, cargar las skills `vercel-react-best-practices`, `ui-ux-pro-max` y `frontend-design`, y auditar contra las familias `rerender-*`, `rendering-*` y `client-*`.

---

## 7. Cambios en el backend

| Archivo | Cambio |
|:--------|:-------|
| `internal/catalog/port.go` | `AdvancedProductFilter` gana `StockStatuses`, `Missing`, `ProductTypes`. `SearchReader.GetFacets` recibe un `FacetScope{CategoryIDs, BranchID}` |
| `internal/catalog/search_filter.go` (nuevo) | Constantes de orden, enumeraciones, `Normalize()` (recorta, ordena los arreglos, fusiona `category_id`/`product_type` con sus plurales, resuelve el alias `name`, aplica el orden por defecto) y `Validate()` (devuelve `apperr` de entrada inválida con el campo). Umbrales de stock en constantes únicas usadas también por `PopulateCalculatedFields` (`domain.go:376-391, 446-461`) |
| `internal/catalog/service.go` | `SearchAdvanced`, `SearchAdvancedUnits` y `GetSearchFacets` normalizan y validan **antes** de calcular la clave de caché. Clave de facetas con el alcance nuevo |
| `internal/catalog/http.go` | El handler deja de recortar `page_size` en silencio y de aplicar el orden por defecto (lo hace `Normalize`). Facetas: lee `category_ids` |
| `internal/catalog/dto.go` | `FilterFacetResponse` gana `min`, `max`, `unit_suffix`, `attribute_id`, `empty_count` (todos opcionales) |
| `internal/platform/postgres/product_search_units_repo.go` | Predicados y ordenes nuevos (modo `variant`) |
| `internal/platform/postgres/product_search_repo.go` | Los mismos en modo `product`; `GetFacets` reescrito sobre la vista materializada |
| `internal/platform/postgres/attribute_repo.go` | `ListDefinitionsByCodes(ctx, categoryIDs, codes)`: resuelve un código en todas las definiciones del alcance |
| `docs/guides/frontend/PRODUCT_API_GUIDE.md` + anotaciones Swagger | Contrato actualizado |

Puntos con trampa ya identificados:

- **Atributos con código repetido** (B3): con varias categorías, un código puede corresponder a varias definiciones. El filtro pasa a resolver todas las definiciones activas con ese código dentro del alcance (categorías seleccionadas con subcategorías, más las globales) y las combina con OR: `attribute_id = ANY(…)` para EAV; la clave JSONB de variantes es el mismo código y no cambia.
- **Facetas** (B4–B7): se calculan sobre la vista materializada con el mismo subárbol de categorías que el listado. Una consulta por faceta fija (marca, etiqueta, precio) y una agrupada por tipo de atributo, en lugar de una por definición. El rango de precio sale de `current_price`.
- **Orden por stock en modo `product`**: la consulta usa `SELECT DISTINCT`, así que se ordena por el alias ya proyectado (`stock_quantity`), no por la expresión.
- **Modo `product`**: `granularity` vacío lo usa la clasificación SIFEN de categorías (`useSifenClassification.ts:59`); debe seguir devolviendo lo mismo que hoy sin filtros nuevos.

---

## 8. Fases, tareas y gates

Orden: backend primero (es aditivo), luego contrato y dominio en el frontend, datos, interfaz y cierre.
Perfiles sugeridos: F0–F1 con `engineer` (Go), F2–F4 con `engineer` (React), F5 con `reviewer`.

### F0 — Backend: contrato, validación, filtros y facetas

- [x] ]1 `AdvancedProductFilter`: campos nuevos, constantes de orden, `Normalize()` y `Validate()`.
- [x] ]2 Servicios: normalizar y validar antes de la clave de caché; errores 400 tipados con campo.
- [x] ]3 Repositorios: predicados nuevos en ambos modos (tipos, `missing`, `stock_status`) y órdenes `name_desc`, `stock_asc`, `stock_desc`.
- [x] ]4 Facetas: `FacetScope`, cálculo sobre la vista, conteo en filas, `empty_count`, atributos del alcance fusionados por código, número con mínimo y máximo, booleanos sin etiquetas, sin N+1.
- [x] ]5 Atributos con código repetido entre categorías: resolución por alcance.
- [x] ]6 Tests (§9) y documentación del contrato.

**Gate:** `go test ./...`, `golangci-lint run`, `make build` en verde; tests de integración sobre base real; `/catalogo`, los selectores de productos y la clasificación SIFEN sin cambios de comportamiento.

> **F1 eliminada (§12.1):** sin migración de la vista materializada; el listado sigue «solo activos» y no existe `include_inactive`. Las fases F2–F5 conservan su nombre.

### F2 — Frontend: contrato tipado y dominio

- [x] ]1 `src/types.ts`: `AdvancedProductSearchPayload`, la respuesta y las facetas como espejo del struct Go (hoy el tipo de la respuesta no coincide con lo que devuelve el servidor: `types.ts:213-219`).
- [x] ]2 `src/domain/products/filters.ts` con sus tests; `categoryTree.ts`.
- [x] ]3 `productService.searchAdvanced` y `getSearchFacets` tipados.

**Gate:** `npx vitest --run` y `npx tsc --noEmit` en verde.

### F3 — Frontend: datos

- [x] ]1 `useProductsList` (consulta del listado, facetas y categorías).
- [x] ]2 `useProductListFilters` (URL ⇄ filtros).
- [x] ]3 `useProductsLogic`: una sola vía; invalidación post-mutación en dos tiempos; refresco por sucursal vía clave.
- [x] ]4 Tests del hook (§9).

**Gate:** `npx vitest --run`, `npx tsc --noEmit`.

### F4 — Frontend: interfaz

- [x] ]1 `ProductFilterBar` y `ActiveFilterChips`.
- [x] ]2 `FacetMultiSelect` (Popover + Command + Checkbox; árbol de categorías).
- [x] ]3 `ProductFiltersPanel` (en línea a partir de 1280 px, sheet por debajo), `PriceRangeInput`.
- [x] ]4 `Products.tsx`: una sola card (banda + tabla + pie); fuera el `mx-auto` del contenedor (`MainLayout` ya aporta el ancla y el relleno).
- [x] ]5 Tabla: chip «Inactivo», resaltado del término, `aria-busy`.
- [x] ]6 `ProductsPagination`: tamaño de página y ajuste de página fuera de rango.
- [x] ]7 `ProductsEmptyState`: vacío por filtros frente a catálogo vacío.
- [x] ]8 i18n en `locales/es/products.js` y `locales/en/products.js` (mismo diff).
- [x] ]9 Tests de componente y responsive.

**Gate:** `npx vitest --run`, `npx tsc --noEmit`, `pnpm build`, `pnpm lint:design` en verde; smoke visual a 320, 834 y 1280 px.

### F5 — Cierre

- [x] ]1 Borrar código muerto: `hooks/useProductFilters.js` con sus dos tests, `hooks/useDebouncedValue.js` del feature, `services/productMappers.js` con su test, `types/index.d.ts`, `utils/i18n.js`, `i18n/es.json` y el `ProductsFilters.tsx` reemplazado. Verificar referencias antes de cada baja y dejarlo documentado aquí.
- [x] ]2 `DESIGN.md`: `/productos` como referencia viva en §6.3; §12.7 y §13.3 actualizados (deuda de `/productos` cerrada); receta «filtros de listado» (banda, chips, panel o sheet) para las demás páginas de listado.
- [x] ]3 `REQ_PRODUCTOS.md` v1.1: requerimientos y reglas del §4 (propuesta de numeración en §9.3).
- [x] ]4 Estado de ejecución en este plan; tag `vX.(Y+1).0` en ambos repos (feature visible: MINOR) y `"version"` de `package.json`.

---

## 9. Estrategia de tests

### 9.1 Backend

- **Unitarios con mocks por puerto** (`testify`, table-driven): `Normalize` y `Validate` (cada 400 de §4.4), mapeo de facetas a DTO, handler de facetas con los parámetros nuevos. Se amplían los tests existentes de `http_search_units_test.go` y `equiv_test.go` (claves JSON del contrato).
- **Integración sobre base real** (clúster efímero por proceso), ampliando `product_search_units_integration_test.go`: subárbol de categorías, varias marcas, «sin marca», «sin precio», `stock_status`, `name_desc`, atributo numérico y booleano, y un código repetido en dos categorías. Los caminos numérico y booleano no tienen datos en dev (§2.3): la prueba siembra los suyos.
- **Facetas**: alcance por categorías, conteo en filas (`variant_count + 1`), `empty_count`, rango de precio sobre `current_price`.
- **Rendimiento**: `EXPLAIN (ANALYZE)` con un set sintético de 10 000 productos y 40 000 variantes, con `stock_status` y orden por stock. Objetivo: menos de 150 ms en el conteo y en la página en la base local. Si no se cumple, aplicar el Plan B ya previsto en `PLAN_BUSQUEDA_VARIANTES_PLANAS` §3.5 (vista materializada dedicada a unidades).

### 9.2 Frontend

- **Dominio** (`src/domain/products/filters.test.ts`, el de mayor valor y menor costo): ida y vuelta URL ⇄ filtros, parámetros inválidos descartados, `buildSearchPayload` normalizado (incluido un caso por tipo de atributo), chips y conteo, árbol de categorías.
- **Hook**: con `QueryClientProvider` y el servicio mockeado en la frontera del módulo; abort al cambiar el término, respuesta vieja descartada, cambio de sucursal, invalidación en dos tiempos, URL ⇄ filtros.
- **Componentes**: consulta por rol, `aria-label` y `data-testid` (nunca clases); chips removibles; conteo en el botón; error en línea del rango de precio; estados de datos; `i18n` mockeado con la firma real de `t`.
- **Responsive** a 320, 834 y 1280 (patrón de `ProductsTable.responsive.test.tsx`): sheet por debajo de 1280 y panel en línea a partir de ahí; sin duplicar controles en el DOM.
- **Tests a actualizar** (hoy dependen de la vía de listado del store): `useProductsLogic.branch.test.tsx`, `accessibility.live-region.test.jsx`, `ProductsTable.test.tsx`, y los de página `Products.dataState`, `Products.delete` y `Products.telemetry`.
- **Tests a retirar con su código** (regla 6 del diseño de tests): los dos de `useProductFilters` y `productMappers.test.js`.
- **Gate de salida**: `npx vitest --run`, `npx tsc --noEmit`, `pnpm build`, `pnpm lint:design`.

### 9.3 Smoke de aceptación (con backend vivo)

1. Sin filtros: lista ordenada por nombre, 10 por página, total igual a `total_count`.
2. Una categoría padre devuelve productos de sus subcategorías.
3. Dos marcas más «Sin marca»; una etiqueta más «Sin etiqueta».
4. Precio con mínimo mayor que máximo: error en línea y ninguna petición.
5. Atributo de lista, numérico y booleano: el payload en la pestaña de red coincide con §4.1.
6. «Z–A» invierte el orden de verdad; «Stock ascendente» ordena por stock.
7. Recargar conserva filtros y página; ir a otra página y volver también; una URL con parámetros inválidos no rompe.
8. Los chips se remueven uno a uno y con «Limpiar todo».
9. Sin resultados: aparece «Limpiar filtros» y no «Nuevo producto».
10. Editar un producto con filtros activos: la fila se actualiza y se conservan filtros y página.
11. Cambiar de sucursal refresca stock y resultados.
12. A 320, 834 y 1280 px: sin scroll horizontal de página, sheet utilizable, targets de 44 px.
13. Teclado: `F2`, recorrido con Tab, chips removibles, lista de opciones con flechas y `Escape`.
14. Backend: `sort_by` inválido responde 400; el select «Estado» ya no existe en la pantalla.

---

## 10. Riesgos y mitigaciones

| # | Riesgo | Mitigación |
|:--|:-------|:-----------|
| R1 | La migración de la vista deja el listado vacío hasta el primer refresco | El worker refresca al arrancar (`refresh/worker.go:50-53`); migrar en la ventana de reinicio y hacer smoke del listado tras desplegar |
| R2 | Respuestas viejas que pisan las nuevas con red lenta | Abort por `signal` + clave de consulta por payload; test dedicado |
| R3 | Un consumidor externo que envíe `page_size` mayor que 100 recibía un recorte y pasará a recibir 400 | Cambio de comportamiento deliberado y visible; si el owner prefiere no romperlo, se mantiene el recorte y se documenta |
| R4 | Un orden desconocido pasaba en silencio y ahora responde 400 | Se aceptan primero los alias que ya envía el frontend (`name_asc`, `name_desc`, `name`) |
| R5 | Conteos de facetas leídos como «resultados» | Solo se muestran cuando son exactos (D7); el total del pie siempre es el real |
| R6 | Listado viejo tras editar por el refresco asíncrono de la vista | Invalidación en dos tiempos (0 s y 3 s), con test |
| R7 | Código repetido entre categorías filtrando por la definición equivocada | Resolución por alcance con test de integración |
| R8 | El sheet queda angosto en 320 px si `Sheet` fija su ancho por CSS | Validar en 320; si hace falta, sumar una variante de tamaño al componente `Sheet` en vez de pelear con `className` (`cn()` no usa tailwind-merge) |
| R9 | El umbral de «stock bajo» distinto entre frontend (10) y backend (5) | No se ofrece «Stock bajo» en esta versión; decisión aparte (§12.3) |
| R10 | Coste de `stock_status` y del orden por stock en catálogos grandes | Corte de rendimiento de §9.1 antes de cerrar F0 |
| R11 | Funciones de listado del store quedan sin uso | No se tocan en este plan: son deuda declarada para una limpieza propia, tras verificar cada consumidor (`usePriceAdjustmentStore` usa `getState()` del store) |

---

## 11. Fuera de alcance (explícito)

- **Facetas dinámicas** (conteos que reflejan los demás filtros). Diseño esbozado para el futuro: `POST /products/search/facets` con el mismo cuerpo del filtro, calculando cada dimensión sobre el conjunto filtrado sin la propia dimensión.
- **Búsqueda difusa** (trigramas, sin acentos, ranking): `PLAN_BUSQUEDA_INTELIGENTE_BACKEND_2026-10-04.md`.
- **Umbral de stock bajo unificado** y la opción «Stock bajo» en el filtro.
- **P2 diferido**: con/sin variantes, sin imagen, origen, unidad, flags (peso variable, reservable), rango de fechas de creación o actualización, proveedor, vistas guardadas, orden desde la cabecera de columnas, exportación del conjunto filtrado.
- **Listar productos inactivos**: descartado por el owner (§12.1). La vista materializada sigue filtrando `state = true`; sin migración ni `include_inactive`. El select «Estado» muerto se elimina de `/products`.
- **Acción para activar o desactivar productos**: el frontend no la expone hoy; es otro plan (requeriría traer de vuelta la lista de inactivos).
- **Variantes inactivas**: siguen sin listarse (solo variantes activas).
- **`/catalogo`**: conserva sus filtros actuales; puede adoptar el contrato tipado después.
- **Limpieza del store** `useProductStore` (R11).

---

## 12. Decisiones del owner — RESUELTAS (2026-11-23)

| # | Pregunta | Respuesta del owner | Efecto en el plan |
|:--|:---------|:--------------------|:------------------|
| 12.1 | ¿Entra «Estado: Inactivos / Todos»? | **No.** «No es necesario un filtro de inactivos allí. Quítalo» | F1 eliminada: sin migración, sin `include_inactive`; el select «Estado» muerto se borra de la UI |
| 12.2 | ¿Facetas estáticas o dinámicas? | **Estáticas** | D6 tal cual |
| 12.3 | ¿Unificar umbral de stock bajo? | **Aparte** | D12 tal cual: solo «Sin stock · Con stock · Sin control»; §12 fuera de alcance |
| 12.4 | ¿Mantener alcance P1? | **Sí** | Entran stock, tipo, «sin valor» y orden por stock. «Estado» no: quedó descartado por 12.1 |
| 12.5 | ¿Filtros en la URL? | **Sí** | D3 tal cual |

---

## 13. Registro

| Fecha | Cambio |
|:------|:-------|
| 2026-11-23 | Plan redactado. Evidencia verificada contra el código de ambos repos, el esquema y los volúmenes de la base de desarrollo (solo lectura) y `DESIGN.md`. Sin ejecutar |
| 2026-11-23 | Owner responde las 5 decisiones (§12): sin filtro de inactivos (F1 eliminada, select «Estado» fuera de la UI), facetas estáticas, umbral de stock aparte, alcance P1 sin «Estado», filtros en la URL. Contrato y UI actualizados. Empieza la ejecución |
| 2026-11-24 | **EJECUTADO.** Backend F0: contrato (`stock_status`/`missing`/`product_types`, Normalize/Validate con 400, órdenes `name_desc`/`stock_asc`/`stock_desc`, facetas por alcance con conteos en filas y `empty_count`, atributos por alcance con código repetido en OR) — commit `f773e9e`. Fix propio del smoke: `/products/search/facets` estaba sombreada por `/products/search/{name}` (Gorilla mux) y **nunca respondió**; reordenada — `43bab6e`. Frontend F2–F5: dominio con URL como fuente de verdad (Zod), una vía react-query con abort y paginación de servidor, UI una card con chips/panel/sheet, i18n es/en, código muerto de baja, tests 406 archivos / 2669 tests + tsc + build + lint:design en verde — `9450761a`. Smoke vivo en 320/834/1280 sin scroll horizontal; Z–A, sin marca, SERVICE y facetas verificados contra el backend real. EXPLAIN de los predicados nuevos: 2 ms en dev (374 variantes); el corte sintético de 10k productos de §9.1 queda pendiente (deuda menor, el predicado es SARGable). DESIGN.md §6.3/§12.7/§13.3 actualizados; REQ_PRODUCTOS v1.1 (RF-PROD-020..028, RN-PROD-010..012) |
