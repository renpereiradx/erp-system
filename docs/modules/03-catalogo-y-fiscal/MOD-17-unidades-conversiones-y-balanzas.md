# MOD-17 · Unidades, conversiones y balanzas

> **En una frase:** el sistema vende por caja, metro, kilo o unidad y convierte la cantidad a
> una unidad base; las balanzas y etiquetas se configuran, pero **el peso se carga a mano**
> (no hay driver de hardware).
>
> **Edición:** Core · **Madurez:** conversiones Operativo; balanzas Parcial
> **Rutas:** `/configuracion/conversiones`, `/configuracion/balanzas`
> **Permisos:** `products:read/write`
> **Evidencia principal:** `business_management/internal/measure/`,
> `erp-webapp/src/features/unit-conversions/`, `features/scales/`

---

## 1. Qué es y para qué sirve

Muchos comercios venden el mismo producto en unidades distintas: la ferretería vende por
caja, metro o unidad; el supermercado por kilo o unidad; la distribuidora por bulto. El
sistema necesita una **unidad base** y un factor de conversión para que el stock y el precio
no se mezclen.

Las **balanzas** agregan el pesaje: se configura la balanza, el formato de etiqueta y el
precio por peso. Hoy el sistema **no se comunica con el hardware**: el peso se ingresa en la
pantalla y el sistema calcula el precio/etiqueta.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Dueño / encargado | Define unidades y conversiones por producto. |
| Cajero / vendedor | Vende en la unidad que el cliente pide; el sistema convierte. |
| Depósito | Recibe en bultos y controla el stock en unidad base. |
| Encargado de balanzas | Configura balanza y formato de etiqueta. |

Se usa al cargar un producto con varias presentaciones y en la operación diaria de pesaje.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Catálogo de 32 unidades | Unidades básicas, peso, volumen, empaque, longitud, servicios. | `internal/shared/validate_unit.go:6-12` |
| Conversión global | Un factor general (ej. caja → kg). | `internal/measure/service.go:73-107` |
| Conversión por producto | Un factor específico para ese producto. | `service.go:73-107` |
| Precedencia de conversión | Específica directa > específica inversa > global directa > global inversa. | `internal/shared` (`FindConversionFactor`) |
| Plantillas de conversión | box→kg 20, bag→kg 5, case→l 12, bundle→kg 10, dozen→unit 12. | `service.go:127-135` |
| Validación en venta/compra/transferencia/ajuste | La cantidad se valida contra la unidad antes de operar. | `identity/service.go:1471-1500` |
| Balanzas configurables | Nombre, IP, puerto, protocolo TCP/RS232/USB, sucursal y formato. | Migración `20260527000000:37-56` |
| Formatos de etiqueta | EAN-13 variable (precio/peso), prefijo, dígitos y plantilla. | Migración `20260527000000:12-34` |
| Pesaje de producto variable | Calcula precio e impuesto a partir del peso. | `measure/service.go:169-227` |
| Etiqueta con EAN-13 | Genera el código con dígito verificador. | `service.go:309-340`, `:443-460` |
| Catálogo de productos de medida variable | Lista los productos que se pesan. | `http/routes.go` (`/scale/catalog`) |

---

## 4. Cómo se ve en la práctica

### Conversión de unidades

1. El producto se carga en su unidad base (ej. kg).
2. Se define una conversión global (caja → kg = 20) o específica del producto.
3. El cajero vende "1 caja" y el sistema convierte a 20 kg para el stock.
4. El precio se calcula por la unidad vendida.

### Balanza y etiqueta

1. Se configura la balanza (IP, puerto, protocolo) y el formato de etiqueta.
2. Se elige un producto de medida variable.
3. Se ingresa el peso en la pantalla.
4. El sistema calcula el precio y genera la etiqueta/EAN-13.
5. La etiqueta se imprime desde la configuración.

---

## 5. Reglas de negocio que afectan al cliente

- **El catálogo de unidades es cerrado: 32 unidades.** No se crean unidades nuevas.
- **El factor de conversión debe ser mayor a cero y las unidades distintas.**
- **La conversión específica del producto gana sobre la global.**
- **La validación de unidad ocurre en venta, compra, transferencia y ajuste.**
- **La balanza no se conecta sola.** El peso se ingresa manualmente.
- **El formato de etiqueta define prefijo, dígitos y tipo de código.**

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Sin driver de balanza** | No hay comunicación con hardware; el peso se carga a mano. |
| **Sin sincronización** | `is_connected`/`last_sync_at` se guardan, pero no hay sync ni test de conexión. |
| **Sin unidades nuevas** | Catálogo cerrado de 32. |
| **Sin conversión por proveedor/sucursal** | La conversión es global o por producto. |
| **Sin historial de factores** | No verificado que se audite el cambio de factor. |
| **Sin etiqueta desde el POS** | La etiqueta se genera desde configuración, no desde la venta. |
| **Sin balanza integrada al carrito** | El peso se carga en la pantalla de pesaje, no en el POS. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"Vendo por caja y por metro y el stock no me da el total."* → conversión a unidad base.
- *"El proveedor me manda bultos y yo vendo unidades."* → factor de conversión.
- *"No sé cuánto cobrar por kilo."* → pesaje con precio.
- *"La etiqueta de la balanza no coincide con el sistema."* → formato y EAN-13 configurados.

---

## 8. Ángulos de comunicación seguros

1. **"Vendé por caja, metro o kilo sin romper el stock."** Ángulo de flexibilidad.
2. **"El sistema convierte y el stock queda en un solo número."** Ángulo de precisión.
3. **"Configurá la etiqueta de la balanza con tu formato."** Ángulo de operación (sin
   prometer conexión).
4. **"El peso se ingresa y el precio se calcula."** Ángulo de pesaje.

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Balanzas conectadas que pesan solas" | No hay driver de hardware. | "Configurá la balanza; el peso se ingresa en el sistema." |
| "Unidades a medida" | Catálogo cerrado de 32. | "Conversiones entre las unidades del catálogo." |
| "Conversión por proveedor o sucursal" | No existe. | "Conversión global o por producto." |
| "Etiqueta generada desde el POS" | Se genera desde configuración. | "Etiquetas desde la configuración de balanzas." |
| "Sincronización automática con la balanza" | No existe. | "Configuración manual, sin sync." |

---

## 10. Prueba en demo

1. Mostrar un producto con unidad base kg y conversión caja→kg.
2. Vender una caja y mostrar el stock convertido.
3. Configurar una balanza y un formato de etiqueta.
4. Ingresar un peso y mostrar el precio calculado y el EAN-13.
5. Aclarar que el peso se ingresó a mano.

**Qué no intentar:** balanza conectada, unidades nuevas, etiqueta desde el POS.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Unidades | `business_management/internal/shared/validate_unit.go` |
| Conversiones | `business_management/internal/measure/service.go` |
| Rutas | `business_management/internal/measure/http/routes.go` |
| Migración de balanzas | `database/migrations/20260527000000_create_scales_tables.up.sql` |
| Pantallas | `erp-webapp/src/features/unit-conversions/`, `features/scales/` |
