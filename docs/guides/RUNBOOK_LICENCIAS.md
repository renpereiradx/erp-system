# RUNBOOK — Licencias BI Pack Premium (2026-12 · v2.9 modo online customer-hub · v2.5 cuota de sucursales · rutas unificadas ~/licencias)

**Plan:** [PLAN_BI_PACK_PREMIUM.md](../../conductor/PLAN_BI_PACK_PREMIUM.md) (ADR-1/ADR-4, F6) · **v2.0:** REQ_BIPACK (RF-025..029, RN-08/09) · **v2.9:** REQ_BIPACK RF-037/038, RN-15
**Implementación:** BE `9dd9942` (licencias) + v2.0 2026-09-28 `441046e` (trial/bloqueo/rescate) + v2.1 2026-09-29 (auditoría: permiso `license:write`, licencia vencida→Core, ancla fail-open) + **v2.5 2026-10-30 `9d23dec`/FE `71c1507` (cuota de sucursales, §4c)** · **v2.9 2026-12-16 `dd87267` (modo customer-hub opt-in + instalador hub-aware, §4d)** · FE `b3ab4eb` + v2.0 `91b41de` (gate de licencia) + v2.1 (instalación desde Configuración, auto-recuperación del gate)
**Guía del modo online:** [business_management/docs/guides/licensing-hub.md](../../business_management/docs/guides/licensing-hub.md) · **Integración hub:** `customer-hub/docs/integration/erp.md`
**Audiencia:** vendedor / ops — emisión, instalación, evaluación, bloqueo, rescate web, renovación, migración al modo online y deploy prod.

---

## 1. Modelo en 60 segundos

- **Sin licencia:** la instalación corre COMPLETA (Core+BI) en **evaluación por 30 días desde
  el primer arranque** (ancla en `system_installation.first_boot_at`, sembrada por migración /
  baseline). Agotados: **bloqueo total** — solo login, refresh, logout y `/system/license`
  (ver + cargar) responden; el resto devuelve 403 `LICENSE_EXPIRED` y el FE muestra la
  pantalla "licencia requerida".
- **Licencia Core (v3.0, mensual):** `expires_at`/`valid_until` a ~30 días y `-modules core`
  — BI apagado, ERP Core 100% mientras esté vigente, **1 terminal POS activa por sucursal**
  (RN-10: las terminales adicionales son del Premium). Las licencias perpetuas emitidas antes
  de v3.0 (`expires_at: null`) siguen vigentes.
- **Licencia Core+BI (v3.0, mensual):** vencimiento a ~30 días y `-modules bi` — todo el pack,
  terminales sin límite. La evaluación vigente también cuenta como Premium para las terminales.
- Catálogo de paquetes para el cliente (comercial/soporte): `docs/guides/GUIDE_PAQUETES_CLIENTE.md`.
- La licencia tiene **dos modos** (v2.9):
  - **Default — archivo JSON firmado (ed25519):** el backend la lee en boot con
    **hot-reload por mtime** (instalar, renovar o revocar no requiere reinicio), sin
    internet y con `LICENSE_PUBLIC_KEY` en `.env.docker`.
  - **Clave opaca online contra customer-hub (recomendado para clientes mensuales):** se
    activa definiendo `CUSTOMER_HUB_BASE_URL` + `CUSTOMER_HUB_API_KEY`. `LICENSE_FILE` guarda
    la clave opaca (`K7M2P-...`), `LICENSE_PUBLIC_KEY` no se usa y el backend verifica
    `GET /v1/license/verify` del hub al arrancar y cada 6 h (`LICENSE_HUB_REFRESH`), pero
    aplica el vencimiento (`valid_until`) **localmente** aunque el hub todavía no responda.
    `valid:false` es autoritativo (revocación/expiración remota); ante error de red,
    timeout, 5xx o 429 usa la última verificación válida **cacheada en memoria** hasta
    `LICENSE_HUB_GRACE_DAYS` (default 14 días) sin pasar nunca de `valid_until` — un reinicio
    del backend pierde esa caché. La renovación mensual extiende `valid_until` de la misma
    licencia desde el hub. **No hay conversión automática entre formatos**; migrar un cliente
    es un corte coordinado (§4d).
- `LICENSE_ENFORCE=true` (default en installs del instalador) activa el control; **ni el admin
  lo bypasea**. `false` solo en dev (fail-open, sin trial ni bloqueos).
- El rescate es **web** y requiere el permiso `license:write` (administrador — v2.1): desde
  la pantalla de bloqueo **o Configuración → Licencia → "Instalar licencia…"** se carga el
  `license.json` firmado (modo default) o el texto de la clave opaca (modo customer-hub)
  con PUT `/api/v1/system/license`; el backend verifica la firma o la clave contra el hub
  antes de persistir (un candidato inválido/vencido se rechaza con 400) y el sistema
  desbloquea en caliente. No hace falta SSH.
- **Una licencia VENCIDA (v3.0) bloquea todo el sistema** — firmada o con `reason: expired`
  en modo hub — tras la gracia configurable (`LICENSE_GRACE_DAYS`, 0 días por defecto): solo
  login, sesión, logout y `/system/license` responden; el resto devuelve 403
  `LICENSE_EXPIRED`. No re-regala la evaluación; los datos no se borran. Al renovar desde el
  hub la instalación se desbloquea sola (reintento cada 30 s estando bloqueada). El reloj del
  trial siempre corre desde el primer arranque.
- **Sucursales (v2.5, RN-BIPACK-12):** toda instalación opera **1 sucursal ACTIVA** (MAIN
  la consume) — evaluación incluida. Cada sucursal adicional se paga y viaja en el campo
  firmado `branch_limit` (`-branches` al emitir; default 1). Crear o REACTIVAR una
  sucursal por encima de la cuota responde 403 `LICENSE_BRANCH_LIMIT`; desactivar libera
  el lugar. La cuota es independiente del pack BI (existe Core multi-sucursal) y las
  licencias emitidas antes de v2.5 quedan **ilimitadas** (§4c situación F). En modo hub la
  cuota sale de `plan.limits.branch_limit` (0/ausente = ilimitado).

