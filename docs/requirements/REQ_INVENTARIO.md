# REQ_INVENTARIO — Inventario y stock: toma de inventario físico

Módulo: Inventario (`internal/inventory` backend · `src/features/inventory-takes` frontend)
Versión: 1.1 — 2026-12-17 (toma de inventario con aplicación de stock al cierre, v1.18.0)
Estado: Implementado — v1.18.0
Plan de implementación: `business_management/conductor/PLAN_INVENTORY_TAKES_BACKEND_2026-12-15.md` · `erp-webapp/conductor/PLAN_INVENTORY_TAKES_FRONTEND_2026-12-15.md`

---

## 1. Ficha

| Campo | Valor |
|:--|:--|
| Módulo | Inventario y stock — conteo físico |
| Código | INV |
| Edición | Core |
| Versión del documento | 1.1 |
| Estado | Implementado — v1.18.0 |
| Fecha | 2026-12-17 |
| Fuentes | Decisión del owner (2026-12-15): *«hay que listar los no contados pero no obligar a nada, el usuario decide»* y *«aplicar stock al cerrar la toma»* |
| Implementación | `internal/inventory/take_service.go`, `internal/platform/postgres/take_repo.go`, migraciones `create_inventory_takes`, `inventory_take_close_zero_counted`, `inventory_take_close_zero_decision_counted` e `inventory_takes_timestamptz`; frontend `/inventario-fisico` |

## 2. Resumen ejecutivo

El conteo físico de un negocio se hace estante por estante y, muchas veces, con varias
personas a la vez. Hasta ahora el sistema solo aceptaba una lista suelta de productos contados
y ajustaba el stock en ese mismo instante: los productos que nadie contaba quedaban igual,
sin aviso, y no había forma de saber que faltaban.

Ahora existe la **toma de inventario**: se abre una por sucursal, cada persona guarda sus
conteos de estante dentro de ella, y el sistema muestra en vivo cuántos productos se contaron
y cuáles faltan. El stock **no cambia hasta que alguien cierra la toma**. En ese momento el
sistema lista los productos sin contar y es la persona quien decide qué hacer con cada uno:
contarlo, llevarlo a cero o dejarlo como está.

## 3. Cómo funciona — guía no técnica

**Términos.** La **toma** es el inventario completo de una sucursal (uno solo abierto a la vez).
Cada **conteo** es lo que una persona cargó de un estante o zona.

**Ejemplo: 100 productos, 85 contados.**

1. El encargado abre la toma de la sucursal.
2. Ana cuenta el estante A y guarda un conteo con 40 productos. Berto guarda otro con 45.
   Otros dos compañeros guardan conteos de otros estantes al mismo tiempo. Guardar un conteo
   no cambia el stock: la caja sigue vendiendo con normalidad.
3. La toma muestra el avance: *85 de 100 contados*, y la lista **Sin contar** con los 15 que
   faltan. Se puede buscar por nombre o código y filtrar por categoría o por «solo con stock».
4. Antes de cerrar, se puede revisar la lista de **Diferencias**: qué dice el sistema, cuánto
   se contó y cuánto va a quedar.
5. Al cerrar, la persona decide por cada producto sin contar: **contarlo ahí mismo**,
   **llevarlo a cero** o **no hacer nada**. Cerrar siempre está permitido, pero la
   confirmación dice cuántos quedaron sin contar y conservan el stock del sistema.
6. Al confirmar, el sistema aplica todos los cambios de una sola vez y la toma queda cerrada.

**Una marca de cero que llegó tarde.** Dos personas trabajan sobre la misma lista: una marca
un producto para llevarlo a cero y, mientras tanto, otra lo cuenta. Vale lo contado. Al cerrar,
la marca se ignora para ese producto y el cierre sigue.

**Si el negocio sigue vendiendo durante el conteo.** Cada línea guarda cuánto decía el sistema
en el momento en que se contó. La diferencia se calcula contra ese valor y se aplica sobre el
stock actual, así una venta o compra registrada en el medio no altera el resultado.

