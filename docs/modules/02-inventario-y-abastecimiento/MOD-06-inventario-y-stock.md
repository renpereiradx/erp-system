# MOD-06 · Inventario y stock

> **En una frase:** el sistema sabe cuánto hay de cada producto en cada sucursal, por qué
> cambió y cuándo el número no coincide con el depósito.
>
> **Edición:** Core · **Madurez:** Operativo (toma de inventario física: Completa · ajuste
> manual: solo API)
> **Rutas:** `/movimientos-stock`, `/inventario-fisico` · **Permisos:** `inventory:read`,
> `inventory:write`
> **Evidencia principal:** `business_management/internal/inventory/`,
> `erp-webapp/src/features/stock-movements/`, `erp-webapp/src/features/inventory-takes/`

---

## 1. Qué es y para qué sirve

Es el registro del stock real. Cada venta, compra, transferencia, ajuste o producción genera
un movimiento que cambia la cantidad de un producto en una sucursal (y, si aplica, en una
variante).

Sirve para responder:

- ¿Cuánto hay de este producto **en este local**?
- ¿Cuánto hay **en total** entre sucursales?
- ¿Por qué cambió el stock (venta, compra, ajuste, transferencia)?
- ¿El sistema coincide con lo que hay físicamente?

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Depósito / inventario | Controla entradas, salidas, ajustes y transferencias. |
| Encargado | Revisa diferencias, autoriza ajustes y controla el stock crítico. |
| Dueño | Consulta el stock consolidado y el valor del inventario (BI). |
| Vendedor / cajero | Consulta disponibilidad; no ajusta. |

Se usa a diario (consultar disponibilidad, recibir mercadería) y en cierres (conteo físico,
ajuste por diferencia).

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Stock por producto, sucursal y variante | Sabe qué hay en cada local y en cada talle/color. | `internal/inventory/domain.go:35-44` |
| Resolución de sucursal | La operación toma la sucursal explícita, la única disponible o la del documento. | Migración `20260402170000` |
| Bloqueo de stock negativo | El sistema no deja vender/mover más de lo que hay, salvo la excepción definida. | Migración `20260402170000:146-149` |
| Tipos de movimiento | Venta, compra, ajuste, transferencia, producción, consumo interno y otros, cada uno con su efecto. | `domain.go:363-380`; migración `20261222120001` |
| Consumo interno justificado | Una salida por uso en un servicio o en el negocio se registra con tipo propio (`INTERNAL_CONSUMPTION`), motivo/destino obligatorio y trazabilidad por producto/usuario/sucursal. | `internal/inventory/service.go` (`validateInternalConsumption`); `features/stock-movements/components/MovementForm.tsx` |
| Historial antes/después | Cada movimiento guarda la cantidad anterior, la nueva, el usuario y la referencia. | `domain.go:120-137` |
| Historial por producto y por rango | Se puede reconstruir la vida de un producto o revisar un período. | `internal/inventory/http/routes.go:104` |
| Resumen de movimientos | Totales de entradas/salidas por período. | `routes.go:110` |
| Validación de consistencia | Detecta diferencias entre stock y movimientos. | `routes.go:108` |
| Reporte de discrepancias | Lista los productos donde el número no cierra. | `routes.go:109` |
| Toma de inventario física | Una toma por sucursal; varios conteos guardados por distintas personas; el stock se aplica recién al cerrar y cada producto no contado se decide (contarlo, llevarlo a cero o dejarlo). | `routes.go:41-55`, `internal/inventory/take_service.go`, [REQ_INVENTARIO](../../requirements/REQ_INVENTARIO.md) |
| Ajuste manual (API) | Permite corregir una cantidad con motivo e historial. | `routes.go:66-71` |

---

## 4. Cómo se ve en la práctica

### Consulta diaria

1. El usuario entra a **Movimientos de Stock**.
2. Busca el producto y ve la cantidad por sucursal y variante.
3. Si necesita mover, registra un movimiento (entrada, salida, ajuste o transferencia).

### Recepción de una compra

1. Se registra la compra (ver [MOD-09](MOD-09-compras-y-requisiciones.md)).
2. El stock sube automáticamente en la sucursal de destino.
3. El movimiento queda en el historial con la referencia de la compra.

### Ajuste por diferencia

