# Inventario y abastecimiento

> **Qué agrupa:** el stock, su movimiento entre locales, la agenda de servicios y todo lo
> que hace que la mercadería esté donde se necesita: compras, pagos a proveedores y
> producción.
>
> **Módulos:** 6 · **Edición:** todos en Core (la analítica de inventario es BI)
> **Madurez:** operativos, con **dos correcciones críticas** que deben respetarse en
> cualquier campaña.

---

## El relato de la familia

El negocio vende, pero para vender necesita tener. Esta familia responde cuatro preguntas:

1. **¿Qué tengo?** → Inventario y stock por sucursal.
2. **¿Dónde está?** → Transferencias entre locales.
3. **¿Qué necesito comprar?** → Compras, requisiciones y cuentas por pagar.
4. **¿Qué produzco?** → Manufactura (insumos, recetas y lotes).

La agenda de reservas entra acá porque comparte el recurso "producto" y el control de
disponibilidad, aunque **no mueve stock**.

```
        COMPRAS ─────────► STOCK ◄──────── PRODUCCIÓN
           │                 │                 ▲
           ▼                 ▼                 │
      CxP (pagar)      TRANSFERENCIAS      MANUFACTURA
                         (A ⇄ B)           (insumos/receta)
                             │
                        RESERVAS
                     (agenda, no stock)
```

---

## Los módulos, en una línea cada uno

| Módulo | En una línea | Documento |
|:--|:--|:--|
| Inventario y stock | Cuánto hay por sucursal, por qué cambió y cómo se ajusta. | [MOD-06](MOD-06-inventario-y-stock.md) |
| Transferencias | Mover mercadería entre locales con estados y permisos. | [MOD-07](MOD-07-transferencias.md) |
| Reservas y agenda | Apartar una franja de tiempo, no mercadería. | [MOD-08](MOD-08-reservas-y-agenda.md) |
| Compras y requisiciones | Comprar, recibir y actualizar stock/costo. | [MOD-09](MOD-09-compras-y-requisiciones.md) |
| Cuentas por pagar | A quién le debés y cuánto podés pagar. | [MOD-10](MOD-10-cuentas-por-pagar.md) |
| Manufactura | Insumos, recetas y lotes; el terminado suma stock. | [MOD-11](MOD-11-manufactura.md) |

---

## ⚠️ Las dos correcciones críticas de esta familia

Estas afirmaciones circulan en material existente y **son falsas con el código actual**.
Cualquier campaña que las use debe corregirse antes de publicar.

| Afirmación existente | Realidad verificada | Cómo decirlo |
|:--|:--|:--|
| "El sistema descuenta los ingredientes y te da el producto terminado." | La producción **solo suma stock del terminado**; no descuenta insumos ni explota la receta. | "Registrá la producción y el consumo de insumos por separado." |
| "Las reservas apartan mercadería / stock reservado." | Las reservas son **franjas de agenda**; no tocan stock. | "Apartá el horario; el stock se descuenta al vender." |

> La tercera corrección habitual ("balanzas conectadas") pertenece a la familia
> [Catálogo y fiscal](../03-catalogo-y-fiscal/README.md), módulo MOD-17.

Ver también: [`../../marketing/05-checklist-veracidad.md`](../../marketing/05-checklist-veracidad.md).

---

## Qué se puede prometer en conjunto

- **"Sabés cuánto hay en cada local y en total."**
- **"Movés mercadería entre sucursales con control de cada paso."**
- **"La compra actualiza el stock y el costo."**
- **"Sabés a quién le debés y cuánto podés pagar."**
- **"Registrás la producción y el producto terminado entra al stock."**
- **"Contás el inventario por estante, entre varios, y el stock se corrige de una sola vez al cerrar."**

## Qué NO se puede prometer en conjunto

- **"Inventario automático por góndola."** No hay ubicaciones físicas ni lectura automática.
- **"Órdenes pendientes de recepción."** La UI registra la compra completada.
- **"La requisición genera la orden de compra."** No la genera.
- **"Plazos de pago por proveedor."** Es 30 días fijo.
- **"Kits/combos que descuentan componentes."** No existen.
- **"Control de lotes y vencimientos."** No existe.

---

## La demo de esta familia (8 minutos)

1. **Stock por sucursal:** mostrar el mismo producto en A y B (1 min).
2. **Venta/compra:** mover stock y mostrar el historial (2 min).
3. **Transferencia:** A → B, enviar y recibir (2 min).
4. **Compra:** cargar una compra y mostrar el stock/costo actualizados (2 min).
5. **Manufactura:** mostrar una receta y un lote, **sin** prometer consumo automático
   (1 min).

**Orden recomendado:** stock → transferencia → compra → manufactura. Dejar reservas para
una demo específica de agenda.

---

## Errores de contenido frecuentes en esta familia

| Error | Corrección |
|:--|:--|
| "Producción descuenta ingredientes" | Solo suma el terminado. |
| "Reservas reservan stock" | Reservan tiempo/agenda. |
| "Balanzas conectadas" | No hay driver; carga manual. |
| "Conteo cíclico en la app" | La toma de inventario se abre a mano; no hay conteo programado. |
| "La requisición genera OC" | No la genera. |
| "Recepción parcial" | No verificada; flujo completo. |
| "Plazos por proveedor" | 30 días fijo. |
| "Costo promedio ponderado" | Usa último costo, no CPP. |
