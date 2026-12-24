# Graph Report - erp-system  (2026-12-09)

## Corpus Check
- 87 files · ~193,480 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1403 nodes · 1469 edges · 85 communities (84 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a5fdb2b5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- 00-mapa-del-sistema.md
- PLAN — Órdenes guardadas en ventas y compras: autoguardado en servidor + menú superior (backend + frontend)
- MOD-19 · Reportes financieros y libros de IVA
- PLAN — Filtros avanzados del listado de productos (backend + frontend)
- PLAN_UNITS_V2_COMPLETACION — Unidades de medida: análisis de viabilidad y fases de completación
- PLAN: Pedidos de Mostrador — Carrito del Vendedor → Cobro en Caja
- 4. Fases
- 2. Los 12 ángulos de campaña
- PLAN: Catálogo del Vendedor — Productos sin Información Sensible
- 3. Claim library
- Marketing y producto — método para campañas verificables
- 00 · Mapa del sistema
- AGENTS.md — ERP System (Monorepo)
- PLAN — Precio por variante: herencia por defecto, excepción explícita (backend + frontend)
- PLAN — Auditoría de promociones de temporada: atribución sólida + filtro de campaña + historial de config
- PLAN: Monorol explícito, descuentos auditables y cuenta corriente de cliente
- GUIDE_TERMINALES_LOCAL — Alta de una terminal en el local
- RUNBOOK — Licencias BI Pack Premium (2026-10 · v2.5 cuota de sucursales · rutas unificadas ~/licencias)
- 04 · Guiones de demo y pruebas
- 05 · Checklist de veracidad y correcciones urgentes
- 3. Rubros: dolor → módulo → prueba → cuidado
- REQ_PRODUCTOS — Imágenes de producto y código QR
- MOD-03 · Presupuestos
- PLAN — Búsqueda de productos con variantes planas (variantes como productos independientes)
- PLAN — Promociones de temporada: descuento automático con vigencia (backend + frontend)
- GUIDE_HOSTING_NUBE — Opciones de alojamiento en la nube para el cliente
- REQ_BIPACK — Licenciamiento: BI Pack Premium
- ANÁLISIS_UUID_SKU_PRODUCTS — Identificadores de producto: viabilidad de UUID + SKU
- GUIDE_INSTALACION_NUEVO_CLIENTE — Instalar el ERP en un cliente nuevo
- MOD-18 · BI y centro de notificaciones
- 7. Endpoints backend — referencia completa (post-proxy)
- Diseño
- PLAN — Promociones: menú de tiers por campaña + acople desde la ficha de producto
- MOD-06 · Inventario y stock
- MOD-23 · Licenciamiento y ediciones
- MOD-24 · Instalación, respaldo y configuración
- Módulos del sistema — base de conocimiento de producto
- docs/ — Ingeniería de Requerimientos
- 07 · Brief de campaña y ejemplo completo
- MOD-05 · Caja
- MOD-13 · Precios, costos e impuestos
- MOD-15 · Facturación electrónica SIFEN
- MOD-22 · Usuarios, roles y sucursales
- 3. Hallazgos 🟠 — inconsistencias de contrato / bugs latentes
- 4. Hallazgos
- GUIDE_NAVEGADORES_CERTIFICADOS — El aviso de seguridad del navegador y la CA interna
- MOD-04 · Crédito y cuentas por cobrar
- MOD-09 · Compras y requisiciones
- MOD-17 · Unidades, conversiones y balanzas
- REQ_VENTAS — Venta de mostrador y pedidos (POS, crédito, anulación)
- 06 · Glosario y guía de marca
- REQ_DEPLOY — Distribución y despliegue on-premise (perfiles de instalación y crecimiento)
- GUIA_VENTAS — Qué decirle a un cliente para venderle el sistema
- 4. Hallazgos 🟡 — sutiles / deuda técnica
- FIX AJUSTES DE PRECIO VARIANT-AWARE + HISTORIAL DE PRECIOS — 2026-09-14
- GUIDE_INSTALACION_WINDOWS — Instalar el ERP en un cliente con Windows
- GUIDE_MIGRACION_DATOS_VIEJOS — Traer datos de una instalación vieja del ERP
- MOD-01 · Ventas y POS
- MOD-02 · Pedidos de mostrador
- MOD-08 · Reservas y agenda
- MOD-10 · Cuentas por pagar
- MOD-11 · Manufactura
- MOD-12 · Productos y catálogo
- MOD-14 · Monedas y medios de pago
- MOD-16 · Documentos e impresión
- PLAN — Analítica de Compras (backend + frontend)
- GUIDE_ENTORNO_DEV_WINDOWS — Entorno de desarrollo del ERP en Windows
- GUIDE_SUCURSAL_NUEVA — Conectar una sucursal por VPN
- EXEC_UUID_SKU_ULID — Ejecución del combo C+D (ULID + SKU universal)
- PLAN: Pedidos de Mostrador — FASE 5 (mejoras post-v1)
- GUIDE_PAQUETES_CLIENTE — Paquetes disponibles para el cliente
- Auditoría de Integración Frontend ↔ Backend (post-Refactor Hexagonal)
- FIX: Stock de productos por sucursal en búsqueda avanzada — 2026-09-23
- PLAN: Pedidos de Mostrador — FASE 5 ola 2 (ticket QR, métricas, stock en caja)
- GUIDE_MIGRACION_LAPTOP_A_SERVIDOR — Traslado completo de la instalación
- 6. Observaciones para la re-evaluación
- conductor/ (workspace-level)
- Inventario y abastecimiento
- 2. Hallazgos 🔴 — rompen funcionalidad en runtime
- PLAN_VENTAS_CREDITO_CUOTAS — Ventas a crédito con cuotas (RF-VEN-013..015)
- 1. Hallazgos del entorno / infraestructura de comunicación
- PLAN_UNITS — Conversiones de unidad por producto (BE + FE)
- docs/guides/ — Guías de instalación e implementación
- render-flyer.mjs

## God Nodes (most connected - your core abstractions)
1. `PLAN — Órdenes guardadas en ventas y compras: autoguardado en servidor + menú superior (backend + frontend)` - 20 edges
2. `7. Endpoints backend — referencia completa (post-proxy)` - 16 edges
3. `PLAN — Filtros avanzados del listado de productos (backend + frontend)` - 15 edges
4. `PLAN — Precio por variante: herencia por defecto, excepción explícita (backend + frontend)` - 13 edges
5. `PLAN_UNITS_V2_COMPLETACION — Unidades de medida: análisis de viabilidad y fases de completación` - 13 edges
6. `GUIDE_HOSTING_NUBE — Opciones de alojamiento en la nube para el cliente` - 13 edges
7. `2. Los 12 ángulos de campaña` - 13 edges
8. `REQ_BIPACK — Licenciamiento: BI Pack Premium` - 13 edges
9. `REQ_DEPLOY — Distribución y despliegue on-premise (perfiles de instalación y crecimiento)` - 13 edges
10. `REQ_VENTAS — Venta de mostrador y pedidos (POS, crédito, anulación)` - 13 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (85 total, 1 thin omitted)

### Community 0 - "00-mapa-del-sistema.md"
Cohesion: 0.07
Nodes (21): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+13 more)

