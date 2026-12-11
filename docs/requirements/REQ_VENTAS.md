# REQ_VENTAS — Venta de mostrador y pedidos (POS, crédito, anulación)

## 1. Ficha

| Campo | Valor |
|:--|:--|
| Módulo | Ventas (POS, pedidos de mostrador, cuenta corriente, anulaciones) |
| Código | VENTAS |
| Versión | v0.10 |
| Estado | Borrador (backfill: el módulo existe y opera; este REQ formaliza lo vigente) |
| Fecha | 2026-11-30 (v0.10) · 2026-11-30 (v0.9) · 2026-11-28 (v0.8) · 2026-11-27 (v0.7/v0.6) · 2026-11-25 (v0.5) · 2026-11-24 (v0.4) · 2026-11-20 (v0.3) · 2026-11-06 (v0.2) · 2026-09-22 (v0.1) |
| Fuentes | Código y planes ejecutados (counter-orders 2026-09, monorol+descuentos+crédito 2026-09-09, vendor role 2026-09-06/07, BI drill-downs 2026-09-22), AGENTS.md |
| Implementación | ✅ Operativa (BE/FE en producción dev; ver trazabilidad §11) |

## 2. Resumen ejecutivo (para todos)

Ventas es el corazón del ERP: registra cada operación de venta del local — desde el
cliente que paga en efectivo en la caja hasta el pedido tomado en el mostrador que
después pasa a pagar, o la venta a cuenta corriente que el cliente liquida a fin de
mes. Todo queda con su sucursal, su usuario, sus impuestos y su comprobante.

El módulo contempla los tres caminos reales del negocio: **venta directa** (armás el
carrito y cobrás), **pedido de mostrador** (queda pendiente con vencimiento, se
cobra después en caja) y **cuenta corriente** (el cliente se lleva hoy y paga
después, con control de vencimientos y pagos aplicados alcliente más antiguo primero).
Cada venta puede tener descuentos con control por rol, varios medios de pago, y
puede **anularse con aprobación** dejando rastro.

## 3. Cómo funciona — guía no técnica

**Venta directa (caja).** El cajero busca productos (por nombre o escaneando el SKU
de una variante), suma al carrito, aplica un descuento si su rol lo permite, cobra
con uno o varios medios (efectivo, tarjeta, transferencia...) y cierra. El stock
descuenta, el ticket sale por la impresora del navegador y la venta queda ligada a
la sucursal donde se atendió.

**Pedido de mostrador (counter order).** Cuando el cliente pide algo pero va a
pagar después (o va a retirar), el vendedor crea un pedido con código QR. El pedido
vive 72 horas: se puede reclamar en caja (lo convierte en venta cobrada), liberar
(editarlo de nuevo) o dejar vencer automáticamente. Si al cobrar el stock cambió,
la caja lo avisa antes de completar.

**Cuenta corriente.** Una venta a crédito queda con fecha de vencimiento y saldo.
Los pagos del cliente se aplican **de lo más viejo a lo más nuevo** (FIFO) — como
una fila de deudas que se va atendiendo por orden de llegada. La ficha del cliente
muestra saldo, vencidos y pagos aplicados. Si el cliente arrastra una deuda vencida
hace más de un mes, el sistema se lo advierte al cajero cuando lo elige para vender.

**Anulación.** Una venta mal hecha no se borra: se **anula**, pidiendo aprobación
(a quien su rol lo permita). La anulación corre en la sucursal de la venta y queda
auditada. El stock vuelve.

**Roles.** Lo que cada uno puede hacer depende de su rol (9 roles canónicos). El
vendedor, por ejemplo, no ve costos ni puede cancelar ventas ni otorgar descuentos
fuera de su política; sus permisos están podados en el menú y en la API.

## 4. Alcance

**DENTRO:** POS con variantes y SKU plano · descuentos con política por rol ·
múltiples medios de pago · pedidos de mostrador con TTL y QR · cuenta corriente
(vencimientos, pagos FIFO, ficha) · anulaciones con aprobación y auditoría ·
scoping por sucursal · historial de ventas con filtros server-side · ticket de
impresión desde el navegador · drill-downs de BI sobre ventas (pack BI).

**FUERA:** factura electrónica SIFEN (módulo propio; pendiente certificado del
cliente) · precios por volumen/promociones complejas · e-commerce · modo offline
del POS · multi-moneda (el precio opera en guaraníes).

## 5. Actores

