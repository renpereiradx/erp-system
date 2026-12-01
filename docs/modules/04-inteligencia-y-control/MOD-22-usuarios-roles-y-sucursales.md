# MOD-22 · Usuarios, roles y sucursales

> **En una frase:** cada empleado tiene un rol, un conjunto de permisos y acceso a una o
> varias sucursales; la terminal fija la sucursal para que el cajero no elija mal.
>
> **Edición:** Core · **Madurez:** Operativo
> **Rutas:** `/configuracion/usuarios`, `/configuracion/usuarios/:id`,
> `/configuracion/sesiones`, `/configuracion/perfil`, `/configuracion/sucursales`,
> `/configuracion/terminales`, `/configuracion/terminal`
> **Permisos:** `users:read/write`, `branches:read/write`, `branches:switch`
> **Evidencia principal:** `business_management/internal/identity/`, `internal/devices/`,
> `constants/roles.go`

---

## 1. Qué es y para qué sirve

Es el control de acceso y la estructura multi-sucursal:

- **Usuarios:** quién entra, con qué rol y a qué sucursales.
- **Roles:** qué puede hacer cada uno (permisos por módulo, lectura/escritura).
- **Sesiones:** quién está conectado y cómo cortarle el acceso.
- **Sucursales:** cuántos locales y cuántas cajas.
- **Terminales:** qué caja física pertenece a qué sucursal.

Sirve para que un vendedor no vea costos, un cajero no anule ventas y un encargado de una
sucursal no vea las ventas de la otra.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Dueño / administrador | Alta de personal, roles, sucursales y terminales. |
| Encargado | Consulta usuarios y sesiones de su local. |
| Cada usuario | Edita su perfil y cambia su contraseña. |

Se usa al contratar/despedir personal, al abrir una sucursal y al instalar una caja nueva.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| CRUD de usuarios | Alta, edición, activación/desactivación y cambio de clave por admin. | `identity/http/routes.go:119-128` |
| 9 roles base | ADMINISTRADOR, ENCARGADO, CAJERO, VENDEDOR, COMPRADOR, DEPOSITO, INVENTARIO, PROVEEDOR, CLIENTE. | `constants/roles.go`; migraciones de roles |
| Roles propios | Se pueden crear roles con permisos a medida. | `routes.go:139-143` |
| Permisos por rol | Asignar/quitar permisos por módulo y acción. | `routes.go:146-148` |
| Permisos por usuario | Además del rol, se pueden otorgar permisos puntuales. | `routes.go:131-134` |
| Acceso por sucursal | Cada usuario ve una o varias sucursales. | `routes.go:72-76` |
| Sesiones activas | Ver, revocar una o todas. | `routes.go:87-100` |
| Límite de sesiones por rol | Revoca la más vieja al superar el límite. | `identity/service.go:193-206` |
| Tokens | Access 15 min, refresh 7 días. | `identity/token.go:23-24` |
| Bloqueo por intentos fallidos | La cuenta queda bloqueada temporalmente. | `identity/http.go:1155-1156` |
| Sucursales con cuota | La licencia define cuántas activas se permiten. | `licensing/service.go:161-176` |
| Terminales con código de vinculación | Código de 8 caracteres, sin glifos ambiguos. | `devices/domain.go:12` |
| La terminal fija la sucursal | `X-Device-ID` fuerza la sucursal del dispositivo. | `routes.go:86-97` |
| Registro de última conexión | Cada terminal guarda `last_seen_at/by`. | `devices/domain.go:1-9` |

---

## 4. Cómo se ve en la práctica

### Alta de un empleado

1. El admin crea el usuario con nombre, email y contraseña.
2. Le asigna **un rol** (el sistema es mono-rol).
3. Le da acceso a una o varias sucursales.
4. El usuario entra y ve solo lo que su rol y sucursal permiten.

### Instalación de una caja

1. El admin registra la terminal en **Terminales**.
2. El sistema genera un código de 8 caracteres.
3. En la caja nueva, se ingresa el código en **Emparejar terminal**.
4. La terminal queda atada a la sucursal; el cajero no elige sucursal.

### Baja o sospecha

1. El admin desactiva el usuario o revoca sus sesiones.
2. El acceso se corta sin esperar el vencimiento del token.

---

## 5. Reglas de negocio que afectan al cliente