### Community 1 - "PLAN — Órdenes guardadas en ventas y compras: autoguardado en servidor + menú superior (backend + frontend)"
Cohesion: 0.04
Nodes (44): 0. Resumen, 10. Cambios en el backend, 11. Fases, tareas y gates, 12.1 Backend (`testify`, table-driven, mocks por puerto), 12.2 Frontend (diseño único de `PLAN_TEST_DESIGN_FRONTEND.md`), 12.3 Smoke de aceptación (con backend vivo y JWT de dev), 12. Tests, 13. Riesgos y mitigaciones (+36 more)

### Community 2 - "MOD-19 · Reportes financieros y libros de IVA"
Cohesion: 0.04
Nodes (43): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+35 more)

### Community 3 - "PLAN — Filtros avanzados del listado de productos (backend + frontend)"
Cohesion: 0.06
Nodes (35): 0. Resumen, 10. Riesgos y mitigaciones, 11. Fuera de alcance (explícito), 12. Decisiones del owner — RESUELTAS (2026-11-23), 13. Registro, 1. Objetivo, 2.1 Frontend, 2.2 Backend (+27 more)

### Community 4 - "PLAN_UNITS_V2_COMPLETACION — Unidades de medida: análisis de viabilidad y fases de completación"
Cohesion: 0.06
Nodes (35): 10. Cierre — reparos de auditoría ejecutados (2026-10-03), 11.1 Propósito y arquitectura actual, 11.2 Hallazgos de la revisión (verificados), 11.3 F6 rediseñado, 11.4 Puntos de decisión del owner (bloquean F6.2, no F6.0/F6.1), 11.5 Registro de ejecución F6.0 + F6.1 + F6.3 (2026-10-04), 11.6 F6.2 — Reconstrucción FE ejecutada (2026-10-04, BE `69c1f60`, FE `ee914cb`), 11. F6 — Manufactura: revisión de diseño y alcance rediseñado (2026-10-03) (+27 more)

### Community 5 - "PLAN: Pedidos de Mostrador — Carrito del Vendedor → Cobro en Caja"
Cohesion: 0.07
Nodes (26): 1.1 Flujo de facto hoy (y por qué no alcanza), 1.2 Flujo objetivo, 1. Problema y objetivo, 2. Estado actual verificado (referencia), 3.1 Entidad nueva `counter_orders` (NO reutilizar presupuestos), 3.2 Ciclo de vida y concurrencia, 3.3 Precios y stock: resolver al leer, no snapshot, 3.4 Sucursal (+18 more)

### Community 6 - "4. Fases"
Cohesion: 0.08
Nodes (25): 1. Objetivo, 2.1 Backend — todo `internal/analytics`, un solo choke point, 2.2 Frontend — bloques contiguos ya delimitados, 2. Inventario de la superficie BI (lo que se licencia), 3. Decisiones de diseño (ADR), 4. Fases, 5. Riesgos y mitigaciones, 6. Registro de progreso (+17 more)

### Community 7 - "2. Los 12 ángulos de campaña"
Cohesion: 0.08
Nodes (26): 03 · Ángulos de campaña, formatos y canales, 1. Embudo y objetivos, 2.10 "La compra de memoria" — compras, 2.11 "Los datos quedan en tu negocio" — on-premise, 2.12 "Sin mensualidad" — modelo, 2.1 "¿Cuánto vendiste hoy?" — control diario, 2.2 "El stock de cada local" — multi-sucursal, 2.3 "El cuaderno de deudas" — cobranzas (+18 more)