| Actor | Interacción |
|:--|:--|
| Cajero | Cobra ventas directas y reclama pedidos en caja |
| Vendedor | Toma pedidos, consulta stock y precios (sin costos); descuento limitado por política |
| Encargado/Administrador | Anula ventas (aprobación), ve reportes, configura descuentos |
| Cliente | Recibe ticket/pedido; en cuenta corriente, paga y consulta su saldo |
| Sistema SIFEN | (futuro) recibe el comprobante electrónico cuando haya certificado |

## 6. Requerimientos funcionales (RF-…)

| ID | Requerimiento | Estado |
|:--|:--|:--|
| RF-VEN-001 | Crear ventas con productos/variantes (búsqueda por SKU de variante resuelve la fila de esa variante), cantidades y precios con impuestos | ✅ Operativa |
| RF-VEN-002 | Cobrar con uno o varios medios de pago por venta: pago dividido real (líneas método+monto) en el wizard de venta y en el modal de cobros; cada método aterriza como su propia fila de pago dentro de una misma transacción (los pagos secuenciales por cobro siguen existiendo) | ✅ Operativa |
| RF-VEN-003 | Aplicar descuentos con política por rol (vendedor con tope; administrador sin tope); registro del descuento por línea | ✅ Operativa |
| RF-VEN-004 | Crear pedidos de mostrador pendientes con QR, TTL 72 h y estados EN CAJA / pendiente / vencido | ✅ Operativa |
| RF-VEN-005 | Reclamar el pedido en caja convirtiéndolo en venta cobrada de forma atómica; guard 409 si ya fue reclamado; aviso si el stock cambió | ✅ Operativa |
| RF-VEN-006 | Vender a cuenta corriente con fecha de vencimiento y saldo por venta | ✅ Operativa |
| RF-VEN-007 | Registrar pagos de cuenta corriente aplicados FIFO (primero lo más viejo) con lock por cliente | ✅ Operativa |
| RF-VEN-008 | Anular venta con flujo de aprobación por rol, corre en la sucursal de la venta y queda auditada | ✅ Operativa |
| RF-VEN-009 | Toda venta y su historial quedan acotadas a la sucursal del usuario (scoping) | ✅ Operativa |
| RF-VEN-010 | Historial de ventas con filtros server-side (fecha, usuario, sucursal, estado) y paginación real | ✅ Operativa |
| RF-VEN-011 | Imprimir ticket desde el navegador (render FE, contrato renderTicket) | ✅ Operativa |
| RF-VEN-012 | Emitir comprobante electrónico SIFEN por venta | ⏳ Pendiente (certificado del cliente) |
| RF-VEN-013 | Vender a crédito con cuotas: el % de interés (recargo total) se define por tabla según la cantidad de cuotas; el interés suma al total de la venta. El wizard de venta ofrece la elección contado/crédito desde su apertura (control visible en todos los pasos); con crédito el paso Pago se omite (la venta financiada nace sin pagos) y el último paso pasa a ser la elección del plan; el panel del carrito informa el recargo y el total financiado | ✅ Operativa |
| RF-VEN-014 | Ver el plan de cuotas de una venta (número, vencimiento, monto, estado) con el estado de cada cuota derivado FIFO del saldo pagado | ✅ Operativa |
| RF-VEN-015 | Configurar los planes de cuotas (cantidad → % recargo) desde Preferencias del negocio: tablas recomendadas y nombre para la tabla propia; se guarda vía settings sin deploy | ✅ Operativa |
| RF-VEN-016 | Activar o desactivar la venta a crédito con cuotas con un switch en Preferencias; apagada oculta el modo crédito del checkout y el editor de planes. El switch gobierna SOLO el plan de cuotas (RN-VEN-010): el crédito por cuenta corriente se controla por cliente (RF-VEN-018) | ✅ Operativa |
| RF-VEN-017 | Configurar la mora por cuotas vencidas (% mensual sobre el saldo impago + días de gracia) desde Preferencias, con valores recomendados y edición propia; el detalle de venta informa la mora por cuota y la acumulada sin modificar el saldo | ✅ Operativa |
| RF-VEN-018 | Candado de crédito por cliente: flag `credit_enabled` (default ON) que bloquea TODO crédito nuevo — plan de cuotas y cualquier venta que quede con saldo abierto ("dejar pendiente"); se edita desde la ficha del cliente con permiso `clients:manage_credit`, con banner y motivo en el wizard cuando el cliente está bloqueado | ✅ Operativa |
| RF-VEN-019 | Al seleccionar un cliente en el wizard de nueva venta, si su cuenta corriente registra deuda vencida hace más de 30 días (saldo impago con vencimiento anterior a la fecha actual menos 30 días), el sistema muestra al cajero una advertencia con el monto vencido y los días del vencimiento más antiguo; la venta no se bloquea | ✅ Operativa |
| RF-VEN-020 | Órdenes guardadas (carritos en el servidor): el carrito de /ventas y /compras se guarda automáticamente en el servidor por operador y sucursal — salir de la página por cualquier camino (menú, atrás, cambio de sucursal, F5, cierre de pestaña, otra terminal) no pregunta ni avisa, y al volver la orden sigue intacta. El menú superior "Órdenes guardadas" lista las propias (pestañas Ventas/Compras, la en curso primera), abre con deep link y elimina con confirmación. Revalidación al abrir: precio vigente en líneas sin precio modificado (con aviso), stock, cliente/proveedor y estado del pedido enlazado, con avisos; lo no disponible marca la línea y bloquea el cobro hasta corregirlo. Tope 20 órdenes por tipo y sucursal, retención 30 días. "Añadir a orden" desde el catálogo y la ficha de producto; "Guardar como orden" desde /pedidos (el pedido queda OPEN; el claim se toma al abrir el wizard y se libera al cerrarlo sin quitar ítems). El cierre contra el cobro es atómico: cobrar o registrar la compra elimina la orden en la misma transacción | ✅ Operativa |
| RF-VEN-021 | Descuento automático por promoción de temporada: al agregar al carrito de /ventas un producto cubierto por una promoción vigente (ver RF-PROD-031), la línea se siembra sola con el % y el motivo de la campaña, el buscador muestra el badge "-{n}% · {campaña}" con el precio descontado, y al vencer la promoción el descuento deja de sembrarse sin acción manual. La promoción NO exige el permiso `sales:apply_discount` al cajero: el backend autoriza la línea solo si el % coincide exacto con la promoción vigente que cubre el producto (RN-VEN-014); editar o quitar el descuento sigue las reglas de siempre. Con el menú de tiers (v1.11) el % de cada producto es el **efectivo**: su pin (acoplado desde la ficha) o el default de la campaña. Atribución por id (v0.10, PLAN_AUDITORIA_PROMOCIONES): la línea de checkout viaja con `promotion_id` y el backend lo valida AL COBRAR — debe ser el winner vigente del resolutor para ese producto con el % exacto (inválido o campaña vencida/borrada ⇒ 400, el id jamás se persiste; línea sin id ⇒ comportamiento anterior) — y la SP lo persiste en `sales_order_details.promotion_id` (pointer de auditoría SIN FK: borrar la campaña no toca líneas históricas; el nombre actual se resuelve por join en el reporte BI y el histórico queda en `discount_reason`). Presupuestos y pedidos siguen sin id (deuda heredada) | ✅ Operativa |

