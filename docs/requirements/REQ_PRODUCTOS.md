# REQ_PRODUCTOS — Imágenes de producto y código QR

Módulo: Catálogo (`internal/catalog` backend · `src/features/products` frontend)
Versión: 1.5 — 2026-12-07 (búsqueda tolerante a errores de tipeo + señalización de resultados similares, v1.16.0) · 1.4 — 2026-12-01 (drill-down "ventas de la campaña" en /promociones, v1.15.0) · 1.3 — 2026-12-01 (actividad comercial de campañas en /promociones, v1.14.0) · 1.2 — 2026-11-30 (promociones: alcance NONE sin asignación automática + UX del modal, v1.12.0)
Plan de implementación: `business_management/conductor/PLAN_PRODUCT_IMAGES_QR_2026-11-14.md` · `erp-webapp/conductor/PLAN_PRODUCT_IMAGES_QR_FRONTEND_2026-11-14.md` · búsqueda tolerante: `conductor/PLAN_BUSQUEDA_TOLERANTE_{BACKEND,FRONTEND}_2026-12-07.md` (en cada repo)

---

## 1. Objetivo

Los productos (y sus variantes) admiten una **galería de imágenes** y un **código QR** imprimible que agiliza la carga al carrito en el POS (escaneo con cámara o lector físico keyboard-wedge).

## 2. Requerimientos funcionales

### Galería de imágenes

- **RF-PROD-001**: Subir imágenes (PNG/JPEG/WebP) a un producto. La primera imagen del scope queda como **principal** automáticamente.
- **RF-PROD-002**: Subir imágenes a una **variante** (campo `variant_id`); la principal es independiente por scope (producto y cada variante tienen su propia principal).
- **RF-PROD-003**: Cambiar la imagen principal (desmarca la anterior del mismo scope) y eliminar imágenes. Borrar la principal NO reasigna otra: el scope queda sin principal hasta setearla.
- **RF-PROD-004**: La imagen principal del producto se muestra en la tabla de productos (`primary_image_id` en el listado enriquecido) y en la ficha.
- **RF-PROD-005**: En la creación de producto/variante las imágenes se eligen antes del alta y se suben inmediatamente después (patrón initial_setup: un fallo de imagen no revierte el alta, se informa).
- **RF-PROD-006**: El frontend comprime antes de subir (canvas WebP, lado mayor ≤1000px, archivos >300KB).

### Código QR de producto

- **RF-PROD-010**: Cada producto con SKU puede imprimir **etiquetas QR** desde su ficha: hoja A4 (3 columnas, etiqueta 62×32mm) o térmica 80mm; cantidad configurable; precio de venta opcional.
- **RF-PROD-011**: El payload del QR es **`PRD:<SKU>`** — el prefijo lo distingue de un EAN tipeado o texto de búsqueda.
- **RF-PROD-012**: El POS acepta el payload `PRD:<SKU>` por (a) lector físico keyboard-wedge (Enter en el buscador) y (b) botón de **cámara** (jsQR) — ambos enrutan a `POST /sales/scan`.
- **RF-PROD-013**: El scan por SKU resuelve producto por SKU universal; si no matchea, reintenta por SKU de variante (parent + variante, precio de variante primero).

## 3. Reglas de negocio

- **RN-PROD-001** (límites): imagen ≤ 2 MiB; tipo validado por **sniff del contenido** (`http.DetectContentType`), nunca por el Content-Type del multipart. Allowlist: png/jpeg/webp.
- **RN-PROD-002** (persistencia): imágenes como BYTEA en `products.product_images` (patrón `documents.sale_documents`: content + sha256 + content_type + size_bytes). Sin assets en disco.
- **RN-PROD-003** (alcance de endpoints): todas las imágenes viven bajo `/products/{id}/images...` heredando los gates `products:read|write` del subrouter por método.
- **RN-PROD-004** (inmutabilidad): los ids de imagen son ULID append-only — el contenido de un id nunca cambia; el caching lo aporta el ETagMiddleware.
- **RN-PROD-005** (borrado físico del producto): la FK `ON DELETE CASCADE` elimina las imágenes con el producto.
- **RN-PROD-006** (audit): el borrado físico de producto ya audita; el upload/delete de imágenes NO genera auditoría propia (asset no crítico).

## 4. Fuera de alcance (v1)

- Imágenes en la MV de búsqueda (`products.mv_product_catalog`) y buscador del carrito — requiere migrar MV + refresh worker; las tablas y catálogo sí muestran imagen.
- Endpoint BE de generación de QR (el FE genera con `qrcode.react`).
- Reordenar galería drag&drop (solo `display_order` por orden de subida).
- Auditoría de upload/delete de imagen.

