# PLAN — Promociones de temporada: descuento automático con vigencia (backend + frontend)

**Fecha:** 2026-11-27 · **Estado:** ✅ Ejecutado (2026-11-28, v1.10.0). F0-F6 completos. Commits: BE 38353a0/36dc7f4/9824d72 · FE fa81b71b. Smoke vivo: badge con scoping en la búsqueda plana (granularity=variant), venta de CAJA sin `sales:apply_discount` con 20% exacto → PENDING con auditoría intacta (reason "Black Friday", applied_by smokecaj01), 403 al reclamar 30%, expiración → badge fuera + 403 en cobro, PATCH toggle verificado. Lección agarrada en vivo: lib/pq rechaza []string como argumento — el resolver lleva `pq.Array` (el badge degradaba a None en silencio; el WARN `promotion_resolve_failed` del bridge lo delató).
**Repos:** `business_management` (rama `dev`) + `erp-webapp` (rama `dev`) + docs (este repo)
**REQ:** `docs/requirements/REQ_PRODUCTOS.md` — RF-PROD-031 (RF-PROD-030 queda reservado al plan de herencia de variantes) · `docs/requirements/REQ_VENTAS.md` — RF-VEN-021 + RN-VEN-014
**Páginas:** `/promociones` (nueva) · `/ventas` (buscador + carrito)
**Endpoints:** `/promotions…` (nuevos) · `POST /products/search/advanced` y `GET /products/{id}/sale` (campo nuevo `active_promotion`)
**Relacionados:** `PLAN_MONOROL_DESCUENTOS_CREDITO_CLIENTE.md` (plumbing de descuento por línea que se reutiliza) · `PLAN_PRECIO_HERENCIA_VARIANTES_2026-11-25.md` (el descuento multiplica el precio que resuelva `get_price_for_variant`: sin choque) · `PLAN_FILTROS_PRODUCTOS_2026-11-23.md` (las etiquetas siguen siendo filtro, sin cambios)

---

## 0. Resumen

Pedido del owner (2026-11-27): descuentos por temporada/evento (Black Friday, invierno, verano) con **% de descuento**,
**ventana de validez** (horas/días configurables), **asignación a productos** (uno, por categoría o todos), mostrados
automáticamente al vender en `/ventas` y **caducados solos** — sin limpieza manual.

| Hoy | Con este plan |
|:--|:--|
| Etiquetas tipo `PROMOTION`/`SEASON` que solo filtran: sin %, sin fechas, sin efecto en precio | Entidad **Promoción**: %, motivo, inicio/fin y alcance (Todos/Categorías/Productos) |
| Asignar "Black Friday" requiere etiquetar producto por producto | Cobertura por categoría o "todos los productos" en un click |
| El descuento lo aplica a mano alguien con `sales:apply_discount` por línea | Al agregar el producto al carrito el descuento **se siembra solo** con el motivo de la campaña |
| Si nadie recuerda quitarlo, el descuento vive para siempre | La vigencia se evalúa en tiempo real (`now()` entre inicio/fin): al vencer, badge y descuento desaparecen |
| El cajero sin permiso no puede vender con descuento | El backend **autoriza** la línea sin permiso solo si el % coincide con una campaña activa que cubra el producto (RN-VEN-014) |

**No se reutilizan las etiquetas como vehículo del descuento** (no pueden expresar %, fechas ni cobertura por
categoría — su `category_id` es scoping de visibilidad, no cobertura). Lo que sí se reutiliza es el 90% del camino:
el **descuento por línea ya existe end-to-end** (columnas `discount_percent/amount/reason` + `unit_price_original`,
auditoría `metadata->'discounts'`, reporte BI de descuentos, motivo "Oferta promocional"); la campaña solo lo
auto-siembra y lo autoriza. El SQL de venta (`process_sale_with_reserve`) **no cambia**.

---

## 1. Decisiones (owner no respondió → defaults recomendados, cambiables)

| # | Decisión | Default |
|:--|:--|:--|
| D1 | Alcance del auto-descuento | Solo `/ventas` en esta versión; `/pedidos` mostrador y presupuestos después |
| D2 | Solapamiento de campañas sobre el mismo producto | Gana el **mayor %**; sin bloqueo al crear |
| D3 | Permisos de administración | Reusar `products:read`/`products:write` (como etiquetas y /ajustes-precios); sin migración de permisos |
| D4 | Sucursales | Campaña para todas (sin scoping por sucursal v1) |
| D5 | Tipo de descuento | Solo % (sin monto fijo) |
| D6 | Autorización de la línea en BE | `discount_percent` exacto de la campaña cubre el producto → permitido sin permiso; `SalePrice` custom y `discount_amount` siguen exigiendo permiso |

