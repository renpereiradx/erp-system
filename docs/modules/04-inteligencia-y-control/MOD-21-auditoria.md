# MOD-21 · Auditoría

> **En una frase:** el sistema registra quién hizo cada escritura importante, cuándo y en qué
> sucursal, y permite exportar la evidencia.
>
> **Edición:** **Core** (desde la versión 2.6 del licenciamiento) · **Madurez:** Operativo
> **Rutas:** `/auditoria`, `/auditoria/logs`, `/auditoria/logs/:id`,
> `/auditoria/usuarios/:id` · **Permisos:** `audit:read`
> **Evidencia principal:** `business_management/middleware/audit.go`,
> `internal/analytics/audit*.go`, `erp-webapp/src/pages/audit/`

---

## 1. Qué es y para qué sirve

Responde la pregunta que aparece cuando algo no cierra: **"¿quién hizo esto?"**. La auditoría
registra las **escrituras** autenticadas (altas, cambios, bajas, pagos, ajustes, anulaciones)
con actor, sucursal, fecha, ruta y resultado.

No es un sistema de video ni un registro de lecturas: es un trail de operaciones para
investigar diferencias de caja/stock, reclamos y accesos indebidos.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Dueño / encargado | Investiga una diferencia o un reclamo. |
| Administración | Revisa actividad de un usuario o un período. |
| Soporte / auditor | Exporta evidencia y revisa patrones. |

Se usa ante una diferencia de caja/stock, un reclamo de cliente, una sospecha de fraude o un
control periódico.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Trail automático de escrituras | Registra usuarios, roles, permisos, stock, precios, requisiciones, caja, inventario, pagos, ventas y compras. | `middleware/audit.go:56-75` |
| Eventos de autenticación | Login exitoso/fallido y logout. | `audit.go:27-31` |
| Registro asíncrono | No bloquea la operación; se escribe en buffer. | `audit.go:22-35` |
| Datos del evento | Actor, sucursal, request, estado, duración y timestamp. | `audit.go:18-35` |
| Filtros y detalle | Busca por usuario, fecha, categoría, acción y entidad. | `analytics/http/routes.go:352-363` |
| Resumen y tendencias | Vista agregada y evolución en el tiempo. | `routes.go:352-363` |
| Top de usuarios y actividad | Detecta patrones por usuario. | `routes.go:352-363` |
| Historial por entidad | Reconstruye qué pasó con una venta, un producto o una caja. | `routes.go:352-363` |
| Alertas de seguridad | Resumen de errores y eventos relevantes. | `features/audit/components/` |
| Export CSV | Descarga la evidencia filtrada. | `POST /audit/export` |
| Catálogos de filtros | Categorías, acciones, niveles y tipos de entidad. | `routes.go:365-368` |
| Alcance por sucursal | El evento guarda la sucursal activa. | `audit.go:18-21` |

---

## 4. Cómo se ve en la práctica

1. Ocurre una diferencia de caja.
2. El encargado entra a **Auditoría → Registro de eventos**.
3. Filtra por fecha, usuario y categoría "Caja".
4. Abre el detalle: quién, cuándo, qué acción y qué resultado.
5. Si necesita evidencia, exporta CSV.
6. Si el patrón se repite, revisa la actividad del usuario.

---

## 5. Reglas de negocio que afectan al cliente

- **Se auditan escrituras, no lecturas.** No se registra "quién miró la lista de precios".
- **El trail no bloquea la operación.** Si el buffer se llena, puede descartar eventos
  (decisión de diseño).
- **Los eventos de autenticación y errores no pasan por el muestreo.**
- **El evento guarda la sucursal activa del actor.**
- **La auditoría es Core**, no requiere pack BI.
- **La exportación es CSV**, con los filtros aplicados.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **No audita lecturas** | No hay registro de consultas. |
| **Puede perder eventos** | Si el buffer se llena, se descartan y se cuenta. |
| **No es inmutable** | No hay hash-chain ni WORM; un DBA puede alterar la tabla. |
| **Sin alertas en tiempo real** | No notifica un evento sospechoso al instante. |
| **Sin retención/purga documentada** | No verificado cuánto se conserva. |
| **Sin firma digital de evidencia** | El CSV no está firmado. |
| **Sin auditoría de cambios de configuración de licencia** | No verificado. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"Desapareció mercadería y nadie sabe nada."* → historial por entidad y usuario.
- *"¿Quién le cambió el precio a este producto?"* → evento con actor y fecha.
- *"Necesito la evidencia para el contador o el abogado."* → export CSV.
- *"Un empleado sigue entrando después de irse."* → eventos de login y sesiones (ver MOD-22).

---

## 8. Ángulos de comunicación seguros

1. **"Sabés quién hizo qué, cuándo y en qué sucursal."**
2. **"La evidencia se exporta, no se reconstruye de memoria."**
3. **"La auditoría viene en Core, no es un extra."**
4. **"Un cambio de precio o una anulación dejan rastro."**

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Registro inalterable / a prueba de manipulación" | No hay WORM ni hash-chain. | "Trail de eventos exportable." |
| "Audita todo lo que pasa" | No audita lecturas. | "Audita escrituras y accesos." |
| "Alertas de fraude en tiempo real" | No hay alertas en tiempo real. | "Panel de actividad y alertas de seguridad." |
| "Cumple requisitos legales de auditoría" | No verificado. | "Evidencia operativa para revisión." |
| "Retención garantizada por X años" | No documentada. | "Consultá la política de retención de la instalación." |

---

## 10. Prueba en demo

1. Hacer un cambio de precio con un usuario.
2. Abrir Auditoría y encontrar el evento con actor, fecha y sucursal.
3. Filtrar por categoría "Producto".
4. Abrir el detalle y exportar CSV.
5. Mostrar que una lectura no genera evento (para ser honestos).

**Qué no intentar:** inmutabilidad, alertas en tiempo real, auditoría de lecturas.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Middleware | `business_management/middleware/audit.go` |
| Servicio | `business_management/internal/analytics/audit.go` |
| Rutas | `business_management/internal/analytics/http/routes.go:341-368` |
| Pantallas | `erp-webapp/src/pages/audit/` |
| Requerimiento | `docs/requirements/REQ_BIPACK_LICENCIAMIENTO_BI.md` (RN-13: Core) |
