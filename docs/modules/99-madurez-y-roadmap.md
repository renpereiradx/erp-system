# 99 · Madurez, límites y roadmap

> **Para qué sirve:** una vista única del estado real de cada módulo, los límites que
> atraviesan todo el producto y lo que **no existe** en ninguna edición. Es la página que
> product managers y marketing deben consultar antes de aprobar una campaña.

Última revisión: 2026-11-19.

---

## 1. Matriz de madurez

**Leyenda:** ✅ Operativo · 🟡 Parcial (funciona con límites) · ⏳ En desarrollo / pendiente ·
❌ No existe.

| # | Módulo | Edición | Estado | Nota para campaña |
|:--|:--|:--|:--|:--|
| 01 | Ventas y POS | Core | ✅ | Se puede demostrar y prometer. |
| 02 | Pedidos de mostrador | Core | ✅ | Aclarar que no reserva stock. |
| 03 | Presupuestos | Core | 🟡 | Expiración manual; no reserva stock. |
| 04 | Crédito y CxC | Core (cartera BI) | ✅ | Mora informativa, límite no bloquea. |
| 05 | Caja | Core | ✅ | Vender no exige caja abierta. |
| 06 | Inventario y stock | Core | ✅ | Toma de inventario con pantalla; ajuste manual solo API. |
| 07 | Transferencias | Core | ✅ | No hay tracking de transporte. |
| 08 | Reservas y agenda | Core | 🟡 | Agenda, no stock; reportes incompletos. |
| 09 | Compras y requisiciones | Core | 🟡 | Compra completada; requisición no genera OC. |
| 10 | Cuentas por pagar | Core (cartera BI) | 🟡 | Vencimiento fijo a 30 días. |
| 11 | Manufactura | Core | 🟡 | **No descuenta insumos**; solo suma terminado. |
| 12 | Productos y catálogo | Core | ✅ | Variantes una por una. |
| 13 | Precios, costos e impuestos | Core (reporte IVA BI) | 🟡 | Sin listas de precios ni ajuste masivo. |
| 14 | Monedas y medios de pago | Core | ✅ | Tasa manual; sin conciliación. |
| 15 | Facturación SIFEN | Core | 🟡 | **No validada en producción**; inutilización rota. |
| 16 | Documentos e impresión | Core | ✅ | Solo impresoras de red. |
| 17 | Unidades, conversiones y balanzas | Core | 🟡 | Balanzas sin driver; peso manual. |
| 18 | BI y notificaciones | BI | ✅ | Caché 60 s; umbrales fijos. |
| 19 | Reportes financieros | BI | ✅ | No es contabilidad. |
| 20 | Pronósticos | BI | ✅ | Estadístico, no IA. |
| 21 | Auditoría | Core | ✅ | Solo escrituras; no inmutable. |
| 22 | Usuarios, roles y sucursales | Core | ✅ | Sin MFA/SSO. |
| 23 | Licenciamiento y ediciones | Transversal | ✅ | Sin precios; sin portal. |
| 24 | Instalación, respaldo y configuración | Transversal | 🟡 | Offsite/VPN parcial; sin HA. |

**Resumen:** 15 operativos y 9 parciales (24 en total), 0 en desarrollo con fecha. Ningún
módulo se debe presentar como "completo" sin leer su ficha.

---

## 2. Lo que NO existe en ninguna edición

Esta lista es la respuesta corta a "¿tiene…?". Si la respuesta es ❌, no se promete.

