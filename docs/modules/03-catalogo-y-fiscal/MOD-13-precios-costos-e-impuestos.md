# MOD-13 · Precios, costos e impuestos

> **En una frase:** cada producto tiene un precio por unidad, un costo con historial y un
> IVA resuelto por jerarquía; el sistema avisa si el margen se rompe.
>
> **Edición:** Core (el reporte de IVA y el prorrateo son BI Premium)
> **Madurez:** Parcial (sin listas de precios ni ajuste masivo real)
> **Rutas:** `/ajustes-precios`, `/ajustes-precios/historial`, `/configuracion/categorias`,
> `/finance/tax-management` (BI) · **Permisos:** `products:read/write`, `products:cost`,
> `reports:read`
> **Evidencia principal:** `business_management/internal/pricing/`, `internal/tax/`

---

## 1. Qué es y para qué sirve

Tres decisiones que van juntas:

1. **Precio:** cuánto se cobra por unidad vendible (caja, metro, kilo, unidad).
2. **Costo:** cuánto costó comprarlo o producirlo, con historial y comparación de proveedores.
3. **Impuesto:** qué IVA corresponde a esa línea, sin calcularlo a mano.

El objetivo es que el precio no se defina "a ojo": que tenga margen, que el costo esté
actualizado y que el IVA salga bien en la factura.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Dueño / encargado | Define precios, revisa márgenes y ajusta costos. |
| Comprador | Actualiza costos al recibir compras. |
| Contador | Revisa IVA, libros y prorrateo (BI). |

Se usa al cambiar una lista de precios, al recibir una compra con costo nuevo y en el cierre
fiscal.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Precio por unidad y variante | El mismo producto puede tener precio por caja, metro o unidad. | `models/product.go:171-178` |
| Ajuste manual con motivo | Cada cambio de precio queda con motivo, usuario y fecha. | `pricing/http/routes.go:69-71` |
| Historial de precios | Se puede ver qué precio tenía y cuándo cambió. | `pricing/http/routes.go:69-71` |
| Tipos de transacción | MANUAL, MARKET, COST, SUPPLIER, PROMOTION, CURRENCY, INITIAL, BULK. | `pricing/domain.go:154` |
| Historial de costos | Último costo, promedio ponderado, tendencia y comparación de proveedores. | `pricing/http/routes.go:49-59` |
| Alertas de margen | LOSS, LOW_MARGIN, HIGH_MARGIN. | `pricing/domain.go:355-360` |
| Margen objetivo por producto | Permite comparar el margen real contra el deseado. | `models/product.go:24` |
| IVA por producto/categoría | La tasa se hereda o se define explícitamente. | `internal/tax/service.go:381-431` |
| Jerarquía de 6 niveles | Línea → precio → producto → clasificación → categoría → default. | `tax/domain.go:376-440` |
| Detección de discrepancia de IVA | Avisa si la línea no coincide con la tasa esperada. | `tax/service.go` |
| Clasificación fiscal | CANASTA, GENERAL, EXENTO, IMPORT, DIGITAL, TURISMO, SELECTIVE. | `tax/domain.go:104-125` |
| Asignación masiva de clasificación | Se puede asignar una clasificación a varios productos. | `tax/http/routes.go:39-41` |

---

## 4. Cómo se ve en la práctica

### Cambio de precio

1. El usuario entra a **Ajustes de Precios**.
2. Busca el producto/unidad y define el nuevo precio.
3. Ingresa el motivo (costo, competencia, promoción, etc.).
4. El sistema guarda el cambio con historial y usuario.
5. Si el margen queda bajo o negativo, aparece una alerta.

### Recepción de compra con costo nuevo

1. Se registra la compra (ver [MOD-09](../02-inventario-y-abastecimiento/MOD-09-compras-y-requisiciones.md)).
2. El costo del producto se actualiza.
3. Si el negocio lo configuró, el precio de venta se recalcula.
4. El margen se compara contra el objetivo.

### IVA

1. La categoría define una tasa por defecto.
2. El producto puede heredarla o tener una clasificación propia.
3. La línea de venta puede sobrescribirla (con control).
4. El sistema valida que la tasa exista y esté vigente.

---

## 5. Reglas de negocio que afectan al cliente

- **El ajuste de precio exige motivo y usuario.** No hay cambio "anónimo".
- **El costo y el margen son datos sensibles.** Solo se exponen con `products:cost`.
- **El IVA se resuelve por jerarquía.** La línea manda; si no, el precio, el producto, la
  clasificación, la categoría y, por último, la tasa por defecto.
- **Solo IVA 10%, 5% y 0%** son válidos para SIFEN en la instalación base.
- **El precio de venta no es por sucursal.** Es del producto/unidad.
- **El ajuste es de a un producto/unidad.** No hay actualización masiva por categoría.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **No hay listas de precios** | No existe "mayorista/minorista" ni precio por cliente. |
| **No hay ajuste masivo real** | `BULK_UPDATE` es una etiqueta de transacción, no un endpoint que actualice todo. |
| **Reporte de IVA y prorrateo en BI** | En Core sin pack, `/financial-reports/*` y `/vat-prorrateo/*` responden 403. |
| **Sin retenciones/percepciones** | No hay IVA de retención ni percepciones. |
| **Sin IVA multi-moneda** | El DE y el cálculo fiscal operan en guaraníes. |
| **Sin precio por sucursal** | El precio es único por producto/unidad. |
| **Sin costeo FIFO/LIFO** | Usa último costo / promedio disponible, no capas. |
| **Sin simulador de precios** | No hay "¿qué pasa si subo 10%?" |

---

## 7. Dolores que resuelve (voz de cliente)

- *"Pongo el precio y no sé si me queda margen."* → margen real + alerta.
- *"No sé cuándo cambió el precio ni por qué."* → historial con motivo.
- *"El IVA de esta categoría lo calculo a mano."* → tasa heredada y jerarquía.
- *"Me enteré de que el proveedor subió el costo cuando ya vendí."* → costo actualizado y
  comparación.

---

## 8. Ángulos de comunicación seguros

1. **"Poné precio con margen, no a ojo."** Ángulo de rentabilidad.
2. **"Cada cambio de precio queda con motivo e historial."** Ángulo de control.
3. **"El IVA se resuelve solo por producto y categoría."** Ángulo fiscal.
4. **"El costo se actualiza cuando recibís la compra."** Ángulo de precisión.

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Listas de precios mayorista/minorista" | No existen. | "Un precio por producto/unidad; descuentos manuales con permiso." |
| "Actualización masiva por categoría" | No hay endpoint masivo. | "Ajuste producto por producto, con historial." |
| "Reporte de IVA incluido en Core" | Requiere pack BI. | "Cálculo de IVA en Core; reporte y prorrateo en BI Premium." |
| "Retenciones y percepciones" | No existen. | "IVA de venta/compra estándar." |
| "Precio por sucursal" | No existe. | "Precio único por producto/unidad." |
| "Costeo FIFO/LIFO" | No existe. | "Último costo / promedio disponible." |
| "Simulador de precios" | No existe. | "Cálculo de margen y alertas." |

---

## 10. Prueba en demo

1. Mostrar un producto con precio por unidad.
2. Cambiar el precio con motivo y mostrar el historial.
3. Mostrar una alerta de margen bajo.
4. Recibir una compra y mostrar el costo actualizado.
5. Mostrar la jerarquía de IVA en una línea de venta.
6. (BI) Abrir el reporte de IVA y el prorrateo.

**Qué no intentar:** listas de precios, ajuste masivo, retenciones, precio por sucursal.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Dominio de precios | `business_management/internal/pricing/domain.go` |
| Rutas | `business_management/internal/pricing/http/routes.go` |
| Impuestos | `business_management/internal/tax/domain.go`, `service.go` |
| Migración de costos | `database/migrations/20260813172325_*` |
| Pantallas | `erp-webapp/src/pages/PriceAdjustment*.jsx`, `pages/finance/TaxManagementPage.tsx` |
