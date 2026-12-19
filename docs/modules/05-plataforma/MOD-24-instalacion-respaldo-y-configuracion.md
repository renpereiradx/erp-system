# MOD-24 · Instalación, respaldo y configuración

> **En una frase:** el sistema se instala en el negocio con un bundle versionado, se respalda
> solo todos los días y se configura desde Preferencias sin tocar código.
>
> **Edición:** Core · **Madurez:** Operativo en instalación y respaldo local; Parcial en copia
> externa y sucursales VPN (verificado en laboratorio, no en campo)
> **Rutas:** `/configuracion`, `/configuracion/preferencias` · **Permisos:**
> `settings:write` para preferencias; instalación por el proveedor/soporte
> **Evidencia principal:** `deploy/scripts/`, `docs/guides/`,
> `docs/requirements/REQ_DEPLOY_DISTRIBUCION_ONPREMISE.md`

---

## 1. Qué es y para qué sirve

Es todo lo que hace que el sistema **exista en el local del cliente y siga funcionando**:

1. **Instalación:** bundle, perfiles laptop/servidor, wizard, smoke test.
2. **Actualización:** re-ejecutar el instalador sin perder datos.
3. **Respaldo:** copia diaria automática con retención de 30 días.
4. **Copia externa:** opcional, cifrada, a disco/Tailscale/S3.
5. **Restauración:** volver a una copia en otra máquina.
6. **Sucursales:** conexión por VPN.
7. **Configuración:** preferencias del negocio (reservas, crédito, cuotas, mora).

Sin esta capa, el producto no se puede vender ni sostener.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Proveedor / soporte | Instala, actualiza, migra y restaura. |
| Dueño | Define preferencias del negocio. |
| Encargado | Verifica respaldos y configuración. |

Se usa al instalar un cliente, al actualizar, al abrir una sucursal y cuando hay que
restaurar.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Bundle versionado 100% offline | Se instala sin depender de internet. | `REQ_DEPLOY:73` (RF-001) |
| Perfil laptop | Todo en una máquina, sin exponer puertos. | `REQ_DEPLOY:75` (RF-003) |
| Perfil servidor | Servidor con TLS y terminales por navegador. | `REQ_DEPLOY:75-76` (RF-004) |
| Instalador idempotente | Se puede re-ejecutar sin romper datos. | `REQ_DEPLOY:83` (RF-011) |
| Wizard interactivo | Instala sin memorizar flags. | `REQ_DEPLOY:88` (RF-016) |
| Licencia online customer-hub (opt-in) | Instalación hub-aware: URL + API key + clave opaca, sin clave pública; el modo firmado sigue default y migrar es un corte coordinado con rollback. | `REQ_DEPLOY:100` (RF-028) · detalle en [MOD-23](MOD-23-licenciamiento-y-ediciones.md) |
| Smoke test final | Verifica health, versión y login admin. | `REQ_DEPLOY:88` (RF-014) |
| Datos maestros iniciales | IVA 10/5/0, monedas, medios de pago y categoría. | `REQ_DEPLOY:78` (RF-012) |
| Backup diario | Copia automática con retención de 30 días. | `REQ_DEPLOY:80` (RF-013) |
| Agenda del backup | systemd, Programador de tareas (WSL) o cron. | `REQ_DEPLOY:90` (RF-025) |
| Copia externa cifrada | Opcional: disco, Tailscale o S3 vía rclone. | `REQ_DEPLOY:99` (RF-027) |
| Restauración | `install.sh --restore FILE.sql.gz`. | `REQ_DEPLOY:77` (RF-006) |
| Migración laptop → servidor | Backup previo, restore, smoke y baja. | `REQ_DEPLOY:77` (RF-007) |
| Protección de stacks ajenos | No reemplaza en silencio una instalación previa. | `REQ_DEPLOY:91` (RF-021) |
| Instalaciones paralelas | Dos stacks en la misma máquina con nombres/puertos propios. | `REQ_DEPLOY:92` (RF-022) |
| `/version` público | Permite auditar la versión instalada. | `REQ_DEPLOY:83` (RF-010) |
| Preferencias del negocio | Reservas on/off, crédito on/off, planes de cuotas y mora. | `settings/domain.go:15-40` |

---

## 4. Cómo se ve en la práctica

### Instalación

1. Se copia el bundle al servidor/laptop.
2. Se ejecuta el instalador (wizard).
3. Se elige perfil (laptop/servidor), hostname y licencia.
4. El instalador crea esquema, roles, sucursal, admin y datos maestros.
5. Corre el smoke test y reporta.
6. Se configura la impresora y las terminales.

### Respaldo

1. El instalador agenda el backup diario.
2. Cada día se genera un dump comprimido.
3. Se retienen 30 días.
4. Si se configuró copia externa, se cifra y se sube al destino.
5. Si la subida falla, el backup local no se rompe y queda un log.

