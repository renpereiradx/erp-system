# PLAN — Precio por variante: herencia por defecto, excepción explícita (backend + frontend)

**Fecha:** 2026-11-25 · **Estado:** 📋 Activo — sin ejecutar (F0–F3 aprobados por el owner; F4 depende de D2)
**Repos:** `business_management` (rama `dev`, HEAD `43bab6e`) + `erp-webapp` (rama `dev`, HEAD `0dccfce0`) + docs (este repo)
**REQ:** `docs/requirements/REQ_PRODUCTOS.md` — se extiende en F5 (RF-PROD-030 en adelante)
**Endpoints:** `GET /products/{id}/variants`, `POST /sale`, `POST /manual_adjustment/price`, completar compra (solo F4)
**Relacionados:** `PLAN_BUSQUEDA_VARIANTES_PLANAS.md` (búsqueda plana: su lectura ya hereda y no cambia) ·
`PLAN_UNITS_CONVERSIONES_2026-09-24.md` (derivación por unidad: se reusa tal cual) ·
`FIX_AJUSTE_VARIANTE_HISTORIAL_PRECIOS_2026-09-14.md` (el ajuste ya es por variante)

---

## 0. Resumen

Hoy el precio propio de una variante es **opcional al crearla** pero **obligatorio para venderla**, y el sistema
responde distinto según dónde se mire. Este plan deja una sola regla: **el precio del producto es el precio por
defecto de todas sus variantes; el precio propio de una variante es una excepción que se fija a propósito.**

| | Hoy | Con este plan |
|:--|:----|:---------------|
| Vender una variante sin precio propio | Se rechaza en el cobro (`VARIANT_PRICE_NOT_FOUND`) | Se cobra el precio del producto |
| Precio que ve el cajero | El del producto (la búsqueda ya hereda), pero el cobro falla | El mismo que se cobra |
| Quién resuelve el precio | 5 reglas distintas (§2.1) | Una función: `products.get_price_for_variant` |
| Producto sin precio propio con variantes con precio | Una línea del producto puede cobrar el precio de una variante | Nunca: el producto solo toma su propia fila |
| Historial al fijar precio a una variante que heredaba | Registra `0 → nuevo` | Registra `heredado → nuevo` |
| Pestaña de variantes | Muestra un precio sin decir de dónde sale | «Heredado» / «Propio» y, con permiso de costo, aviso si queda bajo su costo |

Sin migración de datos: solo cambian cuerpos de funciones SQL. Las 218 variantes de dev que hoy se muestran con
precio y no se venden pasan a venderse apenas se aplica la migración.

---

## 1. Objetivo

Que el precio que muestra cualquier pantalla sea exactamente el que se cobra, y que cambiar el precio de un
producto actualice de una sola vez todas sus variantes que no tienen precio propio.

Criterios de éxito:

1. Una variante sin precio propio se vende, se agrega a una venta, se convierte desde presupuesto y se cotiza en
   pedidos al precio del producto.
2. Ninguna ruta lee o escribe precios de variantes con una regla propia.
3. Una variante sin precio propio **ni** del producto sigue sin venderse, con un error que el cajero entiende.
4. La pestaña de variantes distingue precio heredado de propio.
5. El 100 % de las funciones redefinidas se ejercita contra base real (los repos mockeados no prueban SQL).

---

## 2. Estado actual (evidencia verificada el 2026-11-25)

### 2.1 Cinco reglas de precio para la misma pregunta

| # | Ruta | Qué hace con una variante sin precio propio | Evidencia |
|:--|:-----|:-------------------------------------------|:----------|
| R1 | Búsqueda plana (POS, pedidos, catálogo, compras) | Muestra el precio del producto | `internal/platform/postgres/product_search_units_repo.go:181,238` |
| R2 | Pestaña de variantes y selector de ventas | Muestra el precio del producto (lo calcula el frontend) | `erp-webapp/src/services/variantService.ts:39-46` |
| R3 | `products.get_price_for_variant` (BI) | Devuelve el precio del producto; sin derivación por unidad | migración `20260707190849:119-153` |
| R4 | **Cobro** (`transactions.process_sale_with_reserve`), **agregar ítems** (`add_products_to_sale`), **pedidos** (`CounterOrderRepo.ResolveLine`) | **Rechaza**: `VARIANT_PRICE_NOT_FOUND` / 404 | `20261029100847_multi_reserve_per_sale.up.sql:326-330` · `20260926164457_fix_sale_unit_price_derivation.up.sql:771` · `internal/sale/counter_order_repo.go:461-480` |
| R5 | Línea **sin** variante (`products.get_active_price`) | Toma **cualquier** fila del producto en esa unidad, incluida la de una variante | `20260926164457:24-49` (el join con `unit_prices` no filtra `variant_id`) |