**Un producto en dos estantes.** Si el mismo producto aparece en dos conteos, las cantidades
se suman. No se pisa un conteo con el otro.

**Un error de tipeo.** Mientras la toma está abierta se puede cambiar la cantidad de una
línea, borrarla o anular un conteo entero. Al cerrar, todo queda en solo lectura.

## 4. Alcance

**Dentro**

- Abrir, consultar y anular tomas (una abierta por sucursal).
- Guardar conteos con nombre libre («Estante A», «Depósito») sin tocar el stock.
- Avance en vivo, lista de productos sin contar con búsqueda y filtros.
- Lista de diferencias para revisar antes de cerrar.
- Cierre con aplicación atómica del stock y decisiones sobre los no contados.
- Corrección de líneas y anulación de conteos mientras la toma está abierta.
- Historial de tomas con estado, avance y responsables.

**Fuera**

- Maestro de ubicaciones (estantes, góndolas, pasillos) y stock por ubicación.
- Conteo por unidad distinta a la base (cajas, paquetes): las cantidades van en unidad base.
- Hoja de conteo impresa y conteo cíclico programado.
- Aprobación de cierre por un superior.
- Estadísticas comparadas entre varias tomas (el reporte de discrepancias existente en
  *Movimientos de Stock* cubre las diferencias por producto).

## 5. Actores

| Actor | Qué hace |
|:--|:--|
| Encargado de depósito | Abre la toma, cuenta estantes, cierra la toma |
| Contadores (varios, en paralelo) | Guardan sus propios conteos dentro de la toma |
| Dueño | Consulta el avance y el historial de tomas |
| Cajero / vendedor | Sigue vendiendo durante la toma; el stock no cambia hasta el cierre |

## 6. Requerimientos funcionales

| ID | Requerimiento | Prioridad | Estado | Verificación |
|:--|:--|:--|:--|:--|
| RF-INV-001 | Abrir una toma por sucursal; solo puede haber una abierta por sucursal. | Obligatorio | Implementado | `tests/integration/inventory_take_test.go` |
| RF-INV-002 | Guardar un conteo (nombre libre + líneas producto/variante/cantidad) sin modificar el stock. | Obligatorio | Implementado | idem + `take_service_test.go` |
| RF-INV-003 | Varios usuarios guardan conteos en la misma toma en paralelo sin chocar. | Obligatorio | Implementado | idem |
| RF-INV-004 | Un producto contado en dos conteos de la misma toma suma cantidades. | Obligatorio | Implementado | idem |
| RF-INV-005 | La toma muestra en vivo cuántos productos se esperan, cuántos se contaron y la lista de los no contados. | Obligatorio | Implementado | idem + `InventoryTakeDetail.page.test.tsx` |
| RF-INV-006 | La lista de no contados filtra por texto (nombre, código, código de barras), por categoría (incluidas subcategorías) y por «solo con stock». | Obligatorio | Implementado | idem |
| RF-INV-007 | Con la toma abierta se puede cambiar la cantidad de una línea, borrar una línea y anular un conteo; con la toma cerrada todo es de solo lectura. | Obligatorio | Implementado | `tests/integration/inventory_take_test.go` |
| RF-INV-008 | Antes de cerrar se puede revisar la lista de diferencias: stock al contar, contado, diferencia, stock actual y stock resultante. | Obligatorio | Implementado | idem |
| RF-INV-009 | Cerrar la toma aplica todas las diferencias en un solo paso: o se aplican todas o ninguna. | Obligatorio | Implementado | idem |
| RF-INV-010 | Sobre cada producto no contado se puede: contarlo en el momento, llevarlo a cero o no hacer nada. | Obligatorio | Implementado | idem + `useInventoryTakes` tests |
| RF-INV-011 | Cerrar siempre está permitido; la confirmación informa cuántos productos sin contar conservan el stock del sistema. | Obligatorio | Implementado | `CloseTakeModal` test |
| RF-INV-012 | Ventas, compras o transferencias registradas durante la toma no alteran el resultado del conteo. | Obligatorio | Implementado | `tests/integration/inventory_take_test.go` |
| RF-INV-013 | Anular una toma abierta no deja ningún cambio de stock; los conteos quedan para consulta y la toma registra quién la anuló y cuándo. | Obligatorio | Implementado | idem + `InventoryTakeDetail.page.test.tsx` |
| RF-INV-014 | El historial lista las tomas con estado, avance y responsables. | Deseable | Implementado | `InventoryTakes.page.test.tsx` |
| RF-INV-015 | Un producto contado que no tenía fila de stock en la sucursal queda con la cantidad contada al cerrar. | Deseable | Implementado | `tests/integration/inventory_take_test.go` |
| RF-INV-016 | Un producto marcado para llevar a cero que después aparece en un conteo queda con lo contado: la marca se ignora y el cierre no se bloquea. | Obligatorio | Implementado | `TestInventoryTake_StockAppliedOnClose` |
| RF-INV-017 | Cada conteo guarda quién lo hizo y la fecha y hora reales en que se guardó. | Obligatorio | Implementado | `TestInventoryTake_ZeroDecisionAndCountTime` |

