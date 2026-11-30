# PLAN — Auditoría de promociones de temporada: atribución sólida + filtro de campaña + historial de config

**Fecha:** 2026-11-30 · **Estado:** ✅ EJECUTADO (v1.13.0, smoke 6/6 — ver §7)
**Repos:** `business_management` (rama `dev`) + `erp-webapp` (rama `dev`) + REQs (docs)
**REQ:** `REQ_VENTAS` RF-VEN-021 + RN-VEN-014 (semántica intacta; extiende persistencia) · `REQ_BIPACK` (reporte de descuentos: filtro + columnas nuevas)
**Base:** `conductor/PLAN_PROMOCIONES_TEMPORADA_2026-11-27.md` (v1.10.0) + `conductor/PLAN_PROMOCIONES_TIERS_2026-11-28.md` (v1.11.0) — no reemplaza nada, cierra el gap de auditoría que ambos dejaron abierto.
**Origen:** pedido del owner (2026-11-30): "¿tenemos endpoint para auditoría del módulo promociones? Ver qué productos se vendieron bajo esa promoción, a qué descuento, fecha". Análisis previo: el reporte BI de descuentos (`analytics.v_sales_discounts`) ya cubre ~80% — falta atribución por id, filtro por campaña y auditoría del CRUD de campañas.

---

## 0. Resumen

Tres cierres como una sola tarea:

| Gap (hoy) | Con este plan |
|:--|:--|
| Atribución por **nombre en texto libre** (`discount_reason` = nombre de la campaña al sembrar); renombrar campaña o duplicar nombres rompe la atribución retroactiva | **`promotion_id` persistido por línea de venta**, validado por el backend al cobrar; nombre actual por LEFT JOIN en el reporte |
| Reporte de descuentos sin filtro server-side por campaña (solo fecha + sucursal) | Parámetro **`promotion`** en `GET /sales-analytics/discounts` y `/summary`; columna Campaña en la tabla FE |
| **CRUD de campañas sin auditoría** (no está en `auditedWritePrefixes` ni escribe `audit_logs`) | Snapshot `old_values`/`new_values` **atómico con cada escritura** (patrón `HardDelete` de catálogo), visible en `/auditoria` (Core, `audit:read`) |

El carrito FE **ya lleva `campaignId`** (`seedLineDiscount`, `domain/promotions/promotionForm.ts:168`) — el id viaja hasta el checkout y ahí se descarta (`SalesNew.tsx:1678` manda solo `%` + reason). Este plan le da destino.

## 1. Decisiones

| # | Decisión | Default |
|:--|:--|:--|
| D1 | ¿Quién valida el `promotion_id`? | El **backend al cobrar**: si la línea lo trae, debe existir, estar vigente (activo + ventana) y cubrir el producto con **% exacto** (pin o default); inválido ⇒ **400**. Sin id ⇒ comportamiento actual (columna NULL). El gate RN-VEN-014 queda intacto: solo se endurece (un id inválido jamás se autoriza ni persiste) |
| D2 | ¿FK de `promotion_id` a `promotions.promotions`? | **Sin FK** (pointer de auditoría): borrar una campaña no toca líneas históricas; el nombre histórico ya vive en `discount_reason`. Implementación de la validación = **comparar contra el winner del resolver** (`ResolveForProducts` → `winner.ID == promotionID && winner.DiscountPercent == %`): una sola semántica de cobertura, hereda scope NONE (b076607) y pins gratis |
| D3 | Auditoría de campañas: ¿middleware o repo? | **Repo-atómica** (patrón `ProductWriter.HardDelete` + `DeleteAuditMeta`): Create→`new_values`, Update→`old+new`, Delete→`old_values`, SetActive→`old+new`, pins→`metadata {product_id, discount_percent}`. NO se agrega prefijo a `auditedWritePrefixes` (un solo mecanismo, sin doble evento; el middleware además no captura body/snapshot). `EntityTypePromotion = "PROMOTION"`, categoría `PRODUCT` |
| D4 | Forma del filtro de campaña en el reporte | Parámetro texto **`promotion`**: matchea `promotion_id` exacto **O** `discount_reason ILIKE '%..%'` (una sola caja cubre líneas históricas sin id y nuevas con id). En el FE: input de texto, NO dropdown — listar campañas exige `products:read` y el reporte se sirve por `reports:read` (usuarios BI no necesariamente pueden listar campañas) |
| D5 | Vista `analytics.v_sales_discounts` | Gana `promotion_id` + `promotion_name` (LEFT JOIN por id; NULL si la campaña fue borrada — el FE cae a `discount_reason`). Columnas nuevas al final: `CREATE OR REPLACE VIEW` permite append sin DROP |
| D6 | Gate del reporte (BI) | **Intacto**: `biChain("reports:read", "discounts")`. El gap "cliente Core no ve qué vendió bajo campaña" es una decisión de licenciamiento/empaquetado (fuera de alcance); el historial de CONFIG de campañas sí queda visible para Core vía `/auditoria` |
| D7 | Compatibilidad | Campo nuevo **opcional** en request y DTO (contratos existentes sin cambio). Líneas históricas: `promotion_id` NULL → reporte por texto, igual que hoy. Otros paths de venta (presupuesto→venta, pedidos/counterorder) siguen sin id (deuda de seeding heredada, intacta) |

