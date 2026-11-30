# PLAN — Promociones: menú de tiers por campaña + acople desde la ficha de producto

**Fecha:** 2026-11-28 · **Estado:** ✅ Ejecutado (2026-11-30, v1.11.0). Commits: BE ce4c4e2 · FE 70abbad8+6ee83540 (sync package.json). Smoke vivo: campaña "Black Friday 2026" creada desde la UI con menú -20/-30/-40/-50% (normaliza dedupe+sort), acople de CAMISETA ADIDAS al 50% desde la ficha (sección nueva del paso 2), badge POS "-50% · Black Friday 2026" con precio tachado y variantes cubiertas por el pin del padre, venta de CAJA sin `sales:apply_discount` con el % del pin → PENDING OK, reclamar otro tier del menú → 403, detach → default 20 + 404 en repetido, edición con pin fuera del menú → 400. Lecciones: `x = ANY('{}')` es false (no NULL) — la constraint va después del backfill; el PUT de campaña reemplaza targets completos (contrato), el FE siempre viaja los pins (D5). Sesioness smoke: 999013 = smokecaj01 (CAJERO, sin permiso).
**Repos:** `business_management` (rama `dev`) + `erp-webapp` (rama `dev`) + docs (este repo)
**REQ:** `REQ_PRODUCTOS` RF-PROD-031 (extiende: tiers + acople desde ficha) · `REQ_VENTAS` RF-VEN-021 + RN-VEN-014 (semántica intacta, % efectivo por pin)
**Base:** `conductor/PLAN_PROMOCIONES_TEMPORADA_2026-11-27.md` (v1.10.0) — extiende el modelo, no lo reemplaza.

---

## 0. Resumen

Pedido del owner (2026-11-28): una campaña debe poder ofrecer **varios %** (Black Friday: 20/30/40/50) y el
producto debe poder **acoplarse a la campaña desde el modal editar de `/productos`**, eligiendo su % —
evita crear "Black Friday 20", "Black Friday 30"… como campañas separadas con vigencia repetida.

| Hoy (v1.10.0) | Con este plan |
|:--|:--|
| Un solo `discount_percent` por campaña | **Menú de tiers** (`discount_tiers[]`) + un **% default** de cobertura |
| Acoplar producto = ir a `/promociones`, picker de scope | Sección **"Promoción"** en el modal editar de `/productos`: campaña + su % |
| % por producto = campaña separada por cada nivel | Un pin por producto (`promotion_products.discount_percent`); scope ALL admite **excepciones** |
| Badge `-20% · Black Friday` | Igual: badge y gate leen el **% efectivo** que devuelve el resolver |

## 1. Decisiones

| # | Decisión | Default |
|:--|:--|:--|
| D1 | ¿Quién elige el % y cuándo? (preguntado al owner, sin respuesta → recomendado) | **Fijado al acoplar**: pin por producto en la ficha; el gate sin `sales:apply_discount` acepta SOLO el % efectivo exacto (semántica RN-VEN-014 intacta). El menú-en-mostrador queda descartado: cambiaria el gate y el badge dejaría de ser exacto |
| D2 | Solapamiento de campañas | Intacto (mayor % gana); dentro de una campaña: pin de producto > default |
| D3 | Permisos | Intacto: `products:read`/`products:write` (los nuevos endpoints van bajo el mismo middleware) |
| D4 | % por categoría | **No**: la cobertura por categoría usa el default de la campaña (pin por producto cubre excepciones; columna extra en `promotion_categories` si algún día hace falta) |
| D5 | Pins en scope ALL/CATEGORIES | Válidos como **excepciones** (el branch de pins del resolver NO filtra por scope); el modal de `/promociones` los preserva en el round-trip aunque no los muestre cuando el scope no es PRODUCTS |
| D6 | API de acople desde ficha | Endpoints **narrows** (upsert/detach de un pin), no read-modify-write del PUT completo (evita la carrera de pisar targets de otros productos) |
| D7 | Contrato del header | `discount_percent` → `discount_tiers []` + `default_discount_percent`; `product_ids` → `product_targets [{product_id, discount_percent}]`. BE+FE juntos (v1.11.0), sin clientes externos del contrato |

## 2. Backend (`business_management`)

### 2.1 Migración (`make migrate-create`)

```sql
ALTER TABLE promotions.promotions
  ADD COLUMN discount_tiers numeric(5,2)[] NOT NULL DEFAULT '{}',
  ADD COLUMN default_discount_percent numeric(5,2),
  ADD CONSTRAINT chk_default_in_tiers CHECK (default_discount_percent = ANY(discount_tiers));
UPDATE promotions.promotions SET discount_tiers = ARRAY[discount_percent], default_discount_percent = discount_percent;
ALTER TABLE promotions.promotions ALTER COLUMN default_discount_percent SET NOT NULL;
ALTER TABLE promotions.promotions DROP COLUMN discount_percent;

ALTER TABLE promotions.promotion_products ADD COLUMN discount_percent numeric(5,2);
UPDATE promotions.promotion_products pp SET discount_percent = p.discount_percent FROM promotions.promotions p WHERE pp.promotion_id = p.id;
ALTER TABLE promotions.promotion_products ALTER COLUMN discount_percent SET NOT NULL;
```

Down: revertir (re-crear `discount_percent` desde `default_discount_percent`, borrar columnas nuevas).

### 2.2 Contexto `internal/promotion/`

- `domain.go`: `Promotion{DiscountTiers []float64, DefaultDiscountPercent float64, ProductTargets []ProductTarget}`
  (reemplaza `DiscountPercent`/`ProductIDs`). `Validate`: tiers ≥1 en (0,100] (normaliza: sort + dedupe),
  default ∈ tiers, cada pin ∈ tiers, reglas de scope intactas. Helper `HasTier(x)`.
  `ResolvedPromotion`, `PercentMatch`, `PickWinner`, `StateAt` — **sin cambios**.
