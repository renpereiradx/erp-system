# MOD-12 · Productos y catálogo

> **En una frase:** cada producto vive en una ficha con SKU, variantes, imagen, precio por
> unidad y etiqueta QR; el vendedor lo encuentra y lo cobra sin buscar en planillas.
>
> **Edición:** Core · **Madurez:** Operativo (variantes: una por una)
> **Rutas:** `/productos`, `/catalogo` · **Permisos:** `products:read`, `products:write`,
> `products:cost` (costos)
> **Evidencia principal:** `business_management/internal/catalog/`,
> `docs/requirements/REQ_PRODUCTOS.md`, `erp-webapp/src/features/products/`

---

## 1. Qué es y para qué sirve

Es el catálogo maestro. Define **qué se vende**, cómo se identifica (SKU/código de barras),
cómo se agrupa (categoría, marca, etiquetas), cómo varía (talle, color) y a qué precio.

El catálogo alimenta el POS, la búsqueda del vendedor, las compras, el inventario y la
facturación. Si un producto no está bien cargado, todo lo demás arrastra el error.

---

## 2. Quién lo usa y cuándo

| Persona | Uso típico |
|:--|:--|
| Dueño / encargado | Carga y mantiene el catálogo, precios e imágenes. |
| Vendedor / cajero | Consulta el catálogo comercial y busca productos. |
| Depósito | Consulta el stock por SKU. |

Se usa al inicio (carga inicial), al lanzar un producto y cuando cambian precios o
presentaciones.

---

## 3. Capacidades verificadas

| Capacidad | Qué significa para el cliente | Evidencia |
|:--|:--|:--|
| Ficha de producto con SKU único | Cada producto tiene un identificador que no se repite. | `catalog/service.go:52-73` |
| SKU autogenerado | Si no se ingresa, el sistema lo genera. | `catalog/service.go:52-73` |
| Código de barras | Permite escanear el producto en el POS. | `catalog/service.go` |
| Variantes con SKU, barcode y stock propio | Permite vender talle/color como ítems distintos. | `catalog/service_variant.go:42-103` |
| Atributos tipados | Define atributos STRING/NUMBER/BOOLEAN/DATE/LIST por categoría. | `catalog/service.go:359-410` |
| Etiquetas | Agrupa productos por temporada, promoción o uso. | `models/attribute.go:42-51` |
| Galería de imágenes | Sube PNG/JPEG/WebP, con imagen principal por producto y por variante. | `REQ_PRODUCTOS.md:15-30` |
| Etiquetas QR imprimibles | Genera etiquetas A4 o térmica 80 mm con payload `PRD:<SKU>`. | `REQ_PRODUCTOS.md:26-29` |
| Búsqueda avanzada | Busca por texto, categoría, marca, etiqueta, atributo, precio y stock. | `catalog/port.go:392-412` |
| Catálogo comercial read-only | El vendedor ve precio, imagen y stock sin ver costos. | `features/catalog/components/CatalogBoard.tsx` |
| Tipos de producto | PHYSICAL, SERVICE y otros; SERVICE no maneja stock. | `catalog/domain.go:160-163` |
| Consumibles de un servicio | Un SERVICE puede tener consumibles (producto/variante + cantidad + unidad) que se descuentan al venderlo; la ficha muestra costo y margen estimado. | `catalog/service_consumable.go`; `features/products/components/ServiceConsumablesSection.tsx` |
| Categorías con IVA por defecto | La categoría define la tasa que hereda el producto. | `models/category.go:8-20` |

---

## 4. Cómo se ve en la práctica

1. Se crea la categoría (con su IVA por defecto) y, si aplica, la marca.
2. Se crea el producto: nombre, SKU, tipo, unidad, precio e impuestos.
3. Si tiene variantes, se agregan una por una con su SKU/código.
4. Se suben las imágenes (principal por scope).
5. Se imprimen etiquetas QR si el negocio las usa en góndola.
6. El producto aparece en el POS y en el catálogo del vendedor.
7. El stock se carga por sucursal (ver [MOD-06](../02-inventario-y-abastecimiento/MOD-06-inventario-y-stock.md)).

---

## 5. Reglas de negocio que afectan al cliente

- **El SKU es único** (y el código de barras de la variante también).
- **La imagen principal es independiente por producto y por cada variante.**
- **Borrar la imagen principal no reasigna otra**: el scope queda sin principal hasta que se
  setee.
