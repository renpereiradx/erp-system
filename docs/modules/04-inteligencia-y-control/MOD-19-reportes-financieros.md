# MOD-19 · Reportes financieros y libros de IVA

> **En una frase:** el dueño y su contador obtienen resultado, flujo de caja, IVA y libros de
> compras/ventas sin reconstruir el mes en Excel — **sin que eso sea contabilidad**.
>
> **Edición:** **BI Premium** · **Madurez:** Operativo (con límites contables)
> **Rutas:** `/dashboard/financial-summary`, `/finance/profit-and-loss`,
> `/finance/analytical-cash-flow`, `/finance/tax-management`, `/finance/legal-books`
> **Permisos:** `reports:read` + entitlement `bi`
> **Evidencia principal:** `business_management/internal/analytics/`,
> `erp-webapp/src/pages/finance/`

---

## 1. Qué es y para qué sirve

Es el cierre económico del mes, en pantallas:

- **Estado de resultados:** ventas netas, costo, utilidad bruta y margen.
- **Flujo de caja:** entradas y salidas, con versión analítica.
- **IVA:** reporte del período, por rango y mensual; prorrateo con historial.
- **Libros de IVA:** ventas y compras con timbrado, RUC, bases e IVA.
- **Márgenes, salud financiera y comparación de períodos.**

> **Advertencia conceptual:** esto **no es contabilidad general**. No hay asientos, libro
> diario, mayor ni balance general. Los reportes se derivan de ventas, compras y movimientos
> de caja. La contabilidad formal la lleva el contador; el sistema le entrega los libros de
> IVA y los reportes de gestión.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Dueño | Revisa resultado, caja y salud del mes. |
| Contador | Descarga libros de IVA y revisa el prorrateo. |
| Administración | Controla gastos, flujo y comparación de períodos. |

Se usa en el cierre mensual, en la presentación de IVA y en la reunión de resultados.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Estado de resultados | Ventas netas, costo, utilidad bruta y margen. | `analytics/http/routes.go:166-167` |
| Flujo de caja | Entradas y salidas del período. | `routes.go:168-169` |
| Flujo de caja analítico | Detalle por concepto/movimiento. | `routes.go:168-169`; `AnalyticalCashFlowPage` |
| IVA del período | Reporte de IVA con y sin rango. | `routes.go:170-172` |
| IVA mensual | Reporte mes a mes. | `routes.go:172` |
| Libro de ventas | Comprobantes, timbrado, RUC, bases e IVA. | `routes.go:173-174`; `LegalBooksPage.tsx:192-275` |
| Libro de compras | Ídem del lado compras. | `routes.go:175-176` |
| Márgenes | Reporte de márgenes de ganancia. | `routes.go:177` |
| Resumen de impuestos y anual | Totales fiscales del período/año. | `routes.go:178-180` |
| Salud financiera | Score 0-100 con ratios (current, quick, margen neto, capital de trabajo). | `analytics_financial_repo.go:1097-1163` |
| Comparación de períodos | Variación contra el período anterior. | `routes.go:183` |
| Prorrateo de IVA | Cálculo por período, detalle e historial. | `routes.go:186-190` |
| Columnas fiscales en libros | CDC, estado SIFEN, estado de pago y desglose 10/5/exento. | `LegalBooksPage.tsx:192-275` |

---

## 4. Cómo se ve en la práctica

1. El dueño abre **Resumen financiero** y revisa ventas, utilidad y caja.
2. Entra a **Estado de resultados** y compara con el mes anterior.
3. El contador abre **Libros legales**, elige el período y descarga/consulta ventas y compras.
4. En **Gestión de IVA** revisa el período y el prorrateo (si aplica).
5. En **Flujo de caja** mira si alcanza para los pagos.
6. Si hay diferencias, revisa los egresos de caja y las compras.

---

## 5. Reglas de negocio que afectan al cliente

- **Los reportes se derivan de la operación**, no de asientos contables.
- **Los gastos operativos salen de egresos de caja** con categorías fijas (servicios,
  insumos, otros, salarios, alquiler). Si no se cargan, el resultado queda inflado.
- **El prorrateo de IVA se calcula y se guarda por período**, con historial.
- **El health score es un indicador relativo**, no una calificación crediticia.
- **Los libros son de IVA compras/ventas**, no libros societarios ni balance fiscal firmable.
- **No hay cierre contable bloqueante.**

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **No es contabilidad general** | Sin asientos, diario, mayor, balance general ni estado patrimonial. |
| **Sin multi-ejercicio** | No hay saldos de apertura ni cierre por ejercicio. |
| **Sin cierre contable** | No bloquea el período ni genera asientos de ajuste. |
| **Gastos dependen de carga manual** | Si no se cargan egresos, el neto no refleja la realidad. |
| **Sin export a sistema contable** | No verificado que exista un formato estándar. |
| **Sin declaración de IVA automática** | El sistema reporta; la declaración la hace el contador. |
| **Sin retenciones/percepciones** | No existen. |
| **Libros no son societarios** | Son libros de IVA. |
| **Todo requiere BI** | Sin pack, los endpoints dan 403. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"El contador me pide los libros y armo Excel."* → libros de ventas/compras con datos
  fiscales.
- *"No sé si el mes cerró bien."* → P&L, flujo y salud financiera.
- *"El IVA prorrateado lo calculo a mano."* → período de prorrateo con historial.
- *"No sé cuánto me queda después de los gastos."* → resultado y flujo.

---

## 8. Ángulos de comunicación seguros

1. **"El cierre del mes en pantallas, no en planillas."**
2. **"Los libros de IVA listos para tu contador."** *(aclarar: requieren BI Premium)*
3. **"Sabés si el mes cerró con margen o solo con movimiento."**
4. **"El IVA prorrateado queda calculado y con historial."**
5. **"Tu contador recibe datos, no un Excel armado a mano."**

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Contabilidad completa / asientos / balance general" | No existe. | "Reportes de gestión y libros de IVA." |
| "Reemplaza al contador" | El contador sigue siendo necesario. | "Le entrega datos y libros al contador." |
| "Cierre contable auditado" | No hay cierre contable. | "Reportes del período." |
| "Declaración de IVA automática" | No existe. | "Reporte de IVA para declarar." |
| "Exporta a tu sistema contable" | No verificado. | "Consulta y libros en pantalla." |
| "Libros societarios / balance fiscal" | No existen. | "Libros de IVA compras/ventas." |

---

## 10. Prueba en demo

1. Mostrar el estado de resultados del mes.
2. Abrir el libro de ventas con CDC y estado SIFEN.
3. Mostrar el reporte de IVA y el prorrateo.
4. Mostrar el flujo de caja y la comparación de períodos.
5. Aclarar que no es contabilidad y que los gastos dependen de la carga en caja.

**Qué no intentar:** balance general, asientos, declaración automática, export contable.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Rutas | `business_management/internal/analytics/http/routes.go:163-190` |
| Repositorio financiero | `business_management/internal/platform/postgres/analytics_financial_repo.go` |
| Prorrateo | `analytics/http/routes.go:186-190` |
| Pantallas | `erp-webapp/src/pages/finance/` |
| Requerimiento | `docs/requirements/REQ_BIPACK_LICENCIAMIENTO_BI.md` |
