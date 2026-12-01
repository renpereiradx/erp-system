# MOD-10 · Cuentas por pagar

> **En una frase:** el sistema muestra a quién le debés, desde cuándo y cuánto podés pagar
> sin quedarte sin caja.
>
> **Edición:** operación de pagos en Core; tablero y aging en **BI Premium**
> **Madurez:** Operativo en pagos; plazos y conciliación: con límites
> **Rutas:** `/pagos-compras`, `/pagos-compras/:orderId`; BI: `/dashboard/payables`,
> `/payables/*` · **Permisos:** `purchases:read` para pagar; `payables:read` + pack BI para
> la cartera
> **Evidencia principal:** `business_management/internal/purchase/payment_service.go`,
> `internal/analytics/http_payables.go`

---

## 1. Qué es y para qué sirve

Cada compra genera una deuda con el proveedor. Cuentas por pagar registra los pagos (totales
o parciales), calcula el saldo y ordena la cartera por vencimiento.

El objetivo es simple: **no pagar tarde por olvido y no pagar de más por no saber cuánto se
debe**. En el pack BI se agrega la proyección de caja y la capacidad de pago.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Comprador / administración | Registra pagos y controla saldos. |
| Dueño | Revisa vencidos y decide qué pagar primero. |
| Encargado | Autoriza pagos y controla la caja. |

Se usa al recibir una factura del proveedor, al pagar y en la revisión semanal de cartera.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Pago total o parcial | Se puede pagar una parte y dejar saldo. | Migración `20260603000002:55-75` |
| Tope al saldo | El pago no puede superar lo que se debe; el excedente se recorta. | `payment_service.go`; migración `20260603000002` |
| Pago por caja | Si se paga en efectivo, exige caja abierta (409 si no hay). | `internal/purchase/payment_service.go:39-46` |
| Estado derivado | PAID, PARTIAL, PENDING, OVERDUE según pagos y vencimiento. | `analytics_payables_repo.go:104-111` |
| Aging en 4 tramos | 0-30, 31-60, 61-90, +90 con monto y cantidad. | `models/payables.go:24-36` |
| Vencidos y urgentes | Lista priorizada de deudas vencidas y pagos urgentes. | `analytics/http/routes.go:145-159` |
| Top proveedores | Ranking de deuda por proveedor. | `routes.go:148` |
| Proyección de flujo de caja (BI) | Muestra cómo impactan los pagos en la caja. | `routes.go:156` |
| Capacidad de pago (BI) | Estima cuánto se puede pagar con la caja disponible. | `routes.go:157` |
| Análisis por proveedor (BI) | Historial y comportamiento de pago. | `routes.go:158` |
| Recordatorios de pago (BI) | Lista priorizada de pagos a realizar. | `routes.go:152-153` |

---

## 4. Cómo se ve en la práctica

```
Compra registrada
   → Nace la deuda con vencimiento
   → El comprador entra a Pagos de Compras
   → Elige la orden y registra el pago (total o parcial)
   → Si es efectivo, se descuenta de la caja abierta
   → El saldo y el estado se actualizan
   → El BI muestra aging, vencidos y proyección
```

---

## 5. Reglas de negocio que afectan al cliente

- **El vencimiento es a 30 días fijos** desde la fecha de la orden. No hay plazo por
  proveedor ni fecha de vencimiento manual.
- **El pago no puede superar el saldo.** El excedente se recorta.
- **El pago en efectivo requiere caja abierta**; si no hay, el sistema responde con un error
  claro (409).
- **El estado se deriva:** pagado, parcial, pendiente o vencido, según pagos y fecha.
- **La compra es en moneda base.** La divisa se registra en el pago, con su tasa.
- **No hay factura de proveedor como entidad.** La deuda nace de la compra, no de un
  comprobante fiscal cargado.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Plazo fijo a 30 días** | No hay vencimiento por proveedor ni por factura. |
| **No hay conciliación de facturas** | No se cruza la factura física del proveedor con la compra. |
| **No hay pago programado/futuro** | El pago se registra cuando se hace, no se agenda. |
| **No hay pago por lote** | Se paga orden por orden. |
| **No hay débito automático ni transferencia integrada** | El pago se registra; la transferencia se hace por fuera. |
| **La cartera analítica es BI** | Sin pack BI no hay aging, proyección ni capacidad de pago. |
| **No hay multi-moneda consolidada** | El aging suma montos; no convierte a una moneda común (limitación a documentar). |
| **No hay recordatorios salientes** | La lista prioriza; no envía email/WhatsApp. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"No sé a quién le debo ni desde cuándo."* → aging y top de proveedores.
- *"Me acuerdo del pago cuando el proveedor llama."* → vencidos y urgentes.
- *"Pago y no sé cuánto me queda debiendo."* → saldo por orden y estado.
- *"No sé si puedo pagar todo esto sin quedarme sin caja."* → proyección y capacidad de pago
  (BI).

---

## 8. Ángulos de comunicación seguros

1. **"Sabés a quién le debés, desde cuándo y cuánto."** Ángulo de control.
2. **"Pagá parcial y el saldo queda claro."** Ángulo de flexibilidad.
3. **"El pago en efectivo sale de la caja, no de una planilla."** Ángulo de integración.
4. **"Antes de pagar, mirá si te alcanza la caja."** Ángulo de decisión (BI).

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Plazos de pago configurables por proveedor" | Es 30 días fijo. | "Vencimiento estándar a 30 días." |
| "Conciliación de facturas de proveedor" | No hay entidad de factura. | "La deuda nace de la compra y se paga por orden." |
| "Pago programado / débito automático" | No existe. | "El pago se registra cuando se realiza." |
| "Recordatorios automáticos" | No hay envío saliente. | "Lista priorizada de pagos." |
| "Incluido en Core" (para aging/proyección) | Requiere pack BI. | "Pagos en Core; cartera analítica en BI Premium." |
| "Multi-moneda consolidada" | El aging no convierte. | "Montos por moneda; la consolidación no está resuelta." |

---

## 10. Prueba en demo

1. Mostrar una compra que generó deuda.
2. Registrar un pago parcial y mostrar el saldo.
3. Mostrar el estado PARTIAL y luego PAID.
4. Abrir el aging BI y mostrar los tramos.
5. Mostrar la proyección de caja y la capacidad de pago.
6. Intentar pagar en efectivo sin caja abierta y mostrar el error.

**Qué no intentar:** plazo por proveedor, conciliación de factura, pago programado, pago por
lote.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Servicio de pagos | `business_management/internal/purchase/payment_service.go` |
| Rutas | `business_management/internal/purchase/http/routes.go` |
| Cartera BI | `business_management/internal/analytics/http_payables.go` |
| Migración de pagos | `database/migrations/20260603000002_*` |
| Pantallas | `erp-webapp/src/pages/PurchasePayments.tsx`, `pages/payables/` |
| Requerimiento | `docs/requirements/REQ_BIPACK_LICENCIAMIENTO_BI.md` (CxP analíticas) |
