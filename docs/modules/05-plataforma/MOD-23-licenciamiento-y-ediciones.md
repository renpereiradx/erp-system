# MOD-23 · Licenciamiento y ediciones

> **En una frase:** el producto se vende en dos ediciones —Core y Core+BI— con una prueba
> completa de 30 días; la diferencia se activa con un archivo de licencia firmado sin
> reinstalar (default local) o, en modo online opt-in v2.9, con una clave opaca verificada
> contra customer-hub.
>
> **Edición:** transversal · **Madurez:** Operativo
> **Rutas:** `/configuracion/licencia` · **Permisos:** ver estado con cualquier sesión;
> cargar licencia con `license:write`
> **Evidencia principal:** `business_management/internal/licensing/`,
> `docs/requirements/REQ_BIPACK_LICENCIAMIENTO_BI.md`

---

## 1. Qué es y para qué sirve

Es el mecanismo comercial y técnico que separa lo que el cliente compró de lo que no:

- **Evaluación (30 días):** Core + BI completo, 1 sucursal, sin llamar a nadie.
- **ERP Core:** la operación de gestión (ventas, compras, inventario, caja, SIFEN, usuarios,
  auditoría), perpetua.
- **ERP Core + BI Premium:** agrega dashboards, analíticas, reportes financieros,
  pronósticos y centro de notificaciones, perpetuo.

La licencia es un archivo firmado digitalmente que se carga desde la web. En el modo por
defecto no requiere internet para verificarse, no está atada al hardware y se puede
actualizar en caliente. Desde v2.9 existe además un **modo online opt-in** contra
customer-hub (clave opaca `K7M2P-...`, verificación periódica con gracia ante caídas y
revocación remota); actualizar el binario no cambia el modo y no hay conversión automática
entre formatos.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Dueño | Decide edición y ve días/estado. |
| Administrador | Carga la licencia después de comprar. |
| Proveedor (Code Dynamic) | Emite y firma la licencia. |
| Soporte | Diagnostica estado y guía la activación. |

Se usa al probar (evaluación), al comprar (activación) y al subir de Core a Premium.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Evaluación de 30 días | Prueba completa desde el primer arranque, sin licencia. | `REQ_BIPACK:229` (RN-08) |
| Evaluación en 1 sucursal | La prueba cubre el flujo completo en un local. | `licensing/domain.go:33` |
| Bloqueo total al vencer | Sin licencia, solo login y carga de licencia siguen vivos. | `middleware/license.go:56-67` |
| Venta perpetua | Core y BI no vencen en la venta normal. | `REQ_BIPACK:228` (RN-07) |
| Firma ed25519 | Editar la licencia la invalida; reformatear no. | `licensing/domain.go:97-106` |
| Modo local (default) sin internet | Verificación local del archivo firmado, sin telemetría. | `REQ_BIPACK` RNF-008 |
| Modo online opt-in (v2.9) | Clave opaca verificada contra customer-hub cada 6 h; `valid:false` autoritativo; gracia de 14 días con caché en memoria ante caídas; requiere `CUSTOMER_HUB_BASE_URL` + `CUSTOMER_HUB_API_KEY`. | `internal/licensing/hub.go` · `docs/guides/licensing-hub.md` |
| Instalador hub-aware | `--customer-hub-url/--customer-hub-api-key/--license` escribe `CUSTOMER_HUB_*` en `.env.docker`, valida clave opaca y respalda la licencia firmada previa al migrar. | `deploy/scripts/install.sh` |
| Hot reload | Instalar/renovar aplica al segundo, sin reiniciar. | `licensing/domain.go:3-6` |
| Rescate web | Se carga desde el navegador con verificación previa. | `licensing/http.go:54-91` |
| Degradación a Core | Una licencia firmada vencida apaga BI, no bloquea el ERP. | `licensing/domain.go:126-133` |
| Banner de vencimiento | Avisa desde 30 días antes. | `REQ_BIPACK:184` |
| Estado visible | Edición, módulos, vencimiento, días y cuota de sucursales. | `licensing/domain.go:140-170` |
| Cuota de sucursales | La licencia declara cuántas activas permite. | `licensing/service.go:161-176` |
| Límite de terminales | Core: 1 activa por sucursal; BI: ilimitadas. | `licensing/domain.go:26` |
| Portabilidad | La licencia viaja si cambia la máquina. | `REQ_DEPLOY` RF-015 |

