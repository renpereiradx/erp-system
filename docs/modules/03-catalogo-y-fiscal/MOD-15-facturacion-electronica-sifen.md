# MOD-15 · Facturación electrónica SIFEN

> **En una frase:** el sistema incluye el circuito de facturación electrónica de SIFEN
> —emisión, CDC, QR, KuDE y notas— y lo activa cuando el cliente tiene certificado, timbrado
> y configuración; **no viene "funcionando" de fábrica**.
>
> **Edición:** Core (el circuito fiscal y su dashboard) · los libros de IVA son **BI Premium**
> **Madurez:** **Parcial** — implementado en código, sin validación real de punta a punta
> **Rutas:** `/finance/sifen-ops`, `/finance/sifen-inutilizacion`; panel fiscal en el detalle
> de venta · **Permisos:** `sifen:read`, `sifen:write`
> **Evidencia principal:** `business_management/internal/sifen/`, `docs/sifen/`,
> `erp-webapp/src/components/sifen/SaleFiscalPanel.tsx`

---

## 1. Qué es y para qué sirve

SIFEN es el sistema de facturación electrónica de Paraguay. El módulo permite:

1. **Configurar** el emisor y el ambiente (TEST/PROD).
2. **Emitir** una factura electrónica (FE) por venta.
3. **Generar** el CDC, el QR y el KuDE (representación gráfica).
4. **Emitir notas** de crédito (NCE) y débito (NDE) sobre una factura.
5. **Reintentar** envíos dentro de la ventana.
6. **Inutilizar** rangos de numeración no usados.
7. **Monitorear** rechazos, pendientes y saltos de numeración.
8. **Reconciliar** el estado local con SIFEN.

> **Estado real, sin maquillaje:** el circuito está implementado y probado con mocks/golden
> tests, pero **no hay evidencia de una factura aprobada por SIFEN real** en este repositorio.
> La inutilización tiene un fallo conocido (ver §6). Por eso la madurez es **Parcial** y no se
> puede afirmar "facturación electrónica probada en producción".

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Dueño / administración | Carga certificado, timbrado y configuración. |
| Cajero / facturador | Emite la factura al cobrar. |
| Contador | Revisa estado fiscal, notas y libros (BI). |
| Soporte | Diagnostica rechazos y reconciliación. |

Se usa en cada venta de una sucursal habilitada fiscalmente y en el cierre mensual.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Factura electrónica (FE) | Emite el DE tipo 1 por una venta. | `sifen/domain.go:26-28` |
| Nota de crédito (NCE) | Ajusta una factura aprobada (devolución/descuento). | `domain.go:29`; `emission_service.go:431-524` |
| Nota de débito (NDE) | Ajusta una factura aprobada (cargo adicional). | `domain.go:30-32` |
| CDC de 44 dígitos | Genera el código único con dígito verificador. | `sifen/cdc.go`; `domain.go:53-62` |
| QR y KuDE | Genera el QR de consulta y la representación gráfica. | `sifen/qr.go:11-30`; `kude.go:12-40` |
| Firma XAdES | Firma el DE con el certificado del emisor. | `sifen/signer_xmldsig.go` |
| Envío SOAP a SIFEN | Envía el DE y procesa la respuesta. | `sifen/client_soap.go:62-186` |
| Reintento y ventana de 72 h | Reenvía DE pendientes dentro de la ventana. | `sifen/worker.go:26-33` |
| Cancelación | Evento de cancelación (48 h FE / 168 h notas). | `sifen/cancellation_service.go:45-49` |
| Inutilización de rango | Registra y envía el evento de inutilización (≤1000 números). | `sifen/inutilization_service.go` |
| Dashboard fiscal | Rechazos por código, pendientes, extemporáneos y timbrados. | `sifen/metrics.go`; `FiscalOpsDashboard` |
| Reconciliación | Consulta el CDC y compara con el estado local. | `sifen/reconciliation_service.go` |
| Configuración TEST/PROD | Un ambiente por configuración, con certificado y timbrado. | `sifen/service.go:44-73` |
| Habilitación fiscal por sucursal | Una sucursal puede vender sin SIFEN hasta que se habilita. | `emission_service.go:69-77` |

---

## 4. Cómo se ve en la práctica

### Puesta en marcha (requiere al cliente)

1. El cliente obtiene su **certificado digital** (.p12/.pfx) y su **timbrado** en SGTM.
2. El administrador carga certificado, contraseña, RUC, timbrado y datos del emisor.
3. Se elige el ambiente (TEST para pruebas, PROD para producción).
4. Se habilita la emisión fiscal en la sucursal.
5. Se emite una factura de prueba y se verifica la respuesta.

### Venta

1. El cajero cobra normalmente.
2. Si la sucursal está habilitada, el sistema asigna número y CDC dentro de la transacción.
3. El envío a SIFEN es **asíncrono** (no bloquea la venta).
4. El estado pasa a EMITIDO, APROBADO, APROBADO_OBS o RECHAZADO.
5. Se imprime el ticket/KuDE; si fue rechazado, se puede reintentar dentro de la ventana.

### Nota de crédito/débito

1. Se abre la venta original (debe estar aprobada).
2. Se emite NCE o NDE con motivo y monto.
3. Se envía y se actualiza el estado.

---

## 5. Reglas de negocio que afectan al cliente

- **Solo se emiten FE, NCE y NDE.** No hay autofactura (AFE) ni nota de remisión (NRE).
- **Solo guaraníes.** Una venta expresada en divisa se rechaza para SIFEN. El cobro en
  dólares de una venta en guaraníes es otro flujo: no cambia la moneda del DE.
