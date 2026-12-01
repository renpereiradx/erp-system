# 00 · Mapa del sistema

> **En una frase:** CDGC es un sistema de gestión comercial integral para comercios de
> Paraguay: vende, compra, controla inventario por sucursal, cobra, paga, factura
> electrónicamente y muestra qué está pasando — instalado en el negocio, con licencia
> perpetua y sin mensualidad.
>
> **Ediciones:** Evaluación (30 días) · ERP Core · ERP Core + BI Premium.
> **Madurez global:** Operativo en la operación comercial; Parcial en algunos análisis y
> en la copia externa de respaldo; No existe contabilidad general ni nómina.

---

## 1. Qué es (y qué no es)

### Es

Un sistema **on-premise** (se instala en la computadora o servidor del cliente) para
comercios que venden productos y necesitan ordenar la operación diaria:

- **Vender** en el mostrador, con uno o varios medios de pago, ticket y cuenta corriente.
- **Comprar** a proveedores, recibir mercadería y controlar lo que se debe.
- **Controlar inventario** por sucursal, con transferencias y ajustes.
- **Cobrar y pagar**, con caja, vencimientos y estados de cuenta.
- **Facturar electrónicamente** ante SIFEN (con certificado y configuración del cliente).
- **Decidir** con dashboards, reportes y pronósticos (pack BI Premium).

### No es

| No es | Por qué importa para marketing |
|:--|:--|
| Un ERP contable completo | No tiene asientos, libro diario/mayor, balance general ni nómina. Decir "ERP completo" abre una pregunta que el producto no responde hoy. |
| Un SaaS en la nube | Los datos viven en el negocio. La nube solo aparece si el cliente elige una copia externa de respaldo o una VPN para sucursales. |
| Un sistema offline | La operación funciona en la red local sin internet, pero el servidor debe estar encendido y las terminales conectadas a la red. La factura electrónica sí necesita internet. |
| Una app móvil | Se usa desde el navegador; el celular sirve para consultar, no para operar la caja con impresión. |
| Un e-commerce | No tiene tienda web, carrito online, integración con marketplaces ni WhatsApp API. |
| Un sistema de IA | Los pronósticos usan 4 métodos estadísticos clásicos, no machine learning. |
| Un sistema de sucursales ilimitadas | La cantidad de sucursales activas está en la licencia; la evaluación incluye 1. |
| Un sistema de terminales ilimitadas en Core | Core opera **1 terminal POS activa por sucursal**; el pack BI habilita terminales ilimitadas. |

> La categoría pública es **"sistema de gestión comercial integral"**. Los nombres de
> edición **ERP Core** y **ERP Core + BI Premium** se usan tal cual, pero no convierten al
> producto en "un ERP" en el sentido contable. Ver `docs/sales/GUIA_VENTAS.md` §2.

---

## 2. Las dos ediciones (y la prueba)

| | **Evaluación** | **ERP Core** | **ERP Core + BI Premium** |
|:--|:--|:--|:--|
| Qué es | El sistema completo para probar | La compra estándar | La compra más completa |
| Duración | 30 días desde el primer arranque | Perpetua | Perpetua |
| Módulos de gestión | Todos | Todos | Todos |
| BI (dashboards, analítica, pronósticos, CxC/CxP analíticas, notificaciones) | Sí, durante la prueba | No | Sí |
| Sucursales activas | 1 | 1 incluida + adicionales según licencia | 1 incluida + adicionales según licencia |
| Terminales POS | Sin límite | **1 activa por sucursal** | Sin límite |
| Precio | Gratis | A definir | A definir |

**Cómo se cuenta sin mentir:**

- La evaluación es **completa** (Core + BI) por 30 días, en **1 sucursal**. No es una demo
  recortada.
- La compra es **única**: no hay mensualidad ni renovación anual en la venta normal.
- La licencia es un archivo firmado que se carga desde la web; se puede subir de Core a
  Premium **sin reinstalar**.
- La licencia **viaja** si el cliente cambia de máquina.
- Sucursal adicional = re-emisión de licencia con cupo mayor, no una instalación nueva.
- Los precios **no son públicos**: se arman por propuesta.

Detalle completo: [`05-plataforma/MOD-23-licenciamiento-y-ediciones.md`](05-plataforma/MOD-23-licenciamiento-y-ediciones.md).

---

## 3. Familias de módulos

