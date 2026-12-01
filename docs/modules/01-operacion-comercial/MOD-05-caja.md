# MOD-05 · Caja

> **En una frase:** el cajero abre la caja al empezar, registra lo que entra y sale, y al
> cerrar sabe cuánto debería haber y cuánto hay de verdad.
>
> **Edición:** Core · **Madurez:** Operativo
> **Rutas:** `/caja-registradora`, `/movimientos-caja`, `/movimientos-caja/nuevo`,
> `/caja-historial` · **Permisos:** `cash:read`, `cash:write`
> **Evidencia principal:** `business_management/internal/sale/cash_register_service.go`,
> `database/schema/functions/cash_register_functions.sql`,
> `erp-webapp/src/features/cash-register/`

---

## 1. Qué es y para qué sirve

Es la caja del día. No es una cuenta bancaria ni una billetera: es el control del efectivo
que entra y sale en una sucursal, con una apertura, movimientos y un cierre.

Sirve para tres preguntas concretas:

1. **¿Con cuánto empezamos?** (saldo inicial).
2. **¿Qué entró y qué salió?** (ventas, cobros, retiros, gastos).
3. **¿Cuánto debería haber y cuánto hay?** (cierre y diferencia).

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Cajero | Abre al llegar, registra movimientos y cierra al final del turno. |
| Encargado | Revisa cierres, diferencias y movimientos del día. |
| Dueño | Consulta el historial y controla retiros/gastos. |

Es un ritual diario: apertura al inicio del turno, movimientos durante el día y cierre al
final. También se usa cuando hay un retiro del dueño o un gasto imprevisto.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Apertura con saldo inicial | Cada turno arranca con un monto declarado. | `cash_register_functions.sql:117-127` |
| Una caja abierta por usuario y sucursal | Evita dos sesiones simultáneas del mismo cajero. | `cash_register_functions.sql:117-127` |
| Solo el que abrió puede cerrar | El cierre queda atado a la persona que manejó la caja. | `cash_register_functions.sql:35` |
| Movimientos de ingreso y egreso | Registra retiros, gastos, ingresos extraordinarios y su categoría. | `features/cash-register/constants.ts:5-45` |
| Anulación con contramovimiento | Un movimiento mal cargado se anula, no se borra; queda el rastro. | `cash_register_functions.sql:179-196` |
| Arqueo por denominaciones | Cuenta billetes y monedas y calcula la diferencia contra el sistema. | `CashAuditModal.tsx:54-73` |
| Saldo esperado | Inicial + ingresos − egresos; el cierre compara contra lo declarado. | `migrations/20261104151540_cash_expense_reporting.up.sql:221-252` |
| Historial con totales | El historial muestra los totales del filtro completo, no solo de la página. | `internal/sale/domain.go:717-724` |
| Cierre con saldo final declarado | El cajero ingresa lo que contó; el sistema muestra la diferencia. | `CloseCashRegisterModal.tsx:12` |

---

## 4. Cómo se ve en la práctica

### Apertura

1. El cajero entra a **Caja → Apertura**.
2. Ingresa el saldo inicial (el efectivo con el que arranca).
3. El sistema abre la sesión y la deja activa para esa sucursal y usuario.

### Durante el día

- Las ventas en efectivo y los cobros entran como movimientos automáticos **cuando hay una
  caja abierta** (el POS no exige caja abierta para vender).
- Los retiros del dueño, gastos de limpieza, fletes o adelantos se cargan como movimientos
  manuales con categoría.
- Un movimiento equivocado se anula con motivo; el sistema crea el contramovimiento.

### Cierre

1. El cajero entra a **Cierre**.
2. Cuenta el efectivo por denominaciones (arqueo) o ingresa el total contado.
3. El sistema compara contra el saldo esperado y muestra la diferencia.
4. Se confirma el cierre; la sesión queda cerrada con su historial.

---

## 5. Reglas de negocio que afectan al cliente

- **Una sola caja abierta por usuario y sucursal.** No se puede abrir dos veces la misma
  caja con el mismo usuario.
- **Solo el que abrió puede cerrar.** Si el cajero se va, el encargado debe resolver el
  cierre con su propio usuario o seguir el procedimiento del negocio.
