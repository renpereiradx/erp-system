# 05 · Checklist de veracidad y correcciones urgentes

> **Para qué sirve:** evitar que una pieza publique una capacidad que el producto no tiene.
> Se usa **antes de publicar** y también para auditar material existente.

**Regla:** si no podés señalar la pantalla, el flujo o la ficha que sostiene una frase, esa
frase no sale.

---

## 1. Checklist antes de publicar (obligatorio)

### Afirmación

- [ ] La frase tiene **un módulo** que la sostiene.
- [ ] La frase tiene **una prueba** (pantalla, demo o documento).
- [ ] La frase tiene **una condición** visible si depende de edición, licencia o
      configuración.
- [ ] La frase sigue siendo verdad en **Core** (no solo en BI).
- [ ] La frase sigue siendo verdad **sin SIFEN configurado**.
- [ ] La frase sigue siendo verdad **sin copia externa**.
- [ ] La frase sigue siendo verdad **en una sucursal sin internet**.
- [ ] No usa ninguna palabra de la lista de §2.

### Producto

- [ ] La captura es del producto actual, no de un prototipo.
- [ ] Los datos de la captura son coherentes (precios, stock, totales).
- [ ] No hay datos personales reales ni logos de terceros.
- [ ] La edición mostrada (Core/BI) coincide con la que se ofrece.
- [ ] La impresora/ticket mostrado es el flujo real.
- [ ] Si se muestra SIFEN, hay certificado/configuración y se aclara.

### Mensaje

- [ ] Hay **un solo dolor** y **una sola promesa**.
- [ ] El CTA es uno solo.
- [ ] No hay testimonios, clientes ni métricas inventadas.
- [ ] No se prometen resultados ("duplicá ventas", "ahorrá 10 horas").
- [ ] El límite está en la pieza, no solo en la letra chica.
- [ ] El tono es voseo paraguayo, sin culpar al cliente.

### Proceso

- [ ] PM revisó el alcance.
- [ ] Ingeniería confirmó la evidencia (si hay duda).
- [ ] La pieza quedó registrada en el log de claims (§6).
- [ ] La versión anterior se archivó (no se sobrescribió sin respaldo).

---

## 2. Lista de palabras y frases de alerta

Si aparece una de estas, **detené la publicación** y verificá:

| Palabra/frase | Por qué alerta |
|:--|:--|
| "ERP completo" | Promete contabilidad/nómina. |
| "todo el negocio" | Promete más que la operación comercial. |
| "contabilidad" | No existe. |
| "nómina" / "sueldos" | No existe. |
| "e-commerce" / "tienda online" | No existe. |
| "WhatsApp integrado" | No existe. |
| "app móvil" | Es web. |
| "offline" | No hay modo offline. |
| "tiempo real" | Caché 60 s. |
| "IA" / "machine learning" | Pronósticos estadísticos. |
| "95% de acierto" | 95 es techo de confianza. |
| "descuenta ingredientes" | La producción no consume insumos. |
| "kits" / "combos" | No existen. |
| "stock reservado" | Reservas son de agenda. |
| "balanzas conectadas" | Sin driver. |
| "inutilización" | Fallo 500. |
| "factura en dólares" | Solo PYG. |
| "libros incluidos" | Son BI. |
| "backup nube incluido" | Copia externa opcional. |
| "alta disponibilidad" | Un servidor. |
| "ilimitado" (sucursales/terminales) | Cuota/edición. |
| "MFA" / "SSO" / "seguridad bancaria" | No existe. |
| "garantizado" / "duplicá" / "ahorrá X" | Sin evidencia de resultado. |
| "testimonio" sin fuente | Inventado. |
| "precio" sin propuesta | No hay precio público. |

---

## 3. Correcciones urgentes al material existente

> **Estado:** auditoría del 2026-11-19 contra el código actual. Estas afirmaciones son
> **falsas o incompletas** y deben corregirse antes de reutilizar la pieza.

### 3.1 `docs/sales/GUIA_VENTAS.md`