## 7. Requerimientos no funcionales (RNF-…)

| ID | Requerimiento | Estado |
|:--|:--|:--|
| RNF-VEN-001 | El cobro del pedido y el descuento de stock son atómicos (una transacción; sin ventas con stock negativo invisible) | ✅ |
| RNF-VEN-002 | El cálculo de precios/impuestos/descuentos vive en dominio FE puro y lógica BE — nunca en el JSX | ✅ |
| RNF-VEN-003 | El vendedor no recibe en la API datos de costo de proveedor (strip server-side post-cache) | ✅ |
| RNF-VEN-004 | Pedidos vencidos se barren automáticamente (sweep TTL) sin intervención humana | ✅ |
| RNF-VEN-005 | Toda operación de venta/anulación queda auditada (usuario, sucursal, timestamp) | ✅ |

## 8. Reglas de negocio (RN-…)

| ID | Regla | Motivo |
|:--|:--|:--|
| RN-VEN-001 | El pedido de mostrador vence a las 72 horas y pasa a EXPIRED sin notificación crítica | Evita colas de pedidos fantasma; el TTL es la política acordada con el dueño |
| RN-VEN-002 | Los pagos de cuenta corriente se aplican de la deuda más vieja a la más nueva | Práctica comercial estándar; evita discusiones sobre qué factura se pagó |
| RN-VEN-003 | La anulación requiere aprobación de quien tenga el permiso; quien vendió no se autoaprueba | Control interno y auditoría |
| RN-VEN-004 | El vendedor no ve costos ni márgenes, en ninguna pantalla ni endpoint | Protección del dato comercial sensible |
| RN-VEN-005 | Las ventas son por sucursal: se atienden, anulan y reportan en su sucursal | Multi-sucursal nativo; reportes por local |
| RN-VEN-006 | La venta no se borra nunca: se anula (estado) | Trazabilidad contable y fiscal |
| RN-VEN-007 | El interés lo calcula el backend desde la tabla configurada; el FE solo previsualiza con la misma fórmula y envía SOLO la cantidad de cuotas | El recargo es un parámetro comercial: no se admite tasa forjada desde el cliente |
| RN-VEN-008 | El total de la venta incluye el interés (quedan columnas propias `interest_rate`/`interest_amount` para descontarlo en reportes); el vencimiento de la venta es el de la primera cuota descubierta | Toda la maquinaria de saldos/estados/CxC/FIFO existente opera sin cambios y el aging queda veraz |
| RN-VEN-009 | El schedule de cuotas es inmutable: el estado de cada cuota se deriva por lectura (cobertura FIFO del `paid_amount`); el plan solo aplica a una venta nueva PENDING sin pagos | Sin write-paths de pago que tocar; una venta no cambia de plan a mitad de camino |
| RN-VEN-010 | El candado de crédito por cliente (RF-VEN-018) se edita solo con `clients:manage_credit` (ADMIN y ENCARGADO); el switch global `sales.credit_enabled` gobierna únicamente el plan de cuotas, no la cuenta corriente | El bloqueo de crédito lo mueven roles altos, no el mostrador; dos controles con semántica separada y documentada |
| RN-VEN-011 | El flag por cliente nace ON (un deploy no convierte en bloqueados a toda la cartera activa); bloquea solo crédito NUEVO — la cobranza de lo ya adeudado (confirm-payment, cobros parciales, pagos a cuenta) sigue fluyendo igual; el límite `credit_limit` sigue siendo aviso, el candado es el flag | Continuidad comercial: bloquear ≠ congelar la cuenta |
| RN-VEN-012 | La advertencia por mora (RF-VEN-019) es informativa: no bloquea la venta ni el crédito nuevo (el único bloqueo de crédito sigue siendo `credit_enabled`, RF-VEN-018); el umbral usa los tramos de aging fijos — vencida hace más de 30 días equivale a los tramos 31–60, 61–90 y más de 90 — y se evalúa a nivel cliente (todas las sucursales), igual que la cuenta corriente | La mora es informativa (MOD-04): bloquear por mora castigaría al cliente y congelaría la cobranza (RN-VEN-011: bloquear ≠ congelar) |
| RN-VEN-013 | La orden guardada NO es un documento: no toca stock, caja ni cuenta corriente, no tiene numeración y es privada del operador que la creó (otro usuario no la ve ni por id — responde 404; sin permiso nuevo: cuelga de sales:*/purchases:*). El servidor es la fuente de verdad y el diario local del navegador solo cubre cortes de red; nunca viajan datos de cobro (monto recibido, caja, notas del wizard). Sin diálogo de salida: el carrito con autoguardado es la excepción a la confirmación de salida (DESIGN.md §14.3.3); el aviso nativo del navegador queda solo mientras hay un cobro en vuelo | Una "orden zombi" que permita cobrar dos veces es un riesgo de dinero: el cierre atómico en la tx del cobro lo hace imposible |
| RN-VEN-014 | El descuento sembrado por promoción (RF-VEN-021) autoriza la línea SIN `sales:apply_discount` solo si el `discount_percent` de cada línea coincide EXACTO con el % **efectivo** de una promoción vigente que cubra el producto (su pin, o el default si no tiene — v1.11); un precio personalizado (`sale_price`) o un descuento por monto siguen exigiendo el permiso, y sin coincidencia el backend responde 403 como siempre. Si la promoción vence entre el agregado al carrito y el cobro (ej. carrito guardado de un día para otro), el cobro falla con ese 403 y el operador corrige la línea | Sin agujero: sin permiso no se puede reclamar un % mayor al que la campaña ofrece para ese producto; la auditoría de descuento (`discount_reason` = nombre de la campaña, `discount_applied_by`) queda intacta para BI |