## 2. Backend (`business_management`)

### 2.1 Migración (`make migrate-create`)

```sql
ALTER TABLE transactions.sales_order_details
    ADD COLUMN IF NOT EXISTS promotion_id varchar(27);
CREATE INDEX IF NOT EXISTS idx_sod_promotion_id
    ON transactions.sales_order_details(promotion_id) WHERE promotion_id IS NOT NULL;
COMMENT ON COLUMN transactions.sales_order_details.promotion_id IS
    'Campaña de temporada declarada por el POS y validada por el backend al cobrar (% exacto + vigencia). Sin FK: pointer de auditoría, borrar la campaña no toca líneas históricas.';

CREATE OR REPLACE VIEW analytics.v_sales_discounts AS
SELECT ... ,                      -- columnas actuales intactas
       sod.promotion_id,
       p.name AS promotion_name   -- LEFT JOIN promotions.promotions p ON p.id = sod.promotion_id
FROM ...;
```

+ `CREATE OR REPLACE FUNCTION transactions.process_sale_with_reserve(...)`: misma firma (lección 11-04: aridad nueva = sobrecarga — no tocar firma), extrae `v_promotion_id` del JSONB (patrón `CASE WHEN v_detail ? 'promotion_id' AND v_detail->>'promotion_id' != 'null'`) y agrega la columna al INSERT del detalle.

Down: `DROP COLUMN` + vista sin las dos columnas + SP sin la extracción.

### 2.2 Contexto `internal/sale/`

- `domain.go`: `ProcessSaleProductDetail` + `PromotionID *string \`json:"promotion_id,omitempty"\`` (viaja solo en el JSONB — el struct se serializa entero).
- `port.go`: puerto nuevo y narrow `PromotionValidator { ValidateCampaignLine(ctx, promotionID string, productID string, discountPercent float64, at time.Time) (bool, error) }` + setter `SetPromotionValidator` (patrón setters existentes; nil solo en tests ⇒ ids se ignoran y no se validan, documentado).
- `sale_service.go`: en el flujo de cobro, para cada línea con `PromotionID` ⇒ `ValidateCampaignLine`; false ⇒ `apperr` InvalidInput 400 "la línea declara una promoción inexistente o su % no coincide". El gate sin `sales:apply_discount` (`campaignCoversAllLines`/`CoversLine`) **sin cambios**.
- `wiring/`: bridge sobre `promotion.Service` que implementa el puerto nuevo (mismo archivo que `SalePromotionAuthorizerBridge`).

### 2.3 Contexto `internal/promotion/`

- `service.go`: `ValidateCampaignLine` = resolver interno `ResolveForProducts([productID], at)` → winner existe, `winner.ID == promotionID` y `winner.DiscountPercent == %`. Cero duplicación de reglas de cobertura.
- Auditoría atómica (D3): las firmas del `Repository` que mutan (`Create`, `Update`, `Delete`, `SetActive`, `UpsertProductPin`, `DeleteProductPin`) reciben la meta de actor (struct `AuditMeta` igual a `DeleteAuditMeta`: UserID/SessionID/IP/UserAgent/BranchID) y el **adaptador** compone el INSERT de `audit_logs` en la misma tx que la escritura:
  - `entity_type='PROMOTION'`, `entity_id=id`, `category='PRODUCT'`, acción por operación;
  - snapshot del dominio (header + targets) en `old_values`/`new_values`; pins: `metadata {product_id, discount_percent}`;
  - `models/audit.go`: + `EntityTypePromotion = "PROMOTION"`.
- Handlers (`http.go`): extraer actor de claims (igual que catálogo) y pasar la meta al service.
- El catálogo de entity types del FE (`useAuditCatalogs` → `DistinctAuditEntityTypes`) es DISTINCT sobre la tabla: **PROMOTION aparece solo** cuando existan eventos — cero trabajo FE en `/auditoria`.

### 2.4 Reporte de descuentos (`internal/analytics/` + adaptador)