### Community 8 - "PLAN: Catálogo del Vendedor — Productos sin Información Sensible"
Cohesion: 0.08
Nodes (24): 1. Problema y objetivo, 2. Estado actual verificado (referencia), 3.1 Permiso nuevo `products:cost` (visibilidad de costo/margen/proveedor), 3.2 Strip server-side post-cache (la garantía real), 3.3 Nueva UI: `/catalogo` (Catálogo comercial), 3.4 Re-gating de las páginas de gestión (el vendedor no las ve), 3. Decisiones de diseño, 4. Mejoras propuestas (+16 more)

### Community 9 - "3. Claim library"
Cohesion: 0.08
Nodes (24): 02 · Mensajes y claims verificables, 1. Arquitectura de mensaje, 2. La fórmula del claim, 3. Claim library, 4. Claims que siempre llevan condición, 5. Lista maestra de prohibidos, 6. Cómo responder objeciones con verdad, 7. Control de calidad del claim (+16 more)

### Community 10 - "Marketing y producto — método para campañas verificables"
Cohesion: 0.08
Nodes (24): 1. El flujo de trabajo (de la idea a la pieza), 2. Documentos de este directorio, 3. Las cinco decisiones de mensaje (no negociables), 4. Anatomía de una pieza que convierte, 5. Reglas de evidencia, 6. Qué se mide (y qué no se promete), 7. Roles del equipo, 8. Errores que este manual busca evitar (+16 more)

### Community 11 - "00 · Mapa del sistema"
Cohesion: 0.08
Nodes (24): 00 · Mapa del sistema, 1. Qué es (y qué no es), 2. Las dos ediciones (y la prueba), 3.1 Operación comercial — *el mostrador y la cobranza*, 3.2 Inventario y abastecimiento — *qué hay, qué falta y qué se produce*, 3.3 Catálogo y fiscal — *qué se vende y cómo se factura*, 3.4 Inteligencia y control — *decidir con datos y controlar quién hizo qué*, 3.5 Plataforma — *cómo se entrega y se opera* (+16 more)

### Community 12 - "AGENTS.md — ERP System (Monorepo)"
Cohesion: 0.09
Nodes (22): AGENTS.md — ERP System (Monorepo), Arquitectura Backend — Migración en Curso, Arquitectura Frontend — Migración en Curso, Arquitectura Objetivo (por contexto acotado migrado), Comandos CLI, Convenciones Backend (Go), Convenciones Frontend (React), Estado de la Migración (+14 more)

### Community 13 - "PLAN — Precio por variante: herencia por defecto, excepción explícita (backend + frontend)"
Cohesion: 0.09
Nodes (22): 0. Resumen, 10. Pendientes del owner, 11. Registro, 1. Objetivo, 2.1 Cinco reglas de precio para la misma pregunta, 2.2 Creación y ajuste, 2.3 Compras (origen de la decisión D2), 2.4 Datos de desarrollo (solo lectura, base local) (+14 more)

### Community 14 - "PLAN — Auditoría de promociones de temporada: atribución sólida + filtro de campaña + historial de config"
Cohesion: 0.10
Nodes (20): 0. Resumen, 1. Decisiones, 2.1 Migración (`make migrate-create`), 2.2 Contexto `internal/sale/`, 2.3 Contexto `internal/promotion/`, 2.4 Reporte de descuentos (`internal/analytics/` + adaptador), 2.5 Lo que NO cambia, 2. Backend (`business_management`) (+12 more)

### Community 15 - "PLAN: Monorol explícito, descuentos auditables y cuenta corriente de cliente"
Cohesion: 0.10
Nodes (20): 1. Hallazgos (estado actual, con evidencia), 2. Decisiones de diseño, 3. Fases y tareas, 4. Riesgos y mitigaciones, 5. Orden de ejecución recomendado, 6. Registro de implementación (2026-09-09), Commits (repos separados, ambos en `dev`), D1 (H1) — Mono-rol por constraint de DB (recomendado), no rol primario (+12 more)

### Community 16 - "GUIDE_TERMINALES_LOCAL — Alta de una terminal en el local"
Cohesion: 0.10
Nodes (21): 1. Ficha, 2. La idea en una frase, 3.1 Requisitos de la máquina, 3.2 Confiar en la CA interna, 3.3 Acceso y usuario, 3.4 Registro en el sistema (código de vinculación), 3.5 Checklist final por terminal, 3. Alta de una terminal nueva (por cada máquina) (+13 more)

### Community 17 - "RUNBOOK — Licencias BI Pack Premium (2026-10 · v2.5 cuota de sucursales · rutas unificadas ~/licencias)"
Cohesion: 0.10
Nodes (21): 1. Modelo en 60 segundos, 2. Emisión (máquina del VENDEDOR — la clave privada jamás viaja), 2c. Cargar licencia + clave en el bundle (flujo normal — autodetección), 3. Instalación (servidor del CLIENTE), 4. Renovación, 4b. Activación / rescate web (v2.0 — post-evaluación o post-venta), 4c. Sucursales — pasos por situación (v2.5 — RN-BIPACK-12), 5. Revocación / baja del pack (+13 more)

