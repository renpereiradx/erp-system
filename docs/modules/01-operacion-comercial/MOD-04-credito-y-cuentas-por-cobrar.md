# MOD-04 · Crédito y cuentas por cobrar

> **En una frase:** el cliente se lleva la mercadería hoy, la deuda queda con vencimiento y
> el sistema muestra quién debe, desde cuándo y cuánto pagó.
>
> **Edición:** operación en Core; tablero de cartera y aging en **BI Premium**
> **Madurez:** Operativo (con límites en mora, límite de crédito y cobranza)
> **Rutas:** `/cobros-ventas`, `/cobros-ventas/:saleId`, `/cobros-ventas/:saleId/pagos`;
> ficha de crédito en `/parties`; cartera en `/receivables` (BI)
> **Permisos:** `cash:write` para cobrar; `receivables:read` + pack BI para la cartera;
> `clients:manage_credit` (ADMIN/ENCARGADO) para editar el candado de crédito del cliente
> **Evidencia principal:** `business_management/internal/party/credit.go`,
> `internal/sale/late_fee.go`, `internal/analytics/http_receivables.go`

---

## 1. Qué es y para qué sirve

Es la cuenta corriente del cliente. Una venta puede pagarse en el acto o quedar debiendo,
con una fecha de vencimiento y, si se acordó, un plan de cuotas con recargo.

El módulo resuelve tres cosas distintas que suelen confundirse:

1. **La deuda de la venta** (cuenta corriente simple, con vencimiento).
2. **El plan de cuotas** (crédito con recargo, cuotas con vencimiento propio).
3. **La cobranza** (registrar pagos, imputarlos a la deuda más vieja y ver el estado de
   cuenta).

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Cajero | Cobra cuentas corrientes y registra pagos. |
| Encargado / dueño | Revisa quién debe, qué está vencido y cómo viene la cobranza. |
| Vendedor | No ve cuentas por cobrar si no tiene el permiso; su foco es vender. |

Se usa a diario en el mostrador (cobrar un saldo) y semanalmente en la gestión de cartera
(revisar vencidos y priorizar).

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Venta con vencimiento | Cada venta a crédito tiene fecha de vencimiento y saldo. | `internal/sale/domain.go`; `sales_orders` |
| Estado de cuenta por cliente | Muestra deuda, vencimientos, pagos y saldo actualizado. | `party/credit.go:17-57` |
| Deuda separada por moneda | La deuda en guaraníes y en dólares se muestra por separado. | `party/credit.go:21-34` |
| Imputación FIFO | El pago se aplica primero a la deuda más vieja (por vencimiento, luego fecha de venta). | Migración `20260909221733:311-317` |
| Pago a cuenta con saldo a favor | Si el cliente paga de más, queda un crédito a favor. | `party/credit.go:110-116` |
| Planes de cuotas configurables | Tabla cuota → % de recargo total; por defecto 2/3/6/9/12 cuotas con 3/5/10/15/20%. | `internal/settings/domain.go:76-80` |
| Mora informativa por cuota | Calcula días vencidos y mora devengada sobre el saldo de cada cuota. | `internal/sale/late_fee.go:11-44` |
| Mora configurable | % mensual y días de gracia editables en Preferencias. | `internal/settings/domain.go:96-100` |
| Ficha de crédito del cliente | Límite, saldo, comportamiento de pago y ventas abiertas. | `party/domain.go:52-65` |
| Candado de crédito por cliente | El negocio deshabilita el crédito de un cliente: no puede llevarse deuda nueva (cuotas ni saldo abierto), pero sí pagar lo que ya debe. | `internal/sale/sale_service.go` (RF-VEN-018) |
| Tablero de cartera (BI) | Resumen, lista, vencidos, aging y ficha de crédito. | `internal/analytics/http_receivables.go` |

---

## 4. Cómo se ve en la práctica

### Venta a crédito simple

1. El cajero arma la venta y elige **Crédito** (o el cliente ya tiene cuenta corriente).
2. El sistema toma los días de crédito del cliente o el valor global.
3. Se confirma la venta: stock, caja (si hubo pago inicial) y deuda quedan registrados.
4. El cliente paga después; el cajero busca la venta o al cliente y registra el pago.
5. El pago se imputa de la deuda más vieja a la más nueva.

### Venta en cuotas

1. El cajero elige **cuotas** y la cantidad (2 a 12, según la tabla configurada).
2. El sistema calcula el recargo y muestra el total financiado y el valor de cada cuota.
3. Al confirmar, se genera el plan de cuotas con vencimientos.
4. Cada pago se imputa FIFO; el estado de cada cuota se deriva del saldo pagado.
5. Si una cuota está vencida, el detalle muestra días de atraso y mora **informativa**.

---

## 5. Reglas de negocio que afectan al cliente

- **El interés no es una tasa forjada por el cliente.** El frontend envía solo la cantidad de
  cuotas; el backend aplica la tabla configurada.
- **El plan no se cambia después de la venta.** Se puede cobrar antes, pero no renegociar el
  plan desde la pantalla.
- **La mora es informativa.** Se calcula y se muestra; **no modifica el saldo ni el total de
  la venta**. Si el negocio decide cobrarla, debe registrarla como un pago/cargo aparte.
