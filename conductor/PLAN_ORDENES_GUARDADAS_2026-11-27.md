# PLAN — Órdenes guardadas en ventas y compras: autoguardado en servidor + menú superior (backend + frontend)

**Fecha:** 2026-11-27 · **Estado:** ✅ Ejecutado (2026-11-27, v1.9.0). F0-F6 completos; O1-O6 resueltas según recomendación (solo órdenes propias, tope 20/30 días, Limpiar carrito como hoy, añadir también en /productos, sin compras desde catálogo, aviso nativo solo con cobro en vuelo). Commits: BE c9ebcfd · FE 04fc3332/b4b2ed65/843d39fd/4dd50056/14455be8. Smoke: 1-9 HTTP, 10-12 y 14-16 navegador; 13 (corte de red en vivo) cubierto por tests T3 del motor. La lista sin paginación (§5.3) es la única desviación menor: tope 20 la hace innecesaria
**Repos:** `business_management` (rama `dev`, HEAD `1901a36`) + `erp-webapp` (rama `dev`, HEAD `5a6978ed`) + docs (este repo)
**REQ:** `docs/requirements/REQ_VENTAS.md` — se extiende en F6 (RF-VEN-020 en adelante, RN-VEN-013)
**Páginas:** `/ventas` · `/compras` · barra superior del shell · `/catalogo` · `/pedidos`
**Endpoints:** `/sale/saved-orders…` y `/purchase/saved-orders…` (nuevos) · `POST /sale/pos-checkout`, `POST /sale/`,
`POST /purchase/complete` (campo opcional `saved_order_id`)
**Relacionados:** `PLAN_PEDIDOS_MOSTRADOR_VENDEDOR_CAJA.md` (claim/convert del pedido: se reusa) ·
`PLAN_CATALOGO_VENDEDOR.md` (su FASE 3 pendiente es hermana de la F5 de este plan) ·
`PLAN_PRECIO_HERENCIA_VARIANTES_2026-11-25.md` (la revalidación de precios pasa por el mismo pricer: sin choque)

---

## 0. Resumen

Pedido del owner (2026-11-27): guardar las órdenes de ventas y compras desde el **menú superior**, para poder salir de
esas páginas **sin perder el carrito y sin preguntar** si quiere salir; además, poder **añadir ítems desde el catálogo
y desde pedidos**. Tiene que ser una feature avanzada y segura, que cubra los casos de uso reales.

| Hoy | Con este plan |
|:--|:--|
| Un solo borrador por navegador en `localStorage` (`sales-cart-draft`, `purchases-cart-draft`), sin sucursal | Órdenes guardadas en el **servidor**, por operador y sucursal, visibles desde cualquier terminal |
| Diálogo "¿Salir de Ventas?" con 3 botones + aviso nativo del navegador en F5/cierre | Sin diálogo ni aviso: el carrito se guarda solo; al volver, la orden sigue ahí |
| Solo se ve en el navegador donde se creó; se pierde si se limpian los datos del navegador | Fuente de verdad en PostgreSQL (entra en el backup); diario local como red de seguridad ante cortes |
| Otro operador en la misma terminal pisa el borrador; los borradores nunca se borran al cerrar sesión | Propiedad por usuario exigida por el backend; el diario local se sincroniza y se borra al cerrar sesión |
| No hay revalidación: precio, stock, cliente o producto viejos aparecen recién al cobrar | Al abrir una orden se revalida precio vigente, stock, cliente, pedido y venta pendiente, con avisos |
| `/catalogo` y `/pedidos` no tienen acción "agregar a una venta" | "Añadir a orden" en `/catalogo` y "Guardar como orden" en `/pedidos` |

**Mecanismo recomendado (§3-§5):** el servidor es la fuente de verdad (tabla `transactions.saved_orders`, contrato
versionado, concurrencia optimista, cierre atómico contra el checkout) y el FE conserva un **diario local** —evolución
del write-through que ya existe— como red de seguridad. Sin permiso nuevo ni cambio de roles.

---

## 1. Objetivo

Que el operador pueda abandonar `/ventas` y `/compras` en cualquier momento, por cualquier camino (menú, atrás,
cambio de sucursal, F5, cierre de pestaña, otra terminal), sin perder trabajo y sin que el sistema le pregunte nada;
y que pueda retomar, desde el menú superior, varias órdenes de venta y de compra en paralelo, alimentadas también
desde el catálogo y desde pedidos de mostrador.

**Criterios de éxito:**

1. Con un carrito con ítems, navegar a cualquier otra página no muestra diálogo ni aviso del navegador, y al volver
   la orden está intacta (ítems, cliente/proveedor, descuentos con motivo, reserva, vínculo con pedido).
2. La misma orden aparece abierta desde otra terminal con el mismo usuario, y **no** aparece para otro usuario.
3. Un corte de red justo al salir no pierde lo último editado: se sincroniza al reconectar o al volver a entrar.
4. Cobrar o registrar la compra elimina la orden guardada en la **misma transacción**: nunca queda una "orden zombi"
   que permita cobrar dos veces lo mismo.
5. Abrir una orden vieja nunca cobra un precio que el cliente no vio: los ítems sin precio modificado se traen al
   precio vigente y se avisa; lo no disponible se marca y bloquea el cobro hasta corregirlo.
6. El punto de entrada funciona en las tres capas (320 / 834 / 1280), con teclado y lector de pantalla.

---

## 2. Estado actual (evidencia verificada el 2026-11-27)

### 2.1 Lo que ya existe

| Pieza | Dónde | Qué hace |
|:--|:--|:--|
| Borrador de venta | `erp-webapp/src/store/useSalesCartDraftStore.ts:56-75` · `src/pages/SalesNew.tsx:264-284, 348-354, 371-379` | `persist` de zustand, clave `sales-cart-draft` v1. Write-through en cada cambio; se restaura una vez al montar con inicializadores perezosos. Guarda `{items, client, saleId, saleBranchId}`. |
| Borrador de compra | `src/store/usePurchasesCartDraftStore.ts:73` · `src/features/purchases/hooks/usePurchasesLogic.ts:77-176` | Igual, clave `purchases-cart-draft`. Guarda `{items, supplier, notes}`. |
| Guard de salida | `src/hooks/useNavigationGuard.ts:50-203` | Parchea `history.pushState/replaceState` y lanza `AbortError` (`:62-108`); Navigation API para atrás/adelante (`:129-159`); `beforeunload` (`:161-166`). Se activa en `SalesNew.tsx:382` y `Purchases.tsx:80` con `items.length > 0`. |
| Diálogo de salida | `SalesNew.tsx:2620-2649` · `Purchases.tsx:279-308` | `EnhancedModal variant="warning"` con "Seguir / Salir sin guardar / Guardar y salir". |
| Pedido de mostrador | `business_management/internal/sale/counter_order.go` · `counter_order_service.go` · `internal/platform/postgres/counter_order_repo.go` | Carrito pre-venta **en el servidor**: `OPEN → CLAIMED → CONVERTED`, claim con guard de estado en el `UPDATE`, barrido de claims a los 20 min y de vencidos a las 72 h sin cron (`counter_order_service.go:21, 28, 172-177`), precios resueltos al leer con avisos por ítem (`:511-619`). |
| Cierre atómico en checkout | `internal/sale/pos_service.go:23-33, 231-252` | Puerto `CounterOrderCloser`: el pedido se marca `CONVERTED` dentro de la transacción del cobro (FASE 5B). |

### 2.2 Por qué el borrador actual no alcanza (brechas verificadas en código)

- **Un slot por navegador, sin sucursal.** `saveDraft` con datos no vacíos pisa al dueño anterior sin comprobarlo
  (`useSalesCartDraftStore.ts:61`): si el operador B agrega un ítem, reemplaza el borrador de A.