1. Se detecta que el sistema dice 10 y hay 8.
2. Se registra un ajuste manual con motivo y usuario.
3. El stock queda en 8 y el historial muestra el cambio.

### Consumo interno (producto usado en un servicio o en el local)

1. Se parte de la ficha del producto (**Registrar consumo**) o de **Movimientos de stock → Registrar**.
2. Se elige la categoría **Consumo interno**, la cantidad consumida y el destino/justificación obligatoria (por ejemplo, «Corte de cabello» o «Uso en el local»).
3. Al registrar, el stock baja con tipo `INTERNAL_CONSUMPTION`, queda en el historial del producto con usuario, fecha, motivo y sucursal, y el resumen del período lo muestra en su propia columna.
4. El costo del consumo queda valuado en el movimiento; no se confunde con ventas, pérdidas ni ajustes.

### Toma de inventario físico

1. El encargado abre la toma de la sucursal en **Toma de inventario** (una sola abierta por sucursal).
2. Cada persona guarda sus conteos («Estante A», «Depósito») con nombre libre. El stock no
   cambia: la caja sigue vendiendo.
3. La toma muestra el avance (*85 de 100*) y la lista **Sin contar**, con búsqueda y filtro
   por categoría. Antes de cerrar se revisa **Diferencias**.
4. Al cerrar, cada producto sin contar se cuenta ahí mismo, se marca para llevarlo a cero o se
   deja como está. La confirmación dice cuántos conservan el stock del sistema.
5. Al confirmar, el sistema aplica todos los cambios de una sola vez. La toma cerrada queda en
   el historial como acta de lo aplicado.

---

## 5. Reglas de negocio que afectan al cliente

- **No se permite stock negativo** en la operación normal. Si el negocio necesita vender sin
  stock, debe existir una excepción configurada; no es el comportamiento por defecto.
- **Los servicios no tienen stock.** Un producto de tipo SERVICIO no genera movimientos de
  inventario.
- **El stock es por sucursal.** Una venta en la sucursal A no descuenta el stock de B.
- **El precio no es por sucursal.** El precio vive en el producto/unidad; la sucursal solo
  contextualiza la operación (no hay listas de precios por local).
- **Todo movimiento deja rastro.** No se "borra" stock; se ajusta con un movimiento.
- **El consumo interno es una salida justificada.** Exige motivo/destino y cantidad consumida mayor a cero; se registra como `INTERNAL_CONSUMPTION` (no como venta, pérdida ni ajuste) y no genera una venta.
- **El stock se aplica al cerrar la toma.** Guardar un conteo no cambia el stock; el cambio
  llega de una sola vez con el cierre, cuando ya se revisó.
- **Los productos no contados no se tocan solos.** El sistema los lista y la persona decide por
  cada uno; nadie queda en cero sin querer.
- **Una toma abierta por sucursal.** Para empezar otra hay que cerrar o anular la anterior.
- **La toma física se carga a mano.** No hay lectura automática de góndola ni conteo programado.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Ajuste manual sin pantalla** | El backend lo soporta (`/manual_adjustment`), pero no hay UI dedicada; `/movimientos-stock` registra movimientos por `/stock-transactions`. |
| **Consumo interno sin vínculo automático a un servicio** | La justificación/destino se guarda como texto; no hay receta de consumibles por servicio ni descuento automático al vender un `SERVICE`, ni cálculo de margen del servicio por insumos. |
| **Conteo en unidad base** | Las cantidades de la toma se cargan en la unidad base del producto; no hay conteo por cajas o paquetes. |
| **Sin hoja de conteo ni conteo cíclico** | No se imprime una hoja para contar en papel ni se programa un conteo periódico. |
| **No hay stock reservado por pedidos** | Los pedidos de mostrador no apartan stock (ver [MOD-02](../01-operacion-comercial/MOD-02-pedidos-de-mostrador.md)). |
| **No hay inventario por góndola/anaquel** | El stock es por producto/variante/sucursal, no por ubicación física. |
| **No hay lotes ni vencimientos** | No se trackea lote, fecha de vencimiento ni FIFO de mercadería. |
| **No hay precios por sucursal** | El precio es del producto; la sucursal no cambia la lista. |
| **No hay reposición automática** | El BI sugiere, pero no genera una compra automáticamente. |
| **No hay escaneo masivo de góndola** | El QR/SKU se escanea de a uno. |
| **El valor del inventario es BI** | El reporte de valorización y rotación vive en el pack BI. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"Tengo stock distinto en cada sucursal y no sé cuánto tengo en total."* → stock por
  sucursal y consolidado.