- **El sistema es mono-rol.** Un usuario tiene un solo rol; no se combinan roles. Para
  capacidades combinadas se crea un rol nuevo o se otorgan permisos puntuales.
- **Los permisos son por módulo y acción** (lectura/escritura), no por campo.
- **La sucursal activa define el alcance.** El admin puede ver el consolidado; los demás, su
  sucursal.
- **La terminal manda sobre el usuario** para la sucursal (si el usuario no tiene
  `branches:switch`).
- **La cuota de sucursales está en la licencia.** La evaluación permite 1.
- **Core permite 1 terminal POS activa por sucursal.** El pack BI habilita más.
- **El emparejamiento solo requiere autenticación**, porque el código es el secreto.
- **La pantalla de sucursales está restringida por rol** (`F2VLso`), no por permiso. Es una
  inconsistencia conocida.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Sin MFA/2FA** | Solo contraseña. |
| **Sin SSO/LDAP/Active Directory** | No se integra con directorios. |
| **Contraseña mínimo 6 caracteres** | Sin requisitos de complejidad. |
| **Sin políticas de expiración** | No hay caducidad ni historial de claves. |
| **Sin permisos por campo/registro** | Solo módulo/acción + sucursal. |
| **Sin aprobación de altas** | El admin crea y activa directamente. |
| **Sucursales limitadas por licencia** | No son ilimitadas. |
| **Terminales limitadas en Core** | 1 activa por sucursal; el pack BI libera. |
| **Sin modo offline de sucursal** | Si se corta internet, la sucursal no opera. |
| **Pantalla de sucursales por rol** | Un rol custom con `branches:write` no la ve. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"El cajero puede ver los costos."* → permisos por módulo y `products:cost`.
- *"Se fue un empleado y sigue entrando."* → revocación de sesiones.
- *"Cada sucursal tiene su gente y no quiero que vean todo."* → acceso por sucursal.
- *"El cajero elige la sucursal equivocada y descuadra el stock."* → la terminal fija la
  sucursal.
- *"No sé cuántas cajas puedo poner."* → cuota de terminales según edición.

---

## 8. Ángulos de comunicación seguros

1. **"Cada empleado ve solo lo que le toca."**
2. **"Cortás el acceso en el acto, no cuando vence el token."**
3. **"La caja sabe a qué sucursal pertenece."**
4. **"Sumás una sucursal con licencia, no con otra instalación."**
5. **"El vendedor no ve tus costos."**

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Seguridad de nivel bancario" | Contraseña mínimo 6, sin MFA. | "Roles, permisos y sesiones revocables." |
| "2FA / MFA" | No existe. | "Autenticación con usuario y contraseña." |
| "Active Directory / SSO" | No existe. | "Usuarios locales del sistema." |
| "Permisos por campo" | Solo módulo/acción. | "Permisos por módulo y sucursal." |
| "Sucursales ilimitadas" | Cuota en licencia. | "Sucursales según licencia." |
| "Terminales ilimitadas en Core" | 1 activa por sucursal. | "Terminales ilimitadas con BI Premium." |
| "Las sucursales funcionan sin internet" | Dependen de VPN/conexión. | "Sucursal conectada por VPN." |

---

## 10. Prueba en demo

1. Crear un usuario vendedor y mostrar que no ve costos.
2. Darle acceso a una sucursal y mostrar el alcance.
3. Revocar su sesión y mostrar que queda fuera.
4. Emparejar una terminal con el código y mostrar la sucursal fija.
5. Mostrar la cuota de sucursales/terminales en la licencia.

**Qué no intentar:** MFA, SSO, permisos por campo, sucursales ilimitadas.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Roles | `business_management/constants/roles.go` |
| Servicio de identidad | `business_management/internal/identity/service.go` |
| Rutas | `business_management/internal/identity/http/routes.go` |
| Dispositivos | `business_management/internal/devices/` |
| Licenciamiento | `business_management/internal/licensing/` |
| Pantallas | `erp-webapp/src/pages/UserManagementList.tsx`, `BranchManagement.tsx`, `DevicesPage.tsx`, `TerminalPairing.tsx` |
| Requerimiento | `docs/requirements/REQ_BIPACK_LICENCIAMIENTO_BI.md` (RN-10/RN-12) |