## 2. Emisión (máquina del VENDEDOR — la clave privada jamás viaja)

> **Cómo leer esta sección si no sos desarrollador:** cada recuadro gris es una
> lista de comandos para la **terminal** de la computadora del vendedor; se
> tipea **una línea por vez** y se aprieta Enter. `~/` significa "mi carpeta
> personal" (ej. `/home/miusuario`), y las carpetas que falten se crean solas.
> Analogía de las dos claves: la **privada** es tu firma manuscrita — con ella
> se "firma" cada licencia y NADIE más debe verla; la **pública** es la forma
> de comprobar que una firma es tuya — viaja al cliente y no es secreto.

```bash
# 0) Construir la herramienta de licencias (una vez por máquina; necesita Go
#    y el repo del ERP — pedir a desarrollo si no los tenés):
cd ~/dev/erp-system/business_management     # ajustar a dónde esté el repo
go build -o /tmp/licensegen ./cmd/licensegen

# 2a. Par de claves — UNA sola vez en la vida del negocio (la "llave maestra"
#     con la que se firmarán TODAS las licencias de TODOS los clientes):
/tmp/licensegen keygen -private ~/licencias/custodia/vendor.key -public ~/licencias/custodia/public.key
chmod 600 ~/licencias/custodia/vendor.key   # solo tu usuario puede leerla

# 2a-bis. BACKUP YA: copiar la carpeta ~/licencias/ COMPLETA (custodia +
#     entregas) a un pendrive o bóveda FUERA de esta máquina — nunca a la
#     nube (Dropbox/Drive sync): la privada saldría de tu control. Si se
#     pierde la privada, no se pueden emitir licencias nuevas para los
#     clientes que ya la usan; si se filtra, cualquiera podría fabricarse
#     licencias propias.
#   → private: hex seed, chmod 600. CUSTODIA FUERA DEL REPO (backup offline del vendedor).
#   → public:  base64; este valor es el que recibe el cliente.
#
# 2a-ter. CLAVES DE BACKUP OFFSITE por cliente (RF-DEPLOY-027): cada
#     instalación con copia externa de backups genera en el cliente
#     /opt/erp/backups/.offsite.key. Copiarla a
#     ~/licencias/custodia/<cliente>/offsite.key EN LA MISMA VISITA (el
#     instalador lo avisa): sin ella, las copias externas de ese cliente
#     SON ILEGIBLES y no hay forma de recuperarlas.

# 2b. Emitir la licencia de un cliente EN MODO FIRMADO LEGACY (sin hub).
#     v3.0: la venta normal es MENSUAL y se gestiona en customer-hub (§2d) para
#     renovar desde el hub. Este modo firmado queda para clientes legacy o
#     instalaciones sin internet: las licencias con plazo se renuevan con un
#     archivo nuevo (§4) y al vencer bloquean todo el sistema (tras la gracia).
#   Core+BI mensual (todo el pack, 30 días):
/tmp/licensegen issue \
  -key ~/licencias/custodia/vendor.key \
  -customer "Cliente Demo Sucursal Centro" \
  -edition core+bi -modules bi \
  -days 30 \
  -out ~/licencias/entregas/cliente-demo-centro/license.json
#   Core SIN BI (mensual, BI apagado — RF-029):
# /tmp/licensegen issue -key ~/licencias/custodia/vendor.key \
#   -customer "Cliente Core" -edition core -modules core -days 30 \
#   -out ~/licencias/entregas/cliente-core/license.json
#   Core MULTI-SUCURSAL sin BI (v2.5: la cuota de sucursales es independiente
#   del pack — N sucursales activas, 1 terminal POS por sucursal):
# /tmp/licensegen issue -key ~/licencias/custodia/vendor.key \
#   -customer "Cliente 3 sucursales" -edition core -modules core -branches 3 \
#   -days 30 -out ~/licencias/entregas/cliente-3-sucursales/license.json
# Licencias legadas perpetuas (sin -days) solo a pedido; -expires RFC3339 fija
# fecha exacta y gana sobre -days.
```

**Flags de edición y módulos (qué significa cada uno):**

| Flag       | Valores                      | Qué hace                                                                                                                                                                                                                                                                                                                                                                |
| :--------- | :--------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `-edition` | `core` · `core+bi` (default) | Etiqueta **comercial**: es el texto que muestra _Configuración → Licencia_ del cliente. Es **informativo** — no prende ni apaga nada. El backend solo exige que no venga vacío, pero usar únicamente estos dos valores del catálogo ([`GUIDE_PAQUETES_CLIENTE.md`](GUIDE_PAQUETES_CLIENTE.md)): cualquier otro string se mostraría tal cual en la pantalla del cliente. |
| `-modules` | `bi` · `core`                | El que **manda** de verdad: con `bi` el pack BI queda habilitado y las terminales POS no tienen límite; sin `bi` la instalación corre como ERP Core con 1 terminal POS activa por sucursal (RN-10).                                                                                                                                                                     |
| `-branches` | número ≥ 0 (**default 1**)   | **v2.5 (RN-12):** cuota de sucursales ACTIVAS de la instalación. Toda edición incluye 1 (MAIN); cada sucursal adicional pagada sube el número (§4c). `-branches 0` = ilimitadas (acuerdos especiales). El campo viaja firmado: nadie en la instalación puede subirlo.                                                                                                    |

Regla práctica: `-edition core+bi -modules bi` para Premium, `-edition core
-modules core` para Core — siempre ambos alineados con lo que compró el cliente.

