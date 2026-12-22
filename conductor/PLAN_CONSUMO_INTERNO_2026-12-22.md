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

## Fuera de alcance (Fase 2)

- Receta/consumibles configurables por producto `SERVICE`.
- Descuento automático de consumibles al convertir turno/venta o cobrar el servicio.
- Costo/margen del servicio calculado con los consumibles usados.
- Reporte específico de consumo por servicio/profesional (BI).

## Verificación

- Backend: `go test ./...` (OK); `make build` (OK); migración up → down → up (OK);
  `pg_get_function_result` confirma la columna nueva.
- Frontend: `pnpm exec vitest --run` (456 archivos / 3097 tests OK); `tsc --noEmit` (OK);
  `pnpm build` (OK); `pnpm lint:design` (código nuevo limpio).
- Nota: `make migrate-verify-gaps` reporta un TAMPER preexistente sobre
  `20261221153504_schedule_slot_30_minutes`, ajeno a este cambio.
