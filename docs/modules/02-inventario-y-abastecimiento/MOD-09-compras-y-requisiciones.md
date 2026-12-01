# MOD-09 · Compras y requisiciones

> **En una frase:** se le compra al proveedor, se registra la mercadería y el stock (y el
> costo) se actualizan en el mismo flujo; las requisiciones internas ordenan el pedido.
>
> **Edición:** Core · **Madurez:** Operativo en compra/recepción inmediata; requisiciones:
> Parcial
> **Rutas:** `/compras`, `/logistica/requisiciones`, `/logistica/requisiciones/nueva`,
> `/logistica/requisiciones/:id` · **Permisos:** `purchases:read`, `purchases:write`
> **Evidencia principal:** `business_management/internal/purchase/`,
> `erp-webapp/src/features/purchases/`

---

## 1. Qué es y para qué sirve

Compras es el espejo de ventas: en lugar de sacar mercadería, la ingresa. Una compra
registra qué se compró, a quién, a qué costo y en qué sucursal; al confirmarse, sube el stock
y actualiza el costo del producto.

Las **requisiciones** son el paso previo interno: alguien pide lo que falta, un encargado lo
aprueba y después se compra. Hoy la requisición aprobada **no genera la orden de compra
automáticamente**; es un registro de pedido interno.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Comprador | Negocia, carga la compra y recibe la mercadería. |
| Depósito | Recibe físicamente y controla cantidades. |
| Encargado | Aprueba requisiciones y autoriza compras. |
| Dueño | Revisa costos, márgenes y cuentas por pagar (BI). |

Se usa cuando falta mercadería, cuando llega un pedido del proveedor o cuando se repone por
temporada.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Orden de compra con ítems, variante y unidad | Se compra el producto correcto, en la unidad correcta. | `features/purchases/hooks/usePurchasesLogic.ts:973-990` |
| Impuestos y margen o precio explícito | La compra actualiza costo y permite recalcular el precio de venta. | `usePurchasesLogic.ts:973-990` |
| Recepción que actualiza stock y costo | Al confirmar, el stock sube y el costo se actualiza. | Migración `20260813172325:324-413` |
| Recálculo de precio de venta | Si `auto_update_prices` está activo, el precio de venta se recalcula. | `usePurchasesLogic.ts:987` |
| Cancelación con preview de impacto | Antes de cancelar, muestra qué se va a revertir. | `internal/purchase/http/routes.go:41-43` |
| Consultas por proveedor, nombre y fecha | Encuentra la compra sin recorrer todo. | `routes.go:46-48` |
| Sucursal de carga visible | La compra se registra en la sucursal correcta. | `PurchaseBranchBanner.tsx` |
| Envío a otra sucursal | Si la compra llegó a un local y se necesita en otro, precarga una transferencia. | `PurchaseConfirmationModal.tsx:54-84` |
| Requisiciones con prioridad y notas | El pedido interno tiene producto, cantidad, unidad y prioridad. | `internal/purchase/requisition_service.go:23-45` |
| Flujo de requisición | DRAFT → PENDING → APPROVED/REJECTED; cancelable. | `internal/purchase/domain.go` |

---

## 4. Cómo se ve en la práctica

### Compra directa (flujo principal)

1. El comprador entra a **Compras** y elige el proveedor.
2. Carga productos, cantidades, unidad, impuestos y costo.
3. Define si el precio de venta se recalcula por margen o queda explícito.
4. Confirma la compra: **se registra como completada** y el stock sube en la sucursal.
5. El costo del producto se actualiza.
6. La deuda con el proveedor queda disponible para pagos (ver [MOD-10](MOD-10-cuentas-por-pagar.md)).

### Requisición interna

1. Un usuario crea una requisición con lo que falta y la prioridad.
2. Pasa a PENDING para revisión.
3. Un encargado la aprueba o rechaza.
4. Si se aprueba, **el comprador carga la compra por separado** (no se genera sola).

---

## 5. Reglas de negocio que afectan al cliente

- **La compra de la UI nace COMPLETED.** El backend soporta PENDING, pero la pantalla
  registra la recepción en el mismo acto. No hay una bandeja de "orden pendiente de recibir".
- **La recepción actualiza stock y costo** en la sucursal de la compra.
- **El precio de venta se puede recalcular** si el negocio lo configuró; si no, queda el
  precio existente.
