# MOD-16 · Documentos e impresión

> **En una frase:** la venta y el presupuesto salen impresos en la impresora de red del local;
> el comprobante también se puede descargar en PDF o enviar por correo si el negocio lo
> configura.
>
> **Edición:** Core · **Madurez:** Operativo (impresoras de red)
> **Rutas:** `/configuracion/impresoras` · **Permisos:** `documents:read`,
> `documents:write`
> **Evidencia principal:** `business_management/internal/documents/`,
> `erp-webapp/src/pages/PrintersPage.tsx`

---

## 1. Qué es y para qué sirve

Es la capa que convierte una venta o un presupuesto en un documento imprimible. Incluye:

- **Ticket de venta** (render y envío a impresora).
- **Comprobante PDF** de la venta.
- **Envío por email** del comprobante (si hay SMTP).
- **Ticket de presupuesto** y su PDF.
- **KuDE** de notas de crédito/débito por CDC.
- **Configuración de impresoras** por sucursal.

Sin esta capa, la venta existe en pantalla pero no hay papel para el cliente.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Cajero | Imprime el ticket al cobrar. |
| Vendedor | Imprime el presupuesto. |
| Encargado / soporte | Configura impresoras y prueba conectividad. |
| Administración | Descarga o envía comprobantes. |

Se usa en cada venta (ticket) y al configurar una caja nueva o una comanda de cocina.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Impresora por sucursal | Cada local tiene sus impresoras. | `documents/domain.go:26,34-39` |
| Propósito de impresora | RECEIPT (ticket), KITCHEN (cocina), BAR (barra). | `domain.go:26` |
| Ancho de papel | 58 mm (32 columnas) u 80 mm (48 columnas). | `domain.go:271-291` |
| Codepage | CP858, CP850 o CP437 para caracteres locales. | `domain.go:271-291` |
| Cajón de dinero | Puede abrir el cajón al imprimir. | `domain.go:271-291` |
| Impresora predeterminada | Define cuál se usa por defecto en la sucursal. | `domain.go:271-291` |
| ESC/POS | Negrita, doble altura/ancho, corte, raster y QR. | `documents/escpos/encoder.go:63-235` |
| Envío por TCP | Se conecta a la impresora de red por IP/puerto. | `documents/service.go:582-587` |
| Prueba de impresión | Botón de test para verificar la conexión. | `documents/http/routes.go:44` |
| Ticket de venta | Renderiza e imprime el ticket de una venta. | `routes.go:25-26` |
| Comprobante PDF | Genera el PDF de la venta. | `routes.go:27` |
| Envío por email | Envía el comprobante si SMTP está configurado. | `routes.go:28`; `service.go:441-456` |
| Ticket de presupuesto | Renderiza e imprime el presupuesto. | `routes.go:33-35` |
| KuDE de notas | Genera el PDF del KuDE por CDC. | `routes.go:30` |
| Contador de reimpresiones | Lleva cuántas veces se reimprimió un documento. | `service.go:143-152`, `:608-637` |

---

## 4. Cómo se ve en la práctica

1. El administrador entra a **Configuración → Impresoras**.
2. Crea la impresora: nombre, sucursal, IP, puerto, ancho, codepage y propósito.
3. La marca como predeterminada y prueba la conexión.
4. El cajero cobra y el ticket sale por la impresora configurada.
5. Si necesita el PDF, lo descarga; si el negocio tiene SMTP, lo envía por correo.
6. Para cocina/barra, se configura una impresora con su propósito y se imprime la comanda.

---

## 5. Reglas de negocio que afectan al cliente

- **Solo impresoras de red.** El sistema rechaza USB/Bluetooth con un mensaje explícito.
- **Cada impresora pertenece a una sucursal.**
- **El ancho y el codepage se configuran por impresora.** Un ticket de 80 mm no se imprime
  bien en 58 mm.
- **La reimpresión queda contada.** Es un control de uso, no un bloqueo.
- **El envío por email requiere SMTP.** Si no está configurado, el sistema responde
  "skipped", no falla la venta.
- **El KuDE se genera por CDC.** Es la representación gráfica de la nota.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Solo red (TCP)** | No hay soporte USB, Bluetooth ni serie. |
| **No imprime desde el celular** | El flujo es desde la terminal/navegador del local. |
| **Sin cola de impresión** | No hay reintento automático si la impresora está apagada (no verificado). |
| **Sin impresión en la nube** | La impresora debe estar en la red del local. |
| **Sin diseño de ticket editable** | El formato es del sistema; no hay editor gráfico. |
| **Sin envío automático de facturas** | El email es una acción, no un disparo automático. |
| **Sin impresión de etiquetas de producto** | Las etiquetas QR se imprimen desde la ficha del producto, no desde impresoras ESC/POS. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"El ticket no sale o sale cortado."* → configuración de ancho y prueba.
- *"La comanda de cocina se pierde."* → impresora con propósito KITCHEN/BAR.
- *"El cliente pide la factura por mail."* → comprobante PDF y envío si hay SMTP.
- *"No sé cuántas veces se reimprimió un ticket."* → contador de reimpresiones.

---

## 8. Ángulos de comunicación seguros

1. **"El ticket sale impreso al cobrar."** Ángulo de formalidad.
2. **"Cada local con su impresora y su formato."** Ángulo multi-sucursal.
3. **"Comanda a cocina y barra."** Ángulo de operación gastronómica.
4. **"Comprobante en PDF y por correo."** Ángulo de posventa (condicionado a SMTP).

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Impresión USB/Bluetooth" | Solo se soporta red (TCP). | "Impresoras de red (IP/puerto)." |
| "Imprimir desde el celular" | No hay flujo móvil de impresión. | "Impresión desde la terminal del local." |
| "Envío automático de facturas" | El email es una acción; requiere SMTP. | "Descargá el PDF o enviálo si configurás SMTP." |
| "Diseñador de tickets" | No hay editor de formato. | "Formato de ticket del sistema." |
| "Cola con reintento" | No verificado. | "Impresión directa a la impresora de red." |

---

## 10. Prueba en demo

1. Configurar una impresora de red y probar la conexión.
2. Cobrar y mostrar el ticket impreso.
3. Descargar el comprobante PDF.
4. Mostrar una comanda a cocina/barra.
5. Mostrar el contador de reimpresiones.

**Qué no intentar:** impresora USB, impresión desde celular, envío automático.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Dominio | `business_management/internal/documents/domain.go` |
| Servicio | `business_management/internal/documents/service.go` |
| ESC/POS | `business_management/internal/documents/escpos/encoder.go` |
| Rutas | `business_management/internal/documents/http/routes.go` |
| Pantalla | `erp-webapp/src/pages/PrintersPage.tsx` |
