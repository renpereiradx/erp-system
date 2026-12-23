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
| Horario semanal flexible | Varios tramos por día (inicio + cantidad de turnos), días cerrados y duración de turno configurable entre 5 y 240 minutos (ej. 15, 20, 25, 30, 45, 60). | Migraciones `20261220130756_flexible_schedule_config`, `20261221153504_schedule_slot_30_minutes`, `20261222120000_turno_blocks_flexible_slots`; `ScheduleSettings.tsx` |
| Excepciones por fecha | Feriados o mantenimiento cerrados y horarios especiales que pisan el día de la semana. | Migración `20261220130756`; `domain/reservation/scheduleConfig.ts` |
| Sincronización de slots | Crea faltantes, quita libres fuera de los tramos y conserva reservas activas avisando conflictos. | `POST /schedules/sync`; `transactions.sync_schedules_for_date` |
| Bloqueo manual de un horario | Un slot libre puede bloquearse/desbloquearse sin borrar la configuración. | `PUT /schedules/{id}/availability` |
| Reserva y precio por slot | La reserva se mide en minutos múltiplos del slot y se cobra precio del servicio × cantidad de slots. | `manage_reserve`; migración `20261221160933_reserve_duration_minutes_slots` |
| Desglose de tiempo en UI y comprobantes | Reserva, carrito, detalle de venta y ticket/PDF muestran `1 servicio × 2 turnos de 30 min = 1 h` y el cálculo `2 turnos x 50.000 = 100.000`. | Migración `20261222094933_reserve_slot_minutes_snapshot`; `formatReservationBreakdown`; `documents/reservation_breakdown.go` |
| Precio por turno explícito | Configuración, reserva, walk-in, carrito, detalle y comprobantes muestran el precio del servicio como precio de un turno y el total `N turnos × precio`. | `ScheduleSettings.tsx`; `ReservationForm.tsx`; `WalkInReservationForm.tsx`; `SalesCartGrid.tsx`; `SalesOrderDetail.tsx`; `documents/reservation_breakdown.go` |
| Versionado de agenda | Cambiar la duración del turno no recalcula la versión vigente: se crea una nueva versión con otra vigencia; turnos, reservas y comprobantes anteriores se conservan. | `service.go` (`UpsertConfigByProduct`); `schedule_generation_config`; `ScheduleSettings.tsx` |
| Venta con varias reservas | Una venta puede completar varias reservas confirmadas en la misma transacción. | Migración `20261029100847` |
| Venta directa sin turno | Un producto reservable se puede vender sin reserva: se cobra a precio de lista y no ocupa la agenda. En el checkout, el paso Reservas ofrece registrar el turno con el servicio ya cargado. | `erp-webapp/conductor/PLAN_TURNO_OPCIONAL_VENTA_FRONTEND_2026-12-23.md`; `domain/sale/unscheduledBookable.ts` |
| Activar/desactivar el módulo | El negocio decide si usa agenda; si no, el menú y el paso de reserva desaparecen. | `settings/domain.go:70-74` |

---

## 4. Cómo se ve en la práctica

1. El negocio configura los productos reservables y su horario semanal (tramos por día
   definidos como hora de inicio + cantidad de turnos, duración de turno de 5 a 240 min,
   excepciones por fecha y zona horaria) y aplica la configuración al rango de fechas.
2. El sistema genera/sincroniza los turnos según la duración configurada por tramo,
   preservando reservas activas.
3. La recepción elige producto, fecha y horario (un turno puede reservarse solo, o varios
   turnos consecutivos); asigna el cliente.
4. La reserva queda RESERVED; si el cliente confirma, pasa a CONFIRMED.
5. Al llegar, el cajero busca la reserva y la convierte en venta.
6. La reserva queda COMPLETED y la venta sigue su flujo normal (pago, stock, ticket). El
   ticket/comprobante y la UI de venta muestran el desglose de tiempo (cantidad de turnos,
   duración de cada turno y total, `1 servicio × 2 turnos de 30 min = 1 h`) y el precio
   (`2 turnos x 50.000 = 100.000`).
7. Si el cliente no viene, la reserva se cancela o expira.

Sin reserva previa, el producto reservable se puede vender directo: entra al carrito como
cualquier servicio y se cobra a precio de lista. En ese caso el paso Reservas del checkout lo
lista como "Sin turno" y ofrece registrarle el turno, con el servicio ya cargado en el
formulario; registrar el turno reemplaza la línea por la reserva (su precio y su franja).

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
- **La unidad de reserva y de precio es el turno, no la hora**: la duración se guarda en
  minutos y debe ser múltiplo del `slot_minutes` del recurso. Un turno cuesta 1 × precio del
  servicio; N turnos cuestan N ×. No se exige que el turno divida 60: con turnos de 25 min, el
  operador elige 2 turnos (50 min) o 3 turnos (1 h 15 min) según lo que pida el cliente.
