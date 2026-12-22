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
| Consumibles por servicio (receta) | Un producto `SERVICE` puede tener consumibles (`PHYSICAL`/`PRODUCTION`, con variante opcional) con cantidad y unidad por servicio; la ficha permite agregarlos, editarlos y eliminarlos y muestra el costo/margen estimado. | `internal/catalog/service_consumable.go`; `features/products/components/ServiceConsumablesSection.tsx`; migración `20261222120002` |
| Consumo automático al vender | Al insertar una línea de servicio se descuenta cada consumible como `INTERNAL_CONSUMPTION` dentro de la misma transacción de la venta; stock insuficiente bloquea la venta completa. | `transactions.trigger_reduce_stock_on_sale`; `transactions.apply_service_consumables` (`20261222120002`) |
| Ajuste y reversión del consumo | Cambiar la cantidad de la línea consume/restaura la diferencia; eliminar la línea restaura su consumo; anular la venta restaura el neto consumido (`reference_type='sale_reversal'`). | Triggers `trg_service_consumables_on_*`; `trg_restore_service_consumables_on_cancel` (`20261222120002`) |
| Costo de insumos en el margen del servicio | La línea de venta del servicio captura como `unit_cost_snapshot` el costo de su receta (`cost_source='SERVICE_RECIPE'`) y BI lo usa para la rentabilidad del servicio. | `transactions.trg_capture_sale_line_cost`; `products.get_service_recipe_cost` (`20261222120002`) |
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

### Servicio con consumibles configurados (receta)

1. En la ficha del producto de tipo **Servicio** se agregan los consumibles: producto o variante, cantidad y unidad por servicio (por ejemplo, «Crema para peinar: 10 g»).
2. La sección muestra el **costo estimado por servicio** y, si el servicio tiene precio de venta, el **margen estimado**.
3. Al vender el servicio (venta directa o conversión de turno), la misma transacción descuenta cada consumible del stock como `INTERNAL_CONSUMPTION`, con referencia a la venta y el servicio.
4. Si el stock de un consumible no alcanza, la venta no se graba y se informa el insumo faltante. Si no hay consumibles configurados, el servicio se vende sin mover stock de insumos.
5. Al cambiar la cantidad del servicio se ajusta el consumo; al eliminar la línea o anular la venta se restaura el stock. La línea vendida guarda el costo de la receta para que el margen histórico del servicio no cambie si después cambian los costos.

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
- **La receta del servicio es opcional.** Un `SERVICE` sin consumibles no mueve stock de insumos; uno con consumibles descuenta `cantidad por servicio × cantidad vendida`, en la unidad configurada (convertida a la unidad base del insumo).
- **La venta con consumibles es atómica.** Si falta stock de cualquier consumible, la venta completa se revierte; no queda una venta a medias.
- **Anular restaura el consumo neto.** La anulación revierte el consumo de la venta; editar o quitar líneas ajusta el consumo mientras la venta no esté pagada/cancelada.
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
| **Consumo manual sin vínculo estructurado** | El consumo que se carga a mano en `/movimientos-stock` guarda la justificación como texto; no se elige un servicio del catálogo ni se vincula a un turno/cliente. |
| **Sin consumo por profesional** | La receta se descuenta por servicio vendido; no existe entidad de profesional ni reparto de consumo por empleado. |
| **Sin receta multi-nivel** | Los consumibles configurados se descuentan directo; si un consumible es `PRODUCTION` con receta propia, su receta no se explota en cascada. |
| **Sin reporte dedicado de consumo por servicio** | El consumo queda en el ledger (`metadata.service_product_id`) y en el resumen de movimientos; no hay una pantalla específica de consumo agregado por servicio (BI puede usar el costo de la línea). |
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
| "Todo servicio descuenta insumos automáticamente" | Solo ocurre si el servicio tiene consumibles configurados; sin receta no mueve stock de insumos. | "Configurá los consumibles del servicio y al venderlos se descuentan del stock." |
| "Descuenta la receta del consumible en cascada" | El consumo es de un nivel: no se explota la receta de un consumible `PRODUCTION`. | "Descuenta los consumibles configurados del servicio." |
| "Controla cuánto insumo usó cada profesional" | No existe entidad de profesional ni reporte por empleado. | "El consumo queda asociado al servicio y a la venta." |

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
7. En un producto Servicio, configurar un consumible (cantidad por servicio), mostrar el
   costo/margen estimado, vender el servicio y ver el movimiento `Consumo interno` en el
   historial del insumo; anular la venta y mostrar que el stock vuelve.

**Qué no intentar:** ajuste manual desde la UI, conteo en cajas, lotes/vencimientos, stock
reservado por pedidos.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Dominio | `business_management/internal/inventory/domain.go` |
| Servicio | `business_management/internal/inventory/service.go` |
| Rutas | `business_management/internal/inventory/http/routes.go` |
| Migraciones | `database/migrations/20260402170000_*`, `20260402212000_*`, `20261215174211_create_inventory_takes`, `20261217093234_*`, `20261217095643_*`, `20261217152749_*`, `20261222120001_internal_consumption_stock_movement`, `20261222120002_service_consumables` |
| Toma de inventario | `business_management/internal/inventory/take_service.go`, `internal/platform/postgres/take_repo.go`, `internal/inventory/http_take.go` |
| Pantalla | `erp-webapp/src/features/stock-movements/`, `erp-webapp/src/features/inventory-takes/` (`/inventario-fisico`) |
| Tests consumo interno | `business_management/internal/inventory/internal_consumption_test.go`; `business_management/internal/catalog/service_consumable_test.go`; `erp-webapp/src/features/products/components/__tests__/ServiceConsumablesSection.test.tsx`; `erp-webapp/src/features/stock-movements/__tests__/MovementFormConsumption.test.tsx` |
| Consumibles del servicio | `business_management/internal/catalog/service_consumable.go`, `internal/platform/postgres/service_consumable_repo.go`, `erp-webapp/src/features/products/components/ServiceConsumablesSection.tsx` |
| Requerimiento | `docs/requirements/REQ_INVENTARIO.md` (toma de inventario), `REQ_VENTAS.md` (scoping), `REQ_BIPACK` (analítica) |
