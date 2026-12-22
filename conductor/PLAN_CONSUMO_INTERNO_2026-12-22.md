# Plan — Consumo interno de productos (Fase 1)

**Fecha:** 2026-12-22
**Repos:** `business_management`, `erp-webapp`, `docs/`
**Origen:** caso peluquería — compra de una crema que no se vende sino que se usa en un
servicio (corte de cabello) y debe quedar justificada sin romper la consistencia de stock.

## Alcance implementado (Fase 1, Core)

1. **Tipo propio en el ledger:** `INTERNAL_CONSUMPTION` / `reference_type=internal_consumption`
   (migración `20261222120001_internal_consumption_stock_movement`), separado de venta, pérdida
   y ajuste. Backend valida que sea una salida (`quantity_change < 0`) con motivo obligatorio.
2. **Registro guiado:** categoría «Consumo interno» en `/movimientos-stock`; cantidad
   consumida positiva en UI (viaja negativa al ledger), justificación/destino obligatoria;
   acceso directo «Registrar consumo» desde la ficha del producto (preselecciona categoría).
3. **Historial por producto:** «Ver movimientos» desde la ficha abre Historial con el
   producto precargado; el historial muestra tipo y motivo/destino.
4. **Estadística de salidas:** `get_stock_movement_summary` suma la columna
   `total_internal_consumption` y el resumen de movimientos la muestra aparte de ventas.
5. **Documentación:** `docs/modules/02-inventario-y-abastecimiento/MOD-06-inventario-y-stock.md`.

## Fase 2 implementada — consumibles por servicio

1. **Tabla `products.service_consumables`** (migración `20261222120002_service_consumables`):
   servicio `SERVICE` ↔ producto/variante consumible + cantidad + unidad; validaciones en Go
   (`internal/catalog/service_consumable.go`) y trigger SQL de última defensa.
2. **API CRUD**: `GET/POST /products/{id}/consumables`,
   `PUT/DELETE /products/{id}/consumables/{consumableId}`; devuelve costo unitario/total
   estimado con `products.get_cost_per_line_unit`.
3. **UI en la ficha del servicio** (`ServiceConsumablesSection.tsx`): listar, buscar/agregar
   (producto o variante), editar cantidad/unidad y eliminar; muestra costo estimado por
   servicio y margen estimado contra el precio de venta.
4. **Consumo automático en la venta** (`transactions.trigger_reduce_stock_on_sale` extendido):
   insertar una línea de servicio descuenta `INTERNAL_CONSUMPTION` por cada consumible dentro
   de la misma transacción. Stock insuficiente bloquea la venta completa con error
   `SERVICE_CONSUMABLE_STOCK_ERROR` (mapeado a 409 `INSUFFICIENT_CONSUMABLE_STOCK`). Si no hay
   consumibles configurados, el servicio no mueve stock.
5. **Edición y anulación**: triggers `trg_service_consumables_on_update/delete` ajustan el
   consumo al cambiar cantidad o quitar la línea; `trg_restore_service_consumables_on_cancel`
   restaura el consumo neto al pasar la venta a `CANCELLED` (`reference_type='sale_reversal'`).
6. **Margen del servicio**: `trg_capture_sale_line_cost` captura el costo de la receta como
   `unit_cost_snapshot` (`cost_source='SERVICE_RECIPE'`) para que BI calcule la rentabilidad
   del servicio con el costo de los consumibles vendidos.

## Fuera de alcance (pendiente)

- Consumo por profesional/empleado (no existe entidad de profesional).
- Receta multi-nivel (un consumible `PRODUCTION` no explota su propia receta en cascada).
- Pantalla dedicada de consumo agregado por servicio (el ledger guarda `service_product_id`
  en metadata y el resumen de movimientos separa consumo interno).
- Preview de reversión (`preview_sale_reversion`) no lista aún los consumibles a restaurar.

## Verificación

- Backend: `go test ./...`; `make build`; migraciones `20261222120001` y `20261222120002`
  up → down → up; smoke SQL en transacción con rollback: receta costo 7000, venta descuenta
  `INTERNAL_CONSUMPTION -2` y guarda `unit_cost_snapshot=7000/SERVICE_RECIPE`, update a 3
  consume neto -6, remove restaura a 0, anular venta restaura stock a 271, stock insuficiente
  devuelve `SERVICE_CONSUMABLE_STOCK_ERROR` y no crea la venta.
- Frontend: `pnpm exec vitest --run`; `tsc --noEmit`; `pnpm build`; `pnpm lint:design`.
- Nota: `make migrate-verify-gaps` reporta un TAMPER preexistente sobre
  `20261221153504_schedule_slot_30_minutes`, ajeno a este cambio.
