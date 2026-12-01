# MOD-14 · Monedas y medios de pago

> **En una frase:** el negocio vende en guaraníes y puede cobrar en dólares con la tasa del
> día, usando los medios de pago que haya configurado.
>
> **Edición:** Core · **Madurez:** Operativo
> **Rutas:** `/configuracion/monedas`, `/configuracion/tipos-cambio`,
> `/configuracion/metodos-pago` · **Permisos:** `payments:read`, `payments:write`
> **Evidencia principal:** `business_management/internal/currency/`,
> `internal/paymentmethod/`, `internal/sale/exchange_rate_service.go`

---

## 1. Qué es y para qué sirve

Define la **moneda base** del negocio (guaraníes), las monedas aceptadas para cobro (dólares)
y la **tasa de cambio** con la que se convierte cada cobro. También define los **medios de
pago** disponibles en el POS (efectivo, tarjeta, transferencia, etc.).

Sirve para vender en guaraníes sin sorpresas y para aceptar dólares sin calcular la tasa a
mano en una libreta.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Dueño / administración | Configura monedas, tasa del día y medios de pago. |
| Cajero | Cobra en la moneda elegida; el sistema convierte. |
| Encargado | Verifica que la tasa del día esté cargada. |

Se usa al abrir el día (cargar la tasa) y en cada cobro en divisa.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Moneda base única | Todo el sistema consolida en una moneda (guaraníes). | `currency/domain.go:8-22` |
| Monedas con símbolo y decimales | Cada moneda se muestra con su formato. | `currency/domain.go:8-22` |
| Conversión de moneda | Convierte un monto usando la tasa vigente. | `currency/http/convert.go` |
| Tipos de cambio con fecha y fuente | La tasa se registra con fecha, fuente y vigencia. | `sale/domain.go:375-386` |
| Validación al cobrar en divisa | Si no hay tasa, el cobro se rechaza con un mensaje claro. | `sale/payment_currency.go:22-31`, `:66-77` |
| Medios de pago configurables | El negocio define qué medios acepta. | `paymentmethod/domain.go:12-19` |
| Bootstrap de configuración | Monedas, medios y tasas del día en una sola carga. | `paymentmethod/http/routes.go:30-32` |
| Notificación de tasa faltante | La campana avisa si no se cargó la tasa del día (BI). | `notification/domain.go:10-30` |

---

## 4. Cómo se ve en la práctica

1. El administrador define la moneda base (Gs.) y las monedas de cobro (US$).
2. Cada día carga la tasa de cambio (o la actualiza antes de cobrar).
3. El cajero cobra en guaraníes o en dólares; si elige dólares, el sistema convierte.
4. El pago queda registrado en la moneda del cobro, con su tasa.
5. Los reportes consolidan en moneda base.

---

## 5. Reglas de negocio que afectan al cliente

- **La moneda base es una sola.** No se puede tener dos bases.
- **La tasa de cambio se carga a mano.** No hay integración con la cotización del BCP ni con
  un proveedor externo.
- **Si no hay tasa, no se cobra en divisa.** El sistema no inventa una tasa.
- **El precio del producto está en moneda base.** El dólar es un medio de cobro, no una lista
  de precios paralela.
- **Los medios de pago no están integrados con terminales.** Se registran; el cobro físico se
  hace por fuera.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Sin cotización automática** | La tasa se carga manualmente. |
| **Sin integración con posnet/adquirente** | No se concilia con la tarjeta. |
| **Sin conciliación bancaria** | No se cruza el extracto bancario. |
| **Sin precios en dólares** | El precio está en guaraníes; el cobro puede ser en dólares. |
| **Sin multi-moneda consolidada en analítica** | Algunos reportes suman montos sin convertir (limitación a documentar). |
| **Sin pago con QR bancario** | No hay pasarela. |
| **Sin débito automático** | No hay cobro recurrente. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"Cobro en dólares y calculo la tasa con la calculadora del celular."* → conversión con la
  tasa del día.
- *"No sé a qué tasa cobré ayer."* → registro de la tasa usada.
- *"Cada cajero acepta medios distintos."* → medios configurados por el negocio.
- *"Se me olvidó cargar la tasa y cobré mal."* → aviso de tasa faltante (BI).

---

## 8. Ángulos de comunicación seguros

1. **"Cobrá en guaraníes o dólares con la tasa del día."** Ángulo de flexibilidad.
2. **"La tasa queda registrada con cada cobro."** Ángulo de control.
3. **"Definí una vez los medios de pago y usalos en todas las cajas."** Ángulo de
   estandarización.

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Cotización automática del dólar" | La tasa se carga a mano. | "Cargá la tasa del día; el sistema convierte." |
| "Cobro con tarjeta integrado" | No hay integración con posnet. | "Registrá el medio de pago; el cobro se hace por la terminal." |
| "Conciliación bancaria" | No existe. | "Registro de pagos y su medio; conciliación externa." |
| "Precios en dólares" | El precio está en guaraníes. | "Cobro en dólares con tasa." |
| "Pago con QR" | No hay pasarela. | "QR para pedidos/etiquetas, no para cobrar." |
| "Suscripciones/débito automático" | No existe. | "Cobro puntual." |

---

## 10. Prueba en demo

1. Mostrar la moneda base y la moneda de cobro.
2. Cargar una tasa y cobrar una venta en dólares.
3. Mostrar la conversión y el registro de la tasa.
4. Intentar cobrar en dólares sin tasa y mostrar el rechazo.
5. Mostrar los medios de pago configurados.

**Qué no intentar:** cotización automática, tarjeta integrada, conciliación bancaria.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Monedas | `business_management/internal/currency/` |
| Medios de pago | `business_management/internal/paymentmethod/` |
| Tipos de cambio | `business_management/internal/sale/exchange_rate_service.go` |
| Rutas | `business_management/internal/sale/http_exchange.go` |
| Pantallas | `erp-webapp/src/pages/Currencies.tsx`, `ExchangeRates.tsx`, `PaymentMethods.tsx` |