- `DiscountReportFilters` + `Promotion string` (vacío = sin filtro, regresión cero).
- `http_discounts.go`: parsear query param `promotion` en `MakeDiscountLinesHandler` y `MakeDiscountSummaryHandler`.
- `analytics_discounts_repo.go`: predicado `AND (v.promotion_id = $n OR v.discount_reason ILIKE '%'||$n||'%')` en lines y en las 3 variantes del summary; `DiscountLine` + `PromotionID *string` / `PromotionName *string` (json `promotion_id`/`promotion_name`).

### 2.5 Lo que NO cambia

- Gate RN-VEN-014 (403 sin permiso), badge POS, seeding del carrito, `CoversLine`, permisos y rutas de `/promotions`, contratos de respuesta existentes (solo campos nuevos opcionales), `biChain` del reporte.

## 3. Frontend (`erp-webapp`)

### 3.1 Checkout (`pages/SalesNew.tsx`)

- En el branch `campaignLine` del mapeo de línea (≈:1678): + `promotion_id: item.campaignId` (una línea; `discount_percent`/`discount_reason` intactos).

### 3.2 Reporte de descuentos (`features/sales-analytics`)

- `types/bi.ts`: `DiscountsParams` + `promotion?: string`; `DiscountLine` + `promotion_id?`/`promotion_name?`.
- `DiscountsControls.tsx`: input de texto "Campaña" (D4), estado y limpieza en la página (`DiscountsPage.tsx`).
- `DiscountsTable.tsx`: columna Campaña = `promotion_name ?? discount_reason ?? '—'` (el motivo histórico ya se muestra; decidir si reemplaza la columna motivo o se agrega — default: **renombrar la columna existente a "Campaña / motivo"** con ese fallback, sin columna nueva).
- i18n keys (`locales/{es,en}`) para input y columna.

### 3.3 Lo que NO cambia

- `/promociones`, badge POS, wizard, `/auditoria` (entity type PROMOTION aparece solo vía DISTINCT).

## 4. Fases

- [x] **F0** Este plan + REQs (REQ_VENTAS **v0.10** — v0.9 ya fue tomado por UX/scope NONE el mismo día; REQ_BIPACK v2.8: filtro/columnas del reporte)
- [x] **F1** BE: migración `20261130104309_promotion_attribution_audit` + sale (campo/validador/wiring) + promotion (validación + auditoría atómica) + reporte (filtro/columnas) + tests · `go test ./...` + `golangci-lint run` + `make build` + `make migrate-up` — todo en verde
- [x] **F2** FE: checkout id (3 sitios de mapeo) + reporte (param + input + columna) + i18n + tests · `npx vitest --run` (2772 OK) + `npx tsc --noEmit` (0) + `pnpm build` + `pnpm lint:design` — todo en verde
- [x] **F3** Smoke E2E (§7) + commits (BE/FE/docs) + tag `v1.13.0` (ambos repos) + sync `package.json` — v1.12.0 ya fue tomado por el UX de promociones (chips de %, scope NONE, 2026-11-30)

## 5. Smoke E2E (criterio de salida)

1. Crear/editar/desactivar/borrar campaña y attach/detach un pin → eventos en `/auditoria` con snapshot (entity_type PROMOTION filtrable) y **ningún** evento duplicado.
2. Vender línea de campaña con CAJA (sin `sales:apply_discount`) → fila en `sales_order_details` con `promotion_id`; reporte con filtro "Black Friday" (texto) devuelve la línea con `promotion_name`.
3. Línea que reclama un `promotion_id` de campaña vencida/borrada o % que no coincide → **400**; línea sin id → igual que hoy (regresión).
4. Reporte sin filtro = byte a byte igual que hoy (mismo shape + 2 campos nuevos opcionales).
5. Borrar la campaña de una venta histórica → la línea sigue en el reporte por `discount_reason` (texto), `promotion_name` NULL.
6. Auditoría visible para usuario Core sin pack BI (`audit:read`): ve el historial de campañas; el reporte de descuentos le sigue 403 (D6).

## 6. Riesgos / notas

- **sqlmock no valida bindings posicionales** (lección 11-04): el predicado nuevo del reporte y el INSERT de la SP pasan el mock aunque el orden de args driftée — smoke HTTP vivo obligatorio para ambos.
- `CREATE OR REPLACE VIEW` exige columnas nuevas **al final** (append-only) — si algún día se reordena, DROP VIEW + CREATE en la misma migración.
- Renombrar una campaña: ventas previas conservan el nombre histórico en `discount_reason` y el id estable en `promotion_id` (join da el nombre actual) — atribución robusta por primera vez.
- Líneas con % manual coincidente SIN id (usuarios con `sales:apply_discount`) siguen sin id: atribución por texto como hoy. No rompe nada; el id aparece cuando el seeding de campaña participa.
- Deuda heredada intacta: `/pedidos` y presupuestos no siembran campaña (líneas NULL) — igual que en v1.10.0/v1.11.0.
- D6 (gap Core) pendiente decisión de negocio del owner; este plan no mueve gates.

