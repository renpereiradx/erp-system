# 02 · Mensajes y claims verificables

> **Para qué sirve:** este es el diccionario de lo que se puede decir. Cada claim tiene
> evidencia, condición y nivel. Si una frase no está acá, no se publica hasta verificarla.

**Regla:** un claim sin prueba es una promesa; una promesa sin producto es una deuda.

---

## 1. Arquitectura de mensaje

### Nivel 1 — Posicionamiento (una sola frase)

> **"El sistema de gestión comercial integral para comercios de Paraguay: vendé, comprá,
> controlá el inventario de cada sucursal, cobrá y facturá desde un solo lugar — instalado
> en tu negocio, con compra única."**

### Nivel 2 — Los cinco pilares

| Pilar | Promesa | Módulos |
|:--|:--|:--|
| **Vender** | Cobrar rápido, con ticket y cuenta corriente. | POS, pedidos, presupuestos. |
| **Saber** | Stock por sucursal, compras y costos. | Inventario, transferencias, compras. |
| **Cobrar** | Quién debe, desde cuándo y cuánto. | Crédito/CxC, caja. |
| **Facturar** | SIFEN integrado, con tu certificado. | SIFEN (condicional). |
| **Decidir** | Márgenes, stock muerto y pronósticos. | BI Premium. |

### Nivel 3 — Prueba

Cada pilar se prueba con una pantalla, un flujo o una demo. Sin prueba, el pilar es eslogan.

### Nivel 4 — Límite

Decir lo que no hace: contabilidad, nómina, e-commerce, app móvil, offline. El límite es
parte del mensaje, no un secreto.

---

## 2. La fórmula del claim

```
[RESULTADO CONCRETO] + [CONDICIÓN] + [PRUEBA]
```

| Ejemplo | Resultado | Condición | Prueba |
|:--|:--|:--|:--|
| "Sabés cuánto hay en cada local y en total, sin llamar por teléfono." | Stock por sucursal | Operación cargada | Pantalla de stock |
| "Factura electrónica SIFEN integrada, con tu certificado y timbrado." | Facturar sin sistema aparte | Certificado/configuración | Panel fiscal |
| "Cobrás en guaraníes o dólares con la tasa del día." | Cobro en divisa | Tasa cargada | Checkout |
| "Terminales ilimitadas con BI Premium; 1 por sucursal en Core." | Varias cajas | Edición | Licencia |

**Nunca:** resultado sin condición ("factura electrónica automática") o condición escondida
en letra chica.

---

## 3. Claim library

### A. Producto y modelo

| Claim seguro | Evidencia | Condición / límite | Nivel |
|:--|:--|:--|:--|
| "Sistema de gestión comercial integral, instalado en tu negocio." | `GUIA_VENTAS` §2; arquitectura on-premise. | No decir "ERP completo". | A |
| "Vendé, comprá, controlá stock, cobrá y facturá desde un solo sistema." | Módulos Core. | Facturar es condicional (SIFEN). | A |
| "Compra única, licencia perpetua, sin mensualidad." | `REQ_BIPACK` RN-07. | La venta normal no vence. | A |
| "Probalo 30 días completo, en 1 sucursal, sin tarjeta." | `REQ_BIPACK` RN-08. | 1 sucursal; sin reinicio del trial. | A |
| "Tus datos quedan en tu negocio." | On-premise; `REQ_DEPLOY`. | La factura electrónica sale a SIFEN por ley. | A |
| "Multi-sucursal real: stock, caja y permisos por local." | Inventario, caja, RBAC. | Sucursales activas según licencia. | A |
| "La misma licencia viaja si cambiás de máquina." | `REQ_DEPLOY` RF-015. | No atada a hardware. | A |

**Prohibido:** "ERP completo", "maneja todo el negocio", "en la nube", "SaaS", "app móvil",
"funciona sin internet", "reemplaza al contador".

### B. Ventas y POS