---

## 2. Backend (`business_management`)

### 2.1 Migración (`make migrate-create` → `database/migrations/<ts>_create_promotions.{up,down}.sql`)

```sql
CREATE SCHEMA IF NOT EXISTS promotions;
CREATE TABLE promotions.promotions (
  id varchar(27) PRIMARY KEY,                       -- ULID
  name varchar(100) NOT NULL,
  description text,                                 -- motivo (se muestra al cajero y queda en discount_reason)
  discount_percent numeric(5,2) NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 100),
  scope_type varchar(20) NOT NULL CHECK (scope_type IN ('ALL','CATEGORIES','PRODUCTS')),
  starts_at timestamptz NOT NULL,
  ends_at   timestamptz NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_by varchar(27) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);
CREATE TABLE promotions.promotion_products (
  promotion_id varchar(27) NOT NULL REFERENCES promotions.promotions(id) ON DELETE CASCADE,
  product_id varchar(27) NOT NULL REFERENCES products.products(id) ON DELETE CASCADE,
  PRIMARY KEY (promotion_id, product_id)
);
CREATE INDEX idx_promotion_products_product ON promotions.promotion_products(product_id);
-- promotion_categories idem con public.categories(id)
CREATE INDEX idx_promotions_window ON promotions.promotions(is_active, starts_at, ends_at);
```

### 2.2 Contexto `internal/promotion/` (plantilla `internal/savedorder/`)

- `domain.go`: entidad `Promotion` + estado derivado `SCHEDULED/ACTIVE/EXPIRED` (función pura de `now`) + `Validate`
  (fechas en orden, % 0-100, targets según scope).
- `port.go`: `PromotionRepository` (CRUD + list con filtro de estado) y `PromotionResolver`:
  `ResolveForProducts(ctx, productIDs []string, at time.Time) map[string]ResolvedPromotion` — resuelve cobertura por
  producto, por categoría (join `products.products.id_category`) y scope ALL, toma MAX por producto.
- `service.go`: CRUD (invalida cache de catálogo vía `CacheInvalidator`, patrón TagService) + Resolve.
- `http.go` + `http/routes.go`: `GET/POST /promotions`, `GET/PUT/DELETE /promotions/{id}`.
  `config/module_permissions.go`: `"/promotions": {products:read, products:write}` (drift test cubre).
  Registro en `routes/routes.go` tras catalog.
- `service_test.go`: mocks por puerto — vigencia (antes/durante/después), MAX entre solapadas, validación de scopes,
  incoherencia scope vs targets.

### 2.3 Enriquecimiento de búsqueda (puerto opcional en catalog + bridge en wiring)

- Puerto en `internal/catalog`: `PromotionProvider { ActiveForProducts(ctx, ids []string, at time.Time) (map[string]PromotionInfo, error) }`.
- Bridge `internal/platform/wiring/promotion.go` (patrón CostGate/savedorder bridges) conecta el service de
  promotion al puerto de catalog y el puerto de autorización de sale (§2.4).
- Enriquecer `POST /products/search/advanced` (`internal/catalog/query_service.go:85`, batch sobre las filas de la
  página resultante, no la MV) y `GET /products/{id}/sale`: campo `active_promotion {id, name, discount_percent}`
  en `ProductEnrichedResponse` (`dto.go`). Staleness acotada: TTL de cache 3 min + invalidación al editar campañas.

### 2.4 Gate de venta (`internal/sale/sale_service.go`)

- Puerto opcional `PromotionAuthorizer { CoversLine(ctx, productID string, discountPercent float64, at time.Time) (bool, error) }`
  inyectado en `SaleService` (`wiring/sale.go:125`).
- Extender `enforcePriceModificationPolicy` (:177) y `ValidateProductsForSale` (:449): sin `sales:apply_discount`,
  una línea se acepta solo si su `discount_percent` coincide **exacto** con la campaña activa que cubre el producto;
  `SalePrice` custom y `discount_amount` siguen exigiendo permiso; port nil = comportamiento legacy (tests intactos).
- La coincidencia exacta cierra el agujero: sin permiso no se puede reclamar un % mayor al ofrecido.

### 2.5 Lo que NO cambia

- `process_sale_with_reserve` / `add_products_to_sale` / `update_sale_item`: ya aplican `discount_percent` +
  `discount_reason` y escriben auditoría. BI (`v_sales_discounts`, `/sales-analytics/discounts`) reporta gratis.
