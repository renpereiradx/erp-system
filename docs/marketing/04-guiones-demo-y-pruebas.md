# 04 · Guiones de demo y pruebas

> **Para qué sirve:** mostrar el producto en 5, 10 o 20 minutos sin prometer lo que no hace,
> y producir capturas/videos que sirvan como prueba real.

**Regla:** la demo no es un recorrido de menús. Es una historia con un dolor, un flujo y un
resultado. Cada pantalla que se muestra tiene que responder "¿para qué le sirve a este
cliente?".

---

## 1. Antes de la demo: preparación

### Datos mínimos

- [ ] 2 sucursales (A y B) con stock distinto del mismo producto.
- [ ] 1 producto simple y 1 producto con variantes.
- [ ] 1 producto con unidad convertible (caja → kg).
- [ ] 1 cliente con deuda y 1 cliente al día.
- [ ] 1 venta de la semana con ticket.
- [ ] 1 pedido abierto con QR.
- [ ] 1 presupuesto pendiente.
- [ ] 1 compra con deuda al proveedor.
- [ ] 1 caja abierta con movimientos.
- [ ] 1 usuario vendedor sin permiso de costos.
- [ ] 1 impresora configurada (o PDF listo).
- [ ] Licencia de prueba vigente.

### Entorno

- [ ] Terminal con resolución 1280+ y navegador actualizado.
- [ ] Impresora o PDF de respaldo.
- [ ] Internet estable (solo si se muestra SIFEN).
- [ ] Backup de la demo (por si se rompe un dato).
- [ ] Guion impreso o en segunda pantalla.

### Qué NO hacer

- No mostrar una función que no se probó ese día.
- No mostrar SIFEN si no hay certificado/configuración.
- No mostrar manufactura prometiendo consumo de insumos.
- No mostrar reservas prometiendo stock.
- No mostrar reportes de BI si la licencia es Core.
- No improvisar precios.

---

## 2. Demo de 20 minutos (ruta de oro)

| # | Min | Qué mostrar | Qué remarcar | Módulo |
|:--|:--|:--|:--|:--|
| 1 | 1 | Login y selección de sucursal | "Cada sucursal ve su inventario; el dueño ve todo." | Usuarios/sucursales |
| 2 | 3 | Venta rápida: buscar por nombre y QR, carrito, cobrar con 2 medios | "Más rápido que anotar en un cuaderno." | POS |
| 3 | 2 | Ticket impreso con saldo pendiente | "Cuenta corriente sin planillas." | POS/CxC |
| 4 | 2 | Pedido de mostrador: crear, QR, reclamar en caja | "El pedido no se pierde." | Pedidos |
| 5 | 2 | Presupuesto: crear, imprimir, convertir | "El 'lo pienso' queda registrado." | Presupuestos |
| 6 | 2 | Inventario: stock por sucursal + transferencia | "Sé qué hay en cada local." | Inventario |
| 7 | 2 | Compra a proveedor: stock/costo actualizados | "Recibo mercadería y el stock sube." | Compras |
| 8 | 2 | Caja: apertura, movimiento, cierre con diferencia | "Cierro en minutos, no en 40." | Caja |
| 9 | 2 | Cliente moroso: estado de cuenta + aging | "Quién me debe y desde cuándo." | CxC |
| 10 | 2 | BI: dashboard + top productos + rentabilidad | "De 'vendimos más o menos' a 'este producto'." | BI |

**Cierre (1 min):** "Esto es Core. Con BI Premium ves además reportes financieros,
pronósticos y notificaciones. La prueba es 30 días completa, 1 sucursal."

### Variante sin BI (cliente Core)

Reemplazar el paso 10 por:

- Reporte de ventas del día y cierre de caja.
- Stock por sucursal.
- Estado de cuenta del cliente.
- Aclarar: "El BI es un adicional; sin él, la operación completa sigue."

---

## 3. Demo de 5 minutos (feria/WhatsApp)

| # | Min | Qué mostrar | Frase |
|:--|:--|:--|:--|
| 1 | 1 | Venta rápida + ticket | "Cobrás en segundos." |
| 2 | 1 | Stock por sucursal | "Sabés qué hay en cada local." |
| 3 | 1 | Estado de cuenta | "Sabés quién te debe." |
| 4 | 1 | Cierre de caja | "Cerrás con diferencia clara." |
| 5 | 1 | Dashboard (si BI) | "Ves qué deja margen." |

**CTA:** "Te muestro 20 minutos con tus datos."

---

## 4. Variantes por rubro (5 minutos)

### Ferretería

1. Venta por caja con conversión a unidad base.
2. Presupuesto impreso y convertido.
3. Stock por sucursal.
4. Estado de cuenta del maestro.
5. Aclarar: no hay inventario por góndola.

### Farmacia

1. Venta rápida con variante/presentación.
2. Stock por producto.
3. Cierre de caja por turno.
4. Compra que actualiza stock.
5. Aclarar: no hay vencimientos/lotes.

### Supermercado

1. Dos terminales cobrando.
2. Stock consolidado.
3. Cuenta corriente del barrio.
4. Cierre de caja.
5. Aclarar: producción no descuenta insumos; balanzas no conectadas.

### Autorepuestos

