# Inteligencia y control

> **Qué agrupa:** la capa que convierte la operación en decisiones (BI, reportes,
> pronósticos) y la que controla quién hace qué (auditoría, usuarios, roles y sucursales).
>
> **Módulos:** 5 · **Edición:** BI, reportes y pronósticos son **BI Premium**; auditoría y
> usuarios/sucursales son **Core**.
> **Madurez:** operativa, con límites claros en "tiempo real", IA y contabilidad.

---

## El relato de la familia

La operación genera datos. Esta familia los convierte en tres cosas:

1. **Visión:** ¿qué pasó y qué está pasando? (dashboard, analíticas).
2. **Predicción:** ¿qué va a pasar? (pronósticos).
3. **Control:** ¿quién lo hizo y quién puede hacerlo? (auditoría, roles).

```
OPERACIÓN ──► BI ──► DECISIÓN
    │           │
    │           ├─ Dashboard / ventas / compras / inventario / rentabilidad
    │           ├─ Reportes financieros y libros de IVA
    │           └─ Pronósticos
    │
    └────────► CONTROL
                ├─ Auditoría (quién hizo qué)
                └─ Usuarios / roles / sucursales (quién puede qué)
```

---

## Los módulos, en una línea cada uno

| Módulo | En una línea | Edición | Documento |
|:--|:--|:--|:--|
| BI y notificaciones | Tableros, analíticas y campana de alertas. | BI | [MOD-18](MOD-18-bi-y-notificaciones.md) |
| Reportes financieros | Resultado, caja, IVA y libros. | BI | [MOD-19](MOD-19-reportes-financieros.md) |
| Pronósticos | Ventas, ingresos, demanda e inventario en 4 métodos. | BI | [MOD-20](MOD-20-pronosticos.md) |
| Auditoría | Quién hizo qué, con exportación. | Core | [MOD-21](MOD-21-auditoria.md) |
| Usuarios, roles y sucursales | Acceso, permisos, sesiones y terminales. | Core | [MOD-22](MOD-22-usuarios-roles-y-sucursales.md) |

---

## Qué se puede prometer en conjunto

- **"Sabés qué se vendió, qué deja margen y qué está por faltar."**
- **"El dueño ve el consolidado; cada encargado, su local."**
- **"El cierre del mes tiene números, no una planilla armada a mano."**
- **"Podés anticipar demanda y ventas con un método declarado."**
- **"Sabés quién cambió un precio, anuló una venta o recibió mercadería."**
- **"Cortás el acceso de un empleado en el acto."**

## Qué NO se puede prometer en conjunto

- **"Tiempo real":** hay caché de 60 segundos; decir "al día".
- **"IA / machine learning":** los pronósticos son estadísticos.
- **"Contabilidad completa":** no hay asientos, balance ni mayor.
- **"Reemplaza al contador":** le entrega datos y libros.
- **"Alertas configurables":** umbrales fijos.
- **"Comparación entre sucursales":** hay vista por sucursal, no A/B directa.
- **"MFA / SSO / seguridad bancaria":** no existe.
- **"Sucursales y terminales ilimitadas":** dependen de la licencia y la edición.

---

## La demo de esta familia (8 minutos)

1. **Dashboard:** resumen y alertas (2 min).
2. **Ventas/rentabilidad:** producto y vendedor (2 min).
3. **Inventario:** stock muerto y ABC (1 min).
4. **Reportes:** P&L y libro de ventas (1 min).
5. **Pronóstico:** ventas con método y banda (1 min).
6. **Auditoría:** un cambio de precio y su rastro (1 min).

**Orden recomendado:** dashboard → ventas/rentabilidad → inventario → reportes → pronóstico →
auditoría. Dejar usuarios/roles para una demo de administración.

---

## Errores de contenido frecuentes en esta familia

| Error | Corrección |
|:--|:--|
| "Tiempo real" | Caché 60 s. |
| "IA/ML" | 4 métodos estadísticos. |
| "KPIs configurables" | Umbrales fijos. |
| "Contabilidad completa" | No existe. |
| "Reemplaza al contador" | Le entrega libros y reportes. |
| "Audita todo" | Solo escrituras. |
| "Seguridad bancaria / MFA" | No existe. |
| "Sucursales ilimitadas" | Cuota por licencia. |