- **Nunca se limpia al cerrar sesión.** El logout borra token, permisos y `branchView` (`src/contexts/AuthContext.tsx:246-252`);
  los borradores quedan en la terminal compartida. Además el guard intercepta ese `navigate('/login')`
  (inferencia por lectura, no verificado en runtime).
- **Sin concurrencia entre pestañas.** No hay listener de `storage`: dos pestañas en `/ventas` se pisan en silencio.
- **Sin revalidación.** Al restaurar se asigna `initialDraft.items` directo (`usePurchasesLogic.ts:162`); no se
  revisa producto, variante, precio, stock, cliente ni proveedor. `savedAt` se escribe y nada lo lee.
- **El aviso salta aunque ya esté guardado.** F5 y cierre de pestaña preguntan siempre que haya ítems.
- **Sin cierre contra el checkout.** Si la pestaña muere entre el cobro y el vaciado del carrito, el borrador queda
  y al restaurarlo se puede cobrar dos veces.
- **Cambio de sucursal arrastra el carrito.** El snapshot no lleva `branch_id`; `<main key={currentBranchId}>`
  remonta la página (`src/layouts/MainLayout.tsx:310`) y la compra sale con la sucursal nueva.
- **El guard estorba al menú superior.** Cualquier `navigate()` mientras haya ítems —incluido el que dispare el nuevo
  menú— cae en el diálogo. Quitarlo de estas dos páginas es condición necesaria.

### 2.3 Puntos de integración

| Área | Archivo:línea | Nota |
|:--|:--|:--|
| Barra superior | `src/layouts/main/Header.tsx:144, 201-205` | `h-16 … sticky top-0 z-[40]`. Orden: buscador (≥md), `BranchSwitcher`, `NotificationsBell`, perfil. |
| Campana (patrón cercano, NO entrypoint) | `src/layouts/main/NotificationsBell.tsx:143, 164` | Solo renderiza con pack BI. Su panel es un dropdown artesanal `w-96 … z-[100]` dentro del contexto del header: a 320px quedaría fuera del viewport (deducido de las clases, no verificado en runtime) y no atrapa foco (no es Radix). |
| Router | `src/App.tsx:434, 598, 680-687, 691-698, 701-708` | `BrowserRouter` plano (sin data router). `/ventas` gate `sales:read`; `/compras` gate `purchases:read`. |
| Checkout de venta | `SalesNew.tsx:1894-1899, 1942-1944, 2164-2174` | `pos-checkout` con `counter_order_id`; `resetSaleState()` tras cobrar o dejar pendiente. |
| Pedido en caja | `src/features/counterorders/hooks/useCounterOrderCheckout.ts:81-106, 109-157, 207-254` | `mapItems`, `continueOrder` (claim, 409 si otra caja), `releaseClaimed`, `resumePreload`. |
| Bandeja de pedidos | `src/features/counterorders/components/OrdersBoard.tsx:144-146, 213-245` · `CounterOrdersPage.tsx:92, 114-131` | "Procesar en caja" gate `cash:write`: claim → preload → `/ventas`. |
| Catálogo | `src/features/catalog/components/CatalogCard.tsx:205-216` | Único CTA: "Calcular cuota". No existe "agregar a venta". |
| Rutas backend | `internal/sale/http/routes.go:59-61, 67` · `internal/purchase/http/routes.go:37-40` | Subrouters `/sale` (`sales:read`/`sales:write`) y `/purchase` (`purchases:read`/`purchases:write`). Los literales se registran antes de `/{id}`. |
| Autoridad del servidor | `internal/sale/sale_service.go:159-174, 398-407` | Descuento o precio personalizado sin `sales:apply_discount` → 403. El precio no modificado lo resuelve el servidor al cobrar. |

---

## 3. Mecanismos evaluados

| # | Mecanismo | A favor | En contra | Veredicto |
|:--|:--|:--|:--|:--|
| A | **Solo cliente**: convertir el borrador actual en una lista multi-slot en `localStorage`/IndexedDB, por usuario y sucursal | Sin backend; funciona sin red; diff chico | Hereda las brechas de §2.2 salvo el slot: atado a un perfil de navegador, se pierde al limpiar datos, sin propiedad real (datos comerciales en la terminal compartida), sin concurrencia entre pestañas, sin cierre atómico contra el checkout, no se ve desde otra terminal, sin revalidación | Descartado: no cumple "avanzada y segura" |
| B | **Solo servidor**: API + tabla, cada cambio del carrito va a la red | Fuente de verdad única, multi-terminal, propiedad y concurrencia resueltas | Un corte de red en el instante de salir pierde lo último editado —justamente lo que el owner pidió que no pase— | Descartado solo: necesita colchón local |
| C | **Híbrido**: servidor = fuente de verdad + diario local = red de seguridad | Cumple todo lo anterior y además "nunca se pierde" | Requiere BE y FE; hay que definir reconciliación y conflictos (§5.4) | **Recomendado** |
| D | **Reusar pedidos de mostrador** (`counter_orders`) como órdenes guardadas | Ya existe: tabla, claim, TTL, precios al leer | El pedido no guarda precios (`counter_order.go:47-56`), exige cliente (`counter_order_service.go:87-89`) y no lleva descuentos con motivo, reservas, venta pendiente continuada ni compra; su claim vence a los 20 min y su TTL es 72 h; mezclaría la bandeja del vendedor con los carritos del cajero | Descartado: se reusan sus **piezas** (pricer, claim atómico, barrido sin cron), no su entidad |

**Por qué no "dejar pendiente" ni "pedido":** una venta pendiente es un documento real (afecta cuenta corriente,
aging y candado de crédito); un pedido de mostrador es un traspaso vendedor → caja con código público. Una **orden
guardada** es trabajo privado de un operador: no toca stock, caja ni cuenta corriente, no tiene numeración y se
edita con libertad hasta que se cobra.

---

## 4. Decisiones de borde

| # | Decisión | Por qué | Alternativa descartada |
|:--|:--|:--|:--|
| D1 | Servidor = fuente de verdad; diario local = red de seguridad (mecanismo C) | Es el único que cubre a la vez multi-terminal, propiedad, concurrencia y "nunca se pierde" | A (solo cliente) y B (solo servidor) |
| D2 | Rutas colgando de los subrouters existentes: `/sale/saved-orders…` y `/purchase/saved-orders…` | Heredan el gate `sales:*` / `purchases:*` por método; **no hace falta permiso nuevo** (sin migración RBAC, sin regenerar seed, sin re-login) | Permiso `savedorders:*` (id 194) y entrada nueva en `config/module_permissions.go` |
| D3 | "En curso" = la orden con `last_opened_at` más reciente del usuario, por tipo y sucursal. Abrir otra estaciona la actual de forma automática | Es lo que el operador espera al volver a la página; sin puntero extra que mantener | Columna `is_current` con índice único parcial |
| D4 | Una orden que queda vacía (0 ítems y sin cliente/proveedor) deja de existir | Misma regla que `isEmpty` hoy; evita acumular órdenes vacías | Conservar órdenes vacías "por si acaso" |
| D5 | No se persisten datos de cobro: monto recibido, caja, notas de cobro, paso del wizard, tasa. El wizard siempre arranca en **Cliente** | Son datos de dinero y efímeros; guardarlos en una orden estacionada es un riesgo sin beneficio | Snapshot completo del wizard |
| D6 | Las líneas con precio modificado conservan su precio y motivo; las no modificadas se actualizan al precio vigente al abrir la orden, con aviso | Lo modificado es lo que el operador negoció; lo otro debe reflejar la lista vigente (el servidor ya cobra el precio vigente: cobrar otro al que se ve es un problema de dinero) | Congelar todos los precios / actualizar todos |
| D7 | Pedido enlazado: el claim se toma al **abrir el wizard de cobro** y se libera al cerrarlo; los ítems quedan en la orden. Si el claim falla (409), los ítems pierden el vínculo y se avisa | El claim de 20 min no puede sostener una orden guardada por horas; el guard atómico del checkout sigue siendo la última barrera contra la doble caja | Mantener el claim mientras la orden está guardada (vence igual) |
| D8 | Tope de 20 órdenes por tipo, usuario y sucursal; lista sin buscador ni paginación | Lista corta y escaneable; el tope obliga a limpiar en vez de acumular | Lista paginada con búsqueda (más UI para un caso raro) |
| D9 | Retención de 30 días, barrido al listar (sin cron), igual que los pedidos | Acota el crecimiento y el desorden sin infraestructura | Job programado / sin retención |
| D10 | El aviso nativo de "salir de la página" se conserva **solo** mientras hay un cobro en vuelo | Cerrar la pestaña a mitad de un `pos-checkout` ya recibido por el servidor es otro riesgo (dinero), no "salir con carrito" | Quitar todo aviso / conservar el aviso siempre |
| D11 | Sin atajo de teclado nuevo en esta entrega | El mapa de teclas es cerrado (`DESIGN.md` §12.1: "no improvisar ni reutilizar") | Ocupar F6/F7 |
| D12 | Ajustes de stock (`MovementForm`) fuera de alcance: conservan su borrador y su guard | Mismo patrón, otro riesgo (toca stock); se migra después con el motor ya probado | Migrar los tres módulos juntos |

