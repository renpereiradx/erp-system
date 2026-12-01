# MOD-23 · Licenciamiento y ediciones

> **En una frase:** el producto se vende en dos ediciones —Core y Core+BI— con una prueba
> completa de 30 días; la diferencia se activa con un archivo de licencia firmado, sin
> reinstalar.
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

La licencia es un archivo firmado digitalmente que se carga desde la web. No requiere
internet para verificarse, no está atada al hardware y se puede actualizar en caliente.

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
| Sin internet | Verificación local, sin telemetría. | `REQ_BIPACK:103-105` |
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

1. El proveedor emite un archivo de licencia firmado.
2. El cliente entra a Configuración → Licencia.
3. Carga el archivo; el sistema verifica la firma antes de guardar.
4. El sistema se desbloquea en caliente, sin reiniciar.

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
- **Una licencia vencida degrada a Core** (si es firmada y venció), no bloquea el ERP.
- **La carga requiere `license:write`** (administrador), no cualquier usuario.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Precios no definidos** | El sistema no fija precios; se arman por propuesta. |
| **Sin portal de cliente** | No hay autoservicio de compra/renovación. |
| **Sin facturación del proveedor** | No integra el cobro de la licencia. |
| **Sin revocación remota** | La revocación es quitar el archivo. |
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
| "Bloqueo remoto del sistema" | No hay revocación remota. | "La licencia se controla localmente." |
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

**Qué no intentar:** precio, portal de cliente, bloqueo remoto, licencia por usuario.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Servicio | `business_management/internal/licensing/service.go` |
| Dominio | `business_management/internal/licensing/domain.go` |
| Rutas | `business_management/internal/licensing/http.go` |
| Middleware | `business_management/middleware/license.go` |
| Requerimiento | `docs/requirements/REQ_BIPACK_LICENCIAMIENTO_BI.md` |
| Runbook | `docs/guides/RUNBOOK_LICENCIAS.md` |
| Pantalla | `erp-webapp/src/features/settings/components/LicenseStatusPage.tsx` |