### Community 18 - "04 · Guiones de demo y pruebas"
Cohesion: 0.10
Nodes (21): 04 · Guiones de demo y pruebas, 10. Fuentes de la demo, 1. Antes de la demo: preparación, 2. Demo de 20 minutos (ruta de oro), 3. Demo de 5 minutos (feria/WhatsApp), 4. Variantes por rubro (5 minutos), 5. Demo de 90 segundos (video/reel), 6. Checklist de capturas (para landing/flyer) (+13 more)

### Community 19 - "05 · Checklist de veracidad y correcciones urgentes"
Cohesion: 0.10
Nodes (21): 05 · Checklist de veracidad y correcciones urgentes, 1. Checklist antes de publicar (obligatorio), 2. Lista de palabras y frases de alerta, 3.1 `docs/sales/GUIA_VENTAS.md`, 3.2 `docs/sales/assets/flyer_promocional.html`, 3.3 `web-project/erp-website`, 3.4 `web-project/marketing`, 3.5 `docs/requirements/REQ_VENTAS.md` (+13 more)

### Community 20 - "3. Rubros: dolor → módulo → prueba → cuidado"
Cohesion: 0.10
Nodes (20): 01 · Audiencias, rubros y dolores, 1. Cliente ideal (ICP), 2. Roles en la compra, 3.1 Ferretería / corralón, 3.2 Farmacia, 3.3 Supermercado / autoservicio, 3.4 Autorepuestos, 3.5 Taller mecánico (+12 more)

### Community 21 - "REQ_PRODUCTOS — Imágenes de producto y código QR"
Cohesion: 0.10
Nodes (19): 1. Objetivo, 2. Requerimientos funcionales, 3. Reglas de negocio, 4. Fuera de alcance (v1), 5. Contrato HTTP, 6. Filtros avanzados del listado de productos (v1.1), 7. Promociones de temporada (v1.10; tiers y acople desde ficha en v1.11; alcance NONE en v1.12), 8. Búsqueda tolerante a errores de tipeo (v1.16) (+11 more)

### Community 22 - "MOD-03 · Presupuestos"
Cohesion: 0.10
Nodes (19): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+11 more)

### Community 23 - "PLAN — Búsqueda de productos con variantes planas (variantes como productos independientes)"
Cohesion: 0.11
Nodes (17): 1. Veredicto de factibilidad, 2.1 Backend — búsqueda, 2.2 Frontend — los 4 pickers, 2. Estado actual (evidencia verificada), 3.1 Decisión central: extender `POST /products/search/advanced` con `granularity`, 3.2 Fila "unidad vendible" (`granularity: "variant"`), 3.3 Matching del término (la mejora de UX central), 3.4 Filtros, orden y facetas (+9 more)

### Community 24 - "PLAN — Promociones de temporada: descuento automático con vigencia (backend + frontend)"
Cohesion: 0.11
Nodes (17): 0. Resumen, 1. Decisiones (owner no respondió → defaults recomendados, cambiables), 2.1 Migración (`make migrate-create` → `database/migrations/<ts>_create_promotions.{up,down}.sql`), 2.2 Contexto `internal/promotion/` (plantilla `internal/savedorder/`), 2.3 Enriquecimiento de búsqueda (puerto opcional en catalog + bridge en wiring), 2.4 Gate de venta (`internal/sale/sale_service.go`), 2.5 Lo que NO cambia, 2. Backend (`business_management`) (+9 more)

### Community 25 - "GUIDE_HOSTING_NUBE — Opciones de alojamiento en la nube para el cliente"
Cohesion: 0.11
Nodes (18): 10. Qué falta para ofrecer esta modalidad (pendiente), 11. Fuentes (investigación sep-2026), 12. Historia de cambios, 1. Ficha, 2. Qué significa "llevar el sistema a la nube" (para todos), 3. Qué cambia y qué no cambia, 4. Qué necesita el sistema (dimensionamiento), 5. La latencia importa: elegir región São Paulo (+10 more)

### Community 26 - "REQ_BIPACK — Licenciamiento: BI Pack Premium"
Cohesion: 0.11
Nodes (18): 10. Glosario, 11. Trazabilidad, 12. Historia de cambios, 1. Ficha, 2. Resumen ejecutivo (para todos), 3.1 Las dos ediciones, 3.2 La licencia es como un candado con llave única, 3.3 Estados de la instalación (v2.0) (+10 more)

### Community 27 - "ANÁLISIS_UUID_SKU_PRODUCTS — Identificadores de producto: viabilidad de UUID + SKU"
Cohesion: 0.12
Nodes (16): 1. Resumen ejecutivo, 2.1 Esquema DB, 2.2 Backend Go, 2.3 Frontend, 2. Línea base: cómo está cableado hoy (verificado 2026-09-30), 3. Qué problema resolvería cada pieza de "UUID + SKU", 4. Opciones evaluadas, 5. Impacto por módulo (si se ejecutara A o B) (+8 more)

### Community 28 - "GUIDE_INSTALACION_NUEVO_CLIENTE — Instalar el ERP en un cliente nuevo"
Cohesion: 0.12
Nodes (17): 10. Historia de cambios, 1. Ficha, 2.1 Cargar licencia + clave pública en el bundle (lado vendedor), 2. Qué necesitás, 3. El bundle: qué es y cómo verificarlo, 4. Elegir perfil, 5. Instalar, 6. Post-instalación (orden obligatorio) (+9 more)