- **Precio por turno explícito**: el precio del servicio es el precio de un turno; la
  configuración, reserva, walk-in, carrito, detalle y comprobantes lo muestran junto al total
  `N turnos × precio` para que el usuario sepa cuánto vale cada turno.
- **Tramo = inicio + cantidad de turnos**: cada tramo semanal o excepción se guarda como
  `start_minute` + `slot_count`; el fin se deriva con la duración del turno. No quedan minutos
  sobrantes al final del tramo.
- **Cambiar la duración del turno crea una nueva versión**: no se recalcula la configuración
  vigente ni se reinterpretan turnos ya generados. La nueva versión rige desde otra fecha de
  vigencia; las reservas históricas conservan su snapshot.
- **El snapshot del turno no cambia después**: la reserva guarda el `slot_minutes` vigente al
  crearse. Si luego se crea una nueva versión con otra duración, las reservas, ventas y
  tickets existentes siguen mostrando `2 turnos de 30 min` (o la duración original).
- **Turno opcional**: un producto reservable se puede vender sin reserva. Se cobra al precio de
  lista por cantidad y no ocupa la agenda; con reserva se cobra el precio de la reserva
  (`N turnos × precio`) y la franja queda registrada. El checkout ofrece registrar el turno,
  nunca lo exige.
- **La venta directa no es un bono**: significa que el servicio se prestó en ese momento. No hay
  "cobrar hoy y agendar después": una reserva solo pasa a COMPLETED mediante una venta, y
  facturar una reserva siempre crea una venta nueva.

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
| **Duración limitada a turnos completos** | La duración de la reserva debe ser múltiplo del turno configurado (entero entre 5 y 240 min; ej. 15, 20, 25, 30, 45, 60). No se reserva una fracción de turno; el precio se calcula por turno, no por hora. |
| **No hay integración con calendario externo** | No sincroniza con Google Calendar/Outlook. |
| **No hay multi-recurso por reserva** | Una reserva es de un producto; varias reservas se combinan en la venta. |
| **No hay bonos ni "pendiente de agendar"** | Cobrar un servicio hoy y agendarlo después no está soportado: facturar una reserva crea una venta nueva. La venta directa es el servicio prestado en el momento. |
| **La venta directa no ocupa agenda** | Un reservable vendido sin turno no bloquea su franja: en un recurso exclusivo (una cancha) el horario sigue libre para otra reserva. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"Dos personas reservaron la misma cancha y tuve que cancelar a una."* → anti doble reserva
  en base de datos.
- *"La agenda vive en un cuaderno y no sé qué horarios quedan."* → grilla de disponibilidad.
- *"El cliente reservó y después no vino; la franja quedó bloqueada."* → expiración y
  cancelación.
- *"Cuando el cliente llega, hay que cargar la venta de nuevo."* → conversión de reserva a
  venta.
- *"El cliente llegó sin turno y para cobrarle tenía que registrarle una reserva."* → turno
  opcional: se vende directo y el checkout ofrece registrar el turno.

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
7. Agregar al carrito un producto reservable sin reserva, abrir el checkout y mostrar en el
   paso Reservas el aviso "Sin turno" con la acción "Registrar turno": se puede cobrar directo o
   registrar el turno sin salir de la venta.

**Qué no intentar:** reserva de mercadería, recordatorios, historial con KPIs, recurrencia,
cobrar hoy y agendar después.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Dominio | `business_management/internal/inventory/domain.go:255-390` |
| Servicio | `business_management/internal/inventory/service.go:409-450` |
| Rutas | `business_management/internal/inventory/http/routes.go:54-81` |
| Migraciones | `20260508000000_*`, `20261004190602_*`, `20261004190603_*`, `20261029100847_*`, `20261220130756_flexible_schedule_config`, `20261221153504_schedule_slot_30_minutes`, `20261221160933_reserve_duration_minutes_slots`, `20261222094933_reserve_slot_minutes_snapshot`, `20261222120000_turno_blocks_flexible_slots` |
| Pantalla | `erp-webapp/src/features/reservations-schedule/` |
| Configuración | `settings/domain.go:70-74` (`modules.reservations.enabled`) |
