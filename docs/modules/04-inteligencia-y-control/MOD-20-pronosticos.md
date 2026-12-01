# MOD-20 · Pronósticos

> **En una frase:** el sistema proyecta ventas, ingresos, demanda e inventario con cuatro
> métodos estadísticos y una banda de confianza explícita — **no es inteligencia artificial**.
>
> **Edición:** **BI Premium** · **Madurez:** Operativo
> **Rutas:** `/bi/pronosticos/dashboard`, `/inventario`, `/ventas`, `/demanda`, `/ingresos`
> **Permisos:** `analytics:read` + entitlement `bi`
> **Evidencia principal:** `business_management/internal/analytics/`,
> `erp-webapp/src/pages/forecast/`

---

## 1. Qué es y para qué sirve

Responde "¿qué va a pasar?" con un método declarado, no con una corazonada. Se usa para:

- **Comprar** con anticipación (demanda e inventario).
- **Presupuestar** ingresos y ventas.
- **Detectar** si la tendencia sube, baja o se estanca.

La salida incluye histórico, proyección, tendencia y un bloque de confianza. La incertidumbre
no se esconde: se declara.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Dueño | Planificación mensual/trimestral. |
| Comprador | Anticipar reposición y negociar con proveedores. |
| Administración | Presupuesto de ingresos. |

Se usa en la planificación mensual, antes de una compra grande y en la reunión de resultados.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Cuatro métodos estadísticos | Regresión lineal, media móvil, suavizado exponencial y estacional. | `models/forecast.go:20-23` |
| Selección de método | El usuario elige el método; el sistema no lo oculta. | `analytics_forecast_repo.go:44-55` |
| Método inválido = error | No degrada en silencio a lineal. | `analytics_forecast_repo.go:44-52` |
| Método efectivo publicado | La respuesta dice qué método se usó. | `models/forecast.go:60-65` |
| Pronóstico de ventas | Proyecta ventas por granularidad. | `http/routes.go:370-378` |
| Pronóstico de ingresos | Proyecta ingresos con tendencia. | `routes.go:370-378` |
| Pronóstico de demanda | Demanda por producto/categoría, con `top_n`. | `routes.go:370-378` |
| Pronóstico de inventario | Riesgo de agotamiento y salud de stock. | `routes.go:370-378` |
| Dashboard consolidado | Resume los cuatro pronósticos. | `routes.go:370-378` |
| Banda de confianza | ±15% fija para lineal/exponencial/estacional. | `analytics_forecast_repo.go:33-40` |
| Techo de confianza 95% | No promete certeza. | `analytics_forecast_repo.go:33-40` |
| Ventanas acotadas | Hasta 24 meses de historia y 12 de proyección. | `analytics/http_forecast.go:43-49` |
| Estacionalidad | Se expone cuando el método la produce. | `models/forecast.go:79` |
| Validación estricta | Parámetros inválidos → 400. | `http_forecast.go` |

---

## 4. Cómo se ve en la práctica

1. El usuario elige el tipo de pronóstico (ventas, ingresos, demanda, inventario).
2. Selecciona el método y la ventana de historia.
3. El sistema calcula histórico + proyección.
4. La pantalla muestra tendencia, crecimiento y confianza.
5. El usuario decide: comprar más, ajustar precios o preparar caja.

---

## 5. Reglas de negocio que afectan al cliente

- **El método es explícito.** Si el usuario elige "media móvil", se usa media móvil.
- **Un método inválido no se reemplaza en silencio.** Devuelve error.
- **La confianza máxima es 95%.** No hay "100% seguro".
- **La banda es fija (±15%)** en los métodos que la usan.
- **El horizonte es acotado:** 24 meses de historia y 12 de proyección.
- **No hay variables externas** (feriados, clima, promociones).
- **No hay escenarios** ("¿y si subo 10%?").

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **No es IA/ML** | Son métodos estadísticos clásicos, sin entrenamiento. |
| **Sin variables exógenas** | No incorpora feriados, clima ni promociones. |
| **Sin backtesting visible** | No hay pantalla de precisión histórica. |
| **Sin escenarios** | No simula cambios de precio o demanda. |
| **Horizonte acotado** | 12 meses de proyección; 24 de historia. |
| **Sin pronóstico de compras ni de caja** | Solo ventas, ingresos, demanda e inventario. |
| **Confianza fija** | No se ajusta por calidad del dato. |
| **Requiere BI** | Sin pack no hay pronósticos. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"Compro por intuición y me sobra o me falta mercadería."* → pronóstico de demanda.
- *"No sé cuánto voy a facturar el mes que viene."* → pronóstico de ingresos.
- *"Mi contador me pide un número y no lo tengo."* → proyección con método y confianza.
- *"No sé si la tendencia sube o baja."* → tendencia y comparación.

---

## 8. Ángulos de comunicación seguros

1. **"Anticipá la demanda con un método claro, no con intuición."**
2. **"Sabés cuánto podés vender el mes que viene, con un rango de confianza."**
3. **"Antes de comprar, mirá qué te va a faltar."**
4. **"El pronóstico dice qué método usó y cuánta confianza tiene."**
5. **"No es una bola de cristal: es una proyección con supuestos."**

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Inteligencia artificial / machine learning" | Son 4 métodos estadísticos. | "Pronósticos estadísticos." |
| "Aprende de tus datos" | No hay entrenamiento. | "Proyecta a partir de tu histórico." |
| "95% de acierto" | 95% es el techo de confianza declarada, no precisión. | "Confianza declarada de hasta 95%." |
| "Se ajusta solo a feriados/temporadas" | Solo si el método estacional lo infiere. | "Método estacional sobre la serie." |
| "Escenarios y simulación" | No existen. | "Proyección base." |
| "Pronóstico de compras y caja" | No existen. | "Ventas, ingresos, demanda e inventario." |

---

## 10. Prueba en demo

1. Abrir el dashboard de pronósticos.
2. Elegir ventas y comparar dos métodos.
3. Mostrar la tendencia y la banda de confianza.
4. Abrir demanda por producto y ordenar por riesgo.
5. Aclarar que no es IA ni una certeza.

**Qué no intentar:** escenarios, precisión histórica, pronóstico de caja.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Modelos | `business_management/models/forecast.go` |
| Repositorio | `business_management/internal/platform/postgres/analytics_forecast_repo.go` |
| Handler | `business_management/internal/analytics/http_forecast.go` |
| Rutas | `business_management/internal/analytics/http/routes.go:370-378` |
| Pantallas | `erp-webapp/src/pages/forecast/` |
| API | `erp-webapp/docs/api/business-intelligence/forecast-api.md` |