- **No se cierra dos veces.** El cierre es terminal para esa sesión.
- **No se anula un movimiento de una caja cerrada.** Primero se reabre el caso con el
  encargado, según el procedimiento.
- **No se anula una anulación.** El contramovimiento es definitivo.
- **El cierre no exige arqueo obligatorio** (no verificado que el sistema lo imponga); la
  diferencia se calcula si el cajero declara el saldo final.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Cobrar no exige caja abierta** | El POS no bloquea una venta si no hay sesión de caja. La conciliación depende de la disciplina del negocio. |
| **No controla un límite máximo de efectivo** | La columna existe, pero no se aplica como bloqueo. |
| **Filtros de movimientos no son completamente server-side** | La pantalla filtra el conjunto que devuelve el backend; en volúmenes grandes puede ser lento. |
| **No hay arqueo obligatorio al cierre** | No verificado que el sistema obligue a contar denominaciones. |
| **Cobro desde la ficha del cliente no entra a caja** | Ese pago se registra en la cuenta, pero no genera movimiento de caja. |
| **No hay cierre automático por horario** | El cierre lo hace una persona. |
| **No hay integración con posnet/tarjeta** | La tarjeta se registra como medio de pago; no se concilia con el adquirente. |
| **No hay multi-moneda en la caja** | La caja opera en la moneda base; los pagos en dólares se registran con su tasa. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"Al final del día no sé cuánto vendí ni cuánto quedó en caja."* → cierre con saldo
  esperado y diferencia.
- *"El cajero se llevó plata y no sé si fue un retiro o un faltante."* → movimientos con
  categoría y motivo.
- *"Cerrar la caja me lleva 40 minutos."* → arqueo por denominaciones y cálculo automático.
- *"No sé qué pasó con el vuelto de ayer."* → historial con movimientos y totales.

---

## 8. Ángulos de comunicación seguros

1. **"Cerrá la caja en minutos, no en una hora."** Ángulo de tiempo.
2. **"Sabés cuánto debería haber y cuánto hay."** Ángulo de control.
3. **"Cada retiro y cada gasto quedan con su motivo."** Ángulo de trazabilidad.
4. **"El cierre queda atado al cajero que abrió."** Ángulo de responsabilidad.
5. **"Si te equivocaste, se anula con contramovimiento, no se borra."** Ángulo de auditoría.

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Controla el límite máximo de efectivo" | La columna existe, pero no se aplica. | "Registra entradas, salidas y diferencia de cierre." |
| "No se puede cobrar sin caja abierta" | El POS no lo bloquea. | "Recomendamos abrir caja antes de cobrar; el sistema no lo impone." |
| "Los filtros de movimientos son del servidor" | El filtrado es del frontend. | "Historial con filtros por tipo y categoría en pantalla." |
| "Cierre automático con arqueo obligatorio" | No está verificado que sea obligatorio. | "Cierre con saldo declarado y cálculo de diferencia." |
| "Concilia tarjetas y posnet" | No hay integración. | "Registra el medio de pago; la conciliación bancaria es externa." |
| "Caja multi-moneda" | Opera en moneda base. | "Los cobros en dólares se registran con su tasa." |

---

## 10. Prueba en demo

1. Abrir caja con un saldo inicial.
2. Hacer una venta en efectivo y mostrar el movimiento automático.
3. Registrar un retiro o gasto con categoría.
4. Anular el movimiento y mostrar el contramovimiento.
5. Cerrar con un saldo declarado distinto y mostrar la diferencia.
6. Abrir el historial y mostrar los totales.

**Qué no intentar:** cobrar sin caja abierta como si fuera una virtud, límite máximo,
conciliación de tarjetas.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Servicio | `business_management/internal/sale/cash_register_service.go` |
| Funciones SQL | `business_management/database/schema/functions/cash_register_functions.sql` |
| Rutas | `business_management/internal/sale/http_cash.go` |
| Pantallas | `erp-webapp/src/pages/NewCashRegister.tsx`, `CashMovements.tsx`, `CashRegisterHistory.tsx` |
| Componentes | `erp-webapp/src/features/cash-register/` |
| Requerimiento | `docs/requirements/REQ_VENTAS.md` (contexto de caja) |