Notas:

- El rechazo de R4 fue deliberado: «fallar en lugar de usar el del padre silenciosamente» (comentario desde
  `20260820153000`). Este plan lo reemplaza por la herencia más una red de seguridad (§5, F2).
- El presupuesto→venta no tiene regla propia: `convert_budget_to_sale` arma las líneas y llama a
  `process_sale_with_reserve`, así que hereda el rechazo y se arregla con el mismo cambio.
- R5 es un bug abierto: en dev, «Celular Iphone 17» no tiene precio propio y `get_active_price` devuelve
  Gs. 9.500.000 (el de la variante de 512 GB) por el orden físico de las filas.
- R1 y R2 ya son la regla correcta. El trabajo está en R3, R4 y R5.

### 2.2 Creación y ajuste

| Hallazgo | Evidencia | Efecto |
|:---------|:----------|:-------|
| El precio inicial de una variante es opcional (solo se exige con stock inicial) | `internal/catalog/service_variant.go:87-97`, `VariantModal.tsx:131-135` | La mayoría de las variantes nace sin precio propio |
| Ajustar una variante que heredaba registra `old_price = 0` | `20261114155309_persist_price_margin.up.sql:224` | El historial muestra un salto desde 0 que nunca existió |
| No hay mapeo propio de `VARIANT_PRICE_NOT_FOUND`; cae en la regla genérica «Producto» | `internal/sale/error_mapper.go:197` | El cajero recibe 400 con el texto SQL y IDs internos |

### 2.3 Compras (origen de la decisión D2)

Recibir una compra con actualización de precios **fija el precio propio de cada variante recibida**, calculado
desde su costo, y con eso la variante deja de heredar. La actualización viene activada por defecto y el frontend
la envía siempre en `true`:

- SQL: `process_complete_purchase_order` hace upsert por (producto, unidad, variante) — última definición
  `20261120141327_derived_base_cost_on_purchase_reception.up.sql`.
- Frontend: `usePurchaseStore.ts:96,465`, `usePurchasesLogic.ts:1001`. Backend: default `true`
  (`database/postgres/purchase.go:1017-1019`).
- Una línea de compra puede traer `explicit_sale_price` (precio escrito por el comprador); si no, el precio sale
  de `costo × (1 + margen)`, margen por defecto 30 %.

Consecuencia: en el flujo por defecto, la primera recepción desconecta a la variante del producto. El precio del
producto puede incluso quedar por encima o por debajo del que la compra le fijó a cada variante.

### 2.4 Datos de desarrollo (solo lectura, base local)

Datos en su mayoría de prueba: sirven para ver la mecánica, no para dimensionar un cliente.

| Dato | Valor |
|:-----|:------|
| Productos / con variantes | 106 / 80 |
| Variantes / activas | 376 / 374 |
| Variantes con precio propio | 8 (3 fijadas por compras, 1 al crear, 4 sin origen registrado) |
| Activas que heredan del producto (muestran precio y hoy no se venden) | 218 (1 con stock) |
| Activas sin precio propio ni del producto | 148 |
| Heredadas con costo propio cargado / de esas, precio del producto bajo el costo | 5 / 0 |
| Productos sin precio propio con variantes con precio (afectados por R5) | 2 («Celular Iphone 17», «NIKE BOOK 1») |

---

## 3. Decisiones de borde