| Línea / sección | Afirmación actual | Problema | Corrección |
|:--|:--|:--|:--|
| §5, fila Manufactura | "el sistema te descuenta los ingredientes y te da el producto terminado" | La producción **no** descuenta insumos; solo suma el terminado. | "Registrás la producción y el terminado suma stock; el consumo de insumos se registra aparte." |
| §5, fila Reservas | "stock reservado + agenda" | Las reservas son de agenda/tiempo; no apartan stock. | "Agenda de turnos; el stock se descuenta al vender." |
| §5, fila SIFEN | "con los libros fiscales listos para su contador" | Los libros de IVA son **BI Premium**, no Core/SIFEN. | "Facturación SIFEN en Core; libros de IVA con BI Premium." |
| §5, fila Ventas | "descuentos con control por rol" | Correcto en cuanto a permiso, pero sugiere topes. | "Descuentos con permiso y registro; sin topes porcentuales." |
| §9 | "Inutilización de comprobantes SIFEN (fallo conocido pendiente de fix)" | Correcto: sigue fallando. | Mantener y no demostrar. |
| §7 | "El sistema hace su copia de respaldo en el servidor" | Correcto, pero la copia externa es opcional. | "Respaldo local diario; copia externa opcional y cifrada." |

### 3.2 `docs/sales/assets/flyer_promocional.html`

| Afirmación | Problema | Corrección |
|:--|:--|:--|
| "Producción/kits: descuenta insumos" (si aparece) | Falso. | Quitar "descuenta insumos"; decir "registra producción y terminado". |
| "Libros de IVA incluidos" (si aparece) | Requieren BI. | Aclarar "con BI Premium". |

### 3.3 `web-project/erp-website`

| Archivo | Afirmación | Problema | Corrección |
|:--|:--|:--|:--|
| `src/components/Modules.astro` | "Si producís o armás kits… el sistema descuenta los insumos del stock y suma el producto terminado." | Falso. | "Registrás la producción; el terminado suma stock. El consumo de insumos se controla aparte." |
| `src/components/Modules.astro` | "SIFEN nativo… con los libros fiscales de IVA listos para tu contador." | Los libros son BI. | "SIFEN en Core; libros de IVA con BI Premium." |
| `src/components/Why.astro` | "Funciona en tu red local… internet solo para SIFEN." | Correcto para el local principal; las sucursales dependen de VPN. | Agregar "en el local principal; la sucursal necesita conexión". |

### 3.4 `web-project/marketing`

| Archivo | Afirmación | Problema | Corrección |
|:--|:--|:--|:--|
| `src/gestion-v.html` (varios rubros) | "La cocina descuenta insumos y suma producto terminado." | Falso. | "La producción queda registrada y el terminado suma stock." |
| `src/gestion-v.html` (supermercado) | "La panadería descuenta los insumos." | Falso. | "La panadería registra la producción; el insumo se controla aparte." |
| `README.md` | "Claims por rubro verificados: producción/kits." | La verificación es incorrecta en producción. | Corregir la fila y agregar el límite. |
| Carruseles | "stock reservado" (si aparece) | Las reservas no apartan stock. | "Agenda de turnos." |
| Carruseles | "balanzas integradas" (si aparece) | Sin driver. | "Balanza configurada; peso manual." |

### 3.5 `docs/requirements/REQ_VENTAS.md`

| Afirmación | Problema | Corrección |
|:--|:--|:--|
| RF-VEN-003: "vendedor con tope; administrador sin tope" | El código solo tiene permiso binario `sales:apply_discount`. | "Descuento con permiso; sin tope porcentual." |
| RF-VEN-012: "Emitir comprobante SIFEN" | Estado "pendiente certificado"; el código está implementado pero no validado. | Mantener "parcial" y no prometer producción. |

### 3.6 `docs/sales/README.md`

| Afirmación | Problema | Corrección |
|:--|:--|:--|
| "Todo lo que figura acá existe HOY en el producto (verificado contra código/REQ)." | Hay afirmaciones de producción y reservas que no se sostienen. | Revisar contra `docs/modules/` y corregir las piezas. |

### 3.7 Material que está bien y no hay que tocar