## 5. Contrato HTTP

| Método | Ruta | Gate | Descripción |
|---|---|---|---|
| POST | `/products/{id}/images` (multipart: `image`, `variant_id?`) | write | Sube una imagen; 201 + metadata |
| GET | `/products/{id}/images` | read | Metadata de la galería (sin bytes) |
| GET | `/products/{id}/images/{imageId}` | read | Bytes con Content-Type |
| DELETE | `/products/{id}/images/{imageId}` | write | Elimina |
| PUT | `/products/{id}/images/{imageId}/primary` | write | Marca principal del scope |
| POST | `/sales/scan` (`barcode: "PRD:<sku>"`) | sales:read | Scan QR → ScanResult estándar |

`ProductEnriched` gana `primary_image_id` (null = sin imagen).


## 6. Filtros avanzados del listado de productos (v1.1)

Fuente: `conductor/PLAN_FILTROS_PRODUCTOS_2026-11-23.md`. Página `/productos`; backend
`POST /products/search/advanced` + `GET /products/search/facets` (gate `products:read`).

### Requerimientos funcionales

- **RF-PROD-020** (texto): búsqueda por nombre, SKU y código de barras con debounce 300 ms,
  mínimo 2 caracteres y abort de peticiones en vuelo; el término resalta en nombre y SKU.
- **RF-PROD-021** (dimensión multi-valor): categoría (incluye subcategorías), marca (+ «sin marca»),
  etiqueta (+ «sin etiqueta») y tipo de producto se combinan AND entre dimensiones y OR dentro
  de cada una; «sin marca/etiqueta» se envía en `missing` y se combina con OR con su dimensión.
- **RF-PROD-022** (precio): rango con formato de miles + bucket «sin precio» (`missing=price`,
  excluyente con el rango); mínimo mayor que máximo = error en línea y ninguna consulta.
- **RF-PROD-023** (stock): filtro por `stock_status` con tres estados sin ambigüedad — Sin stock,
  Con stock, Sin control de stock. SIN opción «Stock bajo»: la unificación del umbral (10 en la
  tabla vs 5 en backend) queda explícitamente FUERA de alcance (decisión del owner 2026-11-23).
- **RF-PROD-024** (atributos tipados): lista multi-selección, rango numérico (min/max con unit
  suffix) y booleano sí/no según la definición; los atributos se ofrecen según el alcance de
  categorías seleccionadas y un código repetido entre categorías filtra con OR sobre todas sus
  definiciones del alcance.
- **RF-PROD-025** (orden y paginación): lista blanca de orden (`name_asc`, `name_desc`,
  `price_asc`, `price_desc`, `stock_asc`, `stock_desc`, `newest`; alias legacy `name`) — un valor
  desconocido responde **400** con el campo. Paginación del servidor con `total_count`
  (10/25/50); `page_size > 100` responde **400** (antes se recortaba en silencio).
- **RF-PROD-026** (facetas estáticas): `GET /products/search/facets` por alcance de categorías
  (subárbol), conteos en FILAS (unidades vendibles) con `empty_count` («sin valor»), precio con
  cotas `min/max` sobre `current_price` y atributos del alcance fusionados por código (sin N+1).
  Los conteos NO reflejan los demás filtros (estáticos por decisión del owner).
- **RF-PROD-027** (estado en la URL): filtros, página, tamaño y orden viven en la query string
  (`q`, `category`, `brand`, `tag`, `attr_<code>`, `price`, `stock`, `missing`, `type`, `sort`,
  `page`, `size`) con lectura validada — un parámetro inválido se descarta y nunca llega al
  backend. Recargar y navegar conservan la vista.
- **RF-PROD-028** (UI en tres capas): una card (banda toolbar + tabla + pie); panel de filtros
  en línea ≥1280 px y Sheet por debajo con pie `[Limpiar] [Ver N resultados]`; chips removibles;
  vacío por filtros ofrece «Limpiar filtros» (no «Nuevo producto»).

### Reglas de negocio

- **RN-PROD-010**: SIN filtro de estado (activos/inactivos). La vista materializada sigue
  conteniendo solo productos activos y el select «Estado» muerto se eliminó de la UI — decisión
  del owner (2026-11-23, §12.1 del plan). Listar inactivos requiere un plan propio con migración.
- **RN-PROD-011**: «sin valor» y rango de precio son excluyentes dentro de la dimensión precio;
  el frontend vacía y deshabilita el rango al marcar «Sin precio».
- **RN-PROD-012**: una sola vía de datos (`granularity=variant`); sin filtros visibles que se
  ignoren en silencio: o filtran, o el servidor responde 400 con el campo involucrado.