### Community 29 - "MOD-18 · BI y centro de notificaciones"
Cohesion: 0.12
Nodes (17): 10. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3.1 Dashboard, 3.2 Analítica de ventas, 3.3 Analítica de compras, 3.4 Analítica de inventario y rentabilidad, 3.5 Carteras (CxC/CxP) (+9 more)

### Community 30 - "7. Endpoints backend — referencia completa (post-proxy)"
Cohesion: 0.12
Nodes (16): 7. Endpoints backend — referencia completa (post-proxy), Analytics/BI (~140 endpoints, todos GET salvo export), Brand, Catalog, Category, Currency, Health, Identity (+8 more)

### Community 31 - "Diseño"
Cohesion: 0.12
Nodes (15): BE, BE — documents (saldo pendiente), Diseño, Extensión 2026-10-01 — Impresión de presupuestos (ticket + PDF), FE, FE — detalle de venta (no fiscales), FE — fix print historial de cobros, FE — modal de éxito con impresión (wizard) (+7 more)

### Community 32 - "PLAN — Promociones: menú de tiers por campaña + acople desde la ficha de producto"
Cohesion: 0.12
Nodes (15): 0. Resumen, 1. Decisiones, 2.1 Migración (`make migrate-create`), 2.2 Contexto `internal/promotion/`, 2.3 Adaptador `internal/platform/postgres/promotion_repo.go`, 2.4 Lo que NO cambia, 2. Backend (`business_management`), 3.1 `features/promotions` + `domain/promotions` (+7 more)

### Community 33 - "MOD-06 · Inventario y stock"
Cohesion: 0.12
Nodes (16): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+8 more)

### Community 34 - "MOD-23 · Licenciamiento y ediciones"
Cohesion: 0.12
Nodes (16): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+8 more)

### Community 35 - "MOD-24 · Instalación, respaldo y configuración"
Cohesion: 0.12
Nodes (16): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+8 more)

### Community 36 - "Módulos del sistema — base de conocimiento de producto"
Cohesion: 0.12
Nodes (16): 1. Para qué sirve este directorio, 2. Cómo leerlo (según tu rol), 3. Reglas de veracidad (obligatorias), 4. Estructura, 5. Plantilla de cada `MOD-xx`, 6. Cómo mantenerlo, 7. Relación con el material comercial existente, 8. Registro de cambios (+8 more)

### Community 37 - "docs/ — Ingeniería de Requerimientos"
Cohesion: 0.12
Nodes (16): Convenciones, Convenciones de las fichas de producto (en `modules/`), Convenciones de las guías (en `guides/`), Convenciones del método de campaña (en `marketing/`), Cuándo se crea un documento, docs/ — Ingeniería de Requerimientos, Estados (del documento y de cada requerimiento), Estructura obligatoria de cada REQ (en `requirements/`) (+8 more)

### Community 38 - "07 · Brief de campaña y ejemplo completo"
Cohesion: 0.13
Nodes (15): 07 · Brief de campaña y ejemplo completo, 1. Plantilla de brief (copiar y completar), 2. Ejemplo resuelto: ferretería multi-sucursal, 3. Ejemplo corto: farmacia (caja + stock), 4. Ejemplo de lo que NO se hace, 5. Producción de la pieza (checklist), 6. Medición, 7. Fuentes (+7 more)

### Community 39 - "MOD-05 · Caja"
Cohesion: 0.13
Nodes (15): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+7 more)

### Community 40 - "MOD-13 · Precios, costos e impuestos"
Cohesion: 0.13
Nodes (15): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+7 more)

### Community 41 - "MOD-15 · Facturación electrónica SIFEN"
Cohesion: 0.13
Nodes (15): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+7 more)

### Community 42 - "MOD-22 · Usuarios, roles y sucursales"
Cohesion: 0.13
Nodes (15): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+7 more)

### Community 43 - "3. Hallazgos 🟠 — inconsistencias de contrato / bugs latentes"
Cohesion: 0.14
Nodes (14): 3.10 `purchasePaymentService.getPaymentHistory` devuelve siempre `[]`, 3.1 Cinco formatos de envoltorio de lista distintos en el backend, 3.2 Dos servicios frontend compiten por la misma operación (purchase), 3.3 Cuatro paths distintos para "categorías", 3.4 Tres paths distintos para "clientes" y dos para "proveedores", 3.5 `payment/process` (sale) — el contrato correcto, 3.6 Casing conflictivo en tipos duplicados, 3.7 Trailing slashes inconsistentes (Gorilla Mux los distingue) (+6 more)

### Community 44 - "4. Hallazgos"
Cohesion: 0.14
Nodes (13): 1. Resumen ejecutivo, 2. Gates re-ejecutados (2026-10-03), 3. Verificación en vivo de la DB dev, 4. Hallazgos, 5. Recomendación, 🔴 A1 (ACTIVO) — `GET /manual_adjustment/{page}/{pageSize}` devuelve 500 con filas fraccionales, 🟠 A2 — ajustes manuales siguen tratando la cantidad como `int` en Go/HTTP, 🟠 A3 (FE) — gating decimal no enforceado en movimientos de stock (+5 more)

### Community 45 - "GUIDE_NAVEGADORES_CERTIFICADOS — El aviso de seguridad del navegador y la CA interna"
Cohesion: 0.14
Nodes (14): 1. Ficha, 2. La idea en una frase, 3. Por qué pasa: los tres escenarios, 4. Qué almacén lee cada navegador, 5.1 Chrome (Windows y Linux), 5.2 Edge, 5.3 Brave, 5.4 Firefox (el caso que advierte aunque la CA esté en el sistema) (+6 more)