> **Varios clientes / correr `issue` varias veces:** es el flujo normal.
> `keygen` se corre UNA sola vez en la vida del negocio (se niega a pisar una
> clave privada existente; correrlo de nuevo con otras rutas crearía un segundo
> par = otra "marca" — no hacerlo sin decisión explícita). `issue` se corre una
> vez por cliente: cada llamada escribe un archivo **independiente** firmado
> con el **mismo** par de claves, y el comando NO lleva registro de lo emitido
> — la carpeta `~/licencias/entregas/<cliente>/` ES ese registro. Ojo: `-out` sobre un
> archivo existente lo **sobrescribe sin aviso**; un subfolder por cliente lo
> evita.

> **Roles de las dos carpetas:** todo vive bajo `~/licencias/`.
> `~/licencias/custodia/` es la **bóveda** — solo el par maestro; la privada
> jamás sale de esta máquina (salvo backup offline) y nada más entra.
> `~/licencias/entregas/<cliente>/` es la **salida** — las licencias que
> viajan a cada cliente. Regla corta: `-key` siempre apunta a la custodia
> (lee), `-out` siempre a entregas (escribe). El padre `~/licencias/` es la
> unidad de backup: pendrive/bóveda física, **nunca sync de nube** (§2a-bis).

Entrega al cliente: **`license.json` + la clave pública**. Nunca la privada. La forma más simple de entregarlos es meter ambos DENTRO del bundle (§2c): el instalador los detecta solo.

### 2c. Cargar licencia + clave en el bundle (flujo normal — autodetección)

El instalador busca la pareja dentro del bundle, en `business_management/`,
con esos nombres exactos (`license.json` y `licensing-public.key`), y la
detecta solo **sin ningún flag**: en el wizard pregunta por cada archivo
detectado ([S/n], Enter acepta) y en modo `--yes`/sin terminal la toma en
silencio. Mismo comportamiento en Linux y en Windows/WSL2 (es el mismo
instalador). Además valida la forma de la pareja antes de instalar — corta
con mensaje claro si la "clave pública" es en realidad la privada (hex), si
la licencia no tiene payload/signature o si la clave no es base64 de 32
bytes; y si la clave llegó con OTRO nombre (ej. `public.key` de la
custodia), el wizard lo avisa con el nombre exacto que busca. La
verificación de la FIRMA sigue siendo del backend al arrancar.

El `.tar.gz` que genera `make-release-bundle.sh` NO trae la pareja: copiarla
y re-empaquetar. Reemplazar `<v>` por la versión del bundle (ej. `v1.0.0-4-g01ed28a`).

```bash
cd ~/dev/erp-system/business_management/dist/erp-release-<v>/
cp ~/licencias/custodia/public.key business_management/licensing-public.key
cp ~/licencias/entregas/<cliente>/license.json business_management/license.json

cd ..    # re-empaquetar: el .tar.gz viejo no contiene los archivos nuevos
tar czf erp-release-<v>.tar.gz erp-release-<v>/
```

- `sha256sum -c SHA256SUMS` en el cliente sigue dando OK: el manifiesto
  verifica solo los archivos listados; los agregados se ignoran.
- Cliente sin licencia todavía: incluir **igual** la clave pública (habilita
  el rescate web cuando compre); sin `license.json` arranca la evaluación de
  30 días.
- Instalar desde la carpeta DESCOMPRIMIDA (pendrive ya extraído) no requiere
  re-tar; re-empaquetar solo si se distribuye el `.tar.gz`.
- Opcional (evita el re-tar): `make-release-bundle.sh --license <archivo>
  --license-public-key <clave>` embebe la pareja al emitir y la deja cubierta
  por `SHA256SUMS`; también acepta solo la clave pública. El copiado manual
  de arriba es el flujo normal.
- Detalle completo del lado del cliente: [`GUIDE_INSTALACION_NUEVO_CLIENTE.md`](GUIDE_INSTALACION_NUEVO_CLIENTE.md) §2.1 y §5.

### 2d. Emisión en customer-hub (modo online opt-in, v2.9)

En modo online la clave la emite el hub central (`K7M2P-...`, 25 caracteres; se muestra una
sola vez y el hub guarda solo su hash). Se emite por `cmd/admin`, `/v1/admin/...` o el
frontend Flutter — ver `customer-hub/docs/integration/README.md` y
[`business_management/docs/guides/licensing-hub.md`](../../business_management/docs/guides/licensing-hub.md):

1. Plan del proyecto con `features`/`limits` equivalentes a la licencia comercial:
   `{"edition":"core+bi","modules":["bi"]}` y `{"branch_limit": 3}` (Core:
   `{"edition":"core","modules":["core"]}`; sin cuota: omitir `branch_limit` o `0` =
   ilimitado, RN-12).
2. Emitir la licencia al cliente (v3.0, mensual): `cmd/admin license issue -project <slug>
   -client <uuid> -plan <code> -valid-until <ahora + 30 días RFC3339>` (o desde el panel
   Flutter, que precarga +30 días; `-valid-until` vacío deja una licencia perpetua legacy).
3. Entregar la clave (`K7M2P-...`) por canal seguro; si se pierde se emite otra (no se
   recupera el hash). No hay conversión automática desde un `license.json` firmado: para
   pasar un cliente existente al hub ver §4d.

## 3. Instalación (servidor del CLIENTE)

**Vía instalador (v2.0, recomendada):** `install.sh` acepta `--license <archivo.json>`
y `--license-public-key <public.key>` (o los pide en el wizard; con licencia la clave es
obligatoria). Ambos archivos quedan copiados en `$ERP_ROOT/business_management/license/`,
el mount del contenedor, y el `.env.docker` se genera con `LICENSE_ENFORCE=true` +
`LICENSE_PUBLIC_KEY` + `LICENSE_TRIAL_DAYS=30`. Sin `--license`, la instalación arranca en
evaluación (30 días) y ya puede rescatar por web (la pública, si se pasó, hace el resto).