- **Un servicio se compra pero no genera stock.**
- **Cantidad y precio deben ser mayores a cero.**
- **La compra es en moneda base.** La divisa se registra en el pago, no en el documento de
  compra.
- **La requisición aprobada no genera orden de compra.** Es un pedido interno aprobado.
- **No hay factura de proveedor como entidad.** Se registra la compra y se paga; la factura
  física queda fuera del sistema.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **No hay bandeja de OC pendientes** | La UI crea la compra completada; no hay "recibir después". |
| **No hay recepción parcial por líneas** | No verificado; el flujo estándar es recepción completa. |
| **No hay factura de proveedor** | No se carga el comprobante fiscal del proveedor como entidad. |
| **No hay plazos de pago por proveedor** | El vencimiento se calcula a 30 días fijos (ver MOD-10). |
| **Compras en divisa no son documento** | La orden está en moneda base; la divisa aparece en el pago. |
| **La requisición no genera OC** | Aprobar no dispara la compra. |
| **Requisiciones sin adjuntos ni cotizaciones** | No hay archivos, comparación de proveedores ni aprobación por monto. |
| **Rutas de requisición sin guard en el frontend** | El backend exige permisos, pero la ruta del FE no tiene `PermissionGuard` (inconsistencia). |
| **No hay planificación de compras** | No hay presupuesto de compras ni calendario de reposición. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"El pedido al proveedor sale de memoria y me equivoco."* → orden con productos y costos.
- *"Recibo la mercadería y tengo que acordarme de cargar el stock."* → la recepción actualiza
  el stock en el mismo flujo.
- *"No sé cuánto me costó la última compra."* → costo actualizado e historial.
- *"El depósito pide cosas y nadie sabe quién autorizó."* → requisición con estado y
  aprobación.

---

## 8. Ángulos de comunicación seguros

1. **"Comprá y recibí en un solo flujo: el stock sube solo."** Ángulo de ahorro de pasos.
2. **"El costo se actualiza y podés recalcular el precio de venta."** Ángulo de margen.
3. **"La requisición ordena el pedido interno."** Ángulo de proceso (sin prometer OC
   automática).
4. **"Si la mercadería llegó a otro local, se transfiere con control."** Ángulo de
   multi-sucursal.

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Órdenes pendientes de aprobación/recepción en la app" | La UI crea la compra completada; no hay bandeja de pendientes. | "La compra se registra y el stock sube en el mismo flujo." |
| "Recepción parcial" | No está verificado; el flujo estándar es completo. | "Recepción completa en la compra." |
| "La requisición aprobada genera la OC" | No hay generación automática. | "La requisición queda aprobada; la compra se carga aparte." |
| "Factura de proveedor integrada" | No existe la entidad. | "Se registra la compra y se paga; la factura física queda fuera." |
| "Plazos de pago por proveedor" | Es 30 días fijo. | "Vencimiento estándar a 30 días." |
| "Compras en dólares como documento" | La orden es en moneda base. | "El pago puede ser en divisa con tasa." |
| "Cotizaciones comparadas de proveedores" | No hay módulo de cotizaciones. | "Comparación de precios históricos en BI (si tiene el pack)." |

---

## 10. Prueba en demo

1. Crear una compra con 2 productos y un costo.
2. Confirmar y mostrar el stock actualizado en la sucursal.
3. Mostrar el costo actualizado y el precio de venta recalculado (si aplica).
4. Mostrar la deuda con el proveedor.
5. Crear una requisición, aprobarla y explicar que la compra se carga aparte.
6. (Opcional) Cancelar una compra y mostrar el preview de impacto.

**Qué no intentar:** OC pendiente → recepción, recepción parcial, factura de proveedor,
requisición que genera OC.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Dominio | `business_management/internal/purchase/domain.go` |
| Servicio de compras | `business_management/internal/purchase/order_service.go` |
| Requisiciones | `business_management/internal/purchase/requisition_service.go` |
| Rutas | `business_management/internal/purchase/http/routes.go` |
| Migración de costos | `database/migrations/20260813172325_*` |
| Pantallas | `erp-webapp/src/features/purchases/`, `pages/Purchases.tsx` |
| Requerimiento | `docs/requirements/REQ_VENTAS.md` (contexto), `docs/sales/GUIA_VENTAS.md` §5 |
