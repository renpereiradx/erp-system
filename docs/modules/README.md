# Módulos del sistema — base de conocimiento de producto

Este directorio explica **qué hace cada módulo del sistema, para qué sirve, quién lo usa
y qué NO hace todavía**. Está escrito para que **product managers y equipos de marketing**
puedan diseñar campañas, demos y contenidos con información verdadera, sin depender de
leer código ni de preguntar a ingeniería por cada afirmación.

> **Regla de oro:** si una capacidad no está documentada acá con evidencia, no se usa en
> una campaña. Si está marcada como *Parcial*, *En desarrollo* o *No existe*, se dice así
> y no se presenta como si ya funcionara.

Última actualización: 2026-11-19 · Producto: **CDGC — Code Dynamic · Gestión Comercial**
(descriptor: "Sistema de Gestión Comercial").

---

## 1. Para qué sirve este directorio

| Pregunta | Dónde se responde |
|:--|:--|
| ¿Qué es el producto y cómo se compone? | [`00-mapa-del-sistema.md`](00-mapa-del-sistema.md) |
| ¿Qué hace exactamente un módulo, para quién y con qué límites? | Los 24 documentos `MOD-xx` de las cinco familias |
| ¿Qué está maduro, qué es parcial y qué es roadmap? | [`99-madurez-y-roadmap.md`](99-madurez-y-roadmap.md) |
| ¿Qué puedo decir en un anuncio sin mentir? | [`../marketing/02-mensajes-y-claims.md`](../marketing/02-mensajes-y-claims.md) |
| ¿Cómo elijo audiencia, dolor y ángulo? | [`../marketing/01-audiencias-y-rubros.md`](../marketing/01-audiencias-y-rubros.md) |
| ¿Cómo verifico un contenido antes de publicarlo? | [`../marketing/05-checklist-veracidad.md`](../marketing/05-checklist-veracidad.md) |

**No reemplaza** a otros documentos; los complementa:

- `docs/requirements/` — el **QUÉ y el POR QUÉ** formal, con IDs de requerimiento.
- `docs/guides/` — el **CÓMO** operativo (instalar, migrar, respaldar).
- `docs/sales/GUIA_VENTAS.md` — el **pitch comercial** y las objeciones.
- `docs/modules/` *(este directorio)* — el **conocimiento de producto**: capacidades,
  límites, dolores, ángulos y pruebas, en lenguaje apto para marketing y producto.
- `docs/marketing/` — el **método de campaña**: audiencias, claims, ángulos, demo y control
  de veracidad.

---

## 2. Cómo leerlo (según tu rol)

### Si sos del equipo de marketing

1. Leé [`00-mapa-del-sistema.md`](00-mapa-del-sistema.md) (10 minutos).
2. Elegí una audiencia o rubro en [`../marketing/01-audiencias-y-rubros.md`](../marketing/01-audiencias-y-rubros.md).
3. Buscá el dolor en el módulo correspondiente (cada `MOD-xx` tiene "Dolores que resuelve").
4. Tomá el claim *seguro* de [`../marketing/02-mensajes-y-claims.md`](../marketing/02-mensajes-y-claims.md)
   y su prueba asociada.
5. Armá la pieza con [`../marketing/03-angulos-de-campana.md`](../marketing/03-angulos-de-campana.md).
6. Pasá la pieza por [`../marketing/05-checklist-veracidad.md`](../marketing/05-checklist-veracidad.md)
   antes de publicar.

### Si sos product manager

1. Empezá por el mapa y la matriz de madurez.
2. Usá cada `MOD-xx` como ficha de alcance: capacidades, reglas, límites, dependencias.
3. Para priorizar, cruzá [`99-madurez-y-roadmap.md`](99-madurez-y-roadmap.md) con los
   dolores de cliente.
4. Cuando cambie el alcance de un módulo, actualizá su `MOD-xx`, la matriz y —si cambia
   una promesa— el claim library. Todo en el mismo cambio.

### Si sos ingeniería

Cada `MOD-xx` tiene una sección **Evidencia** con archivos y rutas. Al mover o renombrar
código que sostiene una capacidad, actualizá la referencia. Los documentos no describen
intenciones: describen lo que el sistema hace hoy.

### Si sos comercial