- Etiquetas, MV de catálogo, compras, presupuestos.

---

## 3. Frontend (`erp-webapp`)

### 3.1 Gestión (`/promociones`)

- `src/services/promotionService.ts` + feature `src/features/promotions/` (types/hooks/components, Feature-Sliced).
- Página: lista con badges Vigente/Programada/Finalizada + activar/desactivar + eliminar con confirmación.
- Modal alta/edición: nombre, motivo, % (0-100), inicio/fin (datetime-local), alcance radio
  Todos | Categorías (multi-select) | Productos (picker reutilizando `useProductSearch`).
- Nav en grupo Productos, item con `permission: 'products:write'`. Responsive 320/834/1280 (DESIGN.md §6.11).

### 3.2 Dominio puro `src/domain/promotions/`

- Validaciones de formulario (fechas en orden, % en rango, targets según alcance) — test colocado junto al módulo.
- `seedLineDiscount(product, promotion)`: puro y testeable — devuelve los campos de `CartItem` a sembrar.

### 3.3 POS `/ventas`

- Tipos: `active_promotion` en `AdvancedProductSearchRow` (`src/types.ts:260`), `ProductDisplay` y
  `SearchResultProduct` (`SalesNew.tsx:84`, `ProductSearchPanel.tsx:31`).
- `ProductSearchPanel.tsx:224`: badge "-20% · Black Friday" (`Badge warning lg`, patrón §6.5) + precio descontado
  con el original tachado.
- `addProductToCart` (`SalesNew.tsx:941`): siembra `discountType:'percent'`, `discountInput:%`, `discountReason:
  nombre de campaña` (+ `campaignId/campaignName` opcionales en `CartItem` para trazabilidad). La columna "Desc."
  del carrito y el detalle de venta ("Descuento aplicado") ya renderizan el resto.
- `EditItemModal` sin cambios de reglas: editar/quitar el descuento sigue requiriendo `sales:apply_discount`
  (documentado en RN-VEN-014).

### 3.4 i18n y tests

- Keys nuevas en `locales/es/sales.js` + namespace `locales/es/promotions.js` (en cae a es).
- Tests: dominio (validaciones + seed) y feature (modal), convenciones `PLAN_TEST_DESIGN_FRONTEND.md`.

---

## 4. Fases

- [x] **F0** Plan + REQs (docs repo)
- [x] **F1** BE: migración + contexto `internal/promotion` + wiring + rutas + permisos + tests
- [x] **F2** BE: enriquecimiento de búsqueda + gate de venta + tests
- [x] **F3** FE: gestión `/promociones` (service, página, modal, nav, i18n) + tests
- [x] **F4** FE: POS `/ventas` (tipos, badge, seeding) + tests
- [x] **F5** Gates: `go test ./...` + `golangci-lint run` + `make build` + `make migrate-up` · `npx vitest --run` (2747/2747) + `tsc --noEmit` + `pnpm build` + `pnpm lint:design`
- [x] **F6** Smoke E2E en vivo + tag `v1.10.0` (ambos repos) + sync `package.json`

---

## 5. Smoke E2E (criterio de salida)

1. Crear "Black Friday" 20% por 2 días con alcance Productos → aparece en `/promociones` como Vigente.
2. En `/ventas`, el buscador muestra "-20% · Black Friday" y el precio descontado; al agregar al carrito la línea
   trae el descuento sembrado y el motivo.
3. Vender con un usuario **sin** `sales:apply_discount` → la venta se registra con el descuento (RN-VEN-014) y las
   columnas de auditoría quedan pobladas; el reporte BI de descuentos incluye las líneas.
4. Reclamar un % mayor al de la campaña sin permiso → 403.
5. Editar la campaña para que haya vencido (o esperar la ventana) → badge fuera del buscador, seed no ocurre, y un
   carrito viejo con el descuento sembrado falla el cobro con el 403 de permiso.
6. Alcance Categorías y scope ALL cubren variantes del producto (cobertura por `product_id` padre).

## 6. Riesgos / notas

- El carrito persiste descuento sembrado en órdenes guardadas: si la campaña vence antes de cobrar, el checkout
  rechaza con el 403 de permiso y el operador quita el descuento a mano (o la línea). Edge aceptado, documentado.
- `/pedidos` mostrador comparte buscador: verá el badge (datos presentes) pero no siembra (D1). Inconsistencia
  menor conocida y temporaria.