| Claim seguro | Evidencia | Condición / límite | Nivel |
|:--|:--|:--|:--|
| "Cobrá en segundos, con carrito, varios medios de pago y ticket." | `pos_service.go`; `documents` | No offline. | A |
| "Buscá por nombre, SKU o QR y cobrá sin frenar la fila." | `REQ_PRODUCTOS`; `sales/scan` | Un producto por escaneo. | A |
| "La venta descuenta stock, actualiza caja y genera la cuenta del cliente." | `pos_service.go:127-247` | Para el movimiento de caja, debe haber una sesión abierta; si la sucursal fiscal está habilitada, también el DE. | A |
| "Descuentos con permiso y registro por línea." | `sales:apply_discount` | No hay tope porcentual por rol. | A |
| "Cobro parcial con vuelto y pago mixto." | `pos_service.go:99-105` | — | A |
| "Cobrás en guaraníes o dólares con la tasa del día." | `payment_currency.go` | Tasa cargada a mano. | A |
| "Venta a crédito con cuotas y recargo configurable." | `REQ_VENTAS` RF-013..017 | La mora es informativa. | A |
| "Anulación con aprobación y rastro." | `cancellation_request_service.go` | No hay guard de autoaprobación. | A/C |

**Prohibido:** "topes de descuento configurables", "POS offline", "editá ventas cerradas",
"precios en dólares", "cobro con QR bancario", "promociones/combos automáticos".
**Cuidado:** "nadie puede aprobar su propia anulación" → no verificado; evitar.

### C. Pedidos y presupuestos

| Claim seguro | Evidencia | Condición / límite | Nivel |
|:--|:--|:--|:--|
| "Tomá el pedido hoy y cobralo después, sin recargar." | `counter_order_service.go` | No reserva stock. | A |
| "El pedido tiene código y QR para encontrarlo en caja." | `OrderTicketModal.tsx` | El QR es para el personal. | A |
| "Dos cajas no cobran el mismo pedido." | conflicto de claim | — | A |
| "El pedido vence a las 72 h." | `counterOrderExpiryTTL` | Se barre al listar/reclamar; no hay cron. | A/C |
| "El presupuesto se imprime y se convierte en venta." | `budget_orders.sql` | Expiración manual; no reserva stock. | A/C |
| "El 'lo pienso' queda registrado con número y fecha." | `budget_service.go` | — | A |

**Prohibido:** "el pedido reserva stock", "el cliente paga solo con el QR", "el presupuesto
vence solo", "envío por WhatsApp".

### D. Inventario y multi-sucursal

| Claim seguro | Evidencia | Condición / límite | Nivel |
|:--|:--|:--|:--|
| "Sabés cuánto hay en cada local y en total." | `inventory/domain.go` | Stock por producto/variante/sucursal. | A |
| "La venta descuenta el stock del local correcto." | branch-aware | — | A |
| "Cada movimiento tiene antes/después, usuario y referencia." | `stock_transactions` | — | A |
| "No se permite stock negativo." | migración `20260402170000` | Salvo excepción configurada. | A |
| "Transferís mercadería entre locales con estados y permisos." | `branch-transfers` | No hay tracking de transporte. | A |
| "El stock sale al enviar y entra al recibir." | migración `20260402212000` | — | A |
| "Ajustás con motivo, no borrás." | ajuste manual | Ajuste manual solo por API. | A/C |
| "Contás el inventario por estante y el sistema te dice qué faltó." | `/inventory-takes`, `/inventario-fisico` | El stock se aplica al cerrar la toma, no al guardar cada conteo. | A |
| "La compra actualiza stock y costo." | migración `20260813172325` | Recepción en el mismo flujo. | A |

**Prohibido:** "inventario automático por góndola", "conteo cíclico programado", "lotes y
vencimientos", "precios por sucursal", "reposición automática", "stock reservado por
pedidos".

### E. Compras y cuentas por pagar

| Claim seguro | Evidencia | Condición / límite | Nivel |
|:--|:--|:--|:--|
| "Comprás, recibís y el stock sube en el mismo flujo." | `order_service.go` | La UI crea COMPLETED. | A |
| "El costo se actualiza y podés recalcular el precio." | migración de costos | Si `auto_update_prices`. | A |
| "La requisición ordena el pedido interno con prioridad." | `requisition_service.go` | No genera OC. | A/C |
| "Pagás total o parcial y ves el saldo." | `payment_service.go` | Tope al saldo. | A |
| "El aging muestra a quién le debés y desde cuándo." | `analytics_payables_repo.go` | BI; vencimiento 30 días fijo. | A/C |
| "La proyección de caja te dice si te alcanza." | `/payables/cash-flow` | BI. | A |