El sistema se organiza en cinco familias. Cada familia tiene su propio `README.md` con el
relato de conjunto y el índice de módulos.

### 3.1 Operación comercial — *el mostrador y la cobranza*

| Módulo | Qué resuelve | Documento |
|:--|:--|:--|
| Ventas y POS | Cobrar rápido, con carrito, descuentos, varios medios de pago y ticket. | [MOD-01](01-operacion-comercial/MOD-01-ventas-pos.md) |
| Pedidos de mostrador | Tomar el pedido hoy y cobrarlo después, sin perderlo. | [MOD-02](01-operacion-comercial/MOD-02-pedidos-de-mostrador.md) |
| Presupuestos | Cotizar, imprimir y convertir en venta sin recargar. | [MOD-03](01-operacion-comercial/MOD-03-presupuestos.md) |
| Crédito y cuentas por cobrar | Fiar con vencimientos, cuotas y estado de cuenta. | [MOD-04](01-operacion-comercial/MOD-04-credito-y-cuentas-por-cobrar.md) |
| Caja | Abrir, mover y cerrar la caja del día por sucursal. | [MOD-05](01-operacion-comercial/MOD-05-caja.md) |

### 3.2 Inventario y abastecimiento — *qué hay, qué falta y qué se produce*

| Módulo | Qué resuelve | Documento |
|:--|:--|:--|
| Inventario y stock | Saber cuánto hay por sucursal, ajustar y contar. | [MOD-06](02-inventario-y-abastecimiento/MOD-06-inventario-y-stock.md) |
| Transferencias | Mover mercadería entre locales con control. | [MOD-07](02-inventario-y-abastecimiento/MOD-07-transferencias.md) |
| Reservas y agenda | Apartar una franja/servicio y convertirlo en venta. | [MOD-08](02-inventario-y-abastecimiento/MOD-08-reservas-y-agenda.md) |
| Compras y requisiciones | Pedir, recibir y reponer con proveedores. | [MOD-09](02-inventario-y-abastecimiento/MOD-09-compras-y-requisiciones.md) |
| Cuentas por pagar | Saber a quién pagarle, cuándo y cuánto. | [MOD-10](02-inventario-y-abastecimiento/MOD-10-cuentas-por-pagar.md) |
| Manufactura | Descontar insumos y sumar producto terminado. | [MOD-11](02-inventario-y-abastecimiento/MOD-11-manufactura.md) |

### 3.3 Catálogo y fiscal — *qué se vende y cómo se factura*

| Módulo | Qué resuelve | Documento |
|:--|:--|:--|
| Productos y catálogo | Cargar productos, variantes, imágenes y QR. | [MOD-12](03-catalogo-y-fiscal/MOD-12-productos-y-catalogo.md) |
| Precios, costos e impuestos | Poner precio con margen y aplicar IVA. | [MOD-13](03-catalogo-y-fiscal/MOD-13-precios-costos-e-impuestos.md) |
| Monedas y medios de pago | Cobrar en guaraníes y dólares, con tasa propia. | [MOD-14](03-catalogo-y-fiscal/MOD-14-monedas-y-medios-de-pago.md) |
| Facturación electrónica SIFEN | Emitir factura y notas; inutilizar rangos (con fallo conocido). | [MOD-15](03-catalogo-y-fiscal/MOD-15-facturacion-electronica-sifen.md) |
| Documentos e impresión | Ticket, comprobante PDF, correo e impresoras. | [MOD-16](03-catalogo-y-fiscal/MOD-16-documentos-e-impresion.md) |
| Unidades, conversiones y balanzas | Vender por caja, metro, kilo o unidad. | [MOD-17](03-catalogo-y-fiscal/MOD-17-unidades-conversiones-y-balanzas.md) |

### 3.4 Inteligencia y control — *decidir con datos y controlar quién hizo qué*

> BI, reportes financieros y pronósticos son **BI Premium**. Auditoría y usuarios/roles/
> sucursales son **Core**.

| Módulo | Qué resuelve | Documento |
|:--|:--|:--|
| BI y notificaciones | Ver ventas, márgenes, stock y alertas en un tablero. | [MOD-18](04-inteligencia-y-control/MOD-18-bi-y-notificaciones.md) |
| Reportes financieros | Resultado, flujo de caja, IVA y libros. | [MOD-19](04-inteligencia-y-control/MOD-19-reportes-financieros.md) |
| Pronósticos | Anticipar ventas, demanda, ingresos y stock. | [MOD-20](04-inteligencia-y-control/MOD-20-pronosticos.md) |
| Auditoría | Saber quién hizo qué y exportar evidencia. | [MOD-21](04-inteligencia-y-control/MOD-21-auditoria.md) |
| Usuarios, roles y sucursales | Dar a cada uno solo lo que le toca. | [MOD-22](04-inteligencia-y-control/MOD-22-usuarios-roles-y-sucursales.md) |

