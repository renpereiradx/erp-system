# MOD-08 · Reservas y agenda

> **En una frase:** se aparta una franja de agenda para un producto o servicio, se le asigna
> un cliente y, cuando llega, se convierte en venta sin doble reserva.
>
> **Edición:** Core · **Madurez:** Operativo en agenda; reportes: Parcial
> **Rutas:** `/gestion-agenda` · **Permisos:** `inventory:read/write` (según configuración);
> módulo activable por negocio
> **Evidencia principal:** `business_management/internal/inventory/` (reserves/schedules),
> `database/migrations/20261004190602_*`, `erp-webapp/src/features/reservations-schedule/`

---

## 1. Qué es y para qué sirve

Es una **agenda de turnos**, no un depósito. Cada producto reservable (una cancha, una sala,
un servicio, una clase) tiene franjas horarias; una reserva ocupa una franja para un cliente.

El sistema evita que dos personas reserven el mismo horario, permite confirmar/cancelar y
conecta la reserva con la venta cuando el cliente se presenta. **No aparta mercadería ni
descuenta stock**: lo que se reserva es el tiempo del recurso.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Recepción / encargado | Toma la reserva por teléfono o en el local. |
| Cliente (con ayuda del personal) | Elige día y horario. |
| Vendedor / cajero | Convierte la reserva en venta cuando el cliente llega. |

Se usa en complejos deportivos, canchas, consultorios, talleres con turno, clases y
servicios con agenda.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Grilla de horarios por producto/fecha | Ve qué franjas están libres y cuáles ocupadas. | `features/reservations-schedule/ReservationDashboard.tsx` |
| Disponibilidad y duración | Calcula minutos consecutivos disponibles según los slots reales y permite reservar desde un slot individual. | `domain/reservation/slotAvailability.ts`; `has_schedule_slots_available` |
| Crear, editar, cancelar y confirmar | El ciclo completo de una reserva. | Migración `20260508000000:37-42` |
| Estados | RESERVED, CONFIRMED, CANCELLED; COMPLETED al vender. | `domain.go:261-274` |
| Anti doble reserva | La base impide dos reservas activas para el mismo recurso y horario. | Migración `20261004190602:1-20` |
| Expiración de reservas vencidas | Las RESERVED vencidas se liberan automáticamente (sweep cada 15 min y al operar). | Migración `20261004190603` |
| Horario semanal flexible | Varios tramos por día (mañana/tarde con descanso), días cerrados y slots configurables de 30 o 60 minutos. | Migraciones `20261220130756_flexible_schedule_config`, `20261221153504_schedule_slot_30_minutes`; `ScheduleSettings.tsx` |
| Excepciones por fecha | Feriados o mantenimiento cerrados y horarios especiales que pisan el día de la semana. | Migración `20261220130756`; `domain/reservation/scheduleConfig.ts` |
| Sincronización de slots | Crea faltantes, quita libres fuera de los tramos y conserva reservas activas avisando conflictos. | `POST /schedules/sync`; `transactions.sync_schedules_for_date` |
| Bloqueo manual de un horario | Un slot libre puede bloquearse/desbloquearse sin borrar la configuración. | `PUT /schedules/{id}/availability` |
| Reserva y precio por slot | La reserva se mide en minutos múltiplos del slot y se cobra precio del servicio × cantidad de slots. | `manage_reserve`; migración `20261221160933_reserve_duration_minutes_slots` |
| Desglose de tiempo en UI y comprobantes | Reserva, carrito, detalle de venta y ticket/PDF muestran `1 servicio × 2 turnos de 30 min = 1 h`. | Migración `20261222094933_reserve_slot_minutes_snapshot`; `formatReservationBreakdown`; `documents/reservation_breakdown.go` |
| Venta con varias reservas | Una venta puede completar varias reservas confirmadas en la misma transacción. | Migración `20261029100847` |
| Activar/desactivar el módulo | El negocio decide si usa agenda; si no, el menú y el paso de reserva desaparecen. | `settings/domain.go:70-74` |

---

## 4. Cómo se ve en la práctica

1. El negocio configura los productos reservables y su horario semanal (tramos por día,
   duración de slot de 30 o 60 min, excepciones por fecha y zona horaria) y aplica la
   configuración al rango de fechas.
2. El sistema genera/sincroniza los slots según la duración configurada (30 o 60 min) por
   tramo, preservando reservas activas.
3. La recepción elige producto, fecha y horario (un slot de 30 min puede reservarse solo, o
   varios slots consecutivos); asigna el cliente.
4. La reserva queda RESERVED; si el cliente confirma, pasa a CONFIRMED.
5. Al llegar, el cajero busca la reserva y la convierte en venta.
6. La reserva queda COMPLETED y la venta sigue su flujo normal (pago, stock, ticket). El
   ticket/comprobante y la UI de venta muestran el desglose de tiempo: cantidad de turnos,
   duración de cada turno y total (`1 servicio × 2 turnos de 30 min = 1 h`).
7. Si el cliente no viene, la reserva se cancela o expira.

---

## 5. Reglas de negocio que afectan al cliente

- **Una sola reserva activa por recurso y franja.** El sistema rechaza el solapamiento con un
  error claro (`RESERVE_CONFLICT`).