## 9. Preguntas frecuentes

**¿El cliente pagó solo parte de la cuenta corriente, qué se paga primero?**
La deuda más vieja (FIFO). La ficha del cliente muestra qué ventas quedaron con
saldo después de aplicar el pago.

**¿Se puede editar una venta cerrada?**
No: se anula y se hace una nueva. La anulación deja rastro y devuelve stock.

**¿Qué pasa si dos cajas reclaman el mismo pedido al mismo tiempo?**
El primero gana; el segundo recibe "ya reclamado" (409) sin romper nada.

**¿El vendedor puede dar descuentos?**
Según su política de rol (tope configurado); encima del tope, solo un administrador.

**¿Cómo funciona la venta en cuotas?**
El wizard de venta muestra desde su apertura el control Contado | Crédito; al elegir
Crédito se preselecciona el primer plan y el paso Pago se omite (la venta financiada
nace sin pagos): el último paso es el plan (p. ej. 6 cuotas +10%) y el carrito
informa el recargo y el total financiado. El interés suma al total (quedan columnas
propias para descontarlo en reportes) y cada cuota vence mes a mes. Los cobros se
aplican primero a la cuota más vieja; el vencimiento de la venta avanza a la primera
cuota impaga, así el aging muestra la verdad.

## 10. Glosario

