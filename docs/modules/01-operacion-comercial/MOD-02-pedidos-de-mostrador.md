# MOD-02 · Pedidos de mostrador

> **En una frase:** el vendedor toma el pedido hoy, lo deja identificado con un código y la
> caja lo cobra después sin volver a cargarlo.
>
> **Edición:** Core · **Madurez:** Operativo
> **Rutas:** `/pedidos` · **Permisos:** `counterorders:read` para ver/crear;
> `cash:write` para procesar en caja
> **Evidencia principal:** `business_management/internal/sale/counter_order_service.go`,
> `counter_order.go`, `erp-webapp/src/features/counterorders/`

---

## 1. Qué es y para qué sirve

Es el puente entre el que vende y el que cobra. En muchos comercios el vendedor arma el
pedido en el salón, el depósito o por teléfono, y el cliente pasa después por caja. Sin un
registro, ese pedido vive en un papel o en la memoria de alguien.

El pedido de mostrador guarda el carrito con un código (`PED-XXXXXX`), lo deja en estado
**OPEN** y permite que la caja lo reclame, lo cobre y lo convierta en venta. No mueve stock
ni dinero hasta que se cobra.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Vendedor | Toma el pedido durante el día, imprime el ticket con QR y lo entrega al cliente. |
| Cajero | Busca el pedido por código o cliente, lo reclama y lo cobra. |
| Encargado | Revisa pedidos abiertos, libera uno trabado o cancela con motivo. |

El flujo real es: **vendedor crea → cliente espera → caja cobra**. Es habitual en
mostradores con salón, retiro de mercadería, pedidos por teléfono/WhatsApp y ventas con
seña.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Pedido con código único y QR | El cliente se lleva un ticket con QR; la caja lo encuentra sin buscar por nombre. | `features/counterorders/components/OrderTicketModal.tsx:48` |
| Estados claros | OPEN (abierto), CLAIMED (en caja), CONVERTED (cobrado), CANCELLED (anulado), EXPIRED (vencido). | `internal/sale/counter_order.go:19-24` |
| Reclamo con conflicto | Si dos cajas intentan cobrar el mismo pedido, una gana y la otra recibe un aviso preciso. | `counter_order_service.go:237-273` |
| Precios frescos al cobrar | El pedido no guarda precios: al leerlo/cobrarlo se resuelve el precio actual del producto. | `counter_order.go:12-18`, `:40-48` |
| Conversión idempotente | La misma venta no se genera dos veces si se reintenta el cobro. | `counter_order_service.go:299-341` |
| Cancelación con motivo | No se borra: se cancela y queda el motivo. | `counter_order_service.go:367-389` |
| Búsqueda por código o cliente | La caja encuentra el pedido sin recorrer la lista completa. | `postgres/counter_order_repo.go:214` |
| Métricas del período | Cantidad y monto de pedidos, con tope de consulta de 365 días. | `counter_order_service.go:343-365` |

---

## 4. Cómo se ve en la práctica

1. El vendedor entra a **Pedidos**, busca productos y arma el carrito.
2. Elige el cliente (o lo deja genérico, si el flujo lo permite) y confirma.
3. El sistema genera el código `PED-XXXXXX` y permite imprimir el ticket con QR.
4. El cliente va a caja; el cajero busca el pedido por código o por nombre del cliente.
5. La caja lo **reclama** (queda CLAIMED para que otra caja no lo tome).
6. El cajero cobra con el wizard de venta normal (medios de pago, crédito, descuento con
   permiso).
7. El pedido pasa a CONVERTED y nace la venta con su stock, caja y comprobante.
8. Si el pedido no se cobra en 72 horas, queda EXPIRED y el vendedor debe crear uno nuevo.

---

## 5. Reglas de negocio que afectan al cliente

- **El pedido no reserva stock.** Es una intención de compra, no una apartada de mercadería.
  Si el stock cambió entre el pedido y el cobro, la caja avisa antes de cerrar.
- **El pedido no guarda precios.** Al cobrar se usa el precio vigente. Si el precio subió, el
  cliente paga el nuevo; si bajó, paga el nuevo. Esto evita pedidos con precios viejos.