### 3.5 Plataforma — *cómo se entrega y se opera*

| Módulo | Qué resuelve | Documento |
|:--|:--|:--|
| Licenciamiento y ediciones | Vender, probar y activar sin reinstalar. | [MOD-23](05-plataforma/MOD-23-licenciamiento-y-ediciones.md) |
| Instalación, respaldo y configuración | Instalar, respaldar, restaurar y configurar. | [MOD-24](05-plataforma/MOD-24-instalacion-respaldo-y-configuracion.md) |

---

## 4. Los flujos que el cliente reconoce

### 4.1 Flujo de venta (el corazón)

```
Cliente pide
   → Vendedor arma el carrito (búsqueda, escaneo QR/SKU, variantes)
   → Aplica descuento (si su permiso lo permite)
   → Elige medio de pago (efectivo, tarjeta, transferencia, crédito)
   → Se registra la venta con sucursal, usuario e impuestos
   → Baja el stock del producto/variante
   → Entra el dinero a la caja (si corresponde)
   → Sale el ticket (impresora del navegador o servidor)
   → Si el cliente quedó debiendo, nace una cuenta por cobrar
   → Si la sucursal está habilitada fiscalmente, se emite el DE a SIFEN
```

**Lo que se puede mostrar:** la venta, el descuento con permiso, el ticket, el saldo, el
stock actualizado y el estado fiscal.
**Lo que no se puede prometer:** factura electrónica automática en cualquier instalación
(requiere certificado y configuración), o cobro con QR bancario (no existe).

### 4.2 Flujo de compra

```
Falta mercadería
   → Requisición interna (opcional)
   → Orden de compra al proveedor
   → Recepción de mercadería
   → Sube el stock
   → Nace una cuenta por pagar
   → Pago al proveedor (total o parcial)
   → Se actualiza el saldo y el flujo de caja
```

### 4.3 Flujo de inventario multi-sucursal

```
Llega mercadería a la sucursal A
   → Se registra la recepción/ajuste
   → El stock de A sube (el de B no)
   → Si B necesita, se crea una transferencia A → B
   → Se controla el movimiento y se confirma la recepción
   → cada sucursal conserva su stock y su historial
```

### 4.4 Flujo de cobranza

```
Venta a crédito o pedido con saldo
   → Vencimiento (simple o en cuotas)
   → El cliente paga (total o parcial)
   → El pago se aplica de la deuda más vieja a la más nueva (FIFO)
   → Se actualiza el estado de cuenta
   → Si hay cuotas vencidas, el detalle informa la mora configurada
```

### 4.5 Flujo fiscal (SIFEN)

```
Venta en sucursal habilitada fiscalmente
   → Se asigna número y CDC
   → Se genera el DE y se firma
   → Se envía a SIFEN (asíncrono)
   → SIFEN aprueba / aprueba con observación / rechaza
   → Se puede imprimir KuDE, reenviar dentro de la ventana o emitir NCE/NDE
   → Si un número no se usó, se inutiliza el rango (función con fallo conocido)
   → Los libros de IVA quedan disponibles para el contador (con BI Premium)
```

**Condición real:** para operar SIFEN la instalación necesita certificado digital,
timbrado y configuración de ambiente (TEST/PROD) provistos por el cliente. Sin eso, el
sistema vende en modo no fiscal. No decir "factura electrónica funcionando" sin verificar
la instalación.

---

## 5. Roles y alcance

El sistema es **mono-rol**: cada usuario tiene un solo rol, y ese rol define sus permisos.
Los roles base son 9:

| Rol | Para qué está pensado |
|:--|:--|
| ADMINISTRADOR | Todo, incluida la licencia y las sucursales. |
| ENCARGADO | Operación y supervisión; preferencias del negocio. |
| VENDEDOR | Pedidos, catálogo y consulta; no ve costos ni anula ventas. |
| CAJERO | Caja, cobros y ventas. |
| COMPRADOR | Compras, requisiciones y proveedores. |
| DEPOSITO | Inventario, transferencias y movimientos. |
| INVENTARIO | Stock, costos y transferencias. |
| PROVEEDOR | Rol externo: consulta de órdenes y pagos. |
| CLIENTE | Rol por defecto para usuarios nuevos. |

