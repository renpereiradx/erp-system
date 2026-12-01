# MOD-18 · BI y centro de notificaciones

> **En una frase:** el pack BI convierte la operación en tableros, analíticas y pronósticos
> para decidir con datos; la campana resume lo que requiere atención hoy.
>
> **Edición:** **BI Premium** (no existe en Core) · **Madurez:** Operativo, con módulos
> Parciales (pagos y rentabilidad neta)
> **Rutas:** `/dashboard`, `/sales-analytics/*`, `/purchase-analytics/*`,
> `/payments-analytics/*`, `/inventory-analytics/*`, `/profitability/*`, `/receivables/*`,
> `/payables/*`, `/bi/pronosticos/*` · **Permisos:** `dashboard:read`, `analytics:read`,
> `reports:read`, `receivables:read`, `payables:read` + entitlement `bi`
> **Evidencia principal:** `business_management/internal/analytics/`,
> `erp-webapp/src/features/bi-dashboard/`, `internal/notification/`

---

## 1. Qué es y para qué sirve

Es la capa que responde **"¿cómo va el negocio?"** sin exportar a Excel. Se compone de:

1. **Dashboard ejecutivo:** ventas, compras, utilidad, inventario y alertas.
2. **Analítica de ventas:** productos, categorías, clientes, vendedores, medios de pago,
   horarios y comparación de períodos.
3. **Analítica de compras:** proveedores, productos, categorías, compradores y comparación
   de precios.
4. **Analítica de pagos:** registros de cobro/pago por moneda y medio (módulo acotado).
5. **Analítica de inventario:** rotación, ABC, stock muerto, reposición y antigüedad.
6. **Rentabilidad:** producto, cliente, categoría y vendedor.
7. **Carteras:** CxC y CxP con aging, vencidos y prioridades.
8. **Centro de notificaciones:** campana con stock, cobros, presupuestos, caja y tipos de
   cambio.

> **Frescura:** los tableros usan caché de 60 segundos (y 120 s en algunos agregados). No es
> "tiempo real"; es "al día". Decirlo así evita una promesa que el producto no cumple.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Dueño | Resumen del día/semana/mes, utilidad, alertas y cartera. |
| Gerente / encargado | Ventas por vendedor, stock crítico, descuentos y compras. |
| Comprador | Precios de proveedores, concentración y reposición. |
| Administración | Aging de CxC/CxP, flujo de caja y capacidad de pago. |

Se usa al abrir el día (dashboard), en la reunión semanal (ventas/rentabilidad) y antes de
comprar o pagar (inventario/CxP).

---

## 3. Capacidades verificadas

### 3.1 Dashboard

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Resumen ejecutivo | Ventas + ticket, compras, utilidad bruta con margen y valor de inventario. | `features/bi-dashboard/components/SummaryCards.tsx:12-79` |
| 18 KPIs en 5 grupos | Ventas, inventario, finanzas, clientes y presupuestos. | `KpiGroupsPanel.tsx:5-45` |
| Períodos calendario | Hoy, semana, mes y año calendario (no ventanas móviles). | `models/dashboard.go:342-345` |
| Comparación contra período anterior | Muestra dirección y variación. | `hooks/useDashboardQueries.ts:58-69` |
| 5 alertas con severidad | Sin stock, stock bajo, margen negativo, CxC vencidas, presupuestos por vencer. | `analytics_dashboard_repo.go:1526-1635` |
| Top de productos | Ordena por ingreso o ganancia. | `hooks/useDashboardQueries.ts:97-131` |
| Heatmap de ventas | Últimas 4/8/12 semanas, con picos y valles. | `store/useDashboardStore.ts:14` |
| Actividad reciente | Ventas, compras, pagos y ajustes. | `analytics/http/routes.go:123` |
| Aviso de datos parciales | Si un agregado falla, muestra banner en vez de romper. | `pages/dashboard/DashboardPage.tsx:28-40` |

### 3.2 Analítica de ventas

