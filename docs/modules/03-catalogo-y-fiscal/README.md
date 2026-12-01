# Catálogo y fiscal

> **Qué agrupa:** qué se vende (productos, variantes, precios, impuestos, unidades) y cómo
> se documenta (factura electrónica, ticket, comprobantes).
>
> **Módulos:** 6 · **Edición:** todos en Core, con dos excepciones que son BI:
> los **libros de IVA** y el **reporte de IVA/prorrateo**.
> **Madurez:** productos, precios, monedas e impresión operativos; **SIFEN Parcial**.

---

## El relato de la familia

Antes de vender hay que definir **qué** se vende y **a cuánto**. Después de vender hay que
**documentarlo**. Esta familia cubre ese arco:

```
PRODUCTO ──► PRECIO / COSTO / IVA ──► VENTA ──► TICKET / FACTURA
   │                 │                              │
   ├─ variantes      ├─ margen                      ├─ SIFEN (FE/NCE/NDE)
   ├─ imágenes       ├─ impuestos                   ├─ KuDE / QR / PDF
   ├─ unidades       └─ monedas                     └─ impresora de red
   └─ QR
```

---

## Los módulos, en una línea cada uno

| Módulo | En una línea | Documento |
|:--|:--|:--|
| Productos y catálogo | Ficha con SKU, variantes, imagen y QR. | [MOD-12](MOD-12-productos-y-catalogo.md) |
| Precios, costos e impuestos | Precio con margen, costo con historial e IVA por jerarquía. | [MOD-13](MOD-13-precios-costos-e-impuestos.md) |
| Monedas y medios de pago | Guaraníes base, cobro en dólares con tasa del día. | [MOD-14](MOD-14-monedas-y-medios-de-pago.md) |
| Facturación electrónica SIFEN | Circuito fiscal; se activa con certificado y timbrado. | [MOD-15](MOD-15-facturacion-electronica-sifen.md) |
| Documentos e impresión | Ticket, PDF, correo y comanda a cocina/barra. | [MOD-16](MOD-16-documentos-e-impresion.md) |
| Unidades, conversiones y balanzas | Vender por caja/metro/kilo; balanza configurada, peso manual. | [MOD-17](MOD-17-unidades-conversiones-y-balanzas.md) |

---

## ⚠️ El punto más delicado: SIFEN

SIFEN es la función que más se presta a malentendidos. La posición honesta es:

| Se puede decir | No se puede decir |
|:--|:--|
| "Incluye el circuito de facturación electrónica SIFEN." | "Facturación electrónica probada / funcionando en producción." |
| "Se activa con tu certificado, tu timbrado y tu configuración." | "Viene lista para facturar sin configurar nada." |
| "Emite FE, notas de crédito y débito." | "Emite autofactura o nota de remisión." |
| "Factura en guaraníes." | "Factura en dólares." |
| "El estado de cada comprobante está a la vista." | "Todo se emite y se aprueba solo." |
| "Los libros de IVA están en BI Premium." | "Los libros vienen incluidos en Core." |

**Fallo conocido:** la inutilización de rangos devuelve 500 por un problema de esquema
(columna `serie` ausente). No se debe prometer como función operativa hasta que se corrija.

---

## Qué se puede prometer en conjunto

- **"Cargá el producto con foto, variante, precio e IVA."**
- **"El precio se controla con margen y alertas."**
- **"Cobrás en guaraníes o dólares con la tasa del día."**
- **"El ticket sale impreso y el comprobante se descarga en PDF."**
- **"El circuito SIFEN está integrado; se activa con tu certificado."**

## Qué NO se puede prometer en conjunto

- **"Facturación electrónica funcionando de fábrica."**
- **"Inutilización operativa."**
- **"Factura en dólares."**
- **"Listas de precios mayorista/minorista."**
- **"Ajuste masivo de precios por categoría."**
- **"Impresión USB/Bluetooth o desde el celular."**
- **"Balanzas conectadas que pesan solas."**
- **"Contabilidad o libros contables."**

---

## La demo de esta familia (8 minutos)

1. **Producto:** crear con variante, imagen y QR (2 min).
2. **Precio:** cambiar con motivo y mostrar margen (2 min).
3. **IVA:** mostrar la jerarquía en una línea (1 min).
4. **Cobro en dólares:** cargar tasa y cobrar (1 min).
5. **Ticket/PDF:** imprimir y descargar (1 min).
6. **SIFEN:** mostrar configuración y estado, sin prometer emisión real (1 min).

**Orden recomendado:** producto → precio/IVA → cobro → documento → SIFEN. Si el prospecto
pregunta por facturación electrónica, empezar por ahí y ser explícito con la puesta en
marcha.

---

## Errores de contenido frecuentes en esta familia

| Error | Corrección |
|:--|:--|
| "Facturación probada en producción" | No hay evidencia; requiere certificado y prueba. |
| "Inutilización incluida" | Fallo conocido 500. |
| "Libros de IVA en Core" | Son BI Premium. |
| "Factura en dólares" | Solo PYG. |
| "Listas de precios" | No existen. |
| "Ajuste masivo" | No hay endpoint masivo. |
| "Impresión USB/Bluetooth/móvil" | Solo red. |
| "Balanzas integradas" | Sin driver; peso manual. |