**Modo customer-hub (opt-in, v2.9):** agregar `--customer-hub-url https://hub...` +
`--customer-hub-api-key ch_...` (o las env `CUSTOMER_HUB_BASE_URL`/`CUSTOMER_HUB_API_KEY`)
y pasar en `--license` un archivo de texto con la clave opaca (`K7M2P-...`): no se exige ni
se usa `--license-public-key`. La API key es preflight obligatorio (sin ella el instalador
corta); valida la forma de la clave y escribe `CUSTOMER_HUB_*` (+ `LICENSE_HUB_*`
opcionales) en el `.env.docker` nuevo o conservado. Los updates heredan la config de
`.env.docker` sin repetir flags. Detalle y rollback: §4d y
[`business_management/docs/guides/licensing-hub.md`](../../business_management/docs/guides/licensing-hub.md).

**Manual (servidor existente):**

1. Copiar `license.json` al servidor (default: junto al binario, `./license.json`; cualquier ruta
   sirve configurando `LICENSE_FILE`). En modo customer-hub, copiar la clave opaca como
   contenido de texto de `license.json` (o usar `LICENSE_HUB_KEY` si el archivo no existe).
2. Configurar en el `.env` (o environment del servicio):

   ```ini
   LICENSE_FILE=./license.json
   LICENSE_PUBLIC_KEY=<clave pública base64 que acompaña la licencia>
   LICENSE_GRACE_DAYS=0          # opcional: días de gracia post-vencimiento
   LICENSE_ENFORCE=true          # SOLO después de verificar el punto 3
   ```

   Modo customer-hub (sin `LICENSE_PUBLIC_KEY`; `LICENSE_FILE` contiene la clave opaca):

   ```ini
   CUSTOMER_HUB_BASE_URL=https://hub.ejemplo.com
   CUSTOMER_HUB_API_KEY=ch_...
   LICENSE_FILE=./license.json
   LICENSE_HUB_GRACE_DAYS=14     # opcional (default 14)
   LICENSE_HUB_REFRESH=6h        # opcional (default 6h)
   LICENSE_ENFORCE=true
   ```

3. Verificación pre-flip (con `LICENSE_ENFORCE=false` o antes de reiniciar):
   `curl -s -H "Authorization: Bearer <token>" http://localhost:5050/api/v1/system/license`
   → `"status":"active"` + `days_remaining` razonable (en modo hub, `active` o `grace`).

## 4. Renovación (v3.0)

**Modo customer-hub (mensual, recomendado):** se renueva la **misma licencia** extendiendo
`valid_until`; la clave del cliente no cambia y no hay que reinstalar nada.

```bash
go run ./cmd/admin license renew -id <uuid-licencia> -valid-until 2027-01-21T00:00:00Z
# equivalentes: panel Flutter → Licencias → Renovar, o POST /v1/admin/licenses/{id}/renew
#   con {"valid_until":"2027-01-21T00:00:00Z"}
```

- La nueva fecha debe ser futura y posterior al vencimiento actual; una licencia revocada no
  se renueva (409).
- Instalación activa: la próxima reverificación (≤6 h) trae la nueva fecha (o inmediatamente
  si se recarga la clave/estado).
- Instalación bloqueada por vencimiento: el gate consulta cada 30 s y el backend reintenta
  contra el hub cada 30 s → se desbloquea sola, sin intervención del cliente.
- Si además cambia edición o cuota: gestionar el plan/licencia en el hub; la próxima
  reverificación aplica el cambio (o instalar la clave nueva por rescate web, §4b).

**Modo firmado legacy:**

1. Emitir nueva licencia (§2b) con `-days` nuevo o `-expires` futuro (mismo par de claves —
   la pública del cliente no cambia).
2. Reemplazar `license.json` en el servidor (copy-over atómico o mv).
3. Al siguiente request el backend recarga por mtime: `system/license` debe reportar
   `active` con el nuevo vencimiento. **Sin reinicio.**

## 4b. Activación / rescate web (v2.0 — post-evaluación o post-venta)

Cuando la instalación está bloqueada (evaluación agotada sin licencia) o el cliente compró
después de probar:

1. El cliente entra con su usuario (el login NO está bloqueado): verá la pantalla
   **"Licencia requerida"** con el estado y el botón **Cargar licencia**.
2. Entregarle el `license.json` firmado (modo default) o un archivo `.txt` con el texto de
   la clave opaca `K7M2P-...` (modo customer-hub) y que lo seleccione ahí — el selector de
   la pantalla acepta `.json` y `.txt`. Alternativa programática (modo firmado con
   `@license.json`; en hub reemplazar el cuerpo por la clave):
   ```bash
   curl -s -X PUT -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
        --data-binary @license.json http://localhost:5050/api/v1/system/license
   ```
3. Respuesta 200 + snapshot `"status":"active"` → el sistema desbloquea **en caliente** (el
   FE reinicia la app al segundo). Un candidato inválido/vencido o una clave que el hub
   rechaza/errónea responde 400 `LICENSE_INVALID` con el motivo y NO pisa la licencia
   existente; un fallo de escritura responde 500 `LICENSE_WRITE_FAILED`.
4. Si el bloqueo aparece SIN poder loguear (olvidos de contraseña aparte), el path manual
   sigue siendo copiar el archivo (o la clave opaca como contenido) a
   `$ERP_ROOT/business_management/license/license.json` — el hot-reload lo aplica igual.

Requisito: en modo firmado, `LICENSE_PUBLIC_KEY` configurada (el instalador la pide; sin ella
el backend no puede verificar NINGUNA licencia ni rescatar). En modo customer-hub,
`CUSTOMER_HUB_BASE_URL` + `CUSTOMER_HUB_API_KEY` y el hub alcanzable (el rescate valida la
clave online antes de persistirla).