| # | Decisión | Por qué | Alternativa descartada |
|:--|:---------|:--------|:------------------------|
| D1 | **Hereda por defecto, excepción explícita.** Aprobada por el owner el 2026-11-25. Se retira el rechazo de venta. | La mitad del sistema ya muestra el precio heredado; fallar en el cobro es el peor momento y no protege: la pantalla ya mostró otro precio | Precio obligatorio por variante (modelo Shopify): sin ajuste masivo obliga a cargar cada variante una por una |
| D2 | **Abierta. Compras con actualización de precios sobre una variante que hereda.** Ver §10 | Define si la herencia sobrevive a la primera recepción | — |
| D3 | **Abierta, discusión aparte.** Que el «Producto base» se siga vendiendo junto a sus variantes | Es una decisión de producto con impacto en todos los pickers; no bloquea este plan | — |
| D4 | **Se reusa `products.get_price_for_variant`** con su misma firma (3 parámetros, `STABLE`). No se crea una función nueva. | Sus únicos llamadores son de BI y siempre pasan variante nula y unidad nula: devuelven lo mismo que hoy | Función nueva: duplicaría la regla |
| D5 | **Las líneas sin variante no cambian de regla** salvo el fix de R5. `get_active_price` sigue sin precio cayendo a costo y luego a 0. | Es un problema previo, ajeno a variantes; tocarlo cambia qué se cobra en productos sin precio | Corregirlo aquí |
| D6 | **Contrato aditivo.** Los campos nuevos del endpoint de variantes son opcionales. El backend se despliega primero. | Instalaciones on-premise actualizan ambos repos en el mismo bundle | Cambiar el contrato |
| D7 | **El costo sigue siendo confidencial.** El aviso «precio bajo costo propio» solo viaja a quien tiene `products:cost`. | `products:cost` es la regla vigente: el vendedor no ve márgenes | Un aviso en el POS para el cajero |
| D8 | **Se conserva el token `VARIANT_PRICE_NOT_FOUND`** para el caso residual (sin precio propio ni del producto). | Nada lo mapea hoy, pero ya se cita en comentarios y planes; cambiar el token no aporta | Token nuevo |

---

## 4. La regla única (fuente de verdad)

Precio efectivo de una unidad vendible (producto + variante opcional + unidad), en orden:

1. Precio propio de la variante en la unidad de venta.
2. Si la unidad de venta no es la base: precio propio de la variante en la unidad base × factor de conversión.
3. Precio del producto en la unidad de venta (fila con `variant_id IS NULL`).
4. Si la unidad de venta no es la base: precio del producto en la unidad base × factor de conversión.
5. `NULL`: no hay precio. Una línea de variante en este caso no se vende.

La implementa `products.get_price_for_variant(p_product_id, p_variant_id, p_unit)` y la usan:

| Consumidor | Antes | Después |
|:-----------|:------|:--------|
| `process_sale_with_reserve` (cobro, POS, presupuesto→venta) | R4 | Regla única |
| `add_products_to_sale` | R4 | Regla única |
| `CounterOrderRepo.ResolveLine` | R4 | Regla única |
| `get_active_price` (líneas sin variante) | R5 | Solo fila del producto (`variant_id IS NULL`) |
| Búsqueda plana, BI | R1, R3 | Sin cambio |
| `manage_selling_price_adjustment` | Fila exacta | Igual; además usa la regla para el `old_price` |

Reglas de negocio que quedan fijadas:

- **RN-A.** Cambiar el precio del producto cambia el precio efectivo de todas sus variantes sin precio propio.
- **RN-B.** Una variante tiene precio propio solo si lo fija una persona (precio inicial, ajuste de precio,
  precio explícito en línea de compra) o la recepción de compra con actualización automática (D2).
- **RN-C.** El precio del producto nunca se toma de la fila de una variante.
- **RN-D.** Los pasos 2 y 4 solo aplican si existe conversión entre las unidades; sin conversión se pasa al
  paso siguiente. `convert_units_for_product` lanza `NO_CONVERSION`, así que el resolver comprueba la conversión
  antes de llamarla (mismo `EXISTS` que usa la compra).

---

## 5. Fases y gates