## 7. Promociones de temporada (v1.10; tiers y acople desde ficha en v1.11; alcance NONE en v1.12)

Descuentos por temporada/evento (Black Friday, invierno, verano) con vigencia automática. Planes:
`conductor/PLAN_PROMOCIONES_TEMPORADA_2026-11-27.md` (v1.10.0) y
`conductor/PLAN_PROMOCIONES_TIERS_2026-11-28.md` (v1.11.0).

### Requerimientos funcionales

- **RF-PROD-031** (gestión): crear/editar/eliminar/activar-desactivar promociones con nombre, motivo,
  **menú de % de descuento** (`discount_tiers`, ej. Black Friday 20/30/40/50 — v1.11), **% default** de
  cobertura (uno de los tiers), ventana inicio/fin y alcance — Todos los productos, Categorías (multi),
  Productos (picker) o **Sin asignación automática** (`NONE` — v1.12: la campaña no cubre nada por
  defecto; solo aplican los acoples/pins, útiles para preparar el menú antes de elegir destino).
  La página `/promociones` lista con estado derivado Vigente/Programada/Finalizada;
  administración con `products:write`, lectura con `products:read` (sin permiso nuevo).
- **Modal de alta/edición (UX, v1.12)**: el menú de % se arma con **chips removibles** (mismo patrón
  que los filtros de productos) en lugar de inputs flotantes, y las fechas usan un **picker propio**
  con selector de mes/año, hora/minuto en 24h y patrón es-PY `dd/MM/yyyy HH:mm` (el
  `datetime-local` nativo renderiza con el locale del navegador — ej. `12/21/2026, 06:00 AM` — y
  su popup no ofrece elección de año).
- **Ventas de la campaña — drill-down comercial (v1.15)**: acción por campaña en
  `/promociones` que abre un modal con las **líneas de venta atribuidas** a esa campaña y
  todo su detalle (venta, cliente, producto, cantidad, precio final unitario, descuento de
  línea con su %). Endpoint `GET /api/v1/promotions/{id}/sales` (gate `products:read` del
  subrouter — sin permiso nuevo; recortado al detalle de LA campaña, no es un listado
  general de ventas). Atribución idéntica al reporte BI (D4): `promotion_id` exacto O
  `discount_reason` ILIKE nombre vigente; **canceladas excluidas**; scoping por sucursal
  activa (admin sin branch = cadena); paginado server-side. Tabla ≥md / tarjetas <md (§6.11).
- **Actividad comercial de campañas (v1.14)**: tarjeta "Actividad reciente" al pie de
  `/promociones` que traduce el rastro de auditoría (entity_type PROMOTION —
  PLAN_AUDITORIA_PROMOCIONES v1.13.0) a lenguaje comercial sin pasar por la sección
  técnica de auditoría: crea/ediciona/desactiva/elimina y acoples de productos con quién
  y cuándo. Gate por `audit:read` (sin el permiso la tarjeta ni se renderiza), se
  refresca con cada mutación de campaña, y "Ver todo" enlaza a `/auditoria/logs`.
  Solo lectura; los eventos por sucursal activa (las campañas son chain-wide pero el
  rastro hereda la sucursal del actor).
- **Acople desde la ficha (v1.11)**: desde el modal editar de `/productos`, sección «Promoción», se acopla
  el producto a una campaña vigente/programada eligiendo su % del menú (pin). Evita crear campañas por
  cada nivel ("Black Friday 20", "Black Friday 30"…). El % efectivo del producto es su pin; sin pin, el
  default de la campaña (los pins también funcionan como excepciones sobre alcance Todos/Categorías).
- La vigencia se evalúa en tiempo real (`now()` entre inicio y fin): al vencer, la promoción deja de
  aplicarse sin ninguna acción manual. El efecto en venta se especifica en REQ_VENTAS (RF-VEN-021).
- Si dos promociones activas se solapan sobre el mismo producto, aplica la de **mayor %**.

### Contrato HTTP

| Método | Ruta | Gate | Descripción |
|---|---|---|---|
| GET | `/promotions` | products:read | Lista (con filtro opcional de estado) |
| POST | `/promotions` | products:write | Crea (201 + entidad) |
| GET | `/promotions/{id}` | products:read | Detalle con targets |
| PUT | `/promotions/{id}` | products:write | Edita (nombre, motivo, tiers, default, fechas, alcance, is_active) |
| DELETE | `/promotions/{id}` | products:write | Elimina físicamente (el texto del motivo queda en las ventas históricas) |
| PUT | `/promotions/{id}/products/{productId}` | products:write | Acopla/actualiza el pin del producto (body `{discount_percent}` ∈ tiers) |
| DELETE | `/promotions/{id}/products/{productId}` | products:write | Desacopla el producto |