Además:

- **Sucursales:** cada usuario puede tener acceso a una o varias. El dueño/admin ve el
  consolidado; los demás ven su sucursal.
- **Terminal POS:** cada caja se registra y se empareja con un código; la terminal fija la
  sucursal para que el cajero no elija mal.
- **Auditoría:** las escrituras quedan registradas con usuario, sucursal y fecha. No se
  auditan lecturas.

Detalle: [`04-inteligencia-y-control/MOD-22-usuarios-roles-y-sucursales.md`](04-inteligencia-y-control/MOD-22-usuarios-roles-y-sucursales.md).

---

## 6. Cómo se entrega

- **On-premise:** se instala en una laptop (todo en uno) o en un servidor con terminales
  por navegador.
- **Bundle versionado:** instalador con wizard, smoke test y actualización.
- **Datos en el negocio:** no hay nube obligatoria; la factura electrónica es la única
  salida por ley.
- **Respaldo:** automático diario con retención de 30 días y copia externa **opcional**
  (cifrada) a disco, Tailscale o S3. No es "backup en la nube incluido" por defecto.
- **Sucursales:** se conectan por VPN (Tailscale por defecto). Sin internet, la sucursal
  no opera. El local principal sigue operando en red local.
- **Licencia:** archivo firmado, sin internet, con activación web y hot reload.

Detalle: [`05-plataforma/MOD-24-instalacion-respaldo-y-configuracion.md`](05-plataforma/MOD-24-instalacion-respaldo-y-configuracion.md).

---

## 7. Qué se puede decir en una frase (y qué no)

### Seguro

- "Vendé, comprá, controlá el inventario de cada sucursal y cobrá desde un solo sistema."
- "Cada venta descuenta stock, actualiza la caja (con caja abierta) y, si el cliente quedó
  debiendo, genera su cuenta por cobrar."
- "Sabés cuánto hay en cada local y cuánto en total, sin llamar por teléfono."
- "Factura electrónica SIFEN integrada, con libros de IVA para tu contador." *(condicionado
  a certificado y configuración del cliente; los libros requieren BI Premium)*
- "Se instala en tu computadora: los datos quedan en tu negocio."
- "Compra única, licencia perpetua, sin mensualidad."
- "Probalo 30 días completo, en 1 sucursal, sin tarjeta."

### Con cuidado

- "Multi-sucursal": sí, pero la cantidad de sucursales activas depende de la licencia.
- "Terminales ilimitadas": solo con pack BI; en Core es 1 por sucursal.
- "Reportes en tiempo real": hay caché de 60 segundos; decir "al día" o "actualizado".
- "Pronósticos inteligentes": son 4 métodos estadísticos; no decir IA.
- "Respaldo automático": es local diario; la copia externa es opcional y hay que
  configurarla.
- "Facturación electrónica": funciona, pero requiere certificado y timbrado del cliente.

### Prohibido

- "ERP completo", "tiene contabilidad", "maneja todo el negocio".
- "Nómina / sueldos".
- "App móvil", "funciona offline", "e-commerce", "integrará WhatsApp".
- "IA / machine learning" para los pronósticos.
- "Sucursales y terminales ilimitadas" sin especificar edición.
- "Testimonios" o métricas de resultado inventadas.
- "Precio X" sin propuesta formal.

La lista completa, con la forma correcta de decirlo, está en
[`../marketing/02-mensajes-y-claims.md`](../marketing/02-mensajes-y-claims.md).

---

## 8. Dónde seguir

- **Madurez y límites transversales:** [`99-madurez-y-roadmap.md`](99-madurez-y-roadmap.md).
- **Audiencias y rubros:** [`../marketing/01-audiencias-y-rubros.md`](../marketing/01-audiencias-y-rubros.md).
- **Claims y evidencia:** [`../marketing/02-mensajes-y-claims.md`](../marketing/02-mensajes-y-claims.md).
- **Guion de demo:** [`../marketing/04-guiones-demo-y-pruebas.md`](../marketing/04-guiones-demo-y-pruebas.md).
- **Requisitos formales:** [`../requirements/`](../requirements/).
