# MOD-06 · Inventario y stock

> **En una frase:** el sistema sabe cuánto hay de cada producto en cada sucursal, por qué
> cambió y cuándo el número no coincide con el depósito.
>
> **Edición:** Core · **Madurez:** Operativo (conteos y ajustes manuales: Parcial)
> **Rutas:** `/movimientos-stock` · **Permisos:** `inventory:read`, `inventory:write`
> **Evidencia principal:** `business_management/internal/inventory/`,
> `erp-webapp/src/features/stock-movements/`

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
| Tipos de movimiento | Venta, compra, ajuste, transferencia, producción y otros, cada uno con su efecto. | `domain.go:239-250`; migración `20260402212000` |
| Historial antes/después | Cada movimiento guarda la cantidad anterior, la nueva, el usuario y la referencia. | `domain.go:120-137` |
| Historial por producto y por rango | Se puede reconstruir la vida de un producto o revisar un período. | `internal/inventory/http/routes.go:87-92` |
| Resumen de movimientos | Totales de entradas/salidas por período. | `routes.go:90` |
| Validación de consistencia | Detecta diferencias entre stock y movimientos. | `routes.go:88` |
| Reporte de discrepancias | Lista los productos donde el número no cierra. | `routes.go:89` |
| Conteo físico (API) | Permite registrar una toma física y comparar contra el sistema. | `routes.go:39-42` |
| Ajuste manual (API) | Permite corregir una cantidad con motivo e historial. | `routes.go:46-51` |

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

### Conteo físico

1. Se crea una toma física (por API; **no hay pantalla dedicada hoy**).
2. Se cargan las cantidades contadas.
3. El sistema compara contra el stock del sistema y deja la diferencia para revisión.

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
- **La toma física no es en tiempo real.** Es un conteo que se carga y se compara; no hay
  lectura automática de góndola.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Conteos y ajustes sin pantalla** | El backend los soporta, pero `/movimientos-stock` solo usa `/stock-transactions`; no hay UI dedicada de toma física ni de ajuste manual (pendiente). |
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

---

## 8. Ángulos de comunicación seguros

1. **"Sabés cuánto hay en cada local y en total, sin llamar por teléfono."** Ángulo de
   visibilidad.
2. **"Cada movimiento tiene un porqué."** Ángulo de trazabilidad.
3. **"El stock no se edita a mano: se ajusta con motivo."** Ángulo de control.
4. **"La venta descuenta el stock del local correcto."** Ángulo de multi-sucursal.
5. **"El conteo físico se compara contra el sistema."** Ángulo de precisión (sin prometer
   pantalla de conteo).

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Toma física / conteo cíclico desde la app" | El backend lo soporta, pero no hay pantalla; no está completo. | "Registra movimientos y ajustes; el conteo físico está en la API, con pantalla pendiente." |
| "El stock se reserva con los pedidos" | Los pedidos no apartan stock. | "El stock se valida al cobrar." |
| "Inventario automático por góndola" | No hay ubicaciones físicas ni lectura automática. | "Stock por producto, variante y sucursal." |
| "Control de vencimientos y lotes" | No existe. | "Movimientos por producto; sin trazabilidad de lote." |
| "Precios por sucursal" | El precio no varía por sucursal. | "Precio por producto/unidad; stock por sucursal." |
| "Reposición automática" | El BI sugiere; no genera compras. | "Análisis de reposición en BI Premium." |

---

## 10. Prueba en demo

1. Mostrar el stock de un producto en dos sucursales.
2. Vender en una sucursal y mostrar que la otra no cambia.
3. Abrir el historial del producto y mostrar el movimiento con usuario y referencia.
4. Intentar vender más de lo que hay y mostrar el bloqueo.
5. Registrar un ajuste con motivo (si la demo tiene el endpoint habilitado) y mostrar el
   antes/después.

**Qué no intentar:** toma física desde la UI, lotes/vencimientos, stock reservado por
pedidos.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Dominio | `business_management/internal/inventory/domain.go` |
| Servicio | `business_management/internal/inventory/service.go` |
| Rutas | `business_management/internal/inventory/http/routes.go` |
| Migraciones | `database/migrations/20260402170000_*`, `20260402212000_*` |
| Pantalla | `erp-webapp/src/features/stock-movements/` |
| Requerimiento | `docs/requirements/REQ_VENTAS.md` (scoping), `REQ_BIPACK` (analítica) |