**Prohibido:** "OC pendientes de recepción", "recepción parcial", "factura de proveedor
integrada", "plazos por proveedor", "compras en dólares como documento", "la requisición
genera la OC".
**Cuidado:** "recepción" → aclarar que es inmediata, no una bandeja pendiente.

### F. Crédito y cobranzas

| Claim seguro | Evidencia | Condición / límite | Nivel |
|:--|:--|:--|:--|
| "Sabés quién te debe, desde cuándo y cuánto pagó." | `party/credit.go` | — | A |
| "El pago se aplica a la deuda más vieja." | FIFO `20260909221733` | — | A |
| "Ofrecés cuotas con tu tabla de recargo." | `settings/domain.go` | El plan no se cambia después. | A |
| "La ficha muestra el límite y el saldo del cliente." | `party/domain.go` | El límite no bloquea. | A |
| "La mora se informa por cuota vencida." | `late_fee.go` | No modifica el saldo. | A/C |
| "La cartera se analiza por aging y vencidos." | `analytics_receivables` | BI; tramos fijos. | A |

**Prohibido:** "bloquea la venta por límite", "la mora se suma sola", "amortización francesa",
"recordatorios automáticos", "aging configurable", "cobranza judicial".

### G. Caja

| Claim seguro | Evidencia | Condición / límite | Nivel |
|:--|:--|:--|:--|
| "Abrís, movés y cerrás la caja del día." | `cash_register_functions.sql` | — | A |
| "Cierre con saldo esperado y diferencia." | `cash_audit` | Arqueo obligatorio no verificado. | A/C |
| "Cada retiro/gasto queda con categoría y motivo." | `cash_movements` | — | A |
| "Anulación con contramovimiento, no borrado." | `cash_register_functions.sql:179-196` | — | A |
| "El historial muestra los totales del filtro." | `domain.go:717-724` | Filtros de movimientos no server-side. | A/C |

**Prohibido:** "controla límite máximo de efectivo", "no se cobra sin caja abierta",
"conciliación de tarjetas", "caja multi-moneda".

### H. Fiscal / SIFEN

| Claim seguro | Evidencia | Condición / límite | Nivel |
|:--|:--|:--|:--|
| "Incluye el circuito de facturación electrónica SIFEN." | `internal/sifen` | No validado en producción. | A/C |
| "Emitís FE, NCE y NDE." | `sifen/domain.go:26-32` | Solo esos 3 documentos. | A |
| "Genera CDC, QR y KuDE." | `cdc.go`, `qr.go`, `kude.go` | — | A |
| "Se activa con certificado, timbrado y configuración." | `cert_p12.go`; runbook | El certificado es del cliente. | A |
| "El estado de cada comprobante está a la vista." | panel fiscal | — | A |
| "Reintentás dentro de la ventana de 72 h." | `worker.go` | No hay contingencia offline. | A |
| "Los libros de IVA están en BI Premium." | `analytics` (BI) | No en Core. | A |

**Prohibido:** "facturación probada / en producción", "inutilización incluida" (fallo 500),
"autofactura / nota de remisión", "factura en dólares", "libros en Core", "envío automático
por mail", "contingencia offline", "multi-empresa".

### I. Productos, precios e impuestos

| Claim seguro | Evidencia | Condición / límite | Nivel |
|:--|:--|:--|:--|
| "Cargás productos con SKU, variantes, imagen y QR." | `catalog`; `REQ_PRODUCTOS` | Variantes una por una. | A |
| "El vendedor ve precio y stock, no tu costo." | `products:cost` | — | A |
| "Cada cambio de precio queda con motivo e historial." | `pricing` | Sin listas de precios. | A |
| "El margen se controla con alertas." | `pricing/domain.go:355-360` | Umbrales de alerta del sistema. | A |
| "El IVA se resuelve por producto/categoría." | `tax` jerarquía | Reporte IVA en BI. | A/C |
| "Vendés por caja, metro o kilo con conversión." | `measure` | 32 unidades cerradas. | A |
| "La balanza se configura y la etiqueta se genera." | `measure` | Sin driver; peso manual. | A/C |
| "El ticket sale en impresora de red; el comprobante en PDF." | `documents` | Solo red; email con SMTP. | A |