---

## 5. El mecanismo (fuente única)

### 5.1 Modelo mental

- **Orden guardada** = carrito de venta o de compra persistido en el servidor: ítems + cabecera (cliente o
  proveedor, descuentos con motivo, reservas, vínculo con pedido o venta pendiente). No es un documento.
- **En curso** = la última que el operador abrió en esa sucursal. `/ventas` y `/compras` la restauran solas al montar.
- **Estacionada** = cualquiera de las demás. Todas conviven en el menú **Órdenes guardadas**; la en curso va primera.
- **Diario local** = copia de la orden en curso en `localStorage`, escrita en el acto en cada cambio. Existe para
  sobrevivir a un corte de red; no es la fuente de verdad.

### 5.2 Ciclo de vida

```
 (primer ítem)      POST /saved-orders            cada cambio: PUT (versión)
carrito vacío ─────────────────▶ guardada ◀────────────────────────────┐
                                   │                                   │
                     abrir otra / "Orden nueva" / salir de la página   │
                                   │ (queda guardada, estacionada)      │
                                   ├─ cobrar / registrar compra ─▶ DELETE en la misma tx (§5.6)
                                   ├─ carrito vaciado ───────────▶ DELETE
                                   ├─ "Eliminar" (con confirmación) ▶ DELETE
                                   └─ 30 días sin cambios ────────▶ DELETE (barrido al listar)
```

### 5.3 Contrato backend ↔ frontend

Rutas registradas **antes** de `/{id}` en `internal/sale/http/routes.go` y `internal/purchase/http/routes.go`
(mux matchea por orden de registro —lección de `/search/facets`). El tipo lo da el prefijo; el gate es el del
subrouter: `GET` exige `sales:read` / `purchases:read`, el resto `sales:write` / `purchases:write`.

| Método y ruta | Qué hace | Respuesta |
|:--|:--|:--|
| `GET /sale/saved-orders` | Lista las del usuario en la sucursal activa, `last_opened_at DESC`. Barrido de vencidas antes de listar | `{ data: Summary[], pagination }` |
| `GET /sale/saved-orders/current` | La en curso, si existe | `{ data: Summary \| null }` |
| `POST /sale/saved-orders` | Crea. Valida contrato, tamaño y tope | `201 Detail` · `409 SAVED_ORDER_LIMIT` |
| `GET /sale/saved-orders/{sid}` | Detalle con `payload` (propiedad: dueño o admin) | `Detail` · `404` si es de otro |
| `POST /sale/saved-orders/{sid}/open` | Marca en curso y **revalida** (§5.5) | `{ order: Detail, warnings: Warning[] }` |
| `PUT /sale/saved-orders/{sid}` | Reemplaza `payload`/`label`/`meta`. Concurrencia optimista | `Detail` · `409 SAVED_ORDER_VERSION_CONFLICT` |
| `DELETE /sale/saved-orders/{sid}` | Elimina | `{ message }` |

`/purchase/saved-orders…` es idéntico en forma.

**Creación (idempotente):** el FE manda `client_uid` (UUID generado en el cliente, guardado en el diario). Índice
único: si se reintenta un `POST` cuya respuesta se perdió, devuelve la orden ya creada en vez de duplicarla.

**`payload` — contrato v1** (`schema_version: 1`). El backend lo decodifica y valida; los campos de presentación
van en `display`/`meta` y el servidor no los interpreta.

```json
{
  "schema_version": 1,
  "items": [{
    "line_id": "l-8f3a", "product_id": "01J…", "variant_id": null, "unit": "unit", "quantity": 2,
    "price": 250000, "price_modified": false,
    "discount_percent": 0, "discount_amount": 0, "discount_reason": "",
    "reserve_id": null, "counter_order_id": null,
    "display": { "name": "…", "sku": "…", "variant_name": "…", "tax_rate": 10, "stock": 12 }
  }],
  "client_id": null, "supplier_id": null,
  "source_sale_id": null, "source_sale_branch_id": null,
  "counter_order_id": null,
  "notes": ""
}
```

- `display` es opaco para el servidor (solo se acota por tamaño): el FE guarda ahí lo que necesita re-renderizar.
- **Nunca** viajan monto recibido, caja, referencia o notas de cobro (D5).
- Validación del servidor en el alta y en cada `PUT`: body ≤ 64 KB (`http.MaxBytesReader`, patrón de
  `internal/catalog/http_image.go:48-49`), ≤ 200 ítems, `quantity > 0` con 2 decimales, `price ≥ 0`,
  `label` ≤ 60 caracteres, `schema_version` soportado (si no: `400 SCHEMA_UNSUPPORTED`).

**`Warning`** (misma filosofía que notificaciones: el backend manda código y datos crudos, el FE traduce):

| Código | Cuándo | Qué hace el FE |
|:--|:--|:--|
| `PRODUCT_UNAVAILABLE` | Producto inexistente, inactivo o variante inactiva | Marca la línea; bloquea el cobro hasta quitarla |
| `PRICE_MISSING` | Línea de venta sin precio vigente | Marca la línea; bloquea el cobro |
| `PRICE_CHANGED` | Precio vigente ≠ guardado, solo si `!price_modified` | Actualiza `price` al vigente y avisa la cantidad de líneas afectadas |
| `STOCK_LOW` | Stock de la sucursal < cantidad (informativo) | Aviso con cantidad de líneas |
| `CLIENT_UNAVAILABLE` / `SUPPLIER_UNAVAILABLE` | Partido inexistente o inactivo | Pide reseleccionar antes de cobrar |
| `COUNTER_ORDER_GONE` | Pedido enlazado `CONVERTED`, `CANCELLED` o `EXPIRED` | Quita el vínculo con aviso (§6.4) |
| `SOURCE_SALE_CLOSED` | Venta pendiente continuada ya no está pendiente | Quita el modo merge con aviso |
| `UNIT_CONVERSION_MISSING` | Compra: la unidad ya no convierte a la base | Marca la línea; bloquea el cobro |
| `RESERVATION_UNAVAILABLE` | Reserva de la línea ya no está activa | **P1.** Hoy ya la rechaza el servidor al cobrar (`INVALID_RESERVATION`) |

