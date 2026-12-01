# MOD-01 · Ventas y POS

> **En una frase:** el cajero arma el carrito, cobra con uno o varios medios de pago y la
> venta descuenta stock, entra a la caja y deja ticket en una sola operación.
>
> **Edición:** Core · **Madurez:** Operativo
> **Rutas:** `/ventas` · **Permisos:** `sales:read`, `sales:write`, `cash:write` (cobro),
> `sales:apply_discount` (descuentos), `sales:cancel` (anulaciones)
> **Evidencia principal:** `business_management/internal/sale/pos_service.go`,
> `internal/sale/sale_service.go`, `erp-webapp/src/pages/SalesNew.tsx`

---

## 1. Qué es y para qué sirve

Es el corazón operativo del sistema: registra cada venta del mostrador con sus productos,
cantidades, precios, impuestos, descuentos, medio de pago y sucursal. No es solo una
calculadora: la venta **mueve el inventario, la caja y la cuenta del cliente** en la misma
operación.

Sirve para que el mostrador cobre rápido y para que el dueño sepa, sin planillas paralelas,
qué se vendió, a qué precio, quién lo vendió y cuánto entró por cada medio de pago.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Cajero | Todo el día: cobra ventas, aplica pagos y entrega ticket. |
| Vendedor | Arma la venta y la deja para cobro; no cobra ni anula si no tiene el permiso. |
| Encargado / administrador | Supervisa, autoriza descuentos y resuelve anulaciones. |
| Dueño | Consulta el historial y los totales; no necesariamente opera la caja. |

La venta se usa en el mostrador, en hora pico y también para ventas a crédito o con pago
mixto. El módulo está pensado para operarse con teclado y lector de códigos, no solo con
mouse.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Carrito con productos, variantes y cantidades | Puede vender un producto simple o una variante (talle, color) sin confundirlos. | `internal/sale/sale_service.go`; `pages/SalesNew.tsx` |
| Checkout atómico | La venta, el pago, el stock y el cierre del pedido se graban juntos o no se graba nada. | `internal/sale/pos_service.go:127-247` |
| Cobro parcial con vuelto | Si el cliente paga con más, el sistema calcula el vuelto; si paga menos, registra el saldo. | `pos_service.go:99-105` |
| Varios medios de pago por venta | Efectivo, tarjeta, transferencia u otros, combinados en la misma venta. | `internal/sale/payment_service.go` |
| Cobro en guaraníes o dólares | Puede cobrar en divisa con la tasa de cambio del día; si no hay tasa, rechaza el cobro. | `internal/sale/payment_currency.go:22-31`, `:66-77` |
| Descuento o precio manual con permiso | Solo quien tiene `sales:apply_discount` puede descontar o cambiar el precio; el admin lo tiene por rol. | `sale_service.go:130-161`, `:351-360` |
| Venta a crédito con cuotas | El cliente se lleva hoy y paga en cuotas con recargo; la tasa la calcula el servidor. | `sale_service.go:198-199`; migración `20261106204859` |
| Ticket renderizado e impreso | El ticket sale por la impresora configurada o se imprime desde el navegador. | `internal/documents/http/routes.go:25-28` |
| Historial con filtros | Busca ventas por fecha, cliente, usuario, sucursal y estado. | `pages/SalesNew.tsx` (pestaña Historial) |
| Anulación con aprobación | La venta no se borra: se anula con motivo y aprobación de quien tenga `sales:cancel`. | `internal/sale/cancellation_request_service.go` |

> **Nota de precisión:** el descuento es un **permiso binario**, no un tope porcentual por
> rol. El sistema no tiene "vendedor hasta 10%, gerente hasta 30%". Quien tiene el permiso
> puede descontar; quien no lo tiene, no puede. Ver §9.

---

## 4. Cómo se ve en la práctica

1. El cajero abre **Nueva Venta** y elige la sucursal activa.
2. Busca el producto por nombre, código o escaneando el QR/SKU de la etiqueta.
3. Si el producto tiene variantes, elige talle/color; si tiene unidades, elige caja, metro,
   kilo o unidad (ver [MOD-17](../03-catalogo-y-fiscal/MOD-17-unidades-conversiones-y-balanzas.md)).
4. Ajusta cantidades y, si corresponde, aplica un descuento (con permiso).
5. Elige el modo de pago: contado, crédito simple o crédito en cuotas.
6. Cobra con uno o varios medios; si es en dólares, el sistema toma la tasa del día.
7. Confirma: se graba la venta, baja el stock, entra el dinero a la caja (si hay una sesión
   abierta) y se imprime el ticket.
8. Si el cliente quedó debiendo, la deuda aparece en su estado de cuenta y en Cuentas por
   Cobrar.

---

## 5. Reglas de negocio que afectan al cliente

- **La venta no se edita una vez cerrada.** Se anula y se vuelve a hacer. Es una decisión de
  trazabilidad, no una limitación técnica.
- **El vencimiento del crédito** es la fecha de la venta más los días de crédito del cliente,
  o el valor global si el cliente no tiene uno. Cero días = contado.
- **El interés de las cuotas** lo calcula el backend desde la tabla configurada; el frontend
  solo muestra una previsualización y envía la cantidad de cuotas. Un cliente no puede
  "forjar" la tasa.
- **El plan de cuotas no se cambia después de la venta.** Se puede cobrar antes, pero no
  renegociar el plan desde la pantalla.