- *"El sistema dice que hay 10 y en el depósito hay 8."* → historial, consistencia y ajuste
  con motivo.
- *"No sé por qué bajó el stock de este producto."* → historial de movimientos con
  referencia.
- *"Vendí algo que no tenía y quedó en negativo."* → bloqueo de stock negativo.
- *"Hice el inventario y lo que nadie contó quedó con el stock viejo, sin aviso."* → lista de
  sin contar y decisión por producto al cerrar.

---

## 8. Ángulos de comunicación seguros

1. **"Sabés cuánto hay en cada local y en total, sin llamar por teléfono."** Ángulo de
   visibilidad.
2. **"Cada movimiento tiene un porqué."** Ángulo de trazabilidad.
3. **"El stock no se edita a mano: se ajusta con motivo."** Ángulo de control.
4. **"La venta descuenta el stock del local correcto."** Ángulo de multi-sucursal.
5. **"El inventario se cuenta por estante, entre varios, y el sistema te dice qué faltó; el
   stock se corrige de una sola vez al cerrar."** Ángulo de control.

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Conteo cíclico programado" | No existe: la toma se abre a mano cuando el negocio la necesita. | "Toma de inventario por sucursal, contada por estante." |
| "Conteo por ubicación o en cajas" | No hay ubicaciones ni conteo en otra unidad que la base. | "Cantidades en unidad base, por producto y variante." |
| "El stock se reserva con los pedidos" | Los pedidos no apartan stock. | "El stock se valida al cobrar." |
| "Inventario automático por góndola" | No hay ubicaciones físicas ni lectura automática. | "Stock por producto, variante y sucursal." |
| "Control de vencimientos y lotes" | No existe. | "Movimientos por producto; sin trazabilidad de lote." |
| "Precios por sucursal" | El precio no varía por sucursal. | "Precio por producto/unidad; stock por sucursal." |
| "Reposición automática" | El BI sugiere; no genera compras. | "Análisis de reposición en BI Premium." |
| "El consumo se descuenta solo al vender un servicio" | No hay receta/consumibles por servicio ni explosión automática al vender. | "Registrá el consumo interno con justificación y queda en el historial y el resumen." |

---

## 10. Prueba en demo

1. Mostrar el stock de un producto en dos sucursales.
2. Vender en una sucursal y mostrar que la otra no cambia.
3. Abrir el historial del producto y mostrar el movimiento con usuario y referencia.
4. Intentar vender más de lo que hay y mostrar el bloqueo.
5. Registrar un ajuste con motivo (si la demo tiene el endpoint habilitado) y mostrar el
   antes/después.
6. Abrir una toma de inventario, guardar un conteo de dos productos y mostrar el avance y la
   lista **Sin contar**. Marcar uno para llevarlo a cero, cerrar y mostrar el stock corregido
   en **Movimientos de Stock**.

**Qué no intentar:** ajuste manual desde la UI, conteo en cajas, lotes/vencimientos, stock
reservado por pedidos.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Dominio | `business_management/internal/inventory/domain.go` |
| Servicio | `business_management/internal/inventory/service.go` |
| Rutas | `business_management/internal/inventory/http/routes.go` |
| Migraciones | `database/migrations/20260402170000_*`, `20260402212000_*`, `20261215174211_create_inventory_takes`, `20261217093234_*`, `20261217095643_*`, `20261217152749_*`, `20261222120001_internal_consumption_stock_movement` |
| Toma de inventario | `business_management/internal/inventory/take_service.go`, `internal/platform/postgres/take_repo.go`, `internal/inventory/http_take.go` |
| Pantalla | `erp-webapp/src/features/stock-movements/`, `erp-webapp/src/features/inventory-takes/` (`/inventario-fisico`) |
| Tests consumo interno | `business_management/internal/inventory/internal_consumption_test.go`; `erp-webapp/src/features/stock-movements/__tests__/MovementFormConsumption.test.tsx` |
| Requerimiento | `docs/requirements/REQ_INVENTARIO.md` (toma de inventario), `REQ_VENTAS.md` (scoping), `REQ_BIPACK` (analítica) |