## 4c. Sucursales — pasos por situación (v2.5 — RN-BIPACK-12)

La cuota de sucursales activas viaja firmada en el campo `branch_limit` (`-branches` al
emitir, default 1). Contar la sucursal MAIN dentro del número: `-branches 2` = MAIN + 1
sucursal adicional. Regla de oro: **crear y reactivar consumen lugar; desactivar libera.**

### A. Venta nueva (cualquier edición)

1. Cerrar la edición (`core` o `core+bi`) y cuántas sucursales activas incluye la compra.
2. Emitir (§2b) con `-branches` = sucursales compradas. Ejemplos:
   - Core una sucursal: `-edition core -modules core` (el default 1 alcanza; explícito `-branches 1` si preferís).
   - Core 3 sucursales (multi-sucursal SIN BI): `-edition core -modules core -branches 3`.
   - Premium 2 sucursales: `-edition core+bi -modules bi -branches 2`.
3. Entregar e instalar como siempre (§3/§4b) — nada extra en la instalación.
4. Verificar en el cliente: Configuración → Licencia muestra _Sucursales activas: 1 de 3_.

### B. Cliente con el sistema andando quiere abrir otra sucursal

1. Cobrar la sucursal adicional.
2. Re-emitir (§2b) la MISMA edición y módulos con `-branches` aumentado en 1
   (ej.: tenía `-branches 2` → ahora `-branches 3`). Perpetua, sin `-days`.
3. Enviar el `license.json` nuevo (correo/pendrive).
4. El admin del cliente lo carga en **Configuración → Licencia → "Instalar licencia…"**
   (o por la pantalla de bloqueo si hubiera bloqueo). Aplica en caliente, sin SSH.
5. Verificar: la card pasa a _N de N+1_ y el alta de la sucursal en
   Configuración → Sucursales responde 201.

### C. Mudanza de local (mismo negocio, otra dirección) — NO se paga sucursal extra

1. El admin crea la sucursal NUEVA en Configuración → Sucursales (consume el lugar que
   libera el paso 2; si la cuota está justa, hacer primero el paso 2).
2. El admin DESACTIVA la sucursal vieja (menú ⋯ → Desactivar). Requisito previo: ningún
   usuario puede tenerla como sucursal predeterminada (reasignar antes).
3. Listo: la cuota cuenta solo activas — mudanza dentro de la misma cuota, sin re-emitir.
4. Las terminales de la sucursal vieja dejan de operar con 403 `BRANCH_INACTIVE`
   (§8): re-vincularlas a la sucursal nueva o crear terminales nuevas allí.

### D. Reabrir una sucursal desactivada

1. Reactivar consume cuota igual que crear: si hay lugar libre, el admin la reactiva
   (menú ⋯ → activar) y listo.
2. Si NO hay lugar: es la situación B — cobrar y re-emitir con `-branches` mayor, cargar
   la licencia y recién entonces reactivar.

### E. Prospecto en evaluación que necesita probar multi-sucursal

La evaluación corre con **1 sucursal** (MAIN). Dos caminos:

- **Compra pactada:** cerrar la venta base ya con la cuota que necesita (`-branches N`,
  situación A) — el reloj de evaluación se corta al instalar la licencia.
- **Demo extendida:** emitir una licencia con plazo (`-days`), `-branches N` y los módulos
  de la edición que interesa mostrar. Al vencer bloquea todo el sistema (v3.0) hasta renovar
  o cargar una licencia nueva.

### F. Instalación existente con licencia PRE-v2.5 (sin `branch_limit`)

Las licencias emitidas antes del 2026-10-30 no traen el campo: la instalación queda
**sin límite de sucursales para siempre** (las licencias legacy no se retro-limitan). En modo
customer-hub la equivalencia es no definir `branch_limit` (o 0) en `plan.limits`. Para
pasar un cliente existente al modelo por sucursal:

1. Acordar la comercialmente (cuántas sucursales paga, precio por extra).
2. Re-emitir con `-branches` = sucursales acordadas (misma edición/módulos/vigencia).
3. El cliente carga la nueva licencia (situación B, pasos 3-5) — la anterior queda
   reemplazada y la cuota empieza a regir.
4. Si la instalación ya tiene MÁS sucursales activas que la nueva cuota: nada se rompe
   ni se bloquea — solo no podrá crear/reactivar más hasta regularizar; la card de
   Licencia muestra el exceso para conversarlo con el cliente.

### G. Soporte: el cliente reporta "no puedo crear una sucursal"

1. Pedirle una captura de **Configuración → Licencia** (muestra _Sucursales activas:
   N de M_ y la edición) o consultar el snapshot:
   `curl -s -H "Authorization: Bearer <token>" http://localhost:5050/api/v1/system/license`
   → leer `branch_limit` y `mode`.
2. Si `N ≥ M`: es cuota alcanzada (403 `LICENSE_BRANCH_LIMIT`) → situación B (vender la
   sucursal) o C (mudanza/reorganización sin costo).
3. Si el cliente "desactivó una sucursal y sigue sin poder": la nueva activa ya ocupó el
   lugar, o intenta REACTIVAR otra (situación D — reactivar consume cuota).
4. Nunca pedirle editar el archivo de licencia: el campo va firmado, editarlo invalida
   la licencia entera. La única vía es una licencia re-emitida por el vendedor.

### H. Terminal responde 403 `BRANCH_INACTIVE`

La sucursal de esa terminal está desactivada (el sistema lo hace a propósito: una
sucursal "cerrada" no puede seguir vendiendo por sus cajas). Caminos:

1. Era un error → reactivar la sucursal (consume cuota, situación D).
2. Mudanza → situación C, paso 4: re-vincular o recrear la terminal en la nueva.
3. Cierre definitivo → retirar la terminal (desactivarla en Configuración → Terminales).