---

## 4. Cómo se ve en la práctica

### Evaluación

1. El cliente instala el sistema.
2. Arranca la evaluación de 30 días, completa.
3. En Configuración → Licencia ve los días restantes y el banner.
4. Al vencer sin comprar, el sistema se bloquea (solo login y licencia).

### Compra y activación

1. El proveedor emite un archivo de licencia firmado (default) o una clave opaca en customer-hub (modo online opt-in).
2. El cliente entra a Configuración → Licencia.
3. Carga el archivo o la clave; el sistema verifica la firma (modo local) o la clave contra el hub (modo online) antes de guardar.
4. El sistema se desbloquea en caliente, sin reiniciar.

### Migración al modo online customer-hub (opt-in, v2.9)

1. Espejar la licencia en el hub con la misma edición, módulos, cuota y vigencia.
2. Respaldar el `license.json` firmado actual (rollback).
3. Corte coordinado con el instalador hub-aware (escribe `CUSTOMER_HUB_*` + clave y recrea el backend; respalda el JSON firmado previo) o por rescate web cargando la clave opaca.
4. Verificar la equivalencia en Configuración → Licencia. Rollback: quitar `CUSTOMER_HUB_BASE_URL`, restaurar el JSON firmado y recrear el backend.

### Upgrade Core → BI

1. Se emite una nueva licencia con el pack BI.
2. Se carga sobre la anterior.
3. El BI aparece al instante; no se reinstala.
4. Los datos existentes quedan intactos.

### Sucursal adicional

1. Se emite una licencia con cupo mayor.
2. Se carga desde la web.
3. La nueva sucursal se habilita sin reinstalar.

---

## 5. Reglas de negocio que afectan al cliente

- **La venta normal es perpetua.** No hay mensualidad ni renovación anual.
- **La evaluación es de 30 días y no se reinicia** al instalar/quitar licencias.
- **La evaluación permite 1 sucursal y se comporta como BI Premium en terminales**
  (terminales ilimitadas durante la prueba).
- **Core permite 1 terminal POS activa por sucursal.** El pack BI habilita ilimitadas.
- **La cuota de sucursales está en la licencia.** Se puede ampliar con re-emisión.
- **La licencia no está atada al hardware.** Viaja con la instalación.
- **El bloqueo no borra datos.** Es una compuerta de acceso.
- **Una licencia vencida degrada a Core** (firmada o `reason: expired` en modo hub), no bloquea el ERP.
- **La carga requiere `license:write`** (administrador), no cualquier usuario.
- **Modo online opt-in (v2.9):** se activa solo con `CUSTOMER_HUB_BASE_URL` + `CUSTOMER_HUB_API_KEY` (API key obligatoria); el default firmado sin internet no cambia. No hay conversión automática entre formatos y la migración se coordina por cliente con rollback.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Precios no definidos** | El sistema no fija precios; se arman por propuesta. |
| **Sin portal de cliente** | No hay autoservicio de compra/renovación. |
| **Sin facturación del proveedor** | No integra el cobro de la licencia. |
| **Revocación remota solo en modo online opt-in** | En el modo local default la revocación es quitar el archivo (sin remoto); con customer-hub (v2.9) se revoca en el hub y aplica en la próxima verificación (≤6 h). |
| **Conectividad solo en modo online** | El modo local default no necesita internet; el modo customer-hub consulta al hub y tolera caídas hasta 14 días con caché en memoria (un reinicio durante la caída la pierde). |
| **Sin conversión automática de formatos** | Pasar un cliente de JSON firmado a clave opaca del hub es una migración coordinada (no automática) con backup y rollback. |
| **Sin modo lectura intermedio** | El BI está on u off. |
| **No protege contra un técnico con acceso al servidor** | `LICENSE_ENFORCE` puede apagarse; fuera del modelo. |
| **No hay licencia por usuario** | Es por instalación + sucursales/terminales. |
| **No hay trial reiniciable** | El ancla es el primer arranque. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"Quiero probar antes de pagar y que no me apuren."* → 30 días completos, sin llamadas.
- *"Compré y no quiero que venga un técnico."* → activación web en caliente.
- *"No quiero mensualidad para siempre."* → compra única perpetua.
- *"Si dejo de pagar una demo, ¿me quedo sin sistema?"* → una licencia vencida degrada a
  Core; el ERP sigue.