| Término | Explicación en una línea |
|:--|:--|
| POS | Punto de venta: la pantalla de cobro del sistema |
| Pedido de mostrador (counter order) | Venta pendiente con código QR que se cobra después en caja |
| Orden guardada (saved order) | Carrito de venta o compra guardado en el servidor por el operador; NO es un pedido ni una venta pendiente — no toca stock ni caja y se edita con libertad hasta cobrarse |
| Diario local | Copia del carrito en el navegador, escrita en el acto, que sobrevive cortes de red; se borra al cerrar sesión |
| TTL | Tiempo de vida: cuánto dura algo antes de vencer (72 h para pedidos) |
| FIFO | Primero entra, primero sale: se paga primero la deuda más vieja |
| Cuenta corriente | Vender hoy y cobrar después, con vencimientos y saldo |
| Cuota (installment) | Cada pago mensual de una venta financiada; vence mes a mes desde la venta |
| Recargo total por tabla | Modelo de interés: cada plan de N cuotas tiene un % fijo sobre el total de productos |
| Anulación | Dejar una venta sin efecto (sin borrarla), con aprobación y auditoría |
| Scoping | Cada usuario ve solo los datos de su sucursal |
| SKU de variante | El código de la versión concreta del producto (talle/color); escanearlo elige esa variante |
| SIFEN | Sistema fiscal paraguayo de comprobantes electrónicos |

## 11. Trazabilidad

| Artefacto | Referencia |
|:--|:--|
| Planes ejecutados (conductor/, en git history) | counter-orders (FASES 1-5B + auditoría, BE 9e4ad69/3b26ccf, FE c654d1b), monorol+descuentos+crédito (BE 8427719…, FE 006c8c1…), vendor role & branch (100% 2026-09-06..09-10), variant flat search + filtros historial (2026-09-14), BI drill-downs ventas (RF-BIPACK-021..024, 2026-09-22) |
| Dominio FE | `src/domain/sale/calculations/`, `src/domain/purchase/pricing/`; features `src/features/sales/`, `src/features/transfers/` |
| Tests | Suite FE 1104/1104 (2026-09-22); E2E counter-orders como gate de SQL real |
| REQ relacionados | REQ_BIPACK (BI sobre ventas) · REQ_DEPLOY (ventas por sucursal en la red de la instalación) |
| Crédito con cuotas (v0.2) | Migración `20261106204859_sale_credit_installments`; BE `apply_sale_credit_plan` + `GET /sale/credit-plans`; FE dominio `creditPlan.ts`, modo crédito en CollectionStep, schedule en /cobros-ventas/:id; test integración `sale_credit_installments_test.go`. (v0.5: el modo se elige desde el header del wizard — `SaleCheckoutWizard` estado elevado `creditInstallments`, `CollectionStep` controlado; plan `conductor/PLAN_VENTA_MODO_DESDE_INICIO_2026-11-25.md`) |
| Alerta mora al cajero (v0.4) | BE sin cambios: consume `GET /api/v1/clients/{id}/credit` (vista `v_client_credit_balance`, gate `clients:read`); FE dominio `src/domain/sale/creditOverdue.ts` + hook `useClientOverdueDebt` + banner `client-step-overdue-alert` en ClientStep; tests `creditOverdue.test.ts` y `ClientStep.overdueAlert.test.tsx` |

## 12. Historia de cambios