## 7. Requerimientos no funcionales

| ID | Requerimiento | Prioridad | Estado | Verificación |
|:--|:--|:--|:--|:--|
| RNF-INV-001 | El cierre es una sola transacción de base de datos, con bloqueo de las filas de stock afectadas. | Obligatorio | Implementado | `inventory_take_close` (migración) |
| RNF-INV-002 | El cierre nunca deja stock negativo: si el stock bajó durante la toma y la diferencia ya no entra, el producto queda en 0 y el aviso se informa al cerrar. | Obligatorio | Implementado | `tests/integration/inventory_take_test.go` |
| RNF-INV-003 | Cada toma pertenece a una sucursal; la lista de no contados y los ajustes solo alcanzan esa sucursal. | Obligatorio | Implementado | idem |
| RNF-INV-004 | Consultas con `inventory:read`; abrir, contar, corregir, cerrar y anular con `inventory:write`. | Obligatorio | Implementado | `rbac_catalog_drift_test.go` |
| RNF-INV-005 | Cada cambio de stock deja un movimiento tipo `INVENTORY` con usuario, motivo y referencia a la toma. | Obligatorio | Implementado | `tests/integration/inventory_take_test.go` |
| RNF-INV-006 | El borrador del conteo en curso se conserva por operador y por toma en el navegador, con versión de esquema. | Deseable | Implementado | `useInventoryTakeDraftStore.store.test.ts` |

## 8. Reglas de negocio

| ID | Regla | Motivo |
|:--|:--|:--|
| RN-INV-001 | **El stock se aplica al cerrar la toma**, no al guardar cada estante. | Decisión del owner (2026-12-15). Un producto en dos estantes se pisaba en el segundo conteo y podía bloquear una venta por stock insuficiente; con el cierre único las cantidades se suman y se revisan antes de aplicar. |
| RN-INV-002 | **Listar los no contados sin obligar a nada**: la persona decide por cada uno. | Decisión del owner (2026-12-15). |
| RN-INV-003 | «Todos los productos» = las filas de stock de la sucursal de productos activos que no son servicios, por producto y variante, **incluidos los de stock 0**. | Los de stock 0 son justo los que el sistema ya perdió y el conteo recupera. |
| RN-INV-004 | La línea base de un producto es el stock del sistema en el momento de su **primer** conteo dentro de la toma. | Hace que el resultado no dependa de lo que se vendió o compró durante la toma. |
| RN-INV-005 | No hay maestro de estantes: el nombre del conteo es texto libre. | El stock del sistema no se lleva por ubicación; un maestro sería dato que nadie mantendría. |
| RN-INV-006 | Las cantidades se cuentan en la unidad base del producto. | Simplifica la carga; la conversión de unidades queda fuera de esta versión. |
| RN-INV-007 | El contrato heredado `POST /inventory/` (conteo suelto con aplicación inmediata) y `PUT /inventory/{id}` se retiran; las consultas `GET /inventory/*` se conservan. | Dejaban el stock ajustado sin toma ni revisión y eran la causa del comportamiento silencioso que motivó este requerimiento. Ninguna pantalla los usaba. |
| RN-INV-008 | Una marca de «llevar a cero» solo se aplica si el producto sigue sin contar al cerrar; si alguien lo contó después, vale el conteo. | Varias personas deciden sobre la misma lista a la vez: la lista que ve cada una puede estar vieja. Rechazar el cierre dejaba a la persona sin salida, porque la marca no se podía quitar desde la confirmación. |
| RN-INV-009 | «Llevados a cero» cuenta todas las decisiones de cero, también las de productos que ya estaban en 0. | La confirmación previa y el resultado final tienen que decir lo mismo. |