- `service.go`: + `AttachProduct(ctx, promoID, productID, percent)` (existe, % ∈ tiers → upsert → invalida cache)
  y `DetachProduct(ctx, promoID, productID)` (delete; 0 filas → NotFound → invalida cache).
- `http.go` + `routes.go`: `saveRequest` con `discount_tiers`/`default_discount_percent`/`product_targets`;
  `PUT /promotions/{id}/products/{productId}` (body `{discount_percent}`) y
  `DELETE /promotions/{id}/products/{productId}` — segmentos múltiples, sin riesgo de sombra sobre `/{id}`
  (lección /search/facets aplica a literales de un segmento).
- `port.go`: `Repository` gana `UpsertProductPin` / `DeleteProductPin`.

### 2.3 Adaptador `internal/platform/postgres/promotion_repo.go`

- `promotionSelectBase` lee `discount_tiers`/`default_discount_percent` (pq.Array para el array).
- `loadTargets`: SIEMPRE carga pins con % (excepciones en cualquier scope); categorías solo en scope CATEGORIES.
- `withTargetsTx`: inserta pins con su %.
- + `UpsertProductPin` (`ON CONFLICT (promotion_id, product_id) DO UPDATE`, en tx), `DeleteProductPin`.
  FK violation (`23503`) → `apperr` InvalidInput "el producto no existe".
- **Resolver** (`ResolveForProducts`): branch ALL → `default_discount_percent`; branch pins → `pp.discount_percent`
  **sin filtro de scope**; branch CATEGORIES → `default_discount_percent`. `DISTINCT ON` mayor % — intacto.

### 2.4 Lo que NO cambia

- Gate RN-VEN-014 (`CoversLine` + `PercentMatch`), bridges de `wiring/promotion.go`, badge POS, seeding del carrito,
  enriquecimiento `active_promotion` (misma forma de `ResolvedPromotion`), `process_sale_with_reserve`.

## 3. Frontend (`erp-webapp`)

### 3.1 `features/promotions` + `domain/promotions`

- `promotionService.ts`: tipos `discountTiers`/`defaultDiscountPercent`/`productTargets`; + `attachProduct(promoId, productId, percent)` y `detachProduct(promoId, productId)`.
- `promotionForm.ts`: `PromotionFormValues{discountTiers: string[], defaultDiscountPercent: string, productTargets: {productId, discountPercent}[]}`; validación (≥1 tier válido, default ∈ tiers, pins ∈ tiers, scope) + normalización (sort/dedupe). `seedLineDiscount` intacto.
- `PromotionFormModal.tsx`: editor de tiers (inputs + agregar/quitar) reemplaza el campo único; select de % default
  entre los tiers cargados; en scope PRODUCTS cada chip de producto lleva su % (select del menú). Round-trip de pins
  fuera de PRODUCTS (D5).

### 3.2 Acople desde la ficha (`features/products`)

- `ProductFormModal.tsx`: sección **"Promoción de temporada"** — select de campaña (de `promotionService.getAll()`,
  filtradas `is_active` y no EXPIRED: ACTIVE o SCHEDULED) + select de % (tiers de la elegida) + opción "Sin promoción".
  El pin actual se detecta localmente buscando el product id en `productTargets` de la lista (sin endpoint nuevo).
- `useProductForm.ts`: en `handleSubmit`, side-call con patrón `problems[]` (igual que precio/stock iniciales):
  si cambió el acople → `attachProduct`/`detachProduct`; en creación, después de `created.id`. Fallo informado, no bloquea.
- i18n keys (`locales/{es,en}`): sección, labels, toasts.

### 3.3 Lo que NO cambia

- POS `/ventas` (badge, seeding, `EditItemModal`), `/promociones` página (lista), nav.

## 4. Fases

- [x] **F0** Este plan + REQs (docs repo)
- [x] **F1** BE: migración + dominio/servicio/rutas/repo + tests · `go test ./...` + `golangci-lint run` + `make build` + `make migrate-up`
- [x] **F2** FE: service + dominio + modal /promociones + sección en ficha + i18n + tests · `npx vitest --run` (2761/2761) + `tsc --noEmit` + `pnpm build` + `pnpm lint:design`
- [x] **F3** Smoke E2E + commits (BE/FE/docs) + tag `v1.11.0` (ambos repos) + sync `package.json`

## 5. Smoke E2E (criterio de salida)

1. Crear "Black Friday" tiers 20/30/40/50 (default 20) scope ALL → vigente en `/promociones`.
2. Ficha de producto en `/productos` → Editar → sección Promoción: acoplar a Black Friday con 50% → guardar.
3. `/ventas`: badge "-50% · Black Friday" en ese producto; los demás muestran "-20%" (default); agregar al carrito siembra el % del pin.
4. Vender con CAJA (sin `sales:apply_discount`) con el % del pin → OK; reclamar 30% → 403.
5. Desacoplar desde la ficha → badge vuelve al default de la campaña.
6. Editar campaña quitando un tier usado por un pin → validación FE/BE rechaza.

## 6. Riesgos / notas

- El modal de `/promociones` no muestra pins de campañas ALL/CATEGORIES (D5): se preservan en el round-trip;
  gestionarlos desde la ficha de producto (que es su editor natural).
- Deuda heredada (D1 del plan v1.10.0): `/pedidos` y presupuestos siguen sin sembrar descuento de campaña.
- El contrato del header cambia (`discount_percent` → tiers): único consumidor es el FE de este monorepo (D7).