| Capacidad | Estado | Qué decir si preguntan |
|:--|:--|:--|
| Contabilidad general (asientos, diario, mayor, balance) | ❌ | "La contabilidad la lleva tu contador; el sistema le entrega libros de IVA y reportes." |
| Nómina / sueldos | ❌ | "Hoy no incluye nómina." |
| E-commerce / tienda online | ❌ | "No es una tienda online; es gestión del local." |
| Integración con WhatsApp / marketplaces | ❌ | "No hay integración; el pedido se carga en el sistema." |
| App móvil nativa | ❌ | "Se usa desde el navegador; el celular sirve para consultar." |
| Modo offline del POS o de sucursal | ❌ | "La operación es local, pero necesita el servidor y la red." |
| Alta disponibilidad / failover | ❌ | "Un servidor con respaldo y restauración." |
| Conciliación bancaria / tarjetas | ❌ | "Se registra el medio de pago; la conciliación es externa." |
| Cobranza automática (email/WhatsApp) | ❌ | "El sistema prioriza; el contacto lo hacés vos." |
| Lotes, series y vencimientos | ❌ | "Stock por producto/variante, sin trazabilidad de lote." |
| Inventario por góndola/ubicación | ❌ | "Stock por sucursal, no por estante." |
| Búsqueda por foto | ❌ | "Búsqueda por nombre, SKU, código o QR." |
| Listas de precios (mayorista/minorista) | ❌ | "Un precio por producto/unidad; descuentos con permiso." |
| Ajuste masivo de precios | ❌ | "Ajuste producto por producto, con historial." |
| Producción que descuenta insumos/kits | ❌ | "La producción suma el terminado; el insumo se registra aparte." |
| Balanzas conectadas por hardware | ❌ | "Se configura la balanza; el peso se ingresa a mano." |
| Autofactura / nota de remisión SIFEN | ❌ | "FE, NCE y NDE." |
| Factura electrónica en dólares | ❌ | "SIFEN solo en guaraníes." |
| Inutilización SIFEN operativa | ❌ (fallo) | "Implementada, con fallo conocido en corrección." |
| Libros de IVA en Core | ❌ | "Los libros son BI Premium." |
| MFA / 2FA / SSO / LDAP | ❌ | "Usuario y contraseña; roles y sesiones." |
| Multi-empresa / multi-tenant | ❌ | "Una instalación por cliente." |
| Auditoría de lecturas | ❌ | "Se auditan escrituras, no consultas." |
| Registro inmutable / WORM | ❌ | "Trail exportable, no inmutable." |
| Precios públicos | ❌ | "Propuesta según sucursales y cajas." |

---

## 3. Defectos conocidos que afectan la promesa

> **Regla:** un defecto conocido no se oculta; se saca de la demo y del claim hasta que se
> corrija. Si el cliente lo pregunta, se responde con honestidad.

| Defecto | Impacto | Qué no decir | Mitigación comercial |
|:--|:--|:--|:--|
| Inutilización SIFEN devuelve 500 (columna `serie` ausente) | No se puede inutilizar un rango | "Inutilización incluida" | Decir "en corrección"; no demostrar. |
| SIFEN sin validación real documentada | No hay evidencia de DE aprobado en producción | "Facturación probada" | "Circuito implementado; se activa con certificado y prueba." |
| Manufactura no consume insumos | La receta no descuenta stock de insumos | "Descuenta ingredientes" | "Registrá producción y consumo por separado." |
| Reservas no reservan stock | No aparta mercadería | "Stock reservado" | "Reserva de agenda/tiempo." |
| Compras: UI siempre COMPLETED | No hay bandeja de OC pendientes | "Órdenes pendientes de recepción" | "Compra y recepción en un flujo." |
| Requisición no genera OC | Aprobar no compra | "Genera la orden" | "Pedido interno aprobado; la compra se carga aparte." |
| CxP: vencimiento fijo 30 días | No hay plazos por proveedor | "Plazos configurables" | "Vencimiento estándar a 30 días." |
| Cancelación sin guard de autoaprobación | Quien tiene `sales:cancel` puede aprobar su solicitud | "Nadie aprueba su propia anulación" | Evitar la promesa; recomendar segregación de roles. |
| Caja: filtros no server-side | Volumen grande puede ser lento | "Filtros del servidor" | "Filtros en pantalla." |
| Caja: venta no exige caja abierta | La conciliación depende de disciplina | "No se vende sin caja" | "Recomendamos abrir caja antes de cobrar." |
| Pantalla de sucursales por rol, no permiso | Un rol custom con `branches:write` no la ve | "Permisos por rol" | Documentar la inconsistencia. |
| Copia externa no validada en campo | No hay evidencia en producción | "Backup nube probado" | "Disponible; verificar por cliente." |
| Aging CxC con criterios distintos | Resumen y lista pueden no coincidir | "Aging exacto por vencimiento" | "Aging por antigüedad; revisar detalle." |
| Rentabilidad neta depende de egresos manuales | Si no se cargan, neto = bruto | "Rentabilidad neta por producto" | "Margen bruto por entidad; neto general." |
| Contraseña mínimo 6, sin MFA | Seguridad básica | "Seguridad bancaria" | "Roles y sesiones revocables." |