### Community 46 - "MOD-04 · Crédito y cuentas por cobrar"
Cohesion: 0.14
Nodes (14): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+6 more)

### Community 47 - "MOD-09 · Compras y requisiciones"
Cohesion: 0.14
Nodes (14): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+6 more)

### Community 48 - "MOD-17 · Unidades, conversiones y balanzas"
Cohesion: 0.14
Nodes (14): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+6 more)

### Community 49 - "REQ_VENTAS — Venta de mostrador y pedidos (POS, crédito, anulación)"
Cohesion: 0.14
Nodes (13): 10. Glosario, 11. Trazabilidad, 12. Historia de cambios, 1. Ficha, 2. Resumen ejecutivo (para todos), 3. Cómo funciona — guía no técnica, 4. Alcance, 5. Actores (+5 more)

### Community 51 - "06 · Glosario y guía de marca"
Cohesion: 0.15
Nodes (13): 06 · Glosario y guía de marca, 10. Fuente de verdad, 1. Nombre y arquitectura de marca, 2. Cómo se nombra el producto (y cómo no), 3. Glosario de producto, 4. Tono de voz, 5. Palabras y frases a evitar, 6. Números y unidades (+5 more)

### Community 52 - "REQ_DEPLOY — Distribución y despliegue on-premise (perfiles de instalación y crecimiento)"
Cohesion: 0.15
Nodes (13): 10. Glosario, 11. Trazabilidad, 12. Historia de cambios, 1. Ficha, 2. Resumen ejecutivo (para todos), 3. Cómo funciona — guía no técnica, 4. Alcance, 5. Actores (+5 more)

### Community 53 - "GUIA_VENTAS — Qué decirle a un cliente para venderle el sistema"
Cohesion: 0.15
Nodes (13): 10. Checklist antes de la primera reunión, 11. Roadmap honesto (cómo presentarlo sin prometer), 12. Historia de cambios, 1. Ficha, 2. Posicionamiento (la regla de oro), 3. Elevator pitch (30 segundos, para decir literal), 4. Para quién es (perfil ideal), 5. Qué vender: los módulos en lenguaje de cliente (+5 more)

### Community 54 - "4. Hallazgos 🟡 — sutiles / deuda técnica"
Cohesion: 0.17
Nodes (12): 4.10 🟡 Forecast dual-mount, 4.11 🟡 Hardcodes en servicios, 4.1 🟠 Category se serializa en PascalCase (bug de contrato), 4.2 🟡 Currency: respuesta inconsistente dentro del mismo endpoint, 4.3 🟡 Tax: `effective_start` string en request, `time.Time` en response, 4.4 🟡 `currency_code` alias duplicado (deuda de back-compat), 4.5 🟡 `UpdateProductRequest.state` no es puntero, 4.6 🟡 Shapes de error distintos (4 variantes) (+4 more)

### Community 55 - "FIX AJUSTES DE PRECIO VARIANT-AWARE + HISTORIAL DE PRECIOS — 2026-09-14"
Cohesion: 0.17
Nodes (11): Bug 1 — ajuste de variante caía al padre, Bug 2 — historial incompleto, Causas raíz, Causas raíz (los filtros nunca llegaron a la API), Deuda / notas, FIX AJUSTES DE PRECIO VARIANT-AWARE + HISTORIAL DE PRECIOS — 2026-09-14, Fixes, Fixes (+3 more)

### Community 56 - "GUIDE_INSTALACION_WINDOWS — Instalar el ERP en un cliente con Windows"
Cohesion: 0.17
Nodes (12): 10. Historia de cambios, 1. Ficha, 2. Para qué sirve (y para qué no), 3. Qué necesitás, 4. Fase 0 — Preparar la máquina Windows (una vez, con internet), 5. Fase 1 — Instalar el ERP (offline, desde el pendrive), 6. Cómo funciona por dentro (para soporte), 7. Backup diario en Windows (Programador de tareas) (+4 more)

### Community 57 - "GUIDE_MIGRACION_DATOS_VIEJOS — Traer datos de una instalación vieja del ERP"
Cohesion: 0.17
Nodes (12): 1. Ficha, 2. Para qué sirve (y para qué NO), 3. Las dos eras de esquema (qué se va a encontrar), 4.1 Exportar desde la máquina vieja, 4.2 Importar en la instalación nueva, 4.3 Verificar y limpiar, 4. Flujo A — solo clientes y proveedores (lo típico al empezar de cero), 5. Flujo B — migración COMPLETA de la época vieja (+4 more)

### Community 58 - "MOD-01 · Ventas y POS"
Cohesion: 0.17
Nodes (12): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+4 more)

### Community 59 - "MOD-02 · Pedidos de mostrador"
Cohesion: 0.17
Nodes (12): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+4 more)

### Community 60 - "MOD-08 · Reservas y agenda"
Cohesion: 0.17
Nodes (12): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+4 more)

### Community 61 - "MOD-10 · Cuentas por pagar"
Cohesion: 0.17
Nodes (12): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+4 more)

### Community 62 - "MOD-11 · Manufactura"
Cohesion: 0.17
Nodes (12): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+4 more)