La guía de ventas sigue siendo el guion de la reunión. Este directorio sirve para responder
preguntas de alcance con precisión y para no prometer lo que no existe.

---

## 3. Reglas de veracidad (obligatorias)

1. **Cada capacidad tiene evidencia.** En los documentos se cita el archivo, la ruta, el
   requerimiento o la guía que la respalda. Si no hay evidencia, se marca `No verificado`.
2. **Los estados no se maquillan.** Un módulo parcial se presenta como parcial. Una función
   en desarrollo no se anuncia como disponible.
3. **Los límites son parte del mensaje.** Decir "no hace contabilidad" genera más confianza
   que dejar que el cliente lo descubra después. Varios límites son, además, argumentos de
   foco: el producto hace bien la operación comercial.
4. **Lo que depende del cliente se dice como condicional.** SIFEN requiere certificado y
   configuración; el respaldo externo requiere un destino; el multi-sucursal requiere
   licencia y conectividad. Nunca se presenta como "automático para todos".
5. **No se inventan testimonios, clientes, métricas ni resultados.** Si no hay un dato real,
   no se usa. Se puede hablar de capacidades y de flujos, no de resultados no medidos.
6. **Las promesas de roadmap no llevan fecha.** "Está en el plan de desarrollo" es el máximo
   nivel de compromiso público, salvo decisión expresa del owner.

### Escala de evidencia usada en los documentos

| Marca | Significado |
|:--|:--|
| **Código** | Verificado en el código actual (backend y/o frontend), con archivo:línea. |
| **REQ** | Verificado en un requerimiento aprobado/implementado de `docs/requirements/`. |
| **Guía** | Verificado en una guía operativa de `docs/guides/`. |
| **Observado** | Verificado en una instalación/demo real, pero no necesariamente cubierto por test automatizado. |
| **No verificado** | Existe la pantalla o el endpoint, pero no se confirmó el flujo completo. No usar en campaña. |

### Escala de madurez

| Estado | Qué significa para marketing |
|:--|:--|
| **Operativo** | Se puede mostrar y prometer como función disponible. |
| **Operativo con límites** | Se puede mostrar, explicando el límite en la misma pieza o en la ficha. |
| **Parcial** | Se puede mencionar como "incluye X", nunca como "hace todo X". Evitar demo en vivo si no está probado. |
| **En desarrollo** | Solo se menciona como roadmap, sin fecha y sin imagen de producto. |
| **No existe** | No se menciona. Si el cliente pregunta, se responde con honestidad y se ofrece la alternativa real. |

---

## 4. Estructura

```
docs/modules/
├── README.md                         ← esta guía
├── 00-mapa-del-sistema.md            ← visión de conjunto, ediciones y flujos
├── 99-madurez-y-roadmap.md           ← matriz de madurez y límites transversales
├── 01-operacion-comercial/           ← el mostrador y la cobranza
│   ├── README.md
│   ├── MOD-01-ventas-pos.md
│   ├── MOD-02-pedidos-de-mostrador.md
│   ├── MOD-03-presupuestos.md
│   ├── MOD-04-credito-y-cuentas-por-cobrar.md
│   └── MOD-05-caja.md
├── 02-inventario-y-abastecimiento/   ← stock, compras y producción
│   ├── README.md
│   ├── MOD-06-inventario-y-stock.md
│   ├── MOD-07-transferencias.md
│   ├── MOD-08-reservas-y-agenda.md
│   ├── MOD-09-compras-y-requisiciones.md
│   ├── MOD-10-cuentas-por-pagar.md
│   └── MOD-11-manufactura.md
├── 03-catalogo-y-fiscal/             ← qué se vende y cómo se factura
│   ├── README.md
│   ├── MOD-12-productos-y-catalogo.md
│   ├── MOD-13-precios-costos-e-impuestos.md
│   ├── MOD-14-monedas-y-medios-de-pago.md
│   ├── MOD-15-facturacion-electronica-sifen.md
│   ├── MOD-16-documentos-e-impresion.md
│   └── MOD-17-unidades-conversiones-y-balanzas.md
├── 04-inteligencia-y-control/        ← decidir y controlar
│   ├── README.md
│   ├── MOD-18-bi-y-notificaciones.md
│   ├── MOD-19-reportes-financieros.md
│   ├── MOD-20-pronosticos.md
│   ├── MOD-21-auditoria.md
│   └── MOD-22-usuarios-roles-y-sucursales.md
└── 05-plataforma/                    ← cómo se entrega y se opera
    ├── README.md
    ├── MOD-23-licenciamiento-y-ediciones.md
    └── MOD-24-instalacion-respaldo-y-configuracion.md
```