---

## 4. Roadmap honesto

El roadmap se cuenta **solo si el cliente lo pregunta**, sin fecha y sin imagen de producto.

| Tema | Estado | Cómo decirlo |
|:--|:--|:--|
| Contabilidad (asientos, balance) | Planificado, sin fecha | "Está en nuestro plan de desarrollo." |
| Nómina | No descartado, fuera del paquete | "Hoy no está en el paquete." |
| Copia externa/3-2-1 | Implementada, validación de campo pendiente | "Disponible; la validamos con cada cliente." |
| Sucursales sin internet | Fuera de alcance | "La sucursal necesita conexión; el local principal opera en red local." |
| App móvil | No planificada | "Se usa por navegador." |
| IA/ML en pronósticos | No planificada | "Usamos métodos estadísticos." |
| Listas de precios | No planificada | "Un precio por producto/unidad." |
| Producción con consumo automático | Pendiente | "Hoy el consumo se registra aparte." |
| Inutilización SIFEN | Corrección pendiente | "Está en corrección." |

**Regla:** nunca atar una fecha ("este año", "el mes que viene"). Vender lo que existe hoy.

---

## 5. Dependencias entre módulos

| Si se vende… | Depende de… | Cuidado |
|:--|:--|:--|
| POS | Productos, precios, impuestos, stock, caja, medios de pago | Sin productos no hay demo. |
| Crédito/cuotas | Cliente con crédito, tabla de planes, caja | La mora no se cobra sola. |
| Pedidos | POS, productos, caja | No reserva stock. |
| Presupuestos | Productos, precios, impuestos, impresión | Expiración manual. |
| Inventario | Productos, sucursales, compras/ventas | Sin movimientos no hay historial. |
| Transferencias | Sucursales, stock, permisos | Requiere acceso a origen y destino. |
| Reservas | Productos reservables, agenda, ventas | No mueve stock. |
| Compras | Proveedores, productos, costos, CxP | Recepción inmediata. |
| Manufactura | Insumos, recetas, stock | No consume insumos. |
| SIFEN | Certificado, timbrado, configuración, ventas | Sin certificado no emite. |
| BI | Pack BI, datos operativos, permisos | Sin datos no hay tablero. |
| Reportes financieros | Pack BI, ventas, compras, caja | No es contabilidad. |
| Pronósticos | Pack BI, histórico de ventas | Necesita historial suficiente. |
| Auditoría | Core, escrituras | No audita lecturas. |
| Usuarios/sucursales | Licencia (cuota), terminales | Core: 1 terminal por sucursal. |

---

## 6. Cómo se actualiza esta matriz

1. Al cerrar una capacidad, cambiar ✅/🟡/⏳/❌ y la nota.
2. Al corregir un defecto, sacarlo de §3 y actualizar el claim library.
3. Al cambiar una edición, actualizar §1 y `MOD-23`.
4. Al detectar una afirmación falsa en material, agregarla a §3 y al checklist.
5. **Ningún cambio se considera cerrado si esta matriz quedó desactualizada.**
