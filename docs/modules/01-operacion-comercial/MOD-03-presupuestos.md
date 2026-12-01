# MOD-03 · Presupuestos

> **En una frase:** el vendedor cotiza, imprime el presupuesto y, cuando el cliente acepta,
> lo convierte en venta sin volver a cargar los productos.
>
> **Edición:** Core · **Madurez:** Operativo con salvedad (la expiración es manual)
> **Rutas:** `/comercial/presupuestos`, `/nuevo`, `/:id` · **Permisos:** `budgets:read`,
> `budgets:write`; conversión con permiso de venta y de descuento si aplica
> **Evidencia principal:** `business_management/internal/sale/budget_service.go`,
> `erp-webapp/src/pages/BudgetCreate.tsx`, `BudgetDetail.tsx`

---

## 1. Qué es y para qué sirve

Es la herramienta para el cliente que dice **"lo pienso"**. Permite armar una cotización con
productos, cantidades, precios, impuestos y validez, imprimirla o enviarla, y dejarla
registrada con un estado.

El presupuesto no mueve stock ni caja. Es una promesa comercial con fecha; cuando el cliente
acepta, se convierte en venta y recién ahí se descuenta el stock y se cobra.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Vendedor | Cotiza en el mostrador, por teléfono o en una visita. |
| Encargado | Revisa presupuestos pendientes y autoriza descuentos. |
| Dueño | Consulta cuánto se cotizó y qué se convirtió. |

Se usa antes de la venta: en ferretería, autorepuestos, talleres, servicios y cualquier
negocio donde el cliente compara o consulta antes de decidir.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Presupuesto con productos, cantidades e impuestos | La cotización refleja el precio real con IVA, no un cálculo aparte. | `BudgetCreate.tsx:74-78`; `internal/sale/http_budget.go` |
| Fecha de validez | El presupuesto nace con una validez (la UI propone 15 días). | `BudgetCreate.tsx:64-66` |
| Estados | PENDING, APPROVED, REJECTED, CONVERTED, EXPIRED. | `internal/sale/domain.go:13-17` |
| Impresión térmica y PDF | Se imprime en la impresora de tickets o se genera un PDF. | `internal/documents/http/routes.go:33-35` |
| Conversión a venta | Pasa a venta sin recargar; se valida que no esté vencido ni ya convertido. | `postgres/schema/functions/budget_orders.sql:400-440` |
| Respeto del permiso de descuento | Si el usuario no puede descontar, la conversión no le permite cambiar precios. | `budget_service.go:82-95` |
| Búsqueda por cliente y estado | Encuentra el presupuesto pendiente sin recorrer todo. | `budget_service.go:50-68` |

---

## 4. Cómo se ve en la práctica

1. El vendedor entra a **Presupuestos → Nuevo**.
2. Elige el cliente y agrega productos (con variante/unidad si corresponde).
3. Define validez y, si corresponde, un descuento (con permiso).
4. Guarda e imprime: ticket térmico o PDF.
5. Si el cliente acepta, abre el presupuesto y elige **Convertir en venta**.
6. Se elige el medio de pago y se cobra; el presupuesto pasa a CONVERTED.
7. Si el cliente rechaza, se marca REJECTED. Si deja pasar la fecha, se marca EXPIRED
   **manualmente** (ver §6).

---

## 5. Reglas de negocio que afectan al cliente

- **Un presupuesto convertido no se puede volver a convertir.** Es idempotente por estado.
- **Un presupuesto vencido no se convierte.** La conversión valida la fecha.
- **El presupuesto no compromete stock.** Si el producto se agotó, la conversión a venta
  puede fallar o avisar; no hay reserva.
- **El precio de línea ya incluye IVA.** El presupuesto se muestra como el cliente lo paga,
  no como un precio neto que después sorprende.
- **El descuento requiere permiso** (`sales:apply_discount`), igual que en la venta.
- **La expiración no es automática.** El estado EXPIRED se marca con una acción
  (`POST /budgets/mark-expired`) o al consultar; no hay un proceso que venza presupuestos
  solo con el sistema cerrado.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Expiración manual** | No hay cron que marque vencidos; depende de una acción o del flujo de consulta. |
| **No reserva stock** | El presupuesto no aparta mercadería. |
| **No versiona** | No hay historial de versiones del mismo presupuesto (no verificado). |
| **No tiene aprobación multinivel** | No hay circuito de aprobación por monto o gerencia. |
| **No tiene envío por email/WhatsApp** | Se imprime o se genera PDF; el envío lo hace el usuario por fuera. |
| **No convierte a pedido de mostrador** | Convierte directamente a venta. |
| **No maneja cotizaciones en otra moneda** | El presupuesto opera en la moneda base (guaraníes). |

---

## 7. Dolores que resuelve (voz de cliente)

- *"El cliente dice 'lo pienso' y a la semana no sé qué le cotizé."* → presupuesto con
  número, fecha y estado.
- *"Cotizar a mano me lleva 20 minutos y me equivoco con el IVA."* → cálculo automático y
  plantilla.
- *"No sé qué presupuestos están por vencer."* → estado y fecha de validez visibles.
- *"Cuando acepta, tengo que volver a cargar todo."* → conversión en un clic.

---

## 8. Ángulos de comunicación seguros

1. **"El 'lo pienso' queda registrado, con precio y fecha."** Ángulo de recuperación de
   ventas.
2. **"Cotizá, imprimí y convertí en venta sin recargar."** Ángulo de velocidad.
3. **"El presupuesto no es una promesa de stock: es una propuesta comercial."** Ángulo de
   honestidad (usarlo cuando el prospecto pregunte por reservas).
4. **"El IVA sale bien desde el presupuesto."** Ángulo de tranquilidad fiscal.

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "El presupuesto vence automáticamente" | La expiración se marca manualmente o al consultar; no hay job. | "Tiene fecha de validez y el sistema lo marca vencido al gestionarlo." |
| "El presupuesto reserva stock" | No aparta mercadería. | "El stock se descuenta recién al convertir en venta." |
| "Enviá el presupuesto por WhatsApp desde el sistema" | No hay integración de envío. | "Imprimí o generá el PDF y compartilo." |
| "Aprobación por gerencia" | No existe circuito multinivel. | "Estados de aprobado/rechazado por el usuario." |
| "Presupuestos en dólares" | La moneda del presupuesto es la base. | "Cotizá en guaraníes; el cobro puede ser en dólares con tasa." |

---

## 10. Prueba en demo

1. Crear un presupuesto con 3 productos y mostrar el IVA incluido.
2. Imprimir el ticket térmico o descargar el PDF.
3. Mostrar los estados PENDING y APPROVED.
4. Convertir en venta, cobrar y mostrar el estado CONVERTED.
5. Intentar convertir de nuevo y mostrar el bloqueo.
6. (Opcional) Marcar un presupuesto vencido y mostrar que no convierte.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Servicio | `business_management/internal/sale/budget_service.go` |
| Rutas | `business_management/internal/sale/http_budget.go` |
| Función SQL | `business_management/database/schema/functions/budget_orders.sql` |
| Pantallas | `erp-webapp/src/pages/BudgetCreate.tsx`, `BudgetDetail.tsx`, `BudgetManagement.tsx` |
| Requerimiento | `docs/requirements/REQ_VENTAS.md` |