- *"¿Puedo empezar con una caja y después agregar?"* → sí, con la edición y la licencia
  correspondientes.

---

## 8. Ángulos de comunicación seguros

1. **"Probalo 30 días completo, sin tarjeta."**
2. **"Comprá una vez, usalo para siempre."**
3. **"Activá sin reinstalar y sin visita técnica."**
4. **"Empezá con Core y sumá BI cuando lo necesites."**
5. **"Tus datos no se borran si la licencia vence."**

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Suscripción mensual / SaaS" | La venta es perpetua. | "Compra única, licencia perpetua." |
| "Renovación automática" | No existe en la venta normal. | "Sin renovación." |
| "Licencia por usuario" | Es por instalación + sucursales/terminales. | "Licencia por instalación." |
| "Precio publicado" | No hay precios públicos. | "Propuesta según sucursales y cajas." |
| "Bloqueo remoto del sistema" (sin aclarar modo) | En el modo default (firmado) no hay revocación remota; solo el modo online opt-in v2.9 la ofrece al reverificar. | "La licencia se controla localmente en el modo default; la revocación remota requiere modo customer-hub opt-in." |
| "Actualizar migra la licencia al modo online" | No existe conversión automática entre JSON firmado y clave opaca; requiere migración coordinada con rollback. | "Actualizar conserva tu licencia actual; el modo online es opt-in y se migra aparte." |
| "El BI se degrada a la mitad" | Se apaga entero. | "Sin pack, el BI no está disponible." |
| "Sucursales ilimitadas" | Cuota en la licencia. | "Sucursales según licencia." |
| "Terminales ilimitadas en Core" | 1 activa por sucursal. | "Terminales ilimitadas con BI Premium." |

---

## 10. Prueba en demo

1. Abrir Configuración → Licencia y mostrar edición, módulos y días.
2. Mostrar el banner de vencimiento.
3. Cargar una licencia de prueba y mostrar el desbloqueo.
4. Mostrar la diferencia Core vs BI (menú BI oculto).
5. Mostrar la cuota de sucursales y terminales.

**Qué no intentar:** precio, portal de cliente, prometer bloqueo remoto en instalaciones legacy (solo modo online opt-in), licencia por usuario.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Servicio | `business_management/internal/licensing/service.go` |
| Dominio | `business_management/internal/licensing/domain.go` |
| Modo online | `business_management/internal/licensing/hub.go` · `business_management/internal/licensing/hub_test.go` |
| Rutas | `business_management/internal/licensing/http.go` |
| Middleware | `business_management/middleware/license.go` |
| Requerimiento | `docs/requirements/REQ_BIPACK_LICENCIAMIENTO_BI.md` |
| Runbook | `docs/guides/RUNBOOK_LICENCIAS.md` |
| Guía modo online | `business_management/docs/guides/licensing-hub.md` |
| Instalador | `business_management/deploy/scripts/install.sh` |
| Pantalla | `erp-webapp/src/features/settings/components/LicenseStatusPage.tsx` |