| Fase | Repo | Contenido | Gate de salida |
|:-----|:-----|:----------|:---------------|
| F0 | BE | Migración con las 5 funciones (abajo) | Integración contra base real (§6) + `go test ./...` + `golangci-lint` + `make build` |
| F1 | BE | Go sin migración: `ResolveLine`, mapeo de error legible, comentarios | Unit tests + lint + build |
| F2 | BE | `GET /products/{id}/variants`: campos aditivos `current_price`, `price_source`, `price_below_own_cost` | Unit + HTTP tests (incluido el recorte sin `products:cost`) |
| F3 | FE | Pestaña de variantes: chips y aviso; i18n es/en | `npx vitest --run` 0 fallos · `npx tsc --noEmit` 0 · `pnpm build` · `pnpm lint:design` |
| F4 | BE+FE | **Solo si D2 = opción b:** la compra no fija precio propio a una variante que hereda + aviso en la confirmación | Integración real + gates de BE y FE |
| F5 | Docs | REQ_PRODUCTOS v1.2, CHANGELOG, este plan cerrado, tag | Commits en los tres repos |

Smoke obligatorio al cerrar F3 (y repetir tras F4 si aplica), en instancia efímera con puerto alternativo y
liberada al terminar (regla 8 de `AGENTS.md`; el :5050 es del owner):

1. Crear un producto con precio y dos variantes sin precio propio.
2. La búsqueda del POS muestra el precio del producto en las dos variantes.
3. Cobrar una venta con una de ellas: se cobra ese precio (antes fallaba).
4. La pestaña de variantes muestra «Heredado» en ambas.
5. Ajustar el precio de una variante: queda «Propio», su historial arranca en el precio heredado y una venta
   nueva se cobra al precio propio; la otra sigue heredando.
6. Bajar el precio del producto por debajo del costo propio de la variante que hereda: aparece el aviso solo con
   un usuario que tenga `products:cost`.
7. Una variante sin precio propio ni del producto sigue rechazándose con el mensaje legible.

### F0 — Migración (`make migrate-create`, par up/down)

Una migración, sin cambios de esquema. Cada función se copia **completa** desde su última definición y se cambia
solo lo listado. **Misma firma y misma aridad** en cada `CREATE OR REPLACE`: con otra aridad Postgres crea una
sobrecarga y los llamadores quedan apuntando a la vieja.

| Función | Copiar de | Cambio |
|:--------|:----------|:-------|
| `products.get_price_for_variant` | `20260707190849_add_bi_variant_aware_helper_functions.up.sql:119` | Cuerpo nuevo = §4 |
| `products.get_active_price` | `20260926164457_fix_sale_unit_price_derivation.up.sql:24` | Una línea: `AND up.variant_id IS NULL` en el join con `unit_prices` |
| `transactions.process_sale_with_reserve` | `20261029100847_multi_reserve_per_sale.up.sql` | Rama variante: una llamada al resolver; el `RAISE` solo si queda `NULL`, con mensaje «no tiene precio propio y el producto no tiene precio para la unidad» |
| `transactions.add_products_to_sale` | `20260926164457_fix_sale_unit_price_derivation.up.sql:589` | Igual que la anterior |
| `products.manage_selling_price_adjustment` | `20261114155309_persist_price_margin.up.sql:138` | Si se ajusta una variante sin fila propia: `old_price` = precio heredado (resolver con variante nula) y `metadata.inherited_before = true` |

El `down` restaura las cinco definiciones anteriores, textualmente.

La base de dev está en `20261120231438`, la última del repo, así que lo aplicado coincide con lo archivos.

### F1 — Go

- `internal/platform/postgres/counter_order_repo.go` (`ResolveLine`): la rama de variante consulta
  `products.get_price_for_variant(pr.id, $2, $3)`. El 404 «no tiene precio vigente para la unidad» se mantiene
  para el caso sin precio.
- `internal/sale/error_mapper.go`: regla propia para `VARIANT_PRICE_NOT_FOUND` → 400 con el mismo código y
  mensaje «La variante no tiene precio propio y el producto tampoco tiene precio para esa unidad». Va **antes**
  de la regla genérica «Producto» (línea 197), que hoy se lo traga.
- Comentarios que describen el rechazo como comportamiento vigente: `counter_order_repo.go:477`,
  `counter_order_service.go:605`.

### F2 — Lectura para la pestaña de variantes

`GET /products/{id}/variants` suma tres campos opcionales por variante, calculados en la unidad base:

| Campo | Tipo | Significado |
|:------|:-----|:------------|
| `current_price` | number \| null | Precio efectivo (regla única, pasos 1, 3 y 5; sin derivación: la pestaña muestra unidad base) |
| `price_source` | `"own"` \| `"inherited"` \| `"none"` | Propio, heredado del producto, sin precio |
| `price_below_own_cost` | boolean | La variante hereda y su costo propio es mayor o igual al precio heredado. **Solo viaja con `products:cost`** (mismo recorte post-cache que `current_cost` en la búsqueda plana, `internal/catalog/costgate.go`) |

Query en `VariantRepo.GetByParent` (`internal/platform/postgres/variant_repo.go:199`): dos `LEFT JOIN LATERAL`
sobre `unit_prices` (fila propia, fila del producto) y uno sobre `unit_costs` (costo propio). `scanVariant`
(linea 36) declara `currentPrice` y nunca lo lee: se corrige en el mismo cambio.

### F3 — Frontend

- `variantService.getEnrichedVariants` deja de calcular la herencia y de llamar a `/products/{id}/units`: usa
  `current_price` y `price_source` del backend. Sigue consultando el stock por variante (deuda N+1 previa, fuera
  de alcance).
- `ProductVariantsManager`: junto al precio, un chip «Heredado» (neutro) o «Sin precio»; sin chip cuando es
  propio. Con `price_below_own_cost`, un chip de alerta «Precio bajo su costo». Nada de texto de ayuda
  (`DESIGN.md` §1.12).
- `VariantSelectorModal` (ventas) consume el mismo servicio: hereda el arreglo sin cambios.
- i18n en `src/lib/i18n/locales/es/products.js` y `en/products.js`: `products.variants.price.inherited`,
  `products.variants.price.none`, `products.variants.price.below_cost`.
- UI en las tres capas (320 / 834 / 1280) según `DESIGN.md` §6.11; la tabla ya pasa a tarjetas bajo `md`.

### F4 — Compras (solo con D2 = opción b)

- `process_complete_purchase_order`: con actualización de precios, una línea de variante **sin precio propio**
  cuyo producto **sí** tiene precio en esa unidad y sin `explicit_sale_price` **no** escribe precio propio ni
  movimiento en el libro de precios. Agrega a `warnings` un aviso con producto, variante, unidad y precio
  heredado. Si el precio heredado es menor o igual al costo propio, el aviso es de precio bajo costo.
- `PurchaseConfirmationModal.tsx:116-137`: rama nueva por tipo de aviso (hoy cualquier tipo desconocido se
  pinta como discrepancia de IVA) + i18n es/en.

---

## 6. Tests

**Integración contra base real** — `internal/platform/postgres/variant_price_inheritance_integration_test.go`,
patrón de `product_search_units_integration_test.go`: `testDB(t)`, prefijo propio `ZZVARP`, limpieza por prefijo
en `t.Cleanup`, y cada llamada a función de venta dentro de una transacción que se revierte.

| # | Caso |
|:--|:-----|
| T1 | Resolver en orden: propia exacta → propia derivada → producto exacta → producto derivada → `NULL` |
| T2 | Regresión BI: `(producto, NULL)` devuelve lo mismo que antes |
| T3 | Cobro de variante sin precio propio con producto con precio → línea al precio del producto |
| T4 | Cobro de variante con precio propio → su precio |
| T5 | Cobro de variante sin precio propio ni del producto → `VARIANT_PRICE_NOT_FOUND` y nada queda escrito |
| T6 | `add_products_to_sale`: T3 y T5 |
| T7 | `get_active_price` con producto sin fila propia y variantes con fila → no devuelve precio de variante |
| T8 | Ajustar una variante que heredaba → `old_price` igual al heredado; después tiene fila propia |
| T9 | Unidad sin conversión: el resolver salta el paso derivado en vez de lanzar `NO_CONVERSION` |
| T10 | (F4) Compra sobre variante que hereda → conserva la herencia y devuelve aviso; con `explicit_sale_price` → precio propio |

**Unitarios (mocks por puerto):** `ResolveLine` con el SQL nuevo · tabla del mapeo de errores · handler de
variantes con y sin `products:cost` · DTO con campos aditivos.