## 9. Preguntas frecuentes

**¿Guardar un conteo cambia el stock?**
No. El stock cambia únicamente al cerrar la toma.

**¿Puedo cerrar con productos sin contar?**
Sí. La confirmación de cierre te dice cuántos quedaron sin contar y que van a conservar el
stock que tenía el sistema.

**¿Qué pasa si un producto estaba en dos estantes?**
Que se sume es lo correcto: si en un estante hay 3 y en otro 4, el sistema queda en 7.

**¿Y si me equivoqué en una cantidad?**
Mientras la toma esté abierta, entrá al conteo, cambiá la cantidad o borrá la línea. Si el
conteo entero está mal, anulalo y contalo de nuevo.

**Conté un producto que el sistema no tenía en esta sucursal. ¿Se pierde?**
No. Al cerrar queda registrado con la cantidad que contaste.

**¿El negocio puede seguir vendiendo durante el conteo?**
Sí. Cada línea recuerda cuánto decía el sistema cuando la contaste y la diferencia se calcula
contra ese valor.

**¿Qué pasa si anulo la toma?**
No queda ningún cambio de stock y la sucursal puede abrir una toma nueva. La toma anulada
sigue en el historial, con sus conteos para consultar y con quién la anuló y cuándo.

**Marqué un producto para llevar a cero y después apareció contado. ¿Se pone en cero?**
No. Vale lo contado: al cerrar, la marca se ignora para ese producto y el cierre sigue.

## 10. Glosario

| Término | Significado |
|:--|:--|
| Toma | El inventario completo de una sucursal; contiene varios conteos. |
| Conteo | Las líneas que una persona cargó de un estante o zona. |
| Línea | Un producto (o variante) con la cantidad contada. |
| Línea base | Stock que el sistema tenía en el momento del primer conteo de ese producto. |
| Universo | El conjunto de productos que se esperan contar en la sucursal. |
| Sin contar | Productos del universo que no aparecen en ningún conteo de la toma. |
| Variante | Una presentación vendible de un producto (talle, color). |
| Unidad base | La unidad en la que el producto lleva su stock. |

## 11. Trazabilidad

- Plan backend: `business_management/conductor/PLAN_INVENTORY_TAKES_BACKEND_2026-12-15.md`
- Plan frontend: `erp-webapp/conductor/PLAN_INVENTORY_TAKES_FRONTEND_2026-12-15.md`
- Ficha de producto: `docs/modules/02-inventario-y-abastecimiento/MOD-06-inventario-y-stock.md`
- Tests: `tests/integration/inventory_take_test.go`, `internal/inventory/take_service_test.go`,
  `src/features/inventory-takes/__tests__/`, `src/pages/__tests__/InventoryTake*.page.test.tsx`

## 12. Historia de cambios

| Versión | Fecha | Cambio | Autor |
|:--|:--|:--|:--|
| 1.0 | 2026-12-15 | Toma de inventario física con aplicación de stock al cierre y decisiones sobre no contados | Owner + agente |
| 1.1 | 2026-12-17 | Cierre tolerante con marca de cero contada después (RN-INV-008); decisión de cero contada siempre (RN-INV-009); fecha real del conteo (RF-INV-017); anulación firmada (RF-INV-013) | Owner + agente |