- "30 días, 1 sucursal, sin tarjeta" → correcto.
- "Compra única, licencia perpetua" → correcto.
- "Datos en tu negocio" → correcto (con la excepción legal de SIFEN).
- "Multi-sucursal con stock/caja/permisos por local" → correcto (cuota de licencia).
- "Core: 1 terminal por sucursal; BI: ilimitadas" → correcto.
- "Cobro en guaraníes o dólares con tasa" → correcto.
- "Ticket impreso / PDF" → correcto.
- "Auditoría en Core" → correcto.
- "Pronósticos con 4 métodos" → correcto (no IA).
- "No incluye contabilidad ni nómina" → correcto y hay que mantenerlo.

---

## 4. Cómo corregir una pieza

1. **Identificar** la frase y el módulo afectado.
2. **Verificar** en `docs/modules/` y, si hay duda, en el código.
3. **Reescribir** con la fórmula: resultado + condición + prueba.
4. **Quitar** la promesa falsa; no "suavizarla" hasta que sea ambigua.
5. **Actualizar** la captura o el dato si la pieza lo muestra.
6. **Registrar** en el log (§6) y en la matriz de madurez si cambia el alcance.
7. **Revisar** las piezas derivadas (flyer, carrusel, landing, video).

**No hacer:** cambiar solo el titular y dejar la captura; agregar un asterisco que contradice
el titular; culpar al cliente por "malinterpretar".

---

## 5. Flujo de aprobación

```
Brief → Claim (02) → Prueba (04) → Pieza → Checklist (05) → PM aprueba → Publicar
                                      │
                                      └─ Si hay duda técnica → Ingeniería confirma
```

| Rol | Qué aprueba |
|:--|:--|
| Marketing | Claridad, tono, formato, CTA. |
| Product manager | Alcance, edición, condición, límite. |
| Ingeniería | Evidencia técnica y viabilidad de la demo. |
| Dueño | Precio, promesa comercial, roadmap. |

**Regla:** si PM e ingeniería no coinciden, gana la evidencia. Si no hay evidencia, no se
publica.

---

## 6. Log de claims (plantilla)

| Fecha | Pieza | Claim | Módulo | Evidencia | Condición | Aprobó | Estado |
|:--|:--|:--|:--|:--|:--|:--|:--|
| 2026-11-19 | Carrusel ferretería | "Vendé por caja, metro o unidad sin romper el stock." | MOD-17 | Conversión + stock | 32 unidades | PM | Aprobado |
| 2026-11-19 | Landing | "Factura electrónica SIFEN integrada." | MOD-15 | Circuito SIFEN | Certificado + timbrado; no producción | PM + Ing | Condicionado |

**Estados:** Borrador · En revisión · Aprobado · Condicionado · Rechazado · Retirado.

---

## 7. Auditoría rápida de una pieza existente (10 minutos)

1. **Titular:** ¿promete contabilidad, nómina, IA, tiempo real, offline, app, nube?
2. **Módulos:** ¿menciona producción/kits, reservas con stock, balanzas, SIFEN sin condición?
3. **Edición:** ¿dice "ilimitado" o "incluido" sin aclarar Core/BI?
4. **Prueba:** ¿la captura existe hoy? ¿Es del producto?
5. **Resultado:** ¿promete ventas/ahorro sin datos?
6. **Testimonio:** ¿hay nombre, permiso y fuente?
7. **Precio:** ¿hay precio sin propuesta?
8. **Letra chica:** ¿contradice el titular?
9. **CTA:** ¿es uno solo?
10. **Fuente:** ¿la ficha del módulo coincide?

Si falla 2 o más, la pieza se retira y se rehace.

---

## 8. Después de publicar

- Guardar la versión publicada y la fecha.
- Revisar comentarios/DMs: si un cliente detecta una promesa falsa, corregir en 24 h.
- Si el producto cambia, revisar las piezas afectadas en la misma semana.
- Si se corrige una afirmación, agregarla a §3 para que no vuelva a aparecer.

---

## 9. Fuentes

- [`../modules/99-madurez-y-roadmap.md`](../modules/99-madurez-y-roadmap.md)
- [`02-mensajes-y-claims.md`](02-mensajes-y-claims.md)
- [`../modules/`](../modules/) (fichas por módulo)
- `docs/requirements/` y `docs/guides/`
- Código actual (`business_management/`, `erp-webapp/`)

**Última auditoría:** 2026-11-19. **Próxima revisión:** al cerrar el próximo cambio de
alcance o, como máximo, en 90 días.