| Versión | Fecha | Cambio | Autor |
|:--|:--|:--|:--|
| v0.1 | 2026-09-22 | Borrador inicial de backfill (módulo existente): formaliza POS, pedidos de mostrador, crédito FIFO y anulaciones | renpereiradx + agente |
| v0.2 | 2026-11-06 | Ventas a crédito con cuotas: RF-VEN-013..015 + RN-VEN-007..009 (recargo total por tabla configurable, schedule inmutable con estado FIFO derivado) | renpereiradx + agente |
| v0.3 | 2026-11-20 | Candado de crédito por cliente: RF-VEN-018 + RN-VEN-010/011 (flag default ON que bloquea cuotas y saldo abierto; edición ADMIN/ENCARGADO vía `clients:manage_credit`; cobranza intacta). RF-VEN-016 aclarado: el switch global gobierna solo cuotas. Fixes: switch server-side (409 CREDIT_SALES_DISABLED) y payment-status alineado al trigger (pagos a cuenta) | renpereiradx + agente |
| v0.4 | 2026-11-24 | Alerta de mora al cajero: RF-VEN-019 + RN-VEN-012 (al elegir cliente en el wizard, advertencia con monto y antigüedad si su deuda está vencida hace más de 30 días; solo informa, no bloquea; evaluación a nivel cliente con tramos de aging fijos). Sin cambios de backend | renpereiradx + agente |
| v0.5 | 2026-11-25 | RF-VEN-013 UX: elección contado/crédito desde la apertura del wizard (control visible en todos los pasos), paso Pago omitido en crédito, carrito con recargo y total financiado, fila "IVA incluido" (precios con IVA). Solo frontend | renpereiradx + agente |
| v0.6 | 2026-11-27 | Órdenes guardadas: RF-VEN-020 + RN-VEN-013 (autoguardado en servidor por operador y sucursal, sin diálogo de salida, menú superior con pestañas, revalidación al abrir con avisos, cierre atómico contra el cobro, añadir desde catálogo/ficha y guardar desde /pedidos, tope 20 y retención 30 días). Reemplaza el borrador localStorage (8c2807e5, 2026-10-12). Backend: tabla transactions.saved_orders + contexto savedorder; frontend: motor de autoguardado + menú + modales | renpereiradx + agente |
| v0.7 | 2026-11-27 | Promociones de temporada: RF-VEN-021 + RN-VEN-014 (descuento automático con vigencia al vender, autorización sin permiso solo con coincidencia exacta contra la campaña vigente; gestión en /promociones, RF-PROD-031). Plan `conductor/PLAN_PROMOCIONES_TEMPORADA_2026-11-27.md` | renpereiradx + agente |
| v0.8 | 2026-11-28 | Tiers de campaña + acople desde la ficha: RF-PROD-031 extendido (menú de % con default, pin por producto desde el modal editar de /productos) y RN-VEN-014/RF-VEN-021 con % efectivo (pin o default). Plan `conductor/PLAN_PROMOCIONES_TIERS_2026-11-28.md` | renpereiradx + agente |
| v0.9 | 2026-11-30 | Promociones UX + alcance NONE: RF-PROD-031 gana el alcance "Sin asignación automática" (campaña sin cobertura por defecto, solo acoples; el resolutor no cambia — los pins ya aplicaban en cualquier scope) y el modal arma el menú de % con chips removibles y fechas con picker propio (patrón es-PY dd/MM/yyyy HH:mm, selector de año). RF-VEN-021 intacto | renpereiradx + agente |
| v0.10 | 2026-11-30 | Auditoría de promociones: RF-VEN-021 gana atribución por id (`promotion_id` por línea, validado al cobrar contra el winner vigente con % exacto; sin FK — pointer de auditoría). Semántica de RN-VEN-014 intacta (solo se endurece: un id inválido nunca se autoriza ni persiste). Reporte BI de descuentos con filtro por campaña (ver REQ_BIPACK v2.8). Plan `conductor/PLAN_AUDITORIA_PROMOCIONES_2026-11-30.md` | renpereiradx + agente |
| v0.11 | 2026-12-11 | Pago dividido (split payment): RF-VEN-002 gana líneas método+monto en el paso Cobro del wizard (toggle opt-in, modo base), en el modal de cobros y simétricamente en el wizard de compras y el modal de pagos a proveedores. Backend: `payments[]` en `POST /sale/pos-checkout` y `POST /purchase/payment/process` (una fila de pago por método, atómico vía txm; sin migraciones — reusa `process_*_partial_payment` N veces); `PUT /sale/{id}/confirm-payment` ya soportaba el array y ahora lo alimenta el cobro dividido. El cobro en divisa y el modo crédito conservan su flujo de un método | renpereiradx + agente |