## 4d. Modo online customer-hub: migrar un cliente y rollback (v2.9 — opt-in)

Actualizar el binario **no cambia** el modo: sin `CUSTOMER_HUB_BASE_URL` el backend sigue
verificando el JSON firmado Ed25519 y el instalador conserva `.env.docker` +
`license/license.json` en updates normales. Migrar un cliente al hub es un corte coordinado
por cliente; **no existe conversión automática** entre el JSON firmado y la clave opaca
(guía completa: [`business_management/docs/guides/licensing-hub.md`](../../business_management/docs/guides/licensing-hub.md)).

### Migración (cliente existente)

1. **Espejar la licencia en customer-hub:** crear cliente + licencia con la misma
   edición/módulos (`edition`, `modules`), la misma cuota (`branch_limit`; las licencias
   pre-v2.5 sin cuota se replican omitiendo el límite o `0` = ilimitado). Las licencias
   legacy perpetuas se replican con `valid_until` nulo; los clientes mensuales nuevos usan
   `valid_until` a 30 días. Entregar la clave opaca (`K7M2P-...`) al operador.
2. **Backup del `license.json` firmado** (es el rollback): copiarlo aparte. Si se migra con
   el instalador y clave nueva, éste respalda el firmado automáticamente en
   `$ERP_ROOT/backups/license-pre-hub-<fecha>.json.bak` antes de reemplazarlo — verificar
   que exista.
3. **Corte coordinado (en la misma corrida)** — con el instalador hub-aware (recomendado:
   escribe env + clave y recrea el backend en el paso 11):

   ```bash
   printf '%s\n' 'K7M2P-...' > ~/licencia-hub.txt       # archivo con la clave emitida
   sudo ./business_management/deploy/scripts/install.sh \
     --profile <laptop|server> --yes \
     --customer-hub-url https://hub.ejemplo.com \
     --customer-hub-api-key ch_... \
     --license ~/licencia-hub.txt
   ```

   El instalador valida la API key como preflight (sin ella corta), valida la forma de la
   clave opaca (rechaza un JSON firmado), actualiza `CUSTOMER_HUB_*` en `.env.docker`,
   reemplaza `license/license.json` y deja backup del firmado previo. En un update hereda
   perfil/puertos/cliente de la instalación previa.

   - **Manual** (sin instalador): editar `.env.docker` con `CUSTOMER_HUB_BASE_URL` +
     `CUSTOMER_HUB_API_KEY` (+ `LICENSE_HUB_*` si aplica), reemplazar el **contenido** de
     `license/license.json` por la clave opaca (texto plano; quitar el JSON firmado) y
     recrear el backend (`cd $ERP_ROOT/business_management && docker compose --profile
     <laptop|server> up -d --force-recreate backend`). Hacer las tres cosas juntas: activar
     la URL dejando el JSON firmado en `LICENSE_FILE`, o poner la clave con el modo legacy
     activo, deja la instalación bloqueada (`invalid`) hasta el rescate.
   - **Alternativa con rescate web:** mover/retirar el `license.json` firmado, activar el hub
     y recrear el backend (arranca bloqueado con datos intactos); cargar la clave por
     `PUT /api/v1/system/license` o la pantalla de bloqueo (§4b), que la valida contra el hub
     y desbloquea en caliente. El instalador corta si se activa hub sin clave nueva y el
     `license.json` firmado sigue en destino.
4. **Verificar:** Configuración → Licencia / `GET /api/v1/system/license` →
   `"status":"active"` (o `grace` si el hub no responde pero hay caché válida), con edición,
   cliente, módulos y `branch_limit` equivalentes a la licencia previa. De ahí en más:
   reverificación cada 6 h; si el hub se cae, la última verificación válida cacheada **en
   memoria** sostiene 14 días — un reinicio del backend durante la caída pierde esa caché.

### Rollback (simétrico)

1. Quitar `CUSTOMER_HUB_BASE_URL` (y `CUSTOMER_HUB_API_KEY`/`LICENSE_HUB_*`) de
   `$ERP_ROOT/business_management/.env.docker`.
2. Restaurar el `license.json` firmado desde el backup (automático
   `backups/license-pre-hub-*.json.bak` o copia manual) en
   `$ERP_ROOT/business_management/license/license.json`.
3. Recrear el backend (`cd $ERP_ROOT/business_management && docker compose --profile
   <laptop|server> up -d --force-recreate backend`).
4. Verificar `GET /api/v1/system/license` → `active`. El modo firmado nunca dejó de existir en
   el binario: no hace falta reinstalar ni reemitir la licencia. El instalador hereda
   `CUSTOMER_HUB_BASE_URL` de `.env.docker`, así que un update posterior sigue en legacy solo
   si la URL quedó efectivamente removida.

## 4e. Heartbeat, feedback y avisos de producto (customer-hub, v2.9)

Con las mismas `CUSTOMER_HUB_BASE_URL` + `CUSTOMER_HUB_API_KEY` el ERP expone el resto del
contrato de producto del hub. El navegador solo llama endpoints autenticados del backend
(`/api/v1/hub/*`); las claves nunca salen al bundle ni a los logs. Detalle técnico en
`business_management/docs/guides/licensing-hub.md` §«Heartbeat, feedback y avisos de producto».

- **Archivos junto a la licencia:** `installation-id` (UUID persistente) y
  `feedback-queue.json` (feedback pendiente, cuerpo + `Idempotency-Key`, dato sensible) se
  crean en `$ERP_ROOT/business_management/license/` con permisos `0600`; el directorio ya
  está montado en `/app/license` y chownado a appuser por el instalador.