| Capacidad | Evidencia |
|:--|:--|
| Performance, tendencias y comparación de períodos | `analytics/http/routes.go:213-249` |
| Por categoría, producto, cliente, vendedor y medio de pago | `routes.go:220-240` |
| Por hora y día de semana; heatmap y velocidad | `routes.go:241-249` |
| Top/bottom productos | `routes.go:235` |
| Reporte de descuentos por usuario y línea | `routes.go:197-200` |
| Drill-down: compradores de un producto y productos de un cliente | `routes.go:205-208` |

### 3.3 Analítica de compras

| Capacidad | Evidencia |
|:--|:--|
| KPIs con comparación vs ventana previa | `routes.go:257-288` |
| Tendencias, por categoría, producto, proveedor, comprador, medio, hora y día | `routes.go:257-288` |
| Comparación de ventanas de compra | `routes.go:285` |
| Precios por proveedor (último, promedio ponderado, mínimo) | `REQ_BIPACK:191` |
| Drill-down proveedor ↔ producto | `routes.go:283-284` |

**Criterio contable:** las compras se computan sobre órdenes **COMPLETED en moneda base**;
las PENDING van aparte y las de otra moneda se excluyen informando el conteo.

### 3.4 Analítica de inventario y rentabilidad

| Capacidad | Evidencia |
|:--|:--|
| Niveles de stock, días de stock, rotación y ABC | `routes.go:299-321` |
| Stock muerto, reposición sugerida y antigüedad | `routes.go:299-321` |
| Movimientos y pronóstico de stock | `routes.go:299-321` |
| Rentabilidad por producto, cliente, categoría y vendedor | `routes.go:326-339` |
| Tendencias de rentabilidad y ROI/capital de trabajo | `analytics_profitability_repo.go:88-113` |

### 3.5 Carteras (CxC/CxP)

| Capacidad | Evidencia |
|:--|:--|
| Aging en 4 tramos (0-30/31-60/61-90/+90) | `analytics_receivables_repo.go:202-210`; `analytics_payables_repo.go:193-200` |
| Vencidos, top deudores/proveedores | `routes.go:130-148` |
| Recordatorios priorizados (lista, no envío) | `routes.go:133-134`, `:152-153` |
| Riesgo por cliente y análisis por proveedor | `routes.go:137`, `:158` |
| Proyección de caja y capacidad de pago | `routes.go:156-157` |

### 3.6 Centro de notificaciones

| Capacidad | Evidencia |
|:--|:--|
| 6 tipos con severidad y link | `notification/domain.go:10-30` |
| Cálculo on demand contra datos vivos | `notification/service.go:51-62` |
| Recibos de lectura por usuario | `service.go:105-121` |
| Orden: no leídas → severidad → urgencia | `service.go:175-186` |
| Tope de 50 ítems visibles | `service.go:20-26` |

Tipos: sin stock (crítico), stock bajo (<5), CxC vencida, presupuesto a 3 días, caja abierta
de día previo y tipo de cambio faltante.

---

## 4. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **No es tiempo real** | Caché de 60 s (y 120 s en algunos agregados). |
| **Umbrales fijos** | Stock bajo = 5, sobre-stock = 15, presupuestos a 3 días; no configurables. |
| **Sin widgets armables** | Pantallas fijas; no hay drag & drop ni filtros guardados. |
| **Sin export PDF/Excel del dashboard** | No hay export desde el tablero. |
| **Sin comparación sucursal A vs B** | Hay vista por sucursal; la comparación directa no está. |
| **Pagos es acotado** | 2 endpoints y 1 pantalla; sin conciliación bancaria ni arqueo por terminal. |
| **Rentabilidad neta depende de datos manuales** | Los gastos operativos salen de egresos de caja; si no se cargan, el neto = bruto. |
| **Sub-reportes de rentabilidad son margen bruto** | Los gastos no se prorratean por producto/cliente. |
| **CxC/CxP sin multi-moneda consolidada** | El aging suma montos sin convertir. |
| **Sin scoring crediticio** | No hay puntaje persistido ni bloqueo automático. |
| **Notificaciones sin canales** | No hay email, push, SMS ni WhatsApp. |
| **Sin alertas configurables** | No se elige umbral ni se silencia un tipo. |
| **Sin drill a asiento contable** | No hay contabilidad de doble partida. |