- **El precio vive en el producto/unidad**, no en la variante como lista separada (la
  variante tiene su propio precio si se configura).
- **Los servicios no manejan stock.** Pueden consumir productos físicos si se les configuran consumibles; el stock que baja es el del insumo, no el del servicio.
- **Los consumibles de un servicio son opcionales** y no pueden ser otro `SERVICE`.
- **La categoría puede definir el IVA**; el producto puede heredarlo o tener una
  clasificación propia (ver [MOD-13](MOD-13-precios-costos-e-impuestos.md)).
- **Los costos están ocultos para quien no tiene `products:cost`.** El vendedor no ve
  márgenes.

---

## 6. Límites y lo que NO hace

| Límite | Detalle |
|:--|:--|
| **Variantes de a una** | No hay matriz talles×colores que genere combinaciones en un clic. |
| **Sin reordenar galería** | No hay drag & drop; el orden es el de subida. |
| **Imágenes fuera de la búsqueda** | La vista de búsqueda no incluye imágenes (la tabla y la ficha sí). |
| **Sin búsqueda por foto** | No hay reconocimiento de imagen. |
| **Sin unidades nuevas** | El catálogo de 32 unidades es cerrado (ver MOD-17). |
| **Sin precios por lista** | No hay "mayorista/minorista" (ver MOD-13). |
| **Sin auditoría de imágenes** | El upload/delete de imagen no genera evento de auditoría. |
| **Sin variantes masivas** | No hay importación masiva de variantes. |
| **Sin kit/combos** | No hay producto compuesto que descuente componentes. |

---

## 7. Dolores que resuelve (voz de cliente)

- *"Tengo el mismo producto en 5 talles y me confundo al cobrar."* → variantes con SKU y
  stock propio.
- *"El vendedor no encuentra el producto y hace esperar al cliente."* → búsqueda por
  nombre/SKU/QR y catálogo visual.
- *"No sé qué producto es cuál en la góndola."* → etiqueta QR con SKU.
- *"El costo lo ve cualquiera."* → permiso `products:cost` y catálogo sin costos.

---

## 8. Ángulos de comunicación seguros

1. **"Cargá el producto una vez y vendelo en todos lados."** Ángulo de eficiencia.
2. **"Variantes con stock propio: no mezclás talles."** Ángulo de precisión.
3. **"Etiqueta QR para cobrar sin buscar el nombre."** Ángulo de velocidad.
4. **"El vendedor ve precio y stock, no tu costo."** Ángulo de confidencialidad.
5. **"La foto del producto ayuda a vender y a reponer."** Ángulo visual (sin prometer
   búsqueda por foto).

---

## 9. Claims prohibidos y por qué

| Claim prohibido | Por qué es falso | Forma correcta |
|:--|:--|:--|
| "Matriz automática de talles y colores" | Las variantes se cargan una por una. | "Cargá cada variante con su SKU y stock." |
| "Buscador por foto" | No existe. | "Búsqueda por nombre, SKU, código o QR." |
| "Importación masiva de productos/variantes" | No verificada; la carga es por ficha. | "Alta de productos por ficha; la importación no está documentada." |
| "Precios mayorista y minorista" | No hay listas de precios. | "Un precio por producto/unidad; descuentos manuales con permiso." |
| "Kits/combos" | No existen. | "Producto simple o variante." |
| "Etiquetas QR generadas por el servidor" | El QR lo genera el frontend. | "Etiquetas QR imprimibles desde la ficha." |

---

## 10. Prueba en demo

1. Crear un producto con SKU e imagen.
2. Agregar una variante (talle/color) con su propio SKU.
3. Mostrar la búsqueda por nombre y por QR.
4. Abrir el catálogo comercial como vendedor y mostrar que no ve costos.
5. Imprimir una etiqueta QR y escanearla en el POS.

**Qué no intentar:** matriz de variantes, búsqueda por foto, listas de precios.

---

## 11. Evidencia y mantenimiento

| Artefacto | Ubicación |
|:--|:--|
| Dominio | `business_management/internal/catalog/domain.go` |
| Servicio | `business_management/internal/catalog/service.go` |
| Variantes | `business_management/internal/catalog/service_variant.go` |
| Rutas | `business_management/internal/catalog/http/routes.go` |
| Requerimiento de imágenes/QR | `docs/requirements/REQ_PRODUCTOS.md` |
| Pantallas | `erp-webapp/src/features/products/`, `features/catalog/` |