- **Reservas consecutivas no se pisan.** 10:00–11:00 y 11:00–12:00 son válidas.
- **Una reserva cancelada libera la franja.**
- **Una reserva confirmada no expira automáticamente.**
- **La reserva no descuenta stock.** El stock se mueve cuando la reserva se convierte en
  venta.
- **La configuración del módulo es global al negocio**, no por sucursal.
- **Una reserva no puede cruzar un descanso ni un día cerrado**: los slots deben existir,
  ser consecutivos y estar disponibles para la ventana pedida.
- **Cambiar el horario no borra reservas**: la sincronización quita solo slots libres fuera
  de los tramos y avisa cuántos slots reservados quedaron fuera.
- **El slot es la unidad de reserva y de precio**: la duración se guarda en minutos y debe ser
  múltiplo del `slot_minutes` del recurso. Un slot de 30 min cuesta 1 × precio del servicio;
  dos slots (1 h) cuestan 2 ×. Con slots de 60 min, 1 h cuesta 1 × (comportamiento previo).
- **El snapshot del turno no cambia después**: la reserva guarda el `slot_minutes` vigente al
  crearse. Si luego la agenda del producto cambia de 30 a 60 min, las reservas, ventas y
  tickets existentes siguen mostrando `2 turnos de 30 min`.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **No reserva mercadería** | Es una reserva de agenda/tiempo, no de stock. |
| **No hay recordatorios al cliente** | No envía WhatsApp/SMS/email. |
| **No hay pago de seña** | La reserva no cobra; el pago se hace al convertir en venta. |
| **Historial y reportes incompletos** | `ReservationHistoryDashboard` y `ReservationScheduleDashboard` existen pero no están ruteados; hay un fallback con números fijos en el hook. |
| **No hay lista de espera** | No gestiona cola de espera por franja. |
| **No hay reservas recurrentes** | No hay "todos los martes a las 18" (el horario semanal sí se repite). |
| **Duración limitada a slots completos** | La duración de la reserva debe ser múltiplo del slot configurado (30 o 60 min). No hay slots de 15 min ni duraciones arbitrarias por minuto; el precio se calcula por slot, no por hora. |
| **No hay integración con calendario externo** | No sincroniza con Google Calendar/Outlook. |
| **No hay multi-recurso por reserva** | Una reserva es de un producto; varias reservas se combinan en la venta. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"Dos personas reservaron la misma cancha y tuve que cancelar a una."* → anti doble reserva
  en base de datos.
- *"La agenda vive en un cuaderno y no sé qué horarios quedan."* → grilla de disponibilidad.
- *"El cliente reservó y después no vino; la franja quedó bloqueada."* → expiración y
  cancelación.
- *"Cuando el cliente llega, hay que cargar la venta de nuevo."* → conversión de reserva a
  venta.

---

## 8. Ángulos de comunicación seguros

1. **"La agenda se llena sin pisarse."** Ángulo de orden.
2. **"El cliente reserva hoy; el sistema lo convierte en venta cuando llega."** Ángulo de
   continuidad.
3. **"Sabés qué franjas están libres sin abrir el cuaderno."** Ángulo de visibilidad.
4. **"La reserva es de tiempo, no de stock."** Ángulo de precisión (usarlo si el prospecto
   pregunta por mercadería).

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Las reservas apartan mercadería" | Reservan una franja de agenda; no tocan stock. | "Apartan un horario; el stock se descuenta al vender." |
| "Recordatorios automáticos al cliente" | No hay envío saliente. | "La reserva queda en la agenda; el contacto es manual." |
| "Historial de reservas con KPIs" | Las pantallas de historial no están ruteadas y hay datos fijos. | "Agenda operativa; reportes formales, pendientes." |
| "Reservas recurrentes / lista de espera" | No existen. | "Reservas por franja, una por vez." |
| "Seña o pago al reservar" | No hay cobro en la reserva. | "Se cobra al convertir en venta." |
| "Sincroniza con Google Calendar" | No hay integración. | "Agenda dentro del sistema." |

---

## 10. Prueba en demo

1. Mostrar la grilla de una cancha/servicio con horarios libres y ocupados.
2. Crear una reserva para un cliente.
3. Intentar crear otra en el mismo horario y mostrar el rechazo.
4. Confirmar la reserva.
5. Convertirla en venta y mostrar que el stock se mueve recién ahí.
6. Cancelar otra reserva y mostrar que la franja se libera.

**Qué no intentar:** reserva de mercadería, recordatorios, historial con KPIs, recurrencia.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Dominio | `business_management/internal/inventory/domain.go:255-390` |
| Servicio | `business_management/internal/inventory/service.go:409-450` |
| Rutas | `business_management/internal/inventory/http/routes.go:54-81` |
| Migraciones | `20260508000000_*`, `20261004190602_*`, `20261004190603_*`, `20261029100847_*`, `20261220130756_flexible_schedule_config`, `20261221153504_schedule_slot_30_minutes`, `20261221160933_reserve_duration_minutes_slots` |
| Pantalla | `erp-webapp/src/features/reservations-schedule/` |
| Configuración | `settings/domain.go:70-74` (`modules.reservations.enabled`) |