---

## 5. Plantilla de cada `MOD-xx`

Todos los documentos de módulo siguen el mismo orden. No se agregan secciones nuevas sin
actualizar esta plantilla.

```markdown
# MOD-xx · Nombre del módulo

> **En una frase:** …
> **Edición:** Core / BI Premium / Ambas · **Madurez:** Operativo / Parcial / …
> **Rutas:** … · **Permisos:** …
> **Evidencia principal:** …

## 1. Qué es y para qué sirve
## 2. Quién lo usa y cuándo
## 3. Capacidades verificadas
   Tabla: Capacidad | Qué significa para el cliente | Evidencia
## 4. Cómo se ve en la práctica (flujo)
## 5. Reglas de negocio que afectan al cliente
## 6. Límites y lo que NO hace
## 7. Dolores que resuelve (voz de cliente)
## 8. Ángulos de comunicación seguros
## 9. Claims prohibidos y por qué
## 10. Prueba en demo / qué mostrar
## 11. Evidencia y mantenimiento
```

### Convenciones de redacción

- **Español**, lenguaje de cliente en las secciones 1, 2, 7 y 8; precisión técnica en 3, 5,
  6 y 11.
- **Una capacidad = una fila.** Si una fila necesita dos verbos, son dos capacidades.
- **Nada de adjetivos vacíos** ("potente", "robusto", "revolucionario") en las capacidades.
  Los adjetivos van en marketing, no en la ficha de producto.
- **Números explícitos** cuando existan: 72 horas, 30 días, 1 sucursal, 1 terminal, etc.
- **Los claims prohibidos se explican**: no alcanza con listar la frase; se dice por qué
  sería falsa y cuál es la forma correcta de decirlo.
- **Voz de cliente entre comillas** solo cuando es una paráfrasis de dolores relevados, no
  un testimonio inventado. Se marca como "dolor típico", no como cita de cliente real.

---

## 6. Cómo mantenerlo

| Cuándo | Qué actualizar |
|:--|:--|
| Se implementa una capacidad nueva | Fila en `MOD-xx` + fila en la matriz de madurez + claim library si aplica. |
| Cambia un límite o una regla | `MOD-xx` (secciones 5 y 6) + `99-madurez-y-roadmap.md` + checklist. |
| Se lanza una edición o cambia el licenciamiento | `MOD-23` + `00-mapa-del-sistema.md` + `../marketing/02-mensajes-y-claims.md`. |
| Se depreca una función | Se marca `Deprecado` con fecha y motivo; no se borra la fila. |
| Se detecta una afirmación falsa en material existente | Se corrige el material y se agrega el caso a `../marketing/05-checklist-veracidad.md`. |

**Regla de cierre:** ningún cambio de alcance se considera terminado si la documentación de
producto quedó desactualizada. El mismo cambio que toca el código o el requerimiento toca
estos documentos.

---

## 7. Relación con el material comercial existente

- `docs/sales/GUIA_VENTAS.md` es la **fuente del discurso de venta**. Este directorio es la
  **fuente de los hechos** que sostienen ese discurso.
- `web-project/erp-website` y `web-project/marketing` son **implementaciones** de ese
  discurso. Si difieren de este directorio, la diferencia es un bug de contenido: se
  corrige el material, no la ficha.
- Los nombres de edición **ERP Core** y **ERP Core + BI Premium** se usan tal cual. El
  producto se llama **CDGC**; "sistema de gestión comercial" es el descriptor, no un
  sinónimo de "ERP completo".

---

## 8. Registro de cambios

| Versión | Fecha | Cambio |
|:--|:--|:--|
| v1.0 | 2026-11-19 | Creación del área: mapa del sistema, 24 fichas de módulo, matriz de madurez y límites transversales. Evidencia auditada contra el código y los REQ. |

> La versión del área sube con cambios de alcance. Las fichas individuales no llevan versión
> propia: su vigencia se lee en la fecha de `99-madurez-y-roadmap.md` y en la evidencia citada.