### Restauración

1. Se instala en la máquina nueva (o se detiene el stack).
2. Se ejecuta `install.sh --restore <archivo>`.
3. Se valida el smoke test.
4. Se verifica el login y los datos.

### Sucursal nueva

1. Se crea la sucursal en el sistema.
2. Se conecta por VPN (Tailscale por defecto).
3. Se crean usuarios/roles y se emparejan terminales.
4. Se verifica que la sucursal no vea datos de otra.

---

## 5. Reglas de negocio que afectan al cliente

- **Ninguna actualización corre sin backup previo etiquetado.** Las migraciones son
  forward-only.
- **Los datos viven en el negocio.** La nube solo aparece si el cliente elige una copia
  externa o una VPN.
- **La factura electrónica es la única salida por ley.** El resto es local.
- **La sucursal depende de internet.** Sin conexión, la sucursal no opera; el local principal
  sigue en red local.
- **La copia externa es opcional y hay que configurarla.** No está activa por defecto.
- **Las preferencias son globales del negocio**, no por sucursal.
- **La instalación no es multi-tenant.** Un cliente = una instalación.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Sin modo offline de sucursal** | Si se corta internet, la sucursal no opera. |
| **Sin alta disponibilidad/failover** | Un servidor; si se cae, no hay réplica automática. |
| **Sin servidor Windows** | El perfil servidor requiere Linux 64 bits (laptop admite Docker). |
| **Sin dominio público obligatorio** | Usa CA interna; el navegador debe confiar en la CA. |
| **Copia externa no validada en campo** | Verificada con harness de shims (89 checks), no en producción. |
| **Endurecimiento SSH pendiente** | La configuración concreta es por cliente. |
| **Retención de 31 días no verificada en operación** | La lógica existe; falta observación real. |
| **Sin backup incremental/WAL** | Dump completo diario; la ventana de pérdida es ~1 día. |
| **Preferencias limitadas** | 5 claves; no hay configuración por sucursal. |
| **Sin portal de actualizaciones** | La actualización la ejecuta soporte. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"Si se rompe la computadora, pierdo todo."* → backup diario + restore guiado + copia
  externa.
- *"No quiero mis datos en la nube de otro."* → on-premise.
- *"Cada cliente es un proyecto distinto."* → bundle + wizard + smoke.
- *"Abrí una sucursal y hay que reinstalar todo."* → alta de sucursal + VPN.
- *"No quiero pagar por una actualización que rompe."* → backup previo obligatorio.

---

## 8. Ángulos de comunicación seguros

1. **"Instalado en tu negocio: los datos quedan con vos."**
2. **"Respaldo automático todos los días."**
3. **"Si cambiás de máquina, la licencia viaja."**
4. **"Abrí una sucursal sin reinstalar el sistema."**
5. **"La configuración del negocio se cambia desde Preferencias."**

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Backup automático a la nube incluido" | La copia externa es opcional y hay que configurarla. | "Respaldo local diario; copia externa opcional y cifrada." |
| "Alta disponibilidad / failover" | Un solo servidor. | "Instalación on-premise con respaldo y restauración." |
| "Funciona sin internet en las sucursales" | La sucursal depende de VPN. | "El local principal opera en red local; la sucursal necesita conexión." |
| "Instalación en 10 minutos" | No está medido en todos los casos. | "Instalación guiada con smoke test." |
| "Soporte 24/7" | No está definido. | "Soporte según acuerdo." |
| "Cero configuración" | Hay que cargar datos, impresoras y licencia. | "Instalación guiada y datos maestros iniciales." |
| "Copia externa probada en producción" | Verificada en laboratorio, no en campo. | "Copia externa disponible y verificada en laboratorio." |

---

## 10. Prueba en demo

1. Mostrar el wizard de instalación (o el resultado del smoke).
2. Mostrar `/version`.
3. Mostrar la configuración de backup y la copia externa.
4. Mostrar Preferencias del negocio (reservas, crédito, cuotas, mora).
5. Mostrar el alta de una sucursal y la conexión por VPN (si el entorno lo permite).

**Qué no intentar:** failover, backup nube incluido, sucursal offline, instalación en 10
minutos.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Instalador | `business_management/deploy/scripts/install.sh` |
| Bundle | `business_management/deploy/scripts/make-release-bundle.sh` |
| Migración laptop→servidor | `migrate-to-server.sh` |
| Backup | `backup.sh`, `backup-config.sh` |
| Guías | `docs/guides/` (instalación, terminales, migración, respaldo) |
| Requerimiento | `docs/requirements/REQ_DEPLOY_DISTRIBUCION_ONPREMISE.md` |
| Preferencias | `business_management/internal/settings/domain.go` |