### 5.4 Motor de autoguardado y reconciliación (FE)

`useSavedOrderSync({ kind, snapshot, branchId })` reemplaza el write-through actual (`SalesNew.tsx:371-379`,
`usePurchasesLogic.ts:169-176`).

1. **Cada cambio del snapshot**: se escribe el diario local **en el acto** (`dirty: true`) y se programa un envío
   con espera de 600 ms. La escritura local es síncrona y barata (≤ 200 ítems).
2. **Envío**: sin `id` → `POST`; con `id` → `PUT` con `version`. Al confirmar: `dirty: false`, `version + 1`.
3. **Vacío**: `DELETE` si había `id` y diario limpio (D4).
4. **Al desmontar / `pagehide` / pestaña oculta**: envío inmediato con `fetch` nativo + `keepalive` (axios/XHR no
   lo soporta), siempre con el encabezado `X-Branch-ID` **de la sucursal de la orden** (precedente:
   `saleService.ts:410-422`). Cubre cambio de sucursal, F5 y cierre de pestaña.
5. **Sin red**: el diario queda `dirty`; reintentos con espera creciente (1 s → 30 s) mientras la página está
   montada; el indicador muestra "Sin conexión" (§6.2).

**Al montar `/ventas` o `/compras`** (usuario U, sucursal B, tipo K):

```
diario = diarioLocal(K, B, U)
si diario existe y está dirty      → hidratar con el diario y enviarlo (lo último tecleado manda)
si no, si la URL trae ?orden=<id>  → POST /open <id>          (deep link del menú, del catálogo o del toast)
si no                              → GET /current; si hay     → POST /open <id>
si no                              → carrito vacío
```

Mientras resuelve (un pedido, o cero si hay diario) el área del carrito se muestra ocupada (`aria-busy`) para que
un escaneo anterior a la restauración no se pise con ella.

**Conflictos** (misma orden editada en dos pantallas a la vez):

- `409` de versión: gana la pantalla que guarda ("último que escribe"), con un aviso único "Esta orden se está
  editando en otra pantalla; se conservó lo de esta". No se hace bifurcación automática: dos órdenes con los mismos
  ítems son un riesgo de doble cobro peor que perder unos cambios de la misma persona.
- `404` en un `PUT` (la otra pantalla la vació o cobró): se vuelve a crear con `POST` y se sigue.

**Estado del motor:** `idle · saving · saved · offline · error`. Vive en el store; la página no se re-renderiza por
cada transición (solo el indicador se suscribe).

### 5.5 Revalidación al abrir (`POST /open`)

El servidor recalcula por línea con caché por clave producto|variante|unidad, igual que `resolveDetail` de pedidos
(`counter_order_service.go:511-543`), reusando el pricer ya implementado (`CounterOrderRepo.ResolveLine`):

| Tipo | Revisa | Reusa |
|:--|:--|:--|
| Venta | Producto y variante activos · precio vigente · stock de la sucursal · cliente (incluye `credit_enabled`) · estado del pedido enlazado · estado de la venta pendiente | Puertos de `sale` (pricer, stock, partidos, productos); lectores de pedido y de venta |
| Compra | Proveedor activo · producto y variante · conversión de unidad | Lector de proveedores y de productos de `purchase`; conversiones |

Al cobrar, el servidor sigue siendo la autoridad (stock, crédito, descuentos): la revalidación es para que el
operador lo vea **antes**, no un relajo de las reglas.

### 5.6 Cierre atómico contra el checkout

Mismo patrón que `CounterOrderCloser` (`pos_service.go:23-33`), con un puerto `SavedOrderCloser`:

| Camino | Campo nuevo | Dónde se cierra |
|:--|:--|:--|
| Cobro POS | `saved_order_id` en `POSCheckoutRequest` | Dentro de la tx de `POSService.Checkout` |
| Dejar pendiente / crédito | `saved_order_id` en `ProcessSaleEnhancedRequest` | Dentro de la tx de `SaleService.ProcessSale` |
| Venta pendiente continuada | `saved_order_id` junto al `counter_order_id` actual | Mismo punto donde hoy se marca el pedido |
| Compra | `saved_order_id` en `ProcessCompleteRequest` | `OrderService` envuelve `ProcessComplete` en `txm.Run`; los helpers del repo ya se unen a la tx ambiente (`order_repo.go`, `txm.TxFromContext`) |

Reglas: solo se elimina si `owner_user_id` es quien llama; si la orden ya no existe es un no-op (idempotente); si el
pago falla, el rollback deja la orden intacta.

---

## 6. Diseño de UI/UX

Skills aplicadas en ejecución: `ui-ux-pro-max` (layout, accesibilidad, interacción), `frontend-design` +
`erp-webapp/DESIGN.md` (tokens y recetas), `vercel-react-best-practices` (performance). Reglas verificadas de
`ui-ux-pro-max` que aplican: confirmar antes de borrar (alta); contador asincrónico anunciado con un único
`role="status" aria-atomic="true"` (alta); acciones de fila no solo al hover (alta); navegación por teclado
completa y foco visible (alta); feedback de carga y de error (alta); toasts de 3-5 s (media). Las búsquedas
"autosave", "borradores", "merge al restaurar" y "deshacer" no tuvieron coincidencia en su base: esa parte se
fundamenta en `DESIGN.md` y en criterio propio.

### 6.1 Menú superior — anatomía por capa

Punto de entrada: botón con icono (`ClipboardList`) + contador, en `Header.tsx` entre `BranchSwitcher` y la campana.
Visible con `sales:write` o `purchases:write`. El panel se construye sobre primitives Radix (`dialog.jsx`,
portaled, `z-[45]`: por encima del header `z-[40]`, por debajo de `EnhancedModal` `z-50` para que el confirm de
borrado anide encima). **No** se replica el dropdown artesanal de la campana.

| Capa | 320 (móvil) | 834 (≥`sm`) | 1280 (`xl`) |
|:--|:--|:--|:--|
| Botón | 44×44, contador arriba a la derecha, `aria-label` + `aria-expanded` | igual | igual |
| Panel | Ancho completo bajo el header (`inset-x-0 top-16 bottom-0`) | Anclado a la derecha, `w-[min(24rem,calc(100vw-2rem))]`, `shadow-fluent-8 rounded-md` | igual que 834 |
| Cabecera | Título + pestañas `Ventas (n) · Compras (m)`, apiladas si no entran | Título a la izquierda, pestañas a la derecha | igual |
| Fila | Apilada (§6.11.4: `flex flex-col gap-1 sm:flex-row sm:justify-between`); acciones como botones visibles | Una línea: icono · etiqueta · "N ítems" · importe · menú ⋯ | igual, importe tabular alineado a la derecha |
| Acciones | "Abrir" y "Eliminar" visibles | Abrir al hacer clic en la fila; menú ⋯ con Eliminar | igual |
| Lista | Altura con scroll interno; sin scroll horizontal de página | `max-h-[26rem]` | igual |

- **Estados** (`DESIGN.md` §1.8, §6.7): carga = esqueleto de 3 filas; vacío = "Sin órdenes guardadas" + acción "Ir a Ventas" /
  "Ir a Compras"; error = mensaje + "Reintentar".
- **Etiqueta automática** (sin renombrar en esta entrega): venta → nombre del cliente o "Consumidor Final" (término
  ya usado en `sales.registerPaymentModal.walkIn`); compra → nombre del proveedor o "Sin proveedor". Segunda línea:
  "N ítems · Gs. total · hace 2 h". Insignias: "En curso" (`info`), "Pedido PED-XXXXXX" cuando viene de un pedido.