**Prohibido:** "matriz automática de variantes", "búsqueda por foto", "listas mayorista/
minorista", "ajuste masivo", "balanzas conectadas", "impresión USB/Bluetooth/móvil".

### J. BI, reportes y pronósticos

| Claim seguro | Evidencia | Condición / límite | Nivel |
|:--|:--|:--|:--|
| "Un tablero con ventas, compras, utilidad y stock." | `bi-dashboard` | Caché 60 s; no tiempo real. | A |
| "Sabés qué producto, cliente y vendedor deja margen." | `profitability` | Margen bruto por entidad. | A |
| "El stock muerto y el ABC te dicen qué dejar de comprar." | `inventory-analytics` | Umbrales fijos. | A |
| "Pronosticás ventas, demanda e ingresos con 4 métodos." | `forecast` | No IA; confianza ≤95%. | A |
| "La campana te resume stock, cobros, caja y tasa." | `notification` | Fija; sin canales salientes. | A |
| "El cierre del mes tiene resultado, caja e IVA." | `financial-reports` | No es contabilidad. | A/C |
| "Los libros de IVA están listos para tu contador." | `legal-books` | BI; no declaración automática. | A |

**Prohibido:** "tiempo real", "IA/ML", "aprende de tus datos", "95% de acierto", "KPIs
configurables", "comparación entre sucursales", "contabilidad completa", "reemplaza al
contador".

### K. Usuarios, auditoría y plataforma

| Claim seguro | Evidencia | Condición / límite | Nivel |
|:--|:--|:--|:--|
| "Cada empleado ve solo lo que le toca." | RBAC + sucursal | Sin permisos por campo. | A |
| "Cortás el acceso en el acto." | sesiones revocables | — | A |
| "La caja sabe a qué sucursal pertenece." | `X-Device-ID` | — | A |
| "Sabés quién cambió un precio o anuló una venta." | auditoría | Solo escrituras; no inmutable. | A/C |
| "Respaldo automático diario con 30 días." | `backup.sh` | Copia externa opcional. | A |
| "Activás la licencia desde la web, sin reinstalar." | `licensing/http.go` | Requiere `license:write`. | A |

**Prohibido:** "MFA/2FA", "SSO/AD", "seguridad bancaria", "auditoría inmutable", "backup
nube incluido", "alta disponibilidad", "sucursales ilimitadas", "terminales ilimitadas en
Core".

---

## 4. Claims que siempre llevan condición

Estos claims **no se pueden decir solos**. La condición va en la misma pieza, no en letra
chica.

| Claim | Condición obligatoria |
|:--|:--|
| "Factura electrónica SIFEN" | "Con tu certificado, timbrado y configuración." |
| "Terminales ilimitadas" | "Con BI Premium; en Core, 1 por sucursal." |
| "Multi-sucursal" | "Sucursales activas según licencia." |
| "Respaldo automático" | "Local diario; copia externa opcional." |
| "Libros de IVA" | "Con BI Premium." |
| "Cobro en dólares" | "Con la tasa del día cargada." |
| "Producción" | "Registra el terminado; el consumo de insumos es aparte." |
| "Reservas" | "Reserva de agenda/tiempo, no de stock." |
| "Auditoría" | "De escrituras, no de lecturas." |
| "Pronósticos" | "Estadísticos, no IA." |

---

## 5. Lista maestra de prohibidos