- **El candado del crédito es el flag por cliente, no el límite.** `credit_enabled` (default
  ON, editable por ADMIN/ENCARGADO) bloquea el crédito nuevo; el límite `credit_limit` se
  muestra y se avisa, pero no bloquea la venta si se supera. La decisión es del negocio.
- **El pago se imputa a la deuda más vieja.** Es una práctica comercial estándar y evita
  discusiones sobre "qué factura pagué".
- **La deuda es por moneda.** No se suma un saldo en guaraníes con uno en dólares sin
  convertir.
- **El vencimiento de la venta financiada** es el de la primera cuota descubierta.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **No bloquea por límite de crédito** | El límite se muestra y se avisa; no impide la venta. El candado duro es el flag por cliente (`credit_enabled`), que solo corta crédito nuevo: la cobranza sigue. |
| **La mora no se cobra sola** | Es un cálculo informativo; no genera un cargo ni actualiza el saldo. |
| **No usa amortización francesa/alemana** | El recargo es un porcentaje total por tabla, no una tasa de interés compuesta. |
| **No tiene scoring crediticio** | No hay puntaje automático ni historial de riesgo persistido. |
| **No envía recordatorios** | El tablero BI lista prioridades, pero no manda email/WhatsApp/SMS. |
| **Aging fijo** | Tramos 0-30/31-60/61-90/+90, no configurables por plazo de crédito. |
| **Criterios de aging distintos** | El resumen puede agrupar por antigüedad de la venta y la lista por vencimiento; pueden no coincidir exactamente. |
| **La cartera analítica es BI** | Sin pack BI no hay dashboard ni aging; la operación (cobrar) sigue en Core. |
| **Cobro desde la ficha del cliente no entra a la caja** | El pago se registra, pero no genera movimiento de caja; para que impacte en caja, usar el flujo de cobro de ventas. |
| **No hay cobranza judicial ni acuerdos de pago** | No hay renegociación de deuda ni plan de pagos posterior. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"No sé quién me debe hasta que llamo cliente por cliente."* → estado de cuenta y cartera
  priorizada.
- *"El cliente dice que ya pagó y no sabemos a qué factura se aplicó."* → imputación FIFO y
  detalle de pagos.
- *"Fío a cualquiera y después no puedo cobrar."* → límite visible (aunque no bloquee) y
  comportamiento de pago.
- *"Las cuotas las calculo con una calculadora y me equivoco."* → tabla de cuotas y recargo
  automático.
- *"No sé cuánta mora acumuló el moroso."* → mora informativa por cuota.

---

## 8. Ángulos de comunicación seguros

1. **"Sabés quién te debe y desde cuándo, sin abrir un cuaderno."** Ángulo de control.
2. **"Ofrecé cuotas sin calculadora: el sistema aplica tu tabla."** Ángulo de venta.
3. **"El pago se aplica a la deuda más vieja, sin discutir qué factura fue."** Ángulo de
   orden.
4. **"Podés ver el límite del cliente antes de fiar; la decisión sigue siendo tuya."** Ángulo
   de criterio (no de automatización).
5. **"La mora se muestra, no se esconde."** Ángulo de transparencia (siempre aclarando que
   no se cobra sola).

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Bloquea la venta si el cliente supera su límite" | El límite es solo aviso. | "Te muestra el límite y el saldo; vos decidís." |
| "La mora se suma al saldo automáticamente" | El cálculo es informativo y no altera la deuda. | "El detalle informa la mora devengada; el cargo se registra aparte." |
| "Amortización francesa / interés compuesto" | Es un recargo total por tabla, no una tasa compuesta. | "Planes de cuotas con recargo total configurable." |
| "Recordatorios automáticos por WhatsApp" | No hay envío saliente. | "El tablero prioriza a quién cobrar; el contacto lo hacés vos." |
| "Aging configurable" | Tramos fijos. | "Aging en cuatro tramos estándar." |
| "Incluido en Core" (para el tablero) | El dashboard/aging requiere pack BI. | "La cobranza es Core; la cartera analítica es BI Premium." |
| "Cobranza judicial / scoring" | No existen. | "Estado de cuenta y comportamiento de pago." |

---

## 10. Prueba en demo

1. Vender a crédito simple con vencimiento a 30 días.
2. Mostrar la deuda en la ficha del cliente.
3. Registrar un pago parcial y mostrar cómo se imputa a la deuda más vieja.
4. Vender en 3 cuotas y mostrar el plan, el recargo y los vencimientos.
5. Poner una cuota vencida y mostrar la mora informativa (sin que cambie el saldo).
6. Abrir la cartera BI: resumen, vencidos y aging.

**Qué no intentar:** bloqueo por límite, cargo automático de mora, envío de recordatorios,
cobro desde la ficha con impacto en caja.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Crédito del cliente | `business_management/internal/party/credit.go` |
| Mora | `business_management/internal/sale/late_fee.go` |
| Planes de cuotas | `business_management/database/migrations/20261106204859_sale_credit_installments.up.sql` |
| Cartera BI | `business_management/internal/analytics/http_receivables.go` |
| Pantallas | `erp-webapp/src/pages/SalePayment.tsx`, `SalesOrderDetail.tsx`, `pages/receivables/` |
| Requerimiento | `docs/requirements/REQ_VENTAS.md` (RF-VEN-006/007/013..017) |