- **Eliminar**: `ConfirmDialog` (es `EnhancedModal variant="error"`, `DESIGN.md` §6.6) con lenguaje verbo + objeto +
  efecto (`DESIGN.md` §14.3.4): "Eliminar orden guardada — «Ana · 4 ítems». Los ítems se descartan; no se puede deshacer."
- **Abrir** = `navigate('/ventas?orden=<id>')` (o `/compras?…`). Sin ruta nueva: no toca `navigation.ts`,
  `searchableRoutes.js` ni los tests de navegación; el botón atrás vuelve a la página anterior.
- **Datos**: react-query `['saved-orders', kind, branchId]`, `staleTime` 30 s. El contador del botón se suscribe con
  un selector numérico: la barra no se re-renderiza por cada guardado, solo al crear o eliminar una orden.
- **Tope alcanzado** (D8): toast de error con acción "Ver órdenes".

### 6.2 Indicador de guardado en la página

Reemplaza la banda "Borrador activo · se guarda en este navegador" (`SalesNew.tsx:2277-2294`,
`Purchases.tsx:180-197`), en el mismo lugar y con la misma anatomía:

| Estado | Texto | Acción a la derecha |
|:--|:--|:--|
| `saved` | "Guardada · 14:32" | **Orden nueva** |
| `saving` | "Guardando…" | Orden nueva |
| `offline` | "Sin conexión: se guardará al reconectar" | Orden nueva |
| `error` | "No se pudo guardar" + "Reintentar" | Orden nueva |

"**Orden nueva**" estaciona la actual (ya está guardada) y arranca una limpia, sin diálogo. Es el par no destructivo
de F4. La banda solo aparece con contenido en el carrito (`DESIGN.md` §1.12: nada de texto decorativo).

### 6.3 Añadir desde el catálogo

- **Dónde:** botón "Añadir a orden" en `CatalogCard` (junto a "Calcular cuota", gate `sales:write`, solo con precio) y
  en el pie de `CatalogUnitModal`. En `/productos` (ficha administrativa) si O4 = sí.
- **`AddToSavedOrderModal`** (`EnhancedModal size="sm"`): producto, unidad y precio vigente (solo lectura) · cantidad
  (stepper ≥ 44 px, por defecto 1) · destino: **"Nueva orden de venta"** o una orden de venta existente ·
  `[Cancelar] [Añadir]`. Footer en columna en móvil (`DESIGN.md` §6.11.3).
- **Al confirmar** (lógica en `src/domain/savedorders/`, no en el componente): nueva → `POST`; existente → `GET`,
  anexar, `PUT` con versión; en `409` se reintenta una vez con la copia fresca (anexar es conmutativo).
- **Feedback:** toast "Añadido a «Ana · 4 ítems»" con acción **Abrir** (`useToast().addToast` ya soporta acciones).
  El operador queda en el catálogo: puede seguir añadiendo.

### 6.4 Añadir desde pedidos

- **Dónde:** botón "Guardar como orden" en `OrdersBoard`, para pedidos editables (`OPEN` sin claim), gate
  `sales:write`. No exige `cash:write`: guardar no es cobrar.
- **Qué hace:** `GET /counter-orders/{id}` (detalle ya resuelto) → `mapItems` (se extrae de
  `useCounterOrderCheckout.ts:81-106` a `src/domain/counterorders/`) → `POST /sale/saved-orders` con
  `counter_order_id`. **Sin claim**: el pedido sigue `OPEN` en la bandeja.
- **Al abrir esa orden en `/ventas`** se revalida el pedido (`COUNTER_ORDER_GONE`).
- **Claim (D7):** al abrir el wizard de cobro se reclama si hace falta (`continueOrder`); al cerrarlo se libera
  (`releaseClaimed`) **sin quitar ítems**. Si el claim da 409 (otra caja lo tomó o ya se procesó): error visible y
  los ítems pierden `isFromCounterOrder` / `counterOrderId` —quedan como venta normal y el operador decide si
  sigue—. Hoy `onClose` borra esos ítems (`SalesNew.tsx:2540-2549`): con orden guardada pasa a liberar el claim
  nada más.

### 6.5 Accesibilidad, teclado y responsive

- Botón con `aria-label="Órdenes guardadas"`; contador con
  `<span role="status" aria-atomic="true">3 órdenes guardadas</span>`, sin anunciar el número pelado.
- Panel con foco atrapado; `Escape` cierra y devuelve el foco al botón; filas alcanzables con `Tab` y foco visible
  (§11 de `DESIGN.md`). Sin acciones solo al hover.
- Sin atajo nuevo (D11). `Ctrl+K` sigue siendo el buscador global.
- Checklist §10 de `DESIGN.md` en las tres capas. A 320 px la barra ya trae hamburguesa, switcher, campana y avatar:
  **verificar en navegador** que el botón nuevo no desborde ni empuje al switcher (riesgo R5).

---

## 7. Casos de uso y bordes

| # | Situación | Conducta | Resuelve |
|:--|:--|:--|:--|
| 1 | Carrito con ítems y clic en otra página | Sin diálogo ni aviso; la orden queda guardada | FE: guard fuera + motor |
| 2 | Vuelve a `/ventas` | Restaura la en curso | FE: reconciliación |
| 3 | Vuelve desde otra terminal | Igual: está en el servidor | BE |
| 4 | F5 o cierre de pestaña | Sin aviso; diario escrito en el acto + envío `keepalive` | FE |
| 5 | Corte de red al salir | Diario `dirty`; se envía al reconectar o al volver a montar | FE |
| 6 | Dos clientes a la vez; quiere alternar | Abre la otra desde el menú; la actual queda estacionada | FE + `POST /open` |
| 7 | Quiere arrancar limpio con carrito lleno | "Orden nueva": estaciona y vacía | FE |
| 8 | Dos pantallas editan la misma orden | Gana el último en guardar, con aviso único | BE versión + FE |
| 9 | Respuesta del `POST` perdida | El reintento devuelve la misma orden (`client_uid`) | BE |
| 10 | La otra pantalla cobró o vació la orden | `PUT` da 404 → se recrea y sigue | FE |
| 11 | Pestaña muere entre cobro y vaciado | Imposible: la orden se elimina en la tx del cobro | BE closer |
| 12 | Producto eliminado o variante inactiva | Línea marcada, cobro bloqueado hasta quitarla | `PRODUCT_UNAVAILABLE` |
| 13 | La lista de precios cambió | Líneas sin precio modificado → precio vigente + aviso; las modificadas conservan | `PRICE_CHANGED` |
| 14 | El stock cambió | Aviso informativo; el servidor valida al cobrar como hoy | `STOCK_LOW` |
| 15 | Cliente con crédito deshabilitado (RF-VEN-018) | Al abrir se hidrata el cliente **completo** (el objeto `{id, name}` pierde `creditEnabled`): el candado evalúa y el wizard vuelve a contado | `open` + `useCreditSale` |
| 16 | Cliente o proveedor dado de baja | Aviso; reseleccionar antes de cobrar | `*_UNAVAILABLE` |
| 17 | Pedido enlazado procesado o cancelado mientras estaba guardado | Aviso; los ítems quedan como venta normal | `COUNTER_ORDER_GONE` |
| 18 | Pedido enlazado tomado por otra caja | Error de claim; se quita el vínculo | `continueOrder` 409 |
| 19 | Venta pendiente continuada cobrada por otro lado | Aviso; se sale del modo merge | `SOURCE_SALE_CLOSED` |
| 20 | Cambio de sucursal con carrito lleno | La orden queda en su sucursal; el envío usa su `X-Branch-ID`; en la otra sucursal se abre la de allá o vacío | FE + alcance BE |
| 21 | Cierra sesión con cambios sin sincronizar | Envío final (tope 1,5 s) y se borra el diario local | FE logout |
| 22 | Entra otro usuario en la misma terminal | No ve ni recibe las órdenes del anterior | BE propiedad + diario por usuario |
| 23 | El usuario pierde `sales:write` o `purchases:write` | El menú oculta ese tipo; el backend responde 403 | gate del subrouter |
| 24 | Un cajero deja el turno con órdenes a su nombre | Solo las ve él hasta que vuelvan (30 días). Ver O1 para que un encargado las vea y tome | §16 |
| 25 | Llega al tope de 20 | Aviso con acción "Ver órdenes" | `SAVED_ORDER_LIMIT` |
| 26 | Ítem añadido desde el catálogo a una orden que estaba vacía | No existe la orden vacía: se crea con ese ítem | D4 |
| 27 | Orden de compra con unidad cuya conversión se dio de baja | Línea marcada; registrar la compra queda bloqueado hasta corregirla | `UNIT_CONVERSION_MISSING` |
| 28 | Dejar pendiente o crédito desde una orden guardada | La orden se cierra en la misma tx | closer |