| Frase prohibida | Por qué | Decir en su lugar |
|:--|:--|:--|
| "ERP completo" | No hay contabilidad ni nómina. | "Sistema de gestión comercial integral." |
| "Maneja todo el negocio" | Invita a contabilidad/nómina. | "Ordena la operación comercial." |
| "Tiene contabilidad" | No hay asientos/balance. | "Libros de IVA y reportes para tu contador." |
| "Reemplaza al contador" | El contador sigue. | "Le entrega datos y libros." |
| "Nómina / sueldos" | No existe. | "Hoy no incluye nómina." |
| "E-commerce / tienda online" | No existe. | "Gestión del local." |
| "Integra WhatsApp" | No existe. | "Cargás el pedido en el sistema." |
| "App móvil" | Es web. | "Se usa desde el navegador." |
| "Funciona offline" | Depende de red/servidor. | "Operación local; sin internet solo SIFEN no sale." |
| "Tiempo real" | Caché 60 s. | "Actualizado al minuto." |
| "IA / machine learning" | Son métodos estadísticos. | "Pronósticos estadísticos." |
| "95% de acierto" | 95 es techo de confianza. | "Confianza declarada de hasta 95%." |
| "Descuenta ingredientes" | La producción no consume insumos. | "Registra el terminado; el insumo se controla aparte." |
| "Kits / combos" | No existen. | "Producto con receta." |
| "Stock reservado" | Reservas son de agenda. | "Reserva de horario; stock al vender." |
| "Balanzas conectadas" | Sin driver. | "Balanza configurada; peso manual." |
| "Inutilización SIFEN" | Fallo 500. | "En corrección." |
| "Factura en dólares" | Solo PYG. | "Factura en guaraníes." |
| "Libros incluidos en Core" | Son BI. | "Libros en BI Premium." |
| "Backup en la nube incluido" | Copia externa opcional. | "Respaldo local + copia externa opcional." |
| "Alta disponibilidad" | Un servidor. | "Respaldo y restauración." |
| "Sucursales ilimitadas" | Cuota. | "Según licencia." |
| "Terminales ilimitadas" | Core 1 por sucursal. | "Ilimitadas con BI Premium." |
| "MFA / SSO / seguridad bancaria" | No existe. | "Roles, permisos y sesiones." |
| "Testimonios / casos de éxito" (inventados) | No hay datos reales. | "Mostrá el flujo, no resultados inventados." |
| "Precio X" | No hay precios públicos. | "Pedí una propuesta." |

---

## 6. Cómo responder objeciones con verdad

| Objeción | Respuesta segura |
|:--|:--|
| "¿Es un ERP? ¿Tiene contabilidad?" | "Es un sistema de gestión comercial integral. La contabilidad con asientos la lleva tu contador; el sistema le entrega libros de IVA y reportes. Un módulo contable está en el plan, sin fecha." |
| "¿Y sueldos?" | "Hoy no incluye nómina." |
| "¿Dónde están mis datos?" | "En tu computadora, dentro de tu negocio. La factura electrónica es lo único que sale, por ley." |
| "¿Necesito internet?" | "Para vender, cobrar y controlar stock, no: funciona en tu red local. Para SIFEN, sí." |
| "¿Y si se rompe la computadora?" | "Hay respaldo diario y guía de restauración. Recomendamos copia externa; se configura." |
| "¿Cuántas sucursales/cajas?" | "Depende de la licencia: 1 sucursal incluida + adicionales; en Core 1 terminal por sucursal, con BI ilimitadas." |
| "¿Factura electrónica ya funciona?" | "El circuito está integrado. Se activa con tu certificado, timbrado y configuración; lo probamos en tu instalación." |
| "¿Es en la nube?" | "No: on-premise. La nube solo si elegís copia externa o VPN para sucursales." |
| "¿Funciona en el celular?" | "Se consulta por navegador; la caja se opera en la terminal del local." |
| "¿Garantizan que voy a vender más?" | "No prometemos resultados. Mostramos cómo el sistema te da control y visibilidad; el resultado depende de tu operación." |

---

## 7. Control de calidad del claim

Antes de aprobar un claim, respondé:

1. ¿Qué módulo lo sostiene?
2. ¿Qué pantalla o flujo lo prueba?
3. ¿Qué condición lo limita?
4. ¿Qué pasa si el cliente lo pone a prueba el primer día?
5. ¿La frase sigue siendo verdad si el cliente tiene Core y no BI?
6. ¿Sigue siendo verdad si no tiene certificado SIFEN?
7. ¿Sigue siendo verdad si no configuró la copia externa?
8. ¿Sigue siendo verdad en una sucursal sin internet?

Si alguna respuesta es "no", el claim necesita condición o no se publica.

---

## 8. Mantenimiento

- Un claim nuevo se agrega acá con evidencia y nivel.
- Si cambia el alcance, se actualiza el claim y la ficha del módulo.
- Si se detecta una frase prohibida en material existente, se corrige y se registra en
  [`05-checklist-veracidad.md`](05-checklist-veracidad.md).
- **Nunca** se "suaviza" un claim hasta que sea falso: se dice la verdad con menos palabras.
