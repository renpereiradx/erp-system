# PLAN_VENTAS_CREDITO_CUOTAS — Ventas a crédito con cuotas (RF-VEN-013..015)

- **Fecha:** 2026-11-06
- **REQ:** `docs/requirements/REQ_VENTAS.md` v0.2
- **Estado:** ✅ Implementado y verificado (tests BE 34 paquetes OK, integración efímera OK, FE 2407 tests OK, tsc/build/lint:design OK, smoke HTTP vivo pendiente de esta sesión)

## Decisión de negocio

"Venta a crédito" pasaba de *open-item con un vencimiento* a **cuotas**: el % de
interés se define **por tabla según la cantidad de cuotas** (recargo total sobre el
total de productos). Defaults sembrados: 2→3%, 3→5%, 6→10%, 9→15%, 12→20%
(editables vía `PUT /api/v1/settings/sales.credit_installment_plans`, sin deploy).

Decisión clave: **el interés suma al `total_amount`** — toda la maquinaria de
saldos/estados/CxC/pagos a cuenta FIFO opera sin cambios; el interés queda
identificado en columnas propias (`interest_rate`, `interest_amount`,
`installments_count`) para poder descontarlo de reportes después.

## Pilares de la implementación (BE)

1. **Migración `20261106204859_sale_credit_installments`**:
   - `transactions.sale_installments` = schedule **inmutable** (número, vencimiento,
     monto; PK compuesta). El estado de cada cuota se **deriva por lectura** cubriendo
     `paid_amount` FIFO → cero cambios en los write-paths de pago (parciales,
     confirm-payment, allocations, reversiones).
   - `transactions.apply_sale_credit_plan(sale_id, installments)`: segunda llamada
     SQL **en la misma tx** de `process_sale_with_reserve` (que queda intacto — sin
     redefinir 570 líneas ni riesgo de sobrecarga de CREATE OR REPLACE). Guards:
     PENDING, sin pagos, sin plan previo, total > 0, plan existente en settings.
   - `refresh_sale_paid_amount` (misma firma): además avanza `due_date` a la
     **primera cuota descubierta** → aging/CxC existentes quedan veraces.
2. **Contexto `internal/sale`**: `credit_plan {installments}` en el request (solo la
   cantidad; RN-VEN-007), resumen en la respuesta, cuotas con estado derivado en
   `GET /sale/{id}/payment-status`, y **`GET /sale/credit-plans`** (sales:read).
3. **Contexto `internal/settings`**: tipo `json` + validación de forma de planes
   (array no vacío, installments ≥2 únicos, rate ≥0).

## Frontend

- Dominio puro `src/domain/sale/calculations/creditPlan.ts`
  (`quoteCreditPlan`, espejo del SQL; última cuota absorbe redondeo) + tests.
- Wizard: modo "Venta a crédito con cuotas" en CollectionStep (toggle + selector de
  plan + preview), primaria "Confirmar venta a crédito" → `onConfirmCredit` →
  `createSale` con `credit_plan` (solo ventas nuevas; el merge de una pendiente no
  aplica plan). "Dejar pendiente" se oculta en modo crédito.
- `/cobros-ventas/:id`: card "Plan de cuotas" (§6.3) con interés, financiado y
  estado por cuota (Pagada/Parcial/Pendiente).
- i18n `sales.checkoutWizard.credit.*` y `sales.detail.creditPlan.*` (es; en usa
  fallback inline como todo el módulo sales).

## Fuera de alcance (explícito)

Entrada inicial en el mismo wizard (se registra después como cobro) · SIFEN a
crédito (`CondicionOperacion=2`, pendiente S4) · UI de edición de planes en
BusinessPreferencesPage (la API settings ya lo permite) · cuotas en el ticket
impreso · aging BI por cuota individual · bloqueo duro por `credit_limit` · combo
POS-checkout + plan.

## Verificación

- BE: `go test ./...` + `golangci-lint` + `make build` + integración clúster efímero
  (`tests/integration/sale_credit_installments_test.go`: plan 3 cuotas → schedule/
  interés/due; cobrar cuota 1 → due avanza + FIFO; plan inexistente → rechazo sin
  venta residual).
- FE: vitest 2407/2407, `tsc --noEmit`, `pnpm build`, `pnpm lint:design`.
- Migración: ciclo up→down→up verificado en dev.
- Smoke HTTP vivo: crear venta con plan vía POST /sale/ + GET /sale/credit-plans.