---

## 8. Seguridad

- **Propiedad**: toda operación (`get`, `open`, `update`, `delete`, cierre) exige `owner_user_id == claims.UserID`
  o rol admin (`constants.RoleAdmin`, mismo bypass que `RequireModulePermission`). Un id ajeno responde **404**, no
  403, para no revelar su existencia.
- **Alcance**: la sucursal activa del contexto (`ResolveBranchContext`, patrón por contexto: copia en el paquete
  nuevo, como hoy en `internal/purchase/http_helpers.go:25`).
- **Contrato**: decodificación tipada + límites (§5.3). `label` y `meta` son solo presentación; se recortan y se
  renderizan como texto (React escapa).
- **Sin datos de cobro** en la orden (D5). Sin datos de tarjeta, nunca.
- **Terminal compartida**: el diario local lleva el `userId` y se borra al cerrar sesión (cierra la brecha de §2.2).
- **Autoridad intacta**: la orden guardada no relaja ninguna regla del cobro (stock, crédito, descuentos con
  `sales:apply_discount`, numeración fiscal).
- **Auditoría**: en esta entrega no se escribe auditoría (no hay acciones sobre órdenes ajenas). Con O1(b) se audita
  "tomar orden ajena" y "eliminar orden ajena" (`analytics.AuditService.LogAction`).

---

## 9. Arquitectura frontend

Feature-Sliced; todo nuevo en `.ts`/`.tsx`.

```
src/domain/savedorders/            ← puro, sin React (tests junto al módulo)
  contract.ts        tipos del contrato v1 (espejo de §5.3)
  serialize.ts       CartItem/PurchaseItem ⇄ payload; label automática; isEmpty
  appendItem.ts      anexar un ítem del catálogo
  warnings.ts        Warning[] → lineIssues + avisos agregados
src/services/savedOrderService.ts  ← cliente HTTP (axios) + envío de emergencia con fetch keepalive
src/store/useSavedOrdersStore.ts   ← estado del motor (status/version) y diario (persist, por usuario+tipo+sucursal)
src/features/saved-orders/
  components/   SavedOrdersMenu.tsx · SavedOrderList.tsx · SavedOrderRow.tsx · SavedOrderStatus.tsx
                AddToSavedOrderModal.tsx
  hooks/        useSavedOrders.ts (react-query) · useSavedOrderSync.ts · useSavedOrderRestore.ts
```

Reglas `vercel-react-best-practices` aplicadas: derivar en render (no guardar totales en estado); keys estables
(`line_id`); suscripciones por selector para no re-renderizar `SalesNew` ni `Header`; el menú y el modal de catálogo
se cargan con `lazy()` igual que el resto.

Se eliminan: `src/store/useSalesCartDraftStore.ts`, `src/store/usePurchasesCartDraftStore.ts` y sus tests; claves
i18n `sales.draft.*` (`locales/es/sales.js:525-533`) y `purchases.draft.*` (es+en). `useNavigationGuard.ts` **se
conserva**: lo sigue usando `MovementForm.tsx:128`.

Integración (puntual, sin reescribir las páginas):

| Archivo | Cambio |
|:--|:--|
| `src/pages/SalesNew.tsx` | `:264-284, 348-354` inicializadores del borrador → restauración (§5.4). `:371-379` write-through → `useSavedOrderSync`. `:382` fuera el guard; `:384-402` fuera los handlers de descarte; `:2620-2649` fuera el diálogo; `:2277-2294` banda → `SavedOrderStatus` + "Orden nueva". `?orden=` por `useSearchParams`. `saved_order_id` en `:1897`, `:2031`, `:2053`. Hidratar el cliente completo. Bloqueo de cobro por líneas no disponibles, en `checkoutBlockReason` (`:1754-1773`). `useBeforeUnload(isProcessingSale)` —hook nuevo de ~8 líneas que solo instala el listener nativo— para D10. |
| `src/features/purchases/hooks/usePurchasesLogic.ts` | `:84-90, 98, 162-163` → restauración. `:169-176` → `useSavedOrderSync`. `saved_order_id` en `:977-1007`. `:1320-1326` → "Orden nueva". |
| `src/pages/Purchases.tsx` | `:80-88` fuera el guard; `:180-197` banda → `SavedOrderStatus`; `:279-308` fuera el diálogo. |
| `src/layouts/main/Header.tsx` | `<SavedOrdersMenu />` entre `BranchSwitcher` y `NotificationsBell` (`:202-204`). |
| `src/contexts/AuthContext.tsx` | logout: envío final + borrado del diario (`:246-252`). |
| `src/features/counterorders/…` | `mapItems` a dominio; acción "Guardar como orden"; `onClose` del wizard libera el claim sin quitar ítems. |
| `src/features/catalog/…` | CTA "Añadir a orden" + modal. |
| `locales/es\|en/savedOrders.ts` + `index.js` | Namespace nuevo **bilingüe** con su test de locale. |

---

## 10. Cambios en el backend

| Archivo | Cambio |
|:--|:--|
| `database/migrations/<ts>_saved_orders.up/down.sql` (con `make migrate-create`) | Tabla `transactions.saved_orders` + índices. Verificar que la instalación limpia la cree (lección del baseline de catálogo). |
| `internal/savedorder/domain.go` · `port.go` · `service.go` · `service_test.go` · `http.go` · `branchctx.go` | Contexto nuevo, tamaño y forma de `internal/devices/`: entidades y contrato v1, puertos (repositorio + lectores), casos de uso, handlers que solo parsean. |
| `internal/platform/postgres/saved_order_repo.go` | Adaptador con helpers que se unen a la tx (`txm.TxFromContext`), como `counter_order_repo.go:32-37`. |
| `internal/sale/http/routes.go` · `internal/purchase/http/routes.go` | Rutas de §5.3 antes de `/{id}`. |
| `internal/sale/pos_service.go` · `sale_service.go` | `SavedOrderID` + puerto `SavedOrderCloser` + setters (patrón de `SetCounterOrders`). |
| `internal/purchase/order_service.go` · `domain.go` | `SavedOrderID` en `ProcessCompleteRequest`; `txm.Manager` y closer por setter. |
| `internal/platform/wiring/{container,sale,purchase}.go` | Repo lazy + servicio + bridges a los puertos existentes (pricer, stock, partidos, pedido, venta). |