1. Búsqueda por SKU/variante.
2. Compra que actualiza stock.
3. Cuenta de taller/flota.
4. Reserva de repuesto (agenda).
5. Aclarar: no hay catálogo por vehículo.

### Taller

1. Presupuesto impreso.
2. Conversión a venta.
3. Reserva de turno.
4. Estado de cuenta.
5. Aclarar: no hay órdenes de trabajo.

### Complejo deportivo

1. Grilla de canchas.
2. Anti doble reserva.
3. Cantina: venta y caja.
4. Cuenta de escuela/equipo.
5. Aclarar: no hay seña online ni recordatorios.

---

## 5. Demo de 90 segundos (video/reel)

| Seg | Plano | Texto en pantalla |
|:--|:--|:--|
| 0-3 | Dueño mirando una planilla | "¿Cuánto vendiste hoy?" |
| 3-8 | Caja con fila | "La fila no espera." |
| 8-18 | Venta rápida + ticket | "Cobrás en segundos." |
| 18-30 | Stock por sucursal | "Sabés qué hay en cada local." |
| 30-42 | Estado de cuenta | "Sabés quién te debe." |
| 42-55 | Cierre de caja | "Cerrás con diferencia." |
| 55-70 | Dashboard | "Ves qué deja margen." |
| 70-82 | Instalación local + licencia | "En tu negocio. Compra única." |
| 82-90 | CTA | "Probá 30 días." |

**Reglas:** sin música que tape la voz; subtítulos; sin promesas de resultado; sin testimonios
inventados.

---

## 6. Checklist de capturas (para landing/flyer)

| Captura | Qué debe mostrar | Qué cuidar |
|:--|:--|:--|
| POS | Carrito con 2 productos, subtotal y botón cobrar | Sin datos personales reales; precios coherentes. |
| Ticket | Ticket impreso con total y saldo | Sin logo de otro sistema. |
| Stock | Producto en 2 sucursales | Cantidades distintas y realistas. |
| CxC | Estado de cuenta con deuda y pago | Sin nombres reales. |
| Caja | Cierre con saldo esperado/diferencia | Diferencia pequeña y explicable. |
| BI | Dashboard con ventas y margen | Sin cifras absurdas. |
| Transferencia | Estado enviado/recibido | Mostrar el flujo completo. |
| Licencia | Edición y días | Sin datos sensibles. |

**Prohibido:** capturas de otro producto, pantallas con "demo" hardcodeada que no existe,
números inflados, testimonios inventados.

---

## 7. Qué NO mostrar (y cómo responder si preguntan)

| Función | Estado | Respuesta |
|:--|:--|:--|
| Inutilización SIFEN | Fallo 500 | "Está implementada, con un fallo conocido en corrección." |
| Factura aprobada por SIFEN real | No verificada | "Se prueba en tu instalación con tu certificado." |
| Producción que descuenta insumos | No existe | "La producción suma el terminado; el insumo se registra aparte." |
| Reservas que apartan stock | No existe | "La reserva es de agenda; el stock se descuenta al vender." |
| Balanzas conectadas | No existe | "La balanza se configura; el peso se ingresa." |
| Conteo físico en pantalla | Parcial | "El backend lo soporta; la pantalla está pendiente." |
| OC pendiente → recepción | Parcial | "La compra se registra y el stock sube en el mismo flujo." |
| Requisición que genera OC | No existe | "La requisición se aprueba; la compra se carga aparte." |
| Recordatorios automáticos | No existe | "El sistema prioriza; el contacto lo hacés vos." |
| Backup nube incluido | Opcional | "Copia externa opcional y cifrada." |
| App móvil | No existe | "Se usa por navegador." |
| Contabilidad | No existe | "Libros de IVA y reportes; contabilidad con tu contador." |

---

## 8. Si algo falla en la demo

1. **No improvisar una función que no existe.** Decir "esto no lo tenemos hoy" y seguir.
2. **No culpar al cliente.** "Es un dato de la demo" no es una explicación.
3. **Tener un plan B:** captura, video grabado o PDF.
4. **Anotar la falla** y reportarla; si es recurrente, sacar la función del guion.
5. **Cerrar con lo que sí funciona:** venta, stock, caja, cuenta corriente.

---

## 9. Prueba social (cuando exista)

Hoy **no hay testimonios reales documentados**. Reglas:

- No inventar clientes, nombres, logos ni cifras.
- Si un cliente acepta dar un testimonio, registrar: nombre, rubro, permiso, frase exacta,
  contexto y fecha.
- No editar la frase para que diga más de lo que dijo.
- No usar un testimonio para afirmar un resultado que el sistema no garantiza.

Mientras no haya testimonios: mostrar **el flujo** y **la pantalla**, no la promesa de un
tercero.

---

## 10. Fuentes de la demo

- [`../modules/00-mapa-del-sistema.md`](../modules/00-mapa-del-sistema.md)
- [`../modules/01-operacion-comercial/`](../modules/01-operacion-comercial/)
- [`02-mensajes-y-claims.md`](02-mensajes-y-claims.md)
- [`05-checklist-veracidad.md`](05-checklist-veracidad.md)
- `docs/sales/GUIA_VENTAS.md` §9 (ruta de oro original, corregida por los límites de este
  documento).