---

## 5. Reglas de negocio que afectan al cliente

- **El BI exige licencia.** Sin pack no hay dashboard ni analítica; los endpoints responden
  403 `MODULE_NOT_LICENSED`.
- **El entitlement se evalúa antes del permiso.** Un 403 de licencia no se confunde con falta
  de permiso.
- **El admin ve consolidado; los demás, su sucursal.** El admin puede omitir `branch_id`; los
  demás reciben 400 si no tienen contexto.
- **Las compras excluyen otra moneda y lo informan.** No se suman montos sin convertir.
- **La semana de ventas es rolling (7 días)**; el dashboard usa períodos calendario.
  Distinto criterio, distinta pregunta.
- **La campana no envía nada.** Solo muestra y marca leído.

---

## 6. Dolores que resuelve (voz de cliente)

- *"Sé que vendí, pero no sé si gané."* → utilidad bruta y margen al lado de la venta.
- *"Me entero del faltante cuando el cliente lo pide."* → alerta de stock y campana.
- *"Cada sucursal me cuenta su versión."* → consolidado del dueño y vista por local.
- *"No sé qué proveedor me está cargando el precio."* → comparación de precios.
- *"Tengo plata dormida en el depósito."* → stock muerto, ABC y antigüedad.
- *"No sé a quién cobrarle primero."* → aging y recordatorios priorizados.

---

## 7. Ángulos de comunicación seguros

1. **"De 'vendimos más o menos' a 'este producto, en esta sucursal, esta vendedora'."**
2. **"Sabés qué deja margen y qué solo hace volumen."**
3. **"El stock crítico te avisa antes de que el cliente lo pida."**
4. **"Antes de comprar, mirá qué rota y qué está dormido."**
5. **"La campana te resume el día en una pantalla."**

---

## 8. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Tiempo real / en vivo" | Hay caché de 60 s. | "Actualizado al minuto" o "al día". |
| "IA / machine learning" | Los pronósticos son estadísticos; ver MOD-20. | "Pronósticos estadísticos." |
| "KPIs y alertas configurables" | Umbrales fijos. | "Indicadores y alertas del sistema." |
| "Comparación entre sucursales" | No está implementada. | "Vista por sucursal y consolidado del dueño." |
| "Conciliación bancaria / de pagos" | No existe. | "Registro de pagos; conciliación externa." |
| "Rentabilidad neta por producto" | Por entidad es margen bruto. | "Margen bruto por producto; neto a nivel general." |
| "Recordatorios automáticos" | La lista prioriza; no envía. | "Priorización de cobros y pagos." |
| "Exportá el dashboard a Excel/PDF" | No existe. | "Pantallas de análisis; export CSVs puntuales." |

---

## 9. Prueba en demo

1. Dashboard: resumen, KPIs y alertas.
2. Ventas: top productos, vendedor y comparación de períodos.
3. Compras: precios por proveedor.
4. Inventario: stock muerto y ABC.
5. Rentabilidad: producto y vendedor.
6. Cartera: aging y vencidos.
7. Campana: mostrar una notificación y marcarla leída.

**Qué no intentar:** tiempo real, widgets configurables, comparación A/B de sucursales,
conciliación bancaria.

---

## 10. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Rutas BI | `business_management/internal/analytics/http/routes.go` |
| Dashboard | `business_management/internal/platform/postgres/analytics_dashboard_repo.go` |
| Ventas/compras | `analytics_sales_*.go`, `analytics_purchase_*.go` |
| Inventario/rentabilidad | `analytics_inventory_repo.go`, `analytics_profitability_repo.go` |
| Notificaciones | `business_management/internal/notification/` |
| Frontend | `erp-webapp/src/features/bi-dashboard/`, `pages/*-analytics/` |
| Requerimiento | `docs/requirements/REQ_BIPACK_LICENCIAMIENTO_BI.md` |