- **El certificado es del cliente.** Sin certificado no hay emisión real, ni siquiera en
  TEST (la DNIT exige el certificado del contribuyente).
- **El timbrado es del cliente.** No hay timbrados genéricos.
- **La emisión es asíncrona.** La venta no espera a SIFEN; el estado se actualiza después.
- **Ventana de 72 h para reenviar.** Pasada la ventana, el DE queda extemporáneo.
- **Cancelación: 48 h para FE, 168 h para notas.**
- **Una sucursal sin habilitación fiscal vende sin DE.** No se bloquea la venta.
- **El estado fiscal se deriva de `fiscal_documents`**, no de la venta.
- **La reimpresión se bloquea** para CANCELADO/INUTILIZADO y pide confirmación en RECHAZADO.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Sin validación real documentada** | No hay evidencia de un DE aprobado por SIFEN real; el checklist de arranque lo deja pendiente. |
| **Inutilización con fallo conocido** | El repo incluye `serie` en el INSERT/SELECT, pero la tabla no tiene esa columna: `POST`/`GET /sifen/inutilize` devuelven 500. La guía comercial ya lo lista como fallo pendiente. |
| **Solo FE/NCE/NDE** | No hay AFE, NRE, boleta, retención ni otros documentos. |
| **Solo PYG** | No se emite en dólares. |
| **Sin contingencia offline** | No hay `iTipEmi=2`; si SIFEN no responde, la venta queda pendiente y se reintenta. |
| **Sin envío automático por email** | El comprobante PDF se puede enviar si SMTP está configurado; no es automático. |
| **Libros de IVA en BI** | `/financial-reports/*` (libros) requiere pack BI; el dashboard fiscal sí es Core. |
| **Un solo timbrado activo por sucursal/tipo** | No hay múltiples timbrados simultáneos. |
| **Sin multi-empresa** | Una instalación = un emisor. |

> **Lectura correcta del estado:** "incluye el circuito SIFEN" ≠ "factura electrónica
> funcionando en su instalación". La segunda afirmación requiere certificado, timbrado,
> configuración y una prueba real aprobada.

---

## 7. Dolores que resuelve (voz de cliente)

- *"Tengo que emitir factura electrónica y no quiero un sistema aparte."* → circuito SIFEN
  dentro del mismo sistema.
- *"No sé si la factura salió aprobada o rechazada."* → estado fiscal y dashboard.
- *"El contador me pide los libros y armo Excel."* → libros de IVA (con BI).
- *"Se me rechazó una factura y no sé por qué."* → código de rechazo y reintento.
- *"Quedaron números sin usar y no sé cómo inutilizarlos."* → módulo de inutilización
  (con fallo conocido a corregir).

---

## 8. Ángulos de comunicación seguros

1. **"Facturación electrónica integrada, sin sistema aparte."** Ángulo de integración.
2. **"El estado de cada comprobante, a la vista."** Ángulo de control.
3. **"Notas de crédito y débito desde la misma venta."** Ángulo de ciclo fiscal.
4. **"El contador recibe los libros de IVA."** Ángulo de tranquilidad (aclarar que los
   libros requieren BI Premium).
5. **"Se activa con tu certificado y tu timbrado."** Ángulo de puesta en marcha honesta.

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Facturación electrónica probada / funcionando en producción" | No hay evidencia de un DE aprobado real; requiere certificado y configuración. | "Incluye el circuito SIFEN; se activa con certificado, timbrado y prueba." |
| "Inutilización de comprobantes incluida" | El endpoint devuelve 500 por un fallo de esquema. | "La inutilización está implementada, con un fallo conocido en corrección." |
| "Autofactura / nota de remisión electrónica" | No implementadas. | "FE, NCE y NDE." |
| "Factura en dólares" | SIFEN solo PYG. | "Factura en guaraníes." |
| "Libros de IVA incluidos en Core" | Requieren pack BI. | "Libros de IVA en BI Premium." |
| "Envío automático de facturas por mail" | Requiere SMTP; no es automático por defecto. | "Comprobante PDF y envío si se configura SMTP." |
| "Contingencia offline" | No hay `iTipEmi=2`. | "Reintento dentro de la ventana de 72 h." |
| "Multi-empresa / varios emisores" | Una instalación = un emisor. | "Un emisor por instalación." |

---

## 10. Prueba en demo

**Lo que se puede mostrar con seguridad:**

1. La configuración fiscal (ambiente, certificado, timbrado, sucursal habilitada).
2. El panel fiscal con estados y rechazos.
3. El detalle fiscal de una venta con CDC y QR.
4. La emisión de una NCE/NDE en un entorno controlado.
5. La reconciliación y el reintento.

**Lo que no se debe prometer en vivo:** una factura aprobada por SIFEN real sin haberla
probado en esa instalación; la inutilización (fallo conocido).

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Dominio | `business_management/internal/sifen/domain.go` |
| Emisión | `business_management/internal/sifen/emission_service.go` |
| Cancelación | `business_management/internal/sifen/cancellation_service.go` |
| Inutilización | `business_management/internal/sifen/inutilization_service.go` |
| Rutas | `business_management/internal/sifen/http/routes.go` |
| Documentación operativa | `business_management/docs/sifen/` (RUNBOOK_OPS, decisiones) |
| Pantallas | `erp-webapp/src/pages/finance/FiscalOpsDashboard`, `SkippedNumbersPage` |
| Requerimiento | `docs/requirements/REQ_VENTAS.md` (RF-VEN-012), `REQ_BIPACK` (libros) |