```sql
CREATE TABLE transactions.saved_orders (
    id               varchar(27) PRIMARY KEY,            -- SO-<timestamp>-<hex>, forma de counter_orders
    client_uid       uuid         NOT NULL UNIQUE,       -- idempotencia del alta (§5.3)
    kind             varchar(8)  NOT NULL CHECK (kind IN ('SALE','PURCHASE')),
    branch_id        integer     NOT NULL REFERENCES public.branches(id),
    owner_user_id    varchar(30) NOT NULL REFERENCES users.users(id),
    label            varchar(60) NOT NULL,
    counter_order_id varchar(27) REFERENCES transactions.counter_orders(id),
    source_sale_id   varchar(27) REFERENCES transactions.sales_orders(id),
    item_count       integer     NOT NULL CHECK (item_count >= 0),
    total_amount     numeric(14,2) NOT NULL CHECK (total_amount >= 0),
    payload          jsonb       NOT NULL,               -- contrato v1
    meta             jsonb       NOT NULL DEFAULT '{}',  -- presentación, opaco para el servidor
    schema_version   integer     NOT NULL DEFAULT 1,
    version          integer     NOT NULL DEFAULT 1,     -- concurrencia optimista
    last_opened_at   timestamptz NOT NULL DEFAULT now(),
    created_at       timestamptz NOT NULL DEFAULT now(),
    updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_saved_orders_owner ON transactions.saved_orders (owner_user_id, kind, branch_id, last_opened_at DESC);
CREATE INDEX idx_saved_orders_sweep ON transactions.saved_orders (updated_at);
```

Sin columna de estado: la fila existe mientras la orden está guardada; cobrarla, vaciarla, eliminarla o vencerla es
un `DELETE`. `config/module_permissions.go` no cambia (D2); lo confirma el drift test de rutas.

---

## 11. Fases, tareas y gates

Cada fase deja el sistema usable. `F0 → F1 → F2 → F3` es el núcleo (sin diálogo de salida + menú); `F4` y `F5` agregan
los orígenes; `F6` cierra.

### F0 — Backend: tabla, contexto, rutas y cierre atómico

- Migración (up/down) y verificación en instalación limpia.
- `internal/savedorder` completo con validaciones de §5.3 y propiedad de §8.
- `POST /open` con revalidación de §5.5 (venta y compra).
- `SavedOrderCloser` en `pos-checkout`, `POST /sale/`, venta pendiente continuada y `POST /purchase/complete`.
- Rutas antes de `/{id}`; wiring.

**Gate:** `make build` · `go test ./...` · `golangci-lint run` verdes · smoke HTTP con backend vivo (§12.3, pasos 1-9).

### F1 — Frontend: contrato, dominio, servicio y motor

- `domain/savedorders/*` con tests unitarios (serialización ida y vuelta, label, `isEmpty`, anexar, warnings).
- `savedOrderService`, `useSavedOrdersStore` (diario por usuario+tipo+sucursal), `useSavedOrderSync`.

**Gate:** `npx vitest --run` · `npx tsc --noEmit` verdes.

### F2 — Frontend: `/ventas` y `/compras` sin diálogo

- Reemplazo del borrador por restauración + autoguardado; guard, diálogos y bandas fuera; "Orden nueva";
  `?orden=`; `SavedOrderStatus`; `saved_order_id` en los payloads; logout con envío final.
- Tests de página reescritos (§12.2).

**Gate:** vitest · tsc · `pnpm build` · `pnpm lint:design` verdes · smoke en navegador (§12.3, pasos 10-13).

### F3 — Frontend: menú superior

- `SavedOrdersMenu` con las tres capas de §6.1, estados de datos, eliminar con confirmación, contador anunciado.
- Registro en `Header.tsx`.

**Gate:** tests de componente (§12.2) · verificación en navegador a **320 / 834 / 1280** · smoke paso 14.

### F4 — Frontend: pedidos → orden guardada

- Acción en `/pedidos`, `mapItems` a dominio, revalidación del pedido al abrir, ciclo de claim de D7.

**Gate:** tests + smoke con dos cajas (paso 15).

### F5 — Frontend: catálogo → orden guardada

- `AddToSavedOrderModal`, CTA en `/catalogo` (y `/productos` si O4 = sí).

**Gate:** tests + smoke paso 16.

### F6 — Cierre

- `REQ_VENTAS` v0.6 (RF-VEN-020 en adelante, RN-VEN-013), `CHANGELOG.md` del backend, `DESIGN.md` §14.3.3
  (excepción explícita: los carritos con autoguardado no confirman la salida), fichas de módulo (ver nota), tag
  `v1.9.0` en ambos repos sobre `dev` + `package.json`.
- Borrar stores, claves i18n y tests retirados; `conductor/README.md` al día.

**Nota de coordinación:** `docs/README.md` está modificado sin commitear y `docs/modules/` sin trackear —trabajo de
otra sesión—. No pisarlos: la fila de versión del índice y las fichas `MOD-01`, `MOD-02` y `MOD-09` se actualizan
cuando ese trabajo esté commiteado. `REQ_VENTAS.md` sí está limpio y se toca normalmente.

---

## 12. Tests

### 12.1 Backend (`testify`, table-driven, mocks por puerto)

| # | Test |
|:--|:--|
| B1 | `Create`: contrato válido · `SCHEMA_UNSUPPORTED` · más de 200 ítems · cantidad inválida · body > 64 KB |
| B2 | `Create` idempotente por `client_uid` |
| B3 | Tope por usuario/tipo/sucursal → `409 SAVED_ORDER_LIMIT` |
| B4 | Propiedad: el dueño y el admin pasan; otro usuario recibe 404 en `get`, `open`, `update` y `delete` |
| B5 | `Update`: la versión correcta avanza; una vieja da 409 con la versión actual |
| B6 | `Open` venta: tabla de casos por código de aviso (`PRICE_CHANGED` solo si `!price_modified`) |
| B7 | `Open` compra: proveedor inactivo, producto inexistente, conversión faltante |
| B8 | `Close`: elimina solo si es dueño; una orden inexistente es no-op |
| B9 | `pos-checkout` con `saved_order_id`: la orden desaparece; con pago fallido, el rollback la deja |
| B10 | `POST /purchase/complete` con `saved_order_id`: misma aserción |
| B11 | Barrido de vencidas al listar; `List` ordena por `last_opened_at DESC` y respeta la sucursal |
| B12 | Repositorio con `sqlmock` (no valida bindings posicionales: el smoke los caza) |
| B13 | Rutas: `/saved-orders` no queda sombreada por `/{id}`; gate `sales:*` / `purchases:*` por método |

### 12.2 Frontend (diseño único de `PLAN_TEST_DESIGN_FRONTEND.md`)

| # | Sujeto | Test |
|:--|:--|:--|
| T1 | `domain/savedorders` | Serialización ida y vuelta, label automática, `isEmpty`, anexar, `warnings → lineIssues` |
| T2 | `useSavedOrdersStore` | Diario por usuario/tipo/sucursal; `dirty`; borrado al logout |
| T3 | `useSavedOrderSync` | Crea → actualiza → elimina; en 409 gana el local; en 404 recrea; sin red deja `dirty`; envío con `keepalive` y `X-Branch-ID` de la orden |
| T4 | `SalesNew` (reemplaza `SalesNew.draft.test.tsx`) | Restaura desde el diario y desde el servidor; `?orden=`; sin diálogo al navegar; `saved_order_id` en los payloads; líneas no disponibles bloquean el cobro |
| T5 | `Purchases` (reemplaza `Purchases.draft.test.tsx`) | Ídem para compras |
| T6 | `SavedOrdersMenu` | Pestañas, estados carga/vacío/error, abrir navega con `?orden=`, eliminar pide confirmación, contador con `role="status"` |
| T7 | `AddToSavedOrderModal` | Orden nueva vs. existente; 409 reintenta; toast con acción Abrir |
| T8 | Pedidos → orden | `mapItems`; un claim 409 quita el vínculo |
| T9 | Locale | `savedOrders` existe en `es` y `en` con las mismas claves |