### Community 63 - "MOD-12 · Productos y catálogo"
Cohesion: 0.17
Nodes (12): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+4 more)

### Community 64 - "MOD-14 · Monedas y medios de pago"
Cohesion: 0.17
Nodes (12): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+4 more)

### Community 65 - "MOD-16 · Documentos e impresión"
Cohesion: 0.17
Nodes (12): 10. Prueba en demo, 11. Evidencia y mantenimiento, 1. Qué es y para qué sirve, 2. Quién lo usa y cuándo, 3. Capacidades verificadas, 4. Cómo se ve en la práctica, 5. Reglas de negocio que afectan al cliente, 6. Límites y lo que NO hace (+4 more)

### Community 66 - "PLAN — Analítica de Compras (backend + frontend)"
Cohesion: 0.18
Nodes (10): 1. Objetivo y contexto, 2. Decisiones de borde (aplicadas), 3. Contrato BE (19 rutas GET nuevas, subrouter `/purchase-analytics`), 4. Pantallas FE (nav "Analítica de Compras": 2 → 7 hojas), 5. Estado de ejecución (2026-10-22) — CERRADO, 6. Versionado, Backend (commits `dev`: 56778c0 + 92574c3), Deuda declarada (+2 more)

### Community 67 - "GUIDE_ENTORNO_DEV_WINDOWS — Entorno de desarrollo del ERP en Windows"
Cohesion: 0.18
Nodes (10): 1. Ficha, 2. Requisitos de la máquina, 3. Loop de desarrollo nativo (el de todos los días), 4. Docker Desktop + WSL2, 5. Docker con perfil `laptop` (stack completo sin instalar Go/Node), 6. PostgreSQL nativo en Windows + Docker, 7. PostgreSQL dentro de WSL, 8. Problemas conocidos (verificados) (+2 more)

### Community 68 - "GUIDE_SUCURSAL_NUEVA — Conectar una sucursal por VPN"
Cohesion: 0.18
Nodes (11): 1. Ficha, 2. La idea en una frase, 3.1 En el servidor central (una vez), 3.2 Claves pre-aprobadas para las sucursales, 3.3 Verificar la red, 3. Red: Tailscale con una tailnet por cliente, 4. Alta de la sucursal en el ERP, 5. Verificación final (checklist) (+3 more)

### Community 69 - "EXEC_UUID_SKU_ULID — Ejecución del combo C+D (ULID + SKU universal)"
Cohesion: 0.20
Nodes (9): 1. Resumen, 2. Decisión de modelo (la que el análisis dejaba al owner), 3. Qué cambió (BE), 4. Qué cambió (FE), 5. Verificación (gates + smoke), 6. Deuda y diferidos (explícitos), 7. Gotchas para el futuro, 8. Auditoría independiente (2026-10-01) (+1 more)

### Community 70 - "PLAN: Pedidos de Mostrador — FASE 5 (mejoras post-v1)"
Cohesion: 0.20
Nodes (9): 0. Alcance elegido, 1. 5A — Auto-expiración TTL (backend), 2. 5B — Convert atómico in-tx (backend), 3. Gates, 4. Riesgos, Frontend, Frontend (mínimo), PLAN: Pedidos de Mostrador — FASE 5 (mejoras post-v1) (+1 more)

### Community 71 - "GUIDE_PAQUETES_CLIENTE — Paquetes disponibles para el cliente"
Cohesion: 0.20
Nodes (10): 1. Ficha, 2. Los paquetes en una tabla, 3.1 Evaluación (sin licencia), 3.2 ERP Core (licencia sin BI), 3.3 ERP Core + BI Premium, 3. Cómo funciona cada paquete, 4. Cómo se activa o cambia de paquete, 5. Preguntas frecuentes (+2 more)

### Community 72 - "Auditoría de Integración Frontend ↔ Backend (post-Refactor Hexagonal)"
Cohesion: 0.22
Nodes (8): 0. Estado real de la migración (discrepancia con AGENTS.md), 5. Mapeo de contextos — referencia rápida, 8. Glosario de archivos clave (referencia rápida), 9. Próximos pasos sugeridos (no es plan, es opciones), Auditoría de Integración Frontend ↔ Backend (post-Refactor Hexagonal), Backend, Cómo leer este documento, Frontend

### Community 73 - "FIX: Stock de productos por sucursal en búsqueda avanzada — 2026-09-23"
Cohesion: 0.22
Nodes (8): 1. Backend — el handler descartaba la sucursal (causa principal), 2. Frontend — la página productos no refetcheaba al cambiar sucursal, 3. Bugs hermanos: la selección de sucursal se revertía sola, Archivos, Causa raíz (2 capas + 3 bugs hermanos), Deuda observada (no bloqueante, documentada), FIX: Stock de productos por sucursal en búsqueda avanzada — 2026-09-23, Verificación

### Community 74 - "PLAN: Pedidos de Mostrador — FASE 5 ola 2 (ticket QR, métricas, stock en caja)"
Cohesion: 0.22
Nodes (8): 0. Decisiones del owner (2026-09-13), 1. Ticket QR del pedido (FE, render local), 2. Métricas de pedidos (BE + FE), 3. Stock visible en caja, 4. Gates y tests, Cómo se maneja hoy el stock en caja (revisado, §"revisar como se maneja eso"), PLAN: Pedidos de Mostrador — FASE 5 ola 2 (ticket QR, métricas, stock en caja), Registro de implementación (2026-09-13)

