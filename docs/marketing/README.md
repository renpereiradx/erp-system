# Marketing y producto — método para campañas verificables

Este directorio es el **manual de campaña** del producto. No reemplaza la guía de ventas:
la operacionaliza para que marketing y product management puedan elegir audiencia, dolor,
mensaje, prueba y formato **sin inventar capacidades**.

> **Premisa:** una campaña que promete algo que el producto no hace destruye la confianza
> más rápido de lo que la creatividad la construye. Acá se gana por precisión, no por
> exageración.

Producto: **CDGC — Code Dynamic · Gestión Comercial** (descriptor: "Sistema de Gestión
Comercial"). Mercado: comercios de Paraguay. Última actualización: 2026-11-19.

---

## 1. El flujo de trabajo (de la idea a la pieza)

```
1. ELEGIR AUDIENCIA        → 01-audiencias-y-rubros.md
2. ELEGIR DOLOR            → 01 (dolores por rubro) + MOD-xx (dolores del módulo)
3. ELEGIR MÓDULO(S)        → docs/modules/
4. ELEGIR CLAIM SEGURO     → 02-mensajes-y-claims.md
5. ELEGIR PRUEBA           → 04-guiones-demo-y-pruebas.md
6. ELEGIR ÁNGULO/FORMATO   → 03-angulos-de-campana.md
7. VERIFICAR               → 05-checklist-veracidad.md
8. PUBLICAR Y MEDIR
```

**Regla de oro:** no se escribe una sola línea de copy hasta tener el claim y la prueba
identificados. Si no hay prueba, no hay claim.

---

## 2. Documentos de este directorio

| Documento | Qué resuelve | Cuándo usarlo |
|:--|:--|:--|
| [`01-audiencias-y-rubros.md`](01-audiencias-y-rubros.md) | A quién le hablamos, qué le duele y cómo calificarlo. | Antes de definir el brief. |
| [`02-mensajes-y-claims.md`](02-mensajes-y-claims.md) | Qué se puede decir, con qué evidencia y qué está prohibido. | Al escribir titulares, anuncios y landing. |
| [`03-angulos-de-campana.md`](03-angulos-de-campana.md) | Ángulos, formatos y canales por etapa del embudo. | Al armar el plan de contenidos. |
| [`04-guiones-demo-y-pruebas.md`](04-guiones-demo-y-pruebas.md) | Cómo demostrar en vivo o en video, y qué no mostrar. | Antes de grabar o presentar. |
| [`05-checklist-veracidad.md`](05-checklist-veracidad.md) | Control final y correcciones urgentes al material existente. | Antes de publicar. |
| [`06-glosario-de-marca.md`](06-glosario-de-marca.md) | Nombres, tono, términos y palabras prohibidas. | Al redactar cualquier pieza. |
| [`07-brief-y-ejemplo.md`](07-brief-y-ejemplo.md) | Plantilla de brief y ejemplo completo (ferretería/farmacia). | Al arrancar una campaña o pieza. |

**Fuente de verdad de capacidades:** [`../modules/`](../modules/). Si un documento de
marketing contradice una ficha de módulo, gana la ficha y se corrige el material.

---

## 3. Las cinco decisiones de mensaje (no negociables)

1. **Categoría:** "sistema de gestión comercial integral". No "ERP completo".
2. **Modelo:** on-premise, compra única, licencia perpetua, sin mensualidad.
3. **Prueba:** 30 días completos, 1 sucursal, sin tarjeta.
4. **Diferencial:** multi-sucursal real + SIFEN + datos en el negocio + sin mensualidad.
5. **Límite:** no contabilidad, no nómina, no e-commerce, no app móvil, no offline.

Toda pieza debe poder convivir con esas cinco frases. Si una pieza necesita romper una,
no está lista.

---

## 4. Anatomía de una pieza que convierte

| Elemento | Función | Ejemplo |
|:--|:--|:--|
| **Gancho** | Nombrar el dolor en una frase que el cliente diría. | "¿Cuánto vendiste hoy?" |
| **Agitación** | Mostrar el costo de no resolverlo (sin exagerar). | "Si la respuesta está en un cuaderno, no es un número: es una estimación." |
| **Promesa** | Un resultado concreto y verificable. | "Sabés cuánto hay en cada local y en total, sin llamar por teléfono." |
| **Prueba** | Módulo, pantalla o demo que lo respalda. | Stock por sucursal en el POS. |
| **Límite** | Lo que el producto no hace (genera confianza). | "No es contabilidad: es gestión comercial." |
| **CTA** | Una acción simple con fricción baja. | "Probá 30 días" / "Pedí una propuesta". |

**Duración sugerida:** gancho 3 s, agitación 5 s, promesa 5 s, prueba 8 s, CTA 3 s. En
carrusel: 6 placas. En landing: una sección por elemento.

---

## 5. Reglas de evidencia

| Nivel | Qué significa | Se puede usar |
|:--|:--|:--|
| **A — Verificado en código/REQ** | Función implementada y documentada. | Sí, con la condición indicada. |
| **B — Observado en demo** | Se vio funcionar, pero no hay test automatizado. | Sí, si la demo se repite tal cual. |
| **C — Parcial** | Funciona con un límite relevante. | Solo mencionando el límite. |
| **D — Roadmap** | No existe hoy. | Solo como "en el plan", sin fecha ni imagen. |
| **E — No verificado** | Hay pantalla/endpoint, pero no se confirmó el flujo. | No usar. |

Cada claim del library tiene su nivel. Si no está en el library, se trata como E hasta
verificarlo.

---

## 6. Qué se mide (y qué no se promete)

**Se puede medir:** clics, leads, respuestas de WhatsApp, demos agendadas, activaciones de
prueba, conversión a propuesta.

**No se puede prometer:** "duplicá tus ventas", "reducí 30% el stock", "ahorrá 10 horas por
semana". No hay datos de resultados de clientes que sostengan esas cifras. Se puede hablar
de **mecanismos** ("el stock se actualiza al vender"), no de **resultados garantizados**.

Si en el futuro hay un caso real medido, se documenta con permiso del cliente y se agrega
acá con la evidencia. Mientras tanto: cero testimonios inventados, cero cifras inventadas.

---

## 7. Roles del equipo

| Rol | Responsabilidad |
|:--|:--|
| Product manager | Mantener la ficha de módulo y la matriz de madurez; aprobar claims de alcance. |
| Marketing | Elegir audiencia, ángulo y formato; escribir y producir. |
| Comercial | Validar que el claim se sostiene en una reunión; aportar objeciones reales. |
| Ingeniería | Confirmar evidencia técnica cuando hay duda; corregir la ficha si cambia el código. |

**Aprobación:** todo claim nuevo pasa por PM y, si toca un límite, por ingeniería. Un claim
sin evidencia no se publica, aunque venda.

---

## 8. Errores que este manual busca evitar

1. **Prometer "ERP completo"** y abrir la puerta a contabilidad/nómina.
2. **Mostrar SIFEN como si ya facturara** en cualquier instalación.
3. **Decir "descuenta ingredientes"** cuando la producción no lo hace.
4. **Decir "stock reservado"** cuando las reservas son de agenda.
5. **Prometer tiempo real** cuando hay caché de 60 segundos.
6. **Prometer IA** cuando son métodos estadísticos.
7. **Prometer sucursales/terminales ilimitadas** sin distinguir edición.
8. **Usar testimonios o métricas inventadas.**
9. **Prometer backup en la nube incluido** cuando la copia externa es opcional.
10. **Mostrar una función parcial como completa** y perder la venta en la implementación.

Si detectás uno de estos errores en una pieza existente, no la "arregles" cambiando una
palabra: volvé al módulo, verificá el alcance y reescribí la pieza con el claim correcto.

---

## 9. Registro de cambios

| Versión | Fecha | Cambio |
|:--|:--|:--|
| v1.0 | 2026-11-19 | Creación del método: audiencias, claim library, ángulos, demos, checklist de veracidad, glosario y brief de ejemplo. |

> La versión del método sube cuando cambia una regla de campaña o el claim library. Las
> correcciones al material existente se registran además en
> [`05-checklist-veracidad.md`](05-checklist-veracidad.md) §3.