- **Vence a las 72 horas.** El vencimiento se aplica cuando el sistema lista o reclama
  pedidos (no hay un proceso en segundo plano que corra con el sistema cerrado). En la
  práctica: un pedido viejo aparece vencido la próxima vez que alguien abre la pantalla.
- **Un reclamo huérfano se libera a los 20 minutos.** Si el cajero reclama y se va sin
  cobrar, otra caja puede tomarlo después de ese lapso.
- **Cancelar exige motivo.** No se borra el pedido; queda el rastro de quién y por qué.
- **Ver todas las sucursales requiere `branches:switch`.** Un cajero común ve solo la suya.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **No reserva stock** | No descuenta ni aparta mercadería. La validación es al cobrar. |
| **No es autoservicio del cliente** | El QR identifica el pedido para el personal; el cliente no escanea y paga solo. |
| **No vence "solo" con el sistema apagado** | El barrido es al listar/reclamar; no hay cron. |
| **No tiene pago parcial ni seña** | El pedido se cobra completo al convertirse en venta. |
| **No tiene edición colaborativa** | Varias personas no editan el mismo pedido a la vez. |
| **No tiene notificaciones al cliente** | No envía WhatsApp/SMS cuando el pedido está listo. |
| **No tiene historial analítico profundo** | Métricas básicas del período; el análisis comercial vive en BI. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"El vendedor anota el pedido en un papel y cuando el cliente va a caja nadie lo encuentra."*
  → pedido digital con código y QR.
- *"Dos cajas cobran el mismo pedido y después hay que devolver plata."* → reclamo con
  conflicto y conversión idempotente.
- *"El cliente vuelve al día siguiente y no sabemos qué había pedido."* → carrito guardado
  con cliente y fecha.
- *"El pedido se pierde entre los papeles del mostrador."* → estado y vencimiento visible.

---

## 8. Ángulos de comunicación seguros

1. **"Tomá el pedido hoy, cobralo cuando el cliente vuelva."** Ángulo de continuidad.
   Prueba: crear pedido, imprimir QR, cobrarlo en caja.
2. **"Dos cajas no pueden cobrar el mismo pedido."** Ángulo de control. Prueba: intentar
   reclamar desde otra caja y mostrar el aviso.
3. **"El pedido no se pierde: tiene código, estado y dueño."** Ángulo de orden.
4. **"El precio se congela al cobrar, no al anotar."** Ángulo de justicia comercial (si el
   precio cambió, se cobra el vigente).
5. **"El vendedor no toca la caja; la caja no re-carga el pedido."** Ángulo de roles.

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "El pedido vence solo a las 72 h aunque nadie abra el sistema" | El barrido corre al listar o reclamar; no hay cron. | "Vence a las 72 h y el sistema lo marca vencido cuando se consulta." |
| "El cliente escanea el QR y paga solo" | El QR es una referencia para el personal; no hay autoservicio. | "El cliente se lleva un ticket con QR; la caja lo cobra." |
| "El pedido reserva stock" | No mueve ni aparta stock. | "El stock se valida y descuenta al cobrar." |
| "Se puede pagar una seña" | No hay pago parcial de pedido. | "El pedido se cobra completo al convertirse en venta." |
| "Avisa al cliente cuando está listo" | No hay notificaciones salientes. | "El pedido queda visible en la pantalla de la caja." |

---

## 10. Prueba en demo

1. Entrar como vendedor, armar un pedido de 3 productos.
2. Imprimir el ticket con QR y mostrar el código `PED-XXXXXX`.
3. Entrar como cajero, buscar por código y reclamar.
4. Mostrar el estado CLAIMED en la pantalla del vendedor.
5. Cobrar con un medio de pago y ver la venta y el stock actualizados.
6. (Opcional) Intentar reclamar el mismo pedido desde otra terminal y mostrar el conflicto.

**Qué no intentar:** pedido con seña, autoservicio por QR, reserva de stock.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Modelo y estados | `business_management/internal/sale/counter_order.go` |
| Servicio | `business_management/internal/sale/counter_order_service.go` |
| Rutas HTTP | `business_management/internal/sale/http/routes.go` |
| Pantalla | `erp-webapp/src/features/counterorders/` |
| Requerimiento | `docs/requirements/REQ_VENTAS.md` (RF-VEN-004/005) |