### Community 75 - "GUIDE_MIGRACION_LAPTOP_A_SERVIDOR — Traslado completo de la instalación"
Cohesion: 0.22
Nodes (9): 1. Ficha, 2. La idea en una frase, 3. Antes de empezar, 4. Ejecutar (un solo comando, o paso a paso), 5. Verificación en el servidor (antes de tocar la laptop), 6. Baja de la laptop (solo después de verificar todo), 7. Rollback, 8. Historia de cambios (+1 more)

### Community 76 - "6. Observaciones para la re-evaluación"
Cohesion: 0.25
Nodes (8): 6.1 La "normalización defensiva" del frontend es métrica de deuda backend, 6.2 El refactor hexagonal cerró la deuda estructural, no la de contrato, 6.3 Hay dos capas de servicios frontend compitiendo, 6.4 El `(apiClient as any)` esconde bugs de tipo, 6.5 Hay endpoints "confirmados inexistentes" que quizá sí se usan en la UI, 6.6 Order de resolución de ambigüedades para no ahogarse, 6.7 Tests E2E como red de seguridad, 6. Observaciones para la re-evaluación

### Community 77 - "conductor/ (workspace-level)"
Cohesion: 0.25
Nodes (7): conductor/ (workspace-level), Contenido, Convención de limpieza, Planes cerrados (en git history), REQ_BIPACK v2.0 — Evaluación (trial 90 días) + bloqueo total + rescate web (2026-09-28), REQ_BIPACK v2.1 — Correcciones de auditoría de la v2.0 (2026-09-29), REQ_BIPACK v2.2 — Límite de terminales por sucursal sin pack Premium (2026-09-29)

### Community 78 - "Inventario y abastecimiento"
Cohesion: 0.25
Nodes (8): El relato de la familia, Errores de contenido frecuentes en esta familia, Inventario y abastecimiento, La demo de esta familia (8 minutos), ⚠️ Las dos correcciones críticas de esta familia, Los módulos, en una línea cada uno, Qué NO se puede prometer en conjunto, Qué se puede prometer en conjunto

### Community 79 - "2. Hallazgos 🔴 — rompen funcionalidad en runtime"
Cohesion: 0.29
Nodes (7): 2.1 Endpoints invocados por el frontend que NO existen en el backend, 2.2 Método del cliente API inexistente, invocado desde un store, 2.3 Fachada `apiService` con métodos que delegan a métodos inexistentes, 2.4 `brandService` envía camelCase sin transformar, 2. Hallazgos 🔴 — rompen funcionalidad en runtime, Contexto PURCHASE, Contexto SALE

### Community 80 - "PLAN_VENTAS_CREDITO_CUOTAS — Ventas a crédito con cuotas (RF-VEN-013..015)"
Cohesion: 0.29
Nodes (6): Decisión de negocio, Frontend, Fuera de alcance (explícito), Pilares de la implementación (BE), PLAN_VENTAS_CREDITO_CUOTAS — Ventas a crédito con cuotas (RF-VEN-013..015), Verificación

### Community 81 - "1. Hallazgos del entorno / infraestructura de comunicación"
Cohesion: 0.40
Nodes (5): 1.1 ⚪ El proxy reescribe `/api/` → `/` — hay DOS familias de rutas en el backend, 1.2 ⚪ No hay `/api/v1` como prefijo global en el backend, 1.3 ⚪ Autenticación con headers custom (no solo JWT), 1.4 ⚪ Refresh de token duplicado, 1. Hallazgos del entorno / infraestructura de comunicación

### Community 82 - "PLAN_UNITS — Conversiones de unidad por producto (BE + FE)"
Cohesion: 0.40
Nodes (4): Deuda registrada, PLAN_UNITS — Conversiones de unidad por producto (BE + FE), Qué se ejecutó, Verificación

### Community 83 - "docs/guides/ — Guías de instalación e implementación"
Cohesion: 0.67
Nodes (3): docs/guides/ — Guías de instalación e implementación, Historia de cambios, Índice de guías

## Knowledge Gaps
- **1110 isolated node(s):** `height`, `Estructura del Proyecto`, `Tech Stack`, `Arquitectura Objetivo (por contexto acotado migrado)`, `Estado de la Migración` (+1105 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `docs/ — Ingeniería de Requerimientos` connect `docs/ — Ingeniería de Requerimientos` to `00-mapa-del-sistema.md`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Why does `03 · Ángulos de campaña, formatos y canales` connect `2. Los 12 ángulos de campaña` to `00-mapa-del-sistema.md`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **What connects `height`, `Estructura del Proyecto`, `Tech Stack` to the rest of the system?**
  _1110 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `00-mapa-del-sistema.md` be split into smaller, more focused modules?**
  _Cohesion score 0.06746031746031746 - nodes in this community are weakly interconnected._
- **Should `PLAN — Órdenes guardadas en ventas y compras: autoguardado en servidor + menú superior (backend + frontend)` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
- **Should `MOD-19 · Reportes financieros y libros de IVA` be split into smaller, more focused modules?**
  _Cohesion score 0.04318936877076412 - nodes in this community are weakly interconnected._
- **Should `PLAN — Filtros avanzados del listado de productos (backend + frontend)` be split into smaller, more focused modules?**
  _Cohesion score 0.05555555555555555 - nodes in this community are weakly interconnected._