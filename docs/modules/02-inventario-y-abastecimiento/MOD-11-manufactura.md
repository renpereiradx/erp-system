# MOD-11 · Manufactura

> **En una frase:** el sistema registra insumos, recetas y lotes de producción, y suma al
> stock el producto terminado; el consumo de insumos **se registra aparte**, no se descuenta
> solo.
>
> **Edición:** Core · **Madurez:** Parcial
> **Rutas:** `/manufactura` (pestañas Insumos / Recetas / Producción) · **Permisos:**
> `manufacturing:read`, `manufacturing:write`
> **Evidencia principal:** `business_management/internal/manufacturing/`,
> `database/migrations/20261004111404_*`, `erp-webapp/src/features/manufacturing/`

---

## 1. Qué es y para qué sirve

Manufactura sirve para negocios que **producen** lo que venden: una panadería, una cantina,
un taller de armado, una cocina. Permite:

1. **Cargar insumos** (materias primas) con su costo.
2. **Definir una receta** por producto: cuánto insumo lleva cada unidad.
3. **Registrar un lote de producción**: cuántas unidades se hicieron y a qué costo.
4. **Sumar el producto terminado al stock**.
5. **Ver reportes** de compras de insumos, producción y rentabilidad.

> ⚠️ **Lo más importante para no mentir:** hoy el sistema **no descuenta automáticamente los
> insumos** al producir ni "explota" la receta. La producción suma stock del producto
> terminado; el consumo de insumos se registra como un movimiento aparte (si el negocio lo
> hace). Por eso **no se puede prometer** "el sistema descuenta los ingredientes solo".

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Encargado de producción | Define recetas, registra lotes y controla insumos. |
| Depósito | Compra y descuenta insumos, controla stock. |
| Dueño | Revisa costos y rentabilidad de lo producido. |

Se usa al inicio del día (producción planificada), al cerrar un lote y en la revisión de
costos.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Insumos con costo y proveedor | Sabe cuánto cuesta la materia prima y a quién se le compra. | `internal/manufacturing/service.go` |
| Compra de insumos | Registra la compra y actualiza el costo. | `internal/manufacturing/http/routes.go` |
| Receta por producto | Define cantidad de cada insumo por unidad producida. | `service.go:168-189` |
| Costo estimado de receta | Costo promedio de compra × receta. | `service.go:192-202` |
| Producción manual con lote | Registra cuántas unidades se hicieron y a qué costo. | `routes.go:34-35` |
| Alta de stock del terminado | El producto producido suma stock. | Migración `20261004111404:56-57` |
| Reportes de compras de insumos | Historial y totales de compras. | `routes.go:40-44` |
| Reporte de producción | Lotes, cantidades y costos. | `routes.go:40-44` |
| Rentabilidad de producidos | Compara costo y precio de venta. | `routes.go:40-44` |
| Restricción por tipo de producto | Solo productos PHYSICAL o PRODUCTION. | Migración `20261004111404:56-57` |

---

## 4. Cómo se ve en la práctica

1. Se cargan los **insumos** (harina, aceite, envases) con su costo.
2. Se define la **receta** del producto: por cada unidad, X gramos de harina, Y de aceite.
3. El sistema calcula un **costo estimado** de la receta.
4. Se registra un **lote de producción**: "se hicieron 200 empanadas".
5. Se ingresa el costo del lote (manual).
6. El sistema **suma 200 al stock del producto terminado**.
7. El consumo de insumos se registra como movimiento de stock aparte, si el negocio lo
   controla.
8. Los reportes muestran compras, producción y rentabilidad.

---

## 5. Reglas de negocio que afectan al cliente

- **La producción no consume insumos automáticamente.** El stock del terminado sube; el de
  los insumos no baja solo.
- **El costo del lote se carga a mano.** No se calcula desde la receta al producir.
- **La receta es informativa para el costo estimado**, no una fórmula de descuento.
- **Solo productos PHYSICAL o PRODUCTION** pueden producirse.
- **No hay órdenes de producción** ni planificación de capacidad.
- **No hay kits/combos** que se vendan como un paquete con descuento de componentes.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **No descuenta insumos** | La producción solo suma el terminado; el consumo es manual. |
| **No explota la receta** | No convierte automáticamente la receta en movimientos de insumos. |
| **Costo manual** | El costo del lote no se calcula solo desde la receta. |
| **Sin órdenes de producción** | No hay planificación, capacidad ni estados de orden. |
| **Sin kits/combos en venta** | No se vende un "pack" que descuente componentes. |
| **Sin trazabilidad de lote/serie** | No se trackea qué lote se vendió. |
| **Sin control de mermas** | No hay registro específico de desperdicio. |
| **Sin multi-etapa** | No hay productos intermedios ni sub-recetas. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"No sé cuánto me cuesta producir una empanada."* → receta + costo estimado.
- *"Produzco y el stock del terminado no queda registrado."* → lote de producción que suma
  stock.
- *"Compro insumos y no sé a qué producto van."* → receta por producto.
- *"No sé si lo que produzco deja ganancia."* → reporte de rentabilidad de producidos.

---

## 8. Ángulos de comunicación seguros

1. **"Definí la receta y sabé cuánto cuesta producir."** Ángulo de costos.
2. **"Registrá el lote y el producto terminado entra al stock."** Ángulo de inventario.
3. **"Comprá insumos y controlá su costo."** Ángulo de abastecimiento.
4. **"Mirá la rentabilidad de lo que producís."** Ángulo de decisión.

> **Nunca** usar el ángulo "el sistema descuenta los ingredientes solo". No es lo que hace
> hoy.

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Descuenta los ingredientes automáticamente" | La producción solo suma el terminado; el consumo de insumos es manual. | "Registrá la producción y el consumo de insumos por separado." |
| "Arma kits/combos" | No existe venta por kit ni explosión de componentes. | "Receta y producción de un producto terminado." |
| "Costeo automático por receta" | El costo del lote se carga a mano; la receta da un estimado. | "Costo estimado de receta y costo manual del lote." |
| "Órdenes de producción y planificación" | No existen. | "Registro de lotes producidos." |
| "Control de mermas y trazabilidad por lote" | No existen. | "Producción por lote, sin trazabilidad de venta." |
| "Multi-etapa / sub-recetas" | No existe. | "Receta simple por producto." |

> **Corrección urgente de material existente:** `docs/sales/GUIA_VENTAS.md` §5 y los
> carruseles de marketing afirman que el sistema "descuenta los ingredientes". Esa frase es
> falsa con el código actual y debe corregirse antes de reutilizar esas piezas. Ver
> [`../../marketing/05-checklist-veracidad.md`](../../marketing/05-checklist-veracidad.md).

---

## 10. Prueba en demo

1. Mostrar un insumo con costo y una receta por producto.
2. Mostrar el costo estimado de la receta.
3. Registrar un lote de 200 unidades.
4. Mostrar cómo el stock del producto terminado sube.
5. **No mostrar** que los insumos bajan solos (no ocurre).
6. Mostrar el reporte de producción y rentabilidad.

**Qué no intentar:** producción que descuenta insumos, kits, órdenes de producción.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Dominio | `business_management/internal/manufacturing/domain.go` |
| Servicio | `business_management/internal/manufacturing/service.go` |
| Rutas | `business_management/internal/manufacturing/http/routes.go` |
| Migración de producción | `database/migrations/20261004111404_*` |
| Pantalla | `erp-webapp/src/features/manufacturing/` |
| Documentación de API | `erp-webapp/docs/api/MANUFACTURING_API.md` |