`ProductEnrichedResponse` gana `active_promotion {id, name, discount_percent}` (null = sin promoción
vigente; el % es el efectivo: pin o default) en `POST /products/search/advanced` y `GET /products/{id}/sale`.

## 8. Búsqueda tolerante a errores de tipeo (v1.16)

Fuente: `conductor/PLAN_BUSQUEDA_TOLERANTE_BACKEND_2026-12-07.md` y
`conductor/PLAN_BUSQUEDA_TOLERANTE_FRONTEND_2026-12-07.md`. La misma regla rige para clientes y
proveedores (`GET /clients?search=`, `GET /suppliers?search=`), que no tienen REQ propio: queda
registrada acá. No se usan expresiones regulares: un patrón no mide cuántas letras se equivocó el
operador; la comparación la hace PostgreSQL dentro de la misma consulta.

### Requerimientos funcionales

- **RF-PROD-040** (acentos ignorados): en nombres, apellidos, ciudad y departamento la búsqueda
  trata acentos y ñ como la misma letra: `gimenez` encuentra «Giménez» como coincidencia **exacta**.
  SKU, código de barras y documento se siguen comparando literal.
- **RF-PROD-041** (tolerancia al error de tipeo): si el término tiene **4 caracteres o más**, se
  agregan resultados cuyo **nombre** se parece al término (`marelo` → «Marcelo Pereira»). Solo
  nombres: SKU, código de barras y documento no tienen nivel «similar». Con términos más cortos la
  búsqueda queda como siempre (solo exactas).
- **RF-PROD-042** (orden): las coincidencias exactas van siempre primero y en su orden habitual; las
  similares después, de la más parecida a la menos. Si el término coincide con un SKU o un código de
  barras no se agregan similares (un código no se «tipea parecido»: es exacto o no existe).
- **RF-PROD-043** (señalización): todo resultado que entró solo por similitud viaja con
  `"similar": true` y se distingue en pantalla según su contenedor:
  - **Listas y desplegables** (POS, carrito de compra, selector de cliente/proveedor, movimientos
    de stock): un rótulo separa el tramo — «Quizás quisiste decir» si no hubo exactas,
    «Resultados similares» si las hubo.
  - **Tablas y tarjetas** (`/productos`, `/catalogo`, clientes, proveedores): chip «Similar» en
    cada fila afectada y, cuando la página no trae exactas, un aviso de una línea sobre la tabla:
    «Sin coincidencias exactas para «marelo». Mostrando resultados similares.»

### Reglas de negocio

- **RN-PROD-020** (umbral calibrado): se acepta un nombre cuando su distancia de tipeo es
  ≤ 0,42 (`fuzzyMaxDistance` en `internal/platform/postgres/search_fuzzy.go`). La distancia es la
  menor entre la distancia de Levenshtein normalizada de la palabra más cercana y el complemento
  de la similitud de trigramas del nombre completo, sin acentos ni mayúsculas. Calibrada con datos
  reales de desarrollo: hasta dos letras de diferencia en un nombre corto entran y quedan
  señalizadas (`maria` → «Marco», 0,40); los parecidos casuales quedan fuera (`marcelo` → «Maciel»
  y `pereira` → «Erika», 0,429).
- **RN-PROD-021** (falsos similares): nunca reemplazan una coincidencia exacta — van debajo y
  etiquetados.
- **RN-PROD-022** (extensiones): la migración `20261207093432_search_fuzzy_names` instala
  `unaccent` y `fuzzystrmatch` (ambas *trusted*, el mismo camino que `pg_trgm`). Sin servicio
  externo ni dependencias nuevas: las instalaciones del cliente funcionan desconectadas.

### Contrato HTTP (aditivo, retrocompatible)

| Método | Ruta | Campo nuevo |
|---|---|---|
| POST | `/products/search/advanced` | `similar` (bool, omitido en `false`) en cada fila, en las dos granularidades |
| GET | `/clients?search=` · `/suppliers?search=` | `similar` en cada entidad |

Sin rutas nuevas, sin permisos nuevos, sin cambios de parámetros.

### Fuera de alcance

- Índices trigram (la consulta recorre lo mismo que hoy; se agregan solo si el catálogo lo pide).
- Similares sobre SKU, código de barras y documento; listas filtradas en el navegador (marcas,
  categorías, etiquetas).
- Ranking por relevancia dentro de las exactas y búsqueda multi-palabra
  (`PLAN_BUSQUEDA_INTELIGENTE_BACKEND_2026-10-04.md`, F2–F5 siguen propuestos).
- Endpoints legacy `/products/search/{name}`, `/products/info/search`, `/client/name`,
  `/supplier/name`.