- **El descuento queda registrado por línea**, con el usuario que lo aplicó.
- **Toda venta queda atada a una sucursal.** El dueño puede ver el consolidado; el cajero,
  solo su sucursal.
- **La venta no exige caja abierta.** Es una decisión operativa: el cobro puede registrarse
  aunque la caja esté cerrada, y la conciliación se hace después. Para control diario, la
  buena práctica es abrir caja antes de cobrar.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **No funciona offline** | Si se corta la red local o el servidor está apagado, el POS no opera. No hay service worker ni cola local. |
| **No edita ventas cerradas** | Solo anula y vuelve a crear. |
| **No tiene precios multi-moneda** | Los precios están en guaraníes; el cobro en dólares usa una tasa, no una lista de precios en otra moneda. |
| **No tiene topes de descuento por rol** | El control es el permiso `sales:apply_discount`; no hay límite porcentual configurable. |
| **No tiene promociones complejas** | No hay "2x1", combos, cupones ni precios por volumen; sí descuento manual por línea o total. |
| **No cobra con QR bancario** | No hay integración con Bancard/QR de pagos. El "QR" del sistema es para pedidos y etiquetas de producto, no para cobrar. |
| **No exige caja abierta** | El cobro no se bloquea si no hay sesión de caja; el control depende del procedimiento del negocio. |
| **No reimprime facturas electrónicas desde el POS como flujo principal** | La reimpresión fiscal tiene su propio flujo en SIFEN (ver [MOD-15](../03-catalogo-y-fiscal/MOD-15-facturacion-electronica-sifen.md)). |

---

## 7. Dolores que resuelve (voz de cliente)

- *"En hora pico la fila no avanza porque el sistema viejo pide veinte clics."* → carrito
  rápido, búsqueda por nombre/código/QR y atajos de teclado.
- *"Al final del día no sé cuánto vendí ni cuánto quedó en caja."* → la venta actualiza caja
  y totales en el momento.
- *"Cada vendedor descuenta lo que quiere y no sé cuánto pierdo."* → descuento con permiso y
  registro por línea.
- *"El cliente se lleva la mercadería y la deuda queda en un cuaderno."* → venta a crédito
  con vencimiento, cuotas y estado de cuenta.

---

## 8. Ángulos de comunicación seguros

1. **"Cobrá en segundos, incluso en hora pico."** Ángulo de velocidad y fila. Prueba: venta
   de 3 productos con pago mixto y ticket.
2. **"La venta mueve todo: stock, caja y cuenta del cliente."** Ángulo de integración.
   Prueba: vender un producto y mostrar stock y caja actualizados.
3. **"El descuento no es un acuerdo de palabra: queda registrado."** Ángulo de control.
   Prueba: venta con descuento y reporte de descuentos (BI).
4. **"Vendé hoy, cobrá después, sin perder el rastro."** Ángulo de crédito. Prueba: venta a
   crédito con cuotas y estado de cuenta.
5. **"El ticket sale impreso, no por WhatsApp."** Ángulo de formalidad para el cliente final.

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Topes de descuento configurables por rol" | No existe tope porcentual; es permiso binario. | "Los descuentos requieren un permiso especial y quedan registrados." |
| "Funciona sin internet / modo offline" | El POS depende de la red local y del servidor. | "La operación es local: no depende de un servidor en la nube." |
| "Editá una venta ya cerrada" | Las ventas cerradas solo se anulan. | "Corregí una venta con anulación aprobada, sin borrar el historial." |
| "Precios en guaraníes y dólares" | Solo el **cobro** puede ser en dólares; el precio está en guaraníes. | "Cobrá en guaraníes o dólares con la tasa del día." |
| "Cobro con QR" | No hay pasarela de pagos. | "El QR se usa para pedidos y etiquetas de producto." |
| "Promociones y combos" | No existen promociones complejas. | "Descuentos manuales con permiso, sin promociones automáticas." |
| "Factura electrónica automática en toda venta" | Depende de certificado y configuración de la sucursal. | "Si la sucursal está habilitada, la venta genera el comprobante SIFEN." |

---

## 10. Prueba en demo

**Ruta de 4 minutos:**

1. Abrir caja (para que la demo muestre el flujo completo).
2. Vender 2 productos: uno simple y uno con variante.
3. Aplicar un descuento con el usuario administrador y mostrar que un vendedor sin permiso
   recibe un rechazo claro.
4. Cobrar con dos medios (efectivo + tarjeta), mostrar el vuelto y el ticket.
5. Repetir una venta a crédito en 3 cuotas y abrir el estado de cuenta del cliente.
6. Cerrar mostrando stock y caja actualizados.

**Qué no intentar en demo:** cobro con QR bancario, venta offline, edición de una venta
cerrada, promociones automáticas.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Servicio POS | `business_management/internal/sale/pos_service.go` |
| Servicio de ventas | `business_management/internal/sale/sale_service.go` |
| Rutas HTTP | `business_management/internal/sale/http/routes.go` |
| Pantalla | `erp-webapp/src/pages/SalesNew.tsx` |
| Requerimiento | `docs/requirements/REQ_VENTAS.md` |
| Guía comercial | `docs/sales/GUIA_VENTAS.md` §5, §9 |

**Al cambiar:** si se agrega un tope de descuento, un modo offline o precios multi-moneda,
actualizar §3, §6 y §9 de este documento y el claim library antes de comunicarlo.