---

## 7. Ejecución (2026-11-30)

### Desvíos menores respecto al plan

| # | Desvío | Motivo |
|:--|:--|:--|
| 1 | REQ_VENTAS **v0.10** (no v0.9) | v0.9 fue tomado el mismo día por el UX de promociones (f9cf4a5) |
| 2 | `Update(old, new, audit)` en el puerto del repo | SetActive pasa el pre/post flip y comparte el mismo camino de auditoría old+new (D3 sin método extra) |
| 3 | `AuditMeta.BranchID` poblado por `identity.ResolveBranchContextFromAuth` en los handlers de promotion | Campañas son chain-wide (D4 intacto), pero `audit_logs.branch_id` se filtra por sucursal al leer: filas NULL serían invisibles para usuarios con sucursal activa (contrato del writer del repo de auditoría, precedente catálogo) |
| 4 | `writeAppErr` de promotion loguea el error no-tipado con `slog.Error` | Un 500 pelado no es diagnosticable en smoke vivo |

### Bugs que el smoke HTTP vivo agarró (lecciones confirmadas)

1. **lib/pq `[]byte` → bytea**: el snapshot de auditoría como `[]byte` pelado hace que lib/pq lo bindée como bytea y jsonb rechace (`invalid input syntax for type json`). Fix: `json.RawMessage` + `nullableJSON` (el helper ya existía en `audit_repo.go` por la lección del T12).
2. **Drift de bindings posicionales** (lección 11-04, predicha en §6): `LIMIT $5 OFFSET $6` hardcodeado con solo 3 args cuando no hay filtro de campaña ⇒ 500 `could not determine data type of parameter $4` SOLO en la consulta sin filtro (el mock la pasó). Fix: numeración dinámica `len(args)+1`.

Ambos los agarra únicamente el smoke HTTP vivo — sqlmock no valida bindings (§6).

### Smoke E2E (§5) — criterio a criterio

| # | Criterio | Resultado |
|:--|:--|:--|
| 1 | CRUD + pins ⇒ eventos en `/auditoria` con snapshot, sin duplicados | ✅ CREATE→new_values · UPDATE (rename, SetActive off/on)→old+new · DELETE→old_values · attach/detach→metadata `{product_id, discount_percent, promotion_name}`; filtrable por `entity_type=PROMOTION` (logs + `/audit/entity/{type}/{id}/history`) |
| 2 | Venta de campaña con CAJA (sin `sales:apply_discount`) ⇒ fila con `promotion_id` + reporte con filtro texto | ✅ CAJA cobró %30 del winner (pin) → `sales_order_details.promotion_id` persistido; `?promotion=Black Friday` devuelve la línea con `promotion_name`; por id exacto también |
| 3 | Id inválido ⇒ rechazo; sin id ⇒ igual que hoy | ✅ id inexistente → 400 `INVALID_PROMOTION` (también con % que coincide pero id≠winner — D2); % que no coincide → 403 gate RN-VEN-014 para CAJA (intacto) y 400 del validador para ADMIN; id sin % → 400; línea sin id → 200 igual que siempre (promotion_id NULL) |
| 4 | Reporte sin filtro = igual que hoy + campos opcionales | ✅ shape byte-compatible (filas históricas SIN las keys nuevas — omitempty), 3 variantes del summary 200 con y sin filtro |
| 5 | Borrar la campaña de una venta ⇒ línea queda por texto, `promotion_name` NULL | ✅ DELETE 200; la fila conserva `promotion_id` (pointer sin FK); el reporte sigue trayéndola por `discount_reason` con `promotion_name` NULL |
| 6 | Auditoría visible sin pack BI; reporte sigue gated | ✅ verificable en dev: eventos PROMOTION vía `audit:read`; reporte 403 para usuario sin `reports:read`. La dimensión licencia (Core sin pack) es fail-open en dev — decisión D6 fuera de alcance |

Residuo del smoke: limpio (filas audit + ventas SALE-SMOKE-1130-* eliminadas; la campaña smoke fue DELETE — que a la vez ejercitó el criterio 5). Sesiones smoke 999001/999012 quedan activas (infraestructura compartida).