- **Heartbeat:** `POST /v1/heartbeat` al arrancar y cada 6 h con `installation_id`, versión
  SemVer, `environment` (`CUSTOMER_HUB_ENVIRONMENT`, default `production`), `build_number`
  (commit si está inyectado), `app_metadata` y `license_key` actual. `GET
  /api/v1/hub/status` (auth-only) devuelve el estado sin secretos: `latest_version`,
  `min_supported_version`, `outdated`, `unsupported`, `installation_limit_reached`,
  `heartbeat_error` y `queued_feedback`. Los errores no bloquean la app; `409
  installation_limit_reached` solo marca la bandera.
- **Feedback:** menú de perfil del header → **Ayuda y sugerencias** (`POST
  /api/v1/hub/feedback`, máx. 64 KB, `context.url` saneada). `201` = aceptado por el hub;
  `202 {queued:true}` = hub caído, quedó en `feedback-queue.json` y se reintenta con la
  misma `Idempotency-Key` y cuerpo; rechazos permanentes (`400/404/409/422`) se descartan;
  `401 invalid_api_key` se muestra como error de configuración (`502 HUB_CONFIG_ERROR`).
- **Avisos:** campana del header → **Novedades del producto** (visible aunque no haya pack
  BI). El backend reenvía `GET /v1/notifications` + `seen`/`dismiss` con `X-License-Key` e
  `installation_id`; caché en memoria por licencia ante error transitorio y limpieza ante
  `403 invalid_license`. `link_url` solo se abre si es `http(s)`; `title`/`body` son texto.
- **Banner de versión:** `HubUpdateBanner` muestra `unsupported` (peligro), `outdated`
  (aviso) o límite de instalaciones según el heartbeat.
- **Operación en el hub:** release destacada genera aviso `release`
  (`cmd/admin release create ... -highlighted`), avisos manuales con `notification
  create/publish`, feedback recibido con `feedback triage list -project erp -status
  pending` (ver `customer-hub/docs/integration/erp.md` §5).
- **Verificación rápida:** `GET /api/v1/hub/status` → `configured:true` y heartbeat con
  `checked_at`; `GET /api/v1/hub/notifications` con token admin → lista vacía o avisos
  publicados (no `403 invalid_license` si la licencia está vigente); enviar un feedback
  desde el menú → mensaje de éxito o de cola. Tests automatizados:
  `go test ./internal/customerhub`; frontend `pnpm exec vitest run
  src/services/__tests__/hubService.service.test.ts src/components/hub
  src/layouts/main/__tests__/NotificationsBell.test.tsx`.

## 5. Revocación / baja del pack

- **Modo firmado (default) — inmediata (remoto no posible por diseño):** pedir al cliente
  borrar `license.json` — o hacerlo en una visita/remoto acordado. Al desaparecer el archivo
  el estado pasa a `none` en caliente y rige la regla de evaluación/bloqueo: si la evaluación
  sigue vigente (30 días desde el primer arranque + `LICENSE_GRACE_DAYS`) corre en modo trial
  (Core+BI completo, 1 sucursal); si ya se agotó, bloqueo total (`403 LICENSE_EXPIRED` salvo
  la whitelist de rescate). No hay un modo intermedio «Core» por retirar el archivo: para
  dejar solo el ERP Core activo hay que cargar una licencia Core válida.
- **Modo customer-hub (opt-in, v2.9) — revocación remota:** revocar la licencia en el hub
  (`cmd/admin license revoke -id <uuid> [-reason ...]` o panel). El backend recibe
  `valid:false` autoritativo en la próxima verificación (≤6 h) y lo aplica sin usar la caché
  de gracia. También se puede retirar el archivo local; sin archivo/clave el estado pasa a
  `none` y rige la misma regla de evaluación/bloqueo.
- **Expiración natural:** dejar pasar `expires_at` (+ `LICENSE_GRACE_DAYS` si se pactó) en
  modo firmado. En modo hub, `valid_until` de la licencia: `reason: expired` bloquea todo sin
  periodo de gracia post-vencimiento (la gracia `LICENSE_HUB_GRACE_DAYS` es solo ante caída
  del hub y nunca pasa de `valid_until`). El FE muestra banner de aviso desde 30 días antes.
- **Datos:** el gate es de acceso en runtime; revocar o expirar nunca borra datos ni el
  historial del BI.

## 6. Provisioning de instalaciones existentes (v2.1)

Desde REQ_DEPLOY v0.8 el instalador maneja el flip solo:

1. Emitir licencia con BI para el cliente (§2b).
2. Correr `install.sh --license <archivo> --license-public-key <clave>` (ambos flags,
   obligatorios juntos): copia la licencia, embebe/inyecta la clave pública en `.env.docker`
   y deja `LICENSE_ENFORCE=true`.
3. Verificar `GET /system/license` → `status: active`.

El camino manual (licencia + `LICENSE_PUBLIC_KEY` con `LICENSE_ENFORCE=false`, verificar
`active`, recién entonces flip a `true` + reinicio) queda para instalaciones NO gestionadas
por el instalador: el hot-reload cubre el archivo, no las env vars — cambiar
`LICENSE_ENFORCE` siempre requiere reinicio.

**Instalación vieja actualizada sin licencia:** el update activa `LICENSE_ENFORCE=true` y la
evaluación corre 30 días desde la migración del ancla (`system_installation`) — avisar al
cliente: al vencer, bloqueo con rescate web.

## 7. Checklist de deploy prod

