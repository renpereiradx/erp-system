# MOD-07 · Transferencias entre sucursales

> **En una frase:** mover mercadería de un local a otro con un circuito aprobado, enviado y
> recibido, sin que el stock se pierda en el camino.
>
> **Edición:** Core · **Madurez:** Operativo
> **Rutas:** `/transferencias` · **Permisos:** `transfers:read`, `transfers:write`, acceso a
> las sucursales de origen y destino
> **Evidencia principal:** `business_management/internal/identity/` (transferencias),
> `erp-webapp/src/features/transfers/`

---

## 1. Qué es y para qué sirve

Cuando un local necesita un producto que está en otro, no alcanza con "mandarlo": hay que
saber qué salió, qué llegó y quién lo autorizó. La transferencia es ese documento.

El stock **no se mueve al crear la transferencia**. Se descuenta del origen cuando se envía
y se suma al destino cuando se recibe. Así queda un estado intermedio ("en tránsito") que
representa la mercadería que está en un vehículo o en poder de alguien.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Depósito / inventario | Arma la transferencia y despacha. |
| Encargado de sucursal | Aprueba, envía o recibe según su rol. |
| Dueño | Controla el flujo entre locales y detecta faltantes. |

Se usa cuando hay faltante en un local, cuando se redistribuye mercadería o cuando se
devuelve algo al depósito central.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Estados completos | PENDING, APPROVED, REJECTED, SHIPPED, IN_TRANSIT, RECEIVED, CANCELLED. | `internal/identity/domain.go:431-448` |
| Tipos de transferencia | STANDARD, URGENT, RETURN, ADJUSTMENT. | `domain.go:431-448` |
| Permisos por estado y sucursal | Aprobar/cancelar: origen; recibir: solo destino. | `identity/service.go:1579-1591` |
| Stock al enviar y al recibir | TRANSFER_OUT al SHIPPED; TRANSFER_IN al RECEIVED. | Migración `20260402212000:65-140` |
| Cantidades pedida/enviada/recibida | Se puede enviar o recibir una cantidad distinta y queda registrado. | Migración `20260402203000:63` |
| Validación de unidades | La cantidad se expresa en una unidad válida y se convierte. | `identity/service.go:1471-1500` |
| Origen distinto de destino | La base de datos impide una transferencia al mismo local. | Migración `20260402203000:41` |
| Servicios excluidos | Un servicio no se transfiere. | `identity/service.go:2150-2156` |
| Historial y estados visibles | La pantalla muestra el circuito y quién hizo cada paso. | `features/transfers/components/TransfersPage.tsx` |

---

## 4. Cómo se ve en la práctica

```
Sucursal A detecta faltante
   → Crea transferencia (origen A, destino B, productos y cantidades)
   → Encargado de A aprueba
   → Depósito de A despacha (SHIPPED): baja el stock de A
   → Queda IN_TRANSIT: la mercadería está en camino
   → Sucursal B recibe (RECEIVED): sube el stock de B
   → Si llega menos, se registra la cantidad recibida real
```

Si se rechaza o se cancela antes del envío, no hay movimiento de stock. Si se cancela después
del envío, el procedimiento debe resolver el retorno (según el flujo del negocio).

---

## 5. Reglas de negocio que afectan al cliente

- **El stock sale al enviar, no al crear.** Crear una transferencia no descuenta nada.
- **La recepción es del destino.** El origen no puede "recibir" su propia transferencia.
- **Se puede recibir menos de lo enviado.** La diferencia queda registrada y debe
  investigarse.
- **No se transfieren servicios.**
- **El origen y el destino deben ser distintos.**
- **Cada paso requiere acceso a la sucursal correspondiente.** Un usuario sin acceso a B no
  puede recibir en B.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **No hay integración con transporte** | No genera guía, etiqueta ni seguimiento del envío. |
| **No hay reposición automática** | No crea transferencias por faltante de stock. |
| **No hay recepción parcial por lote** | Se registra cantidad recibida, no lote/serie. |
| **No hay firma digital ni foto de entrega** | El circuito es de estados y usuarios, no de evidencia documental. |
| **No hay ruteo entre más de dos sucursales** | Es origen → destino; no hay multi-salto. |
| **No hay conciliación automática de diferencias** | La diferencia se registra; la investigación es manual. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"Mandé mercadería al otro local y no sé si llegó."* → estado enviado/en tránsito/recibido.
- *"El stock de A bajó pero el de B no subió y quedó un hueco."* → movimiento en dos pasos
  con estado intermedio.
- *"Cualquiera manda mercadería sin autorización."* → aprobación y permisos por sucursal.
- *"No sé quién se hizo cargo del envío."* → usuario y fecha en cada paso.

---

## 8. Ángulos de comunicación seguros

1. **"Movés mercadería entre locales con control de cada paso."** Ángulo de orden.
2. **"El stock sale al enviar y entra al recibir: no hay huecos."** Ángulo de precisión.
3. **"Cada sucursal autoriza lo suyo."** Ángulo de roles.
4. **"Si llega menos, queda registrado."** Ángulo de transparencia.

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Transferencias automáticas por faltante" | No hay generación automática. | "Creá la transferencia cuando detectás el faltante." |
| "Seguimiento de envío integrado" | No hay integración con transporte. | "Estados de enviado, en tránsito y recibido." |
| "Recepción parcial por lote/serie" | No hay lotes; solo cantidad. | "Se registra la cantidad recibida." |
| "Multi-salto entre sucursales" | Es un par origen-destino. | "Transferencia entre dos sucursales." |
| "Firma o foto de entrega" | No existe. | "Usuario y fecha por paso." |

---

## 10. Prueba en demo

1. Crear una transferencia de A a B con 2 productos.
2. Aprobar y enviar; mostrar cómo baja el stock de A.
3. Mostrar el estado IN_TRANSIT.
4. Recibir en B; mostrar cómo sube el stock de B.
5. Recibir una cantidad menor y mostrar la diferencia registrada.

**Qué no intentar:** seguimiento de transporte, transferencia automática, multi-salto.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Dominio/estados | `business_management/internal/identity/domain.go:431-448` |
| Servicio | `business_management/internal/identity/service.go` |
| Rutas | `business_management/internal/identity/http/routes.go:79-84` |
| Migraciones | `database/migrations/20260402203000_*`, `20260402212000_*` |
| Pantalla | `erp-webapp/src/features/transfers/` |