**Frontend (reglas de `PLAN_TEST_DESIGN_FRONTEND.md`):** mapeo de `variantService` · chips de
`ProductVariantsManager` por rol y `aria-label` · rama nueva de `PurchaseConfirmationModal` (F4).

---

## 7. Riesgos y mitigaciones

| Riesgo | Mitigación |
|:-------|:-----------|
| Una variante que debería costar más se vende al precio del producto por omisión | Es el riesgo que hoy ataja el rechazo. Se reemplaza por: chips en la pestaña, aviso de precio bajo costo propio, y en F4 el aviso al recibir. En dev: 0 variantes en esa situación hoy |
| En una instalación de cliente, variantes hoy rechazadas pasan a venderse al precio del producto al aplicar la migración | Antes de cada despliegue correr la consulta de auditoría (abajo) y comunicarlo en la nota de release |
| Redefinir funciones SQL grandes copiando mal | Copiar desde la última definición, misma firma, `.down` textual, integración real |
| Un ajuste de precio del producto baja el precio de variantes que heredan por debajo de su costo | Aviso en la pestaña (F2/F3) |
| El :5050 es la instancia compartida del owner | Smoke en instancia efímera, liberar el puerto al terminar |

Consulta de auditoría previa a despliegue (variantes activas que empezarán a heredar, con su costo propio):

```sql
SELECT v.id, p.name, v.variant_name, pup.unit,
       pup.price_per_unit AS precio_heredado, uc.cost_per_unit AS costo_propio
FROM products.product_variants v
JOIN products.products p ON p.id = v.parent_product_id
JOIN products.unit_prices pup
  ON pup.id_product = p.id AND pup.variant_id IS NULL
 AND pup.unit = COALESCE(p.base_unit, 'unit')
LEFT JOIN products.unit_costs uc
  ON uc.product_id = p.id AND uc.variant_id = v.id AND uc.unit = pup.unit
WHERE v.is_active
  AND NOT EXISTS (SELECT 1 FROM products.unit_prices up
                  WHERE up.variant_id = v.id AND up.unit = pup.unit);
```

---

## 8. Rollback

`make migrate-down` un paso restaura las cinco funciones. Los campos aditivos del endpoint y los chips son
inofensivos con el backend anterior (el frontend debe tolerar que no vengan: sin chip). No hay datos que
revertir.

---

## 9. Fuera de alcance

- La fila «Producto base» vendible junto a sus variantes (D3).
- Listas de precios, precio por sucursal, ajuste masivo.
- El costo como respaldo de precio en líneas sin variante (D5).
- El N+1 de stock en la pestaña de variantes.
- Las alertas de margen globales: el backend las expone con `products:cost` pero ninguna pantalla las consume.
- Balanzas: `GetVariableMeasureProducts` toma la fila de precio más reciente sin filtrar unidad ni variante
  (`internal/platform/postgres/measure_repo.go:328`). Ajeno a variantes, anotado.

---

## 10. Pendientes del owner

| # | Decisión | Opciones | Recomendación |
|:--|:---------|:---------|:--------------|
| D2 | ¿La recepción de una compra con actualización de precios fija precio propio a una variante que hereda? | **a) Mantener.** Cada variante recibida recibe precio propio desde su costo. La herencia queda solo como precio inicial. **b) Conservar la herencia.** Si la variante hereda y el producto ya tiene precio, la compra no le fija precio propio; avisa si el precio heredado queda bajo el margen o bajo el costo. Un precio explícito en la línea, una variante que ya tiene precio propio o un producto aún sin precio se comportan como hoy | **b.** Con la opción a, en el flujo por defecto la primera compra desconecta a las variantes del producto y el precio de este deja de importar. La opción b cambia el comportamiento por defecto de compras: por eso es una fase aparte |
| D3 | ¿El «Producto base» se sigue vendiendo junto a sus variantes? | — | Discusión aparte, propuesta por el owner para después de este plan |

---

## 11. Registro

- 2026-11-25 — Plan creado a partir del assessment pedido por el owner («¿es buen diseño que las variantes
  principales tengan sus propios precios?»). Evidencia verificada en código, en las funciones aplicadas de la
  base de dev (`pg_proc`) y con consultas de solo lectura. El owner aprobó D1 y pidió dejar D3 para después.