Ajustar por el cambio de store: `SalesNew.reservations.test.tsx`, `usePurchasesLogicUnitChange.test.ts`. Se retiran
con DELETE (documentado aquí): `useSalesCartDraftStore.store.test.ts`, `usePurchasesCartDraftStore.store.test.ts`.
Intactos: `useNavigationGuard.hook.test.tsx`, `MovementFormDraft.test.tsx`.

### 12.3 Smoke de aceptación (con backend vivo y JWT de dev)

1. `POST /sale/saved-orders` sin `sales:write` → 403; un usuario que solo lista ve únicamente las suyas.
2. Crear una orden de venta; `PUT` con versión vieja → 409 con la versión actual; con la correcta → 200 y `version + 1`.
3. El usuario B pide `GET /sale/saved-orders/{sid}` de A → 404.
4. Cambiar el precio de un producto de la orden y abrirla → `PRICE_CHANGED` con el precio vigente; una línea con `price_modified` no cambia.
5. Dar de baja un producto de la orden y abrirla → `PRODUCT_UNAVAILABLE`.
6. Repetir el `POST` con el mismo `client_uid` → devuelve la misma orden, sin duplicar.
7. `pos-checkout` con `saved_order_id` → 200 y la orden ya no existe; repetir con un pago que el servidor rechaza → la orden sigue intacta.
8. `POST /sale/` y `POST /purchase/complete` con `saved_order_id` → la orden se cierra en la misma transacción.
9. Llegar al tope de 20 → `409 SAVED_ORDER_LIMIT`.
10. En `/ventas` con carrito lleno, navegar a `/clientes`: sin diálogo ni aviso nativo; al volver, la orden intacta. Repetir con atrás/adelante y con cambio de sucursal.
11. Lo mismo en `/compras`.
12. F5 y cierre de pestaña con ítems: sin aviso; al volver, la orden intacta.
13. Cortar la red, editar, restaurarla: el indicador pasa `offline → saved` sin perder cambios.
14. Menú a 320 / 834 / 1280: sin scroll horizontal, acciones alcanzables, foco visible, contador anunciado; eliminar pide confirmación y el contador baja.
15. "Guardar como orden" desde `/pedidos` y abrirla en `/ventas`; desde otra terminal tomar el pedido primero → el claim da 409 y la orden pierde el vínculo con aviso.
16. "Añadir a orden" desde `/catalogo` a una orden existente y a una nueva; el toast ofrece "Abrir" y abre la orden.

---

## 13. Riesgos y mitigaciones

| # | Riesgo | Mitigación |
|:--|:--|:--|
| R1 | El motor de autoguardado pierde trabajo (lo contrario del objetivo) | Diario síncrono + T3-T5 + smoke 10-13 |
| R2 | Órdenes duplicadas por reintentos o por dos pantallas | `client_uid` + versión; gana el último, sin bifurcar |
| R3 | Orden zombi tras el cobro → doble cobro | Cierre en la misma transacción (§5.6) |
| R4 | Pedido enlazado con claim vencido o tomado por otra caja | Revalidación al abrir + claim al abrir el wizard + guard atómico del checkout |
| R5 | La barra superior desborda a 320 px con un botón más | Botón de 44 px y verificación en navegador en F3; el panel usa `w-[min(24rem,…)]` (la campana usa `w-96` y se sale: no replicar) |
| R6 | El panel tapa los modales | Panel Radix portaled con `z-[45]`, bajo `EnhancedModal` (`z-50`); el confirm anida encima |
| R7 | Re-render de `SalesNew` (2.679 líneas) en cada guardado | Estado del motor en el store; solo el indicador se suscribe; envío a la red con espera de 600 ms |
| R8 | Deriva del contrato `payload` entre repos | `schema_version` + validación + B6/B7 + T1 |
| R9 | `sqlmock` no valida bindings posicionales | Smoke HTTP vivo obligatorio en F0 (lección del 2026-11-04) |
| R10 | Logout con diario sin sincronizar | Envío final con tope de 1,5 s y borrado posterior (caso 21) |
| R11 | `docs/modules/` e índice de REQ en manos de otra sesión | No pisarlos (nota de F6); actualizar cuando estén commiteados |
| R12 | Confusión entre "orden guardada", "pedido" y "venta pendiente" | Glosario en `REQ_VENTAS` y textos i18n que nunca digan "pedido" para una orden guardada |

---

## 14. Rollback

- **Backend**: aditivo. Down de la migración (dropea la tabla: solo carritos, no documentos) y salida de los campos
  opcionales `saved_order_id`. Sin cambio de permisos ni de datos existentes.
- **Frontend**: el revert del commit devuelve el borrador y el guard anteriores. Las órdenes que queden en el
  servidor siguen en la tabla hasta la retención; el diario local usa el mismo contrato `payload` v1.

---

## 15. Fuera de alcance (explícito)

- Órdenes guardadas compartidas entre operadores, vista de encargado y "tomar orden ajena": propuesta como P1 en O1.
- Órdenes guardadas de ajustes de stock, presupuestos y requisiciones (D12).
- Atajos de teclado nuevos (D11), notificación por orden por vencer, impresión de la orden guardada.
- Compra desde el catálogo (pediría precio de compra en el momento): O5.
- Renombrar, duplicar, fijar o buscar órdenes.
- "Agregar al **pedido de mostrador**" desde el catálogo (FASE 3 de `PLAN_CATALOGO_VENDEDOR`): es otro destino
  (vendedor → `/pedidos`). Este plan no lo implementa; el modal de destino de la F5 lo hace trivial si se quiere después.
- Modo sin conexión completo para cobrar.
- El guard sobre el logout con carrito (§2.2): desaparece con F2, no se arregla aparte.

---

## 16. Decisiones abiertas para el owner

| # | Pregunta | Recomendación |
|:--|:--|:--|
| O1 | ¿Quién ve las órdenes guardadas? | **(a) Solo las mías** en esta entrega. (b) Que el encargado/admin vea todas las de la sucursal y pueda "tomar" una ajena (para cuando un cajero deja el turno con órdenes a su nombre) como P1, con auditoría de la toma. |
| O2 | ¿Tope y retención? | **20 por tipo y 30 días.** Con esos números la lista no necesita buscador. |
| O3 | ¿Qué hace F4 "Limpiar carrito"? | **Mantenerlo como hoy** (vacía sin confirmar): es un borrado explícito. La variante no destructiva es el botón "Orden nueva". |
| O4 | ¿"Añadir a orden" también en `/productos` (ficha administrativa)? | **Sí**, con el mismo modal: es la pantalla donde se busca por SKU. |
| O5 | ¿Compras desde el catálogo? | **No en esta entrega.** Requiere pedir precio de compra y proveedor en el momento. |
| O6 | ¿Se aprueba D10 (aviso nativo solo durante el cobro en vuelo)? | **Sí.** Cerrar la pestaña a mitad de un cobro ya recibido por el servidor es un riesgo de dinero, no "salir con carrito". |

---

## 17. Hallazgos laterales (no se tocan en este plan)

- `src/pages/ReservationScheduleDashboard.tsx:115` navega a `/ventas/nueva`, ruta que no existe. Ningún otro archivo
  importa ese componente (grep), así que hoy no se monta; si se monta, rompe el flujo agenda → venta.
- `src/layouts/main/NotificationsBell.tsx:157` usa `text-[11px]` en el contador, contra la escala cerrada de
  `DESIGN.md` §3 (`:260-266`: nada por debajo de 12 px salvo `text-label-caps`).
- El borrador actual nació en `erp-webapp` `8c2807e5` (2026-10-12) sin REQ ni plan en ningún `conductor/`. Esta
  feature lo reemplaza y es lo que queda documentado.

---

## 18. Registro

| Fecha | Cambio |
|:--|:--|
| 2026-11-27 | Creación del plan (sin ejecutar). |