- [ ] `LICENSE_FILE` apunta a la licencia instalada y legible por el usuario del servicio.
- [ ] Modo firmado: `LICENSE_PUBLIC_KEY` = la pública del par con el que se firmó y el archivo es el JSON firmado.
- [ ] Modo customer-hub (si aplica): `CUSTOMER_HUB_BASE_URL` + `CUSTOMER_HUB_API_KEY` definidas; `LICENSE_FILE` contiene la clave opaca (`K7M2P-...`, no un JSON firmado); `GET /api/v1/system/license` → `active` (o `grace`) con edición/módulos/`branch_limit` equivalentes; si fue migración, existe el backup `backups/license-pre-hub-*.json.bak`.
- [ ] Integración hub (si aplica): `GET /api/v1/hub/status` → `configured:true` y heartbeat reciente (sin `heartbeat_error`); `license/` contiene `installation-id` legible (`0600`); campana muestra avisos publicados o vacío; feedback de prueba desde **Ayuda y sugerencias** responde éxito o cola sin exponer claves.
- [ ] `GET /api/v1/system/license` → `active` (o `grace` si aplica).
- [ ] `GET /api/v1/users/me` → `entitlements.modules` incluye `"bi"` (si el cliente compró BI).
- [ ] `LICENSE_ENFORCE=true` recién ahora. Reiniciar.
- [ ] Smoke post-deploy: `GET /dashboard/summary` con token admin → 200 (con pack) o 403
      `MODULE_NOT_LICENSED` (ERP Core, esperado).
- [ ] Modo firmado sin `LICENSE_PUBLIC_KEY` con enforcement ON la instalación queda **ERP Core por diseño**
      (fail-closed): el log muestra `license_enforce_without_public_key`. En modo hub el log
      análogo es `license_hub_without_api_key`: corregir la API key y recrear el backend.

## 8. Troubleshooting

| Síntoma                                                | Causa probable                                                   | Acción                                                             |
| :----------------------------------------------------- | :--------------------------------------------------------------- | :----------------------------------------------------------------- |
| `status:"none"` con archivo presente                   | `LICENSE_FILE` apunta a otra ruta / permisos                     | Verificar ruta y usuario del servicio                              |
| `status:"invalid"` — signature verification failed     | Licencia de otro cliente, o archivo editado a mano               | Re-emitir (§2b)                                                    |
| `status:"invalid"` — public key not configured         | Falta `LICENSE_PUBLIC_KEY`                                       | Cargar la pública y reiniciar                                      |
| `status:"invalid"` en modo hub (`hub unavailable`, `401`, `invalid_license`) | URL/API key incorrecta, hub caído o JSON firmado usado como clave opaca | Verificar `CUSTOMER_HUB_BASE_URL`/`CUSTOMER_HUB_API_KEY` y conectividad; si es formato cruzado, restaurar backup y hacer el corte de §4d |
| `status:"expired"`                                     | Venció (+grace consumido)                                        | Renovar (§4)                                                       |
| 403 `MODULE_NOT_LICENSED` con licencia `active`        | `modules` de la licencia no incluye `"bi"`                       | Re-emitir con `-modules bi`                                        |
| FE no muestra BI tras renovar                          | Entitlements en cache de sesión                                  | Re-login o esperar al 403+refresh (revocación en caliente)         |
| Pantalla "Licencia requerida" (todo bloqueado)         | Evaluación agotada sin licencia                                  | Rescate web (§4b): cargar `license.json` o la clave opaca desde la propia pantalla |
| PUT de licencia → 400 `LICENSE_INVALID`                | Firma inválida / clave pública incorrecta / archivo corrupto / clave hub rechazada | Verificar que la pública sea la del par vendedor (legacy) o la clave emitida en el hub (modo hub); re-emitir (§2b/§2d) |
| Alta/reactivar sucursal → 403 `LICENSE_BRANCH_LIMIT`   | La instalación está en su cuota de sucursales activas (v2.5)     | Vender la sucursal adicional y re-emitir con `-branches` mayor (§4c) |
| Terminal → 403 `BRANCH_INACTIVE`                       | La sucursal de esa terminal está desactivada                     | Reactivar la sucursal (consume cuota) o retirar la terminal       |
| PUT de licencia → 400 "public key not configured"      | `LICENSE_PUBLIC_KEY` vacía                                       | Cargar la pública en `.env.docker` y recrear el contenedor backend |
| Evaluación ya vencida en un install recién actualizado | El ancla `system_installation` se sembró al aplicar la migración | Normal: 30 días desde el update. Activación adelantada vía §4b     |
| `GET /api/v1/hub/status` → `configured:false`          | Falta `CUSTOMER_HUB_BASE_URL` o `CUSTOMER_HUB_API_KEY`           | Completar `.env.docker` y recrear backend; log `customer_hub_without_api_key` |
| `heartbeat_error:"invalid_api_key"` / feedback 502 `HUB_CONFIG_ERROR` | API key incorrecta/rotada en el hub                            | Corregir `CUSTOMER_HUB_API_KEY` en `.env.docker` y recrear backend |
| Campana sin avisos y `GET /api/v1/hub/notifications` → 403 `invalid_license` | Licencia vencida/revocada/no existe para el proyecto del hub | Verificar estado de la licencia en el hub (§4d/§5)                |
| Feedback responde `queued` (`202`)                     | Hub caído o sin conectividad desde el backend                    | Verificar conectividad; se reintenta con la cola local (`feedback-queue.json`) sin perder el envío |
| `GET /api/v1/hub/status` → `installation_limit_reached` | El plan en el hub alcanzó `max_installations`                  | Ampliar `max_installations` o consolidar instalaciones en el hub   |

## 9. Verificación E2E ejecutada (2026-09-21, dev)

Con licencia real emitida por `licensegen`, backend efímero con `LICENSE_ENFORCE=true`, JWT de
admin real: sin archivo → 403 `MODULE_NOT_LICENSED` en toda la superficie BI (admin incluido) y
`/me` con `entitlements` core; instalación del archivo → 200 en caliente, `/system/license`
`active` (364 días), `/me` `core+bi` con `bi_expires_at`; vencida → 403 `expired`; renovada →
200; borrada → 403. Core intacto (`/api/v1/settings` → 200). Login de cliente real: verificado
por contrato en tests (el usuario dev de prueba fue purgado de la BD).
