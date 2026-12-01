# Operación comercial

> **Qué agrupa:** el mostrador, la cobranza y la caja. Es la familia que el cliente usa todos
> los días y la que mejor se muestra en una demo.
>
> **Módulos:** 5 · **Edición:** todos en Core · **Madurez:** operativos, con salvedades
> documentadas en cada ficha.

---

## El relato de la familia

Un comercio vende de tres formas que suelen convivir:

1. **Venta directa:** el cliente paga y se lleva la mercadería.
2. **Pedido:** el cliente encarga hoy y paga/retira después.
3. **Crédito:** el cliente se lleva hoy y paga en cuotas o a fin de mes.

Alrededor de esas tres formas hay dos controles: la **caja** (¿entró la plata?) y la
**cobranza** (¿quién debe?). Esta familia cubre las tres formas y los dos controles.

```
                    ┌──────────────┐
   Cliente  ──────► │   VENTAS     │ ──► Stock
   pide             │   (POS)      │ ──► Caja
                    └──────┬───────┘ ──► Cuenta por cobrar
                           │
        ┌──────────────────┼──────────────────┐
        ▼                  ▼                  ▼
   PEDIDOS           PRESUPUESTOS        CRÉDITO / CUOTAS
   (cobrar después)  (cotizar)           (cobrar en cuotas)
        │                  │                  │
        └──────────────────┴──────────────────┘
                           ▼
                         CAJA
                    (apertura / cierre)
```

---

## Los módulos, en una línea cada uno

| Módulo | En una línea | Documento |
|:--|:--|:--|
| Ventas y POS | El cajero cobra y la venta mueve stock, caja y cuenta del cliente. | [MOD-01](MOD-01-ventas-pos.md) |
| Pedidos de mostrador | El vendedor toma el pedido y la caja lo cobra después, sin recargar. | [MOD-02](MOD-02-pedidos-de-mostrador.md) |
| Presupuestos | El "lo pienso" queda cotizado, imprimible y convertible en venta. | [MOD-03](MOD-03-presupuestos.md) |
| Crédito y cuentas por cobrar | Quién debe, desde cuándo y cuánto pagó; con cuotas y mora informativa. | [MOD-04](MOD-04-credito-y-cuentas-por-cobrar.md) |
| Caja | Apertura, movimientos y cierre con diferencia. | [MOD-05](MOD-05-caja.md) |

---

## Qué se puede prometer en conjunto

- **"Una venta mueve todo":** stock, caja y cuenta del cliente en la misma operación.
- **"Tres formas de vender, un solo sistema":** contado, pedido y crédito.
- **"El cierre del día no se arma en Excel":** la caja y las ventas ya están conciliadas.
- **"El que debe aparece en la pantalla, no en un cuaderno":** estado de cuenta y cartera.

## Qué NO se puede prometer en conjunto

- **Contabilidad:** no hay asientos, balance ni mayor. La cobranza no es contabilidad.
- **Cobranza automática:** no envía recordatorios ni debita tarjetas.
- **POS offline:** la operación depende de la red local y del servidor.
- **Caja obligatoria para vender:** el POS no bloquea la venta sin caja abierta.
- **Descuentos con tope por rol:** es permiso binario, no porcentaje.
- **Cobro con QR/tarjeta integrado:** no hay pasarela ni conciliación con adquirente.

---

## La demo de esta familia (10 minutos)

1. **Venta rápida** con variante, descuento con permiso y pago mixto (2 min).
2. **Ticket impreso** y stock actualizado (1 min).
3. **Pedido de mostrador**: crear, imprimir QR y cobrar en caja (2 min).
4. **Presupuesto**: crear, imprimir y convertir en venta (2 min).
5. **Crédito**: venta en 3 cuotas y estado de cuenta (2 min).
6. **Caja**: apertura, movimiento y cierre con diferencia (1 min).

**Orden recomendado:** venta → pedido → presupuesto → crédito → caja. Cuenta una historia
de mostrador completa, no una lista de pantallas.

---

## Errores de contenido frecuentes en esta familia

| Error | Corrección |
|:--|:--|
| "Descuento con tope por rol" | Es permiso binario (`sales:apply_discount`). |
| "El pedido reserva stock" | No reserva; el stock se valida al cobrar. |
| "El presupuesto vence solo" | La expiración es manual o al gestionar. |
| "La mora se suma al saldo" | Es informativa; no modifica la deuda. |
| "No se puede vender sin caja abierta" | El POS no lo bloquea. |
| "Cobranza automática por WhatsApp" | No hay envío saliente. |

Para la lista completa y transversal, ver
[`../../marketing/05-checklist-veracidad.md`](../../marketing/05-checklist-veracidad.md).
