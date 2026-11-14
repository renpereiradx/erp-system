# REQ_PRODUCTOS — Imágenes de producto y código QR

Módulo: Catálogo (`internal/catalog` backend · `src/features/products` frontend)
Versión: 1.0 — 2026-11-14
Plan de implementación: `business_management/conductor/PLAN_PRODUCT_IMAGES_QR_2026-11-14.md` · `erp-webapp/conductor/PLAN_PRODUCT_IMAGES_QR_FRONTEND_2026-11-14.md`

---

## 1. Objetivo

Los productos (y sus variantes) admiten una **galería de imágenes** y un **código QR** imprimible que agiliza la carga al carrito en el POS (escaneo con cámara o lector físico keyboard-wedge).

## 2. Requerimientos funcionales

### Galería de imágenes

- **RF-PROD-001**: Subir imágenes (PNG/JPEG/WebP) a un producto. La primera imagen del scope queda como **principal** automáticamente.
- **RF-PROD-002**: Subir imágenes a una **variante** (campo `variant_id`); la principal es independiente por scope (producto y cada variante tienen su propia principal).
- **RF-PROD-003**: Cambiar la imagen principal (desmarca la anterior del mismo scope) y eliminar imágenes. Borrar la principal NO reasigna otra: el scope queda sin principal hasta setearla.
- **RF-PROD-004**: La imagen principal del producto se muestra en la tabla de productos (`primary_image_id` en el listado enriquecido) y en la ficha.
- **RF-PROD-005**: En la creación de producto/variante las imágenes se eligen antes del alta y se suben inmediatamente después (patrón initial_setup: un fallo de imagen no revierte el alta, se informa).
- **RF-PROD-006**: El frontend comprime antes de subir (canvas WebP, lado mayor ≤1000px, archivos >300KB).

### Código QR de producto

- **RF-PROD-010**: Cada producto con SKU puede imprimir **etiquetas QR** desde su ficha: hoja A4 (3 columnas, etiqueta 62×32mm) o térmica 80mm; cantidad configurable; precio de venta opcional.
- **RF-PROD-011**: El payload del QR es **`PRD:<SKU>`** — el prefijo lo distingue de un EAN tipeado o texto de búsqueda.
- **RF-PROD-012**: El POS acepta el payload `PRD:<SKU>` por (a) lector físico keyboard-wedge (Enter en el buscador) y (b) botón de **cámara** (jsQR) — ambos enrutan a `POST /sales/scan`.
- **RF-PROD-013**: El scan por SKU resuelve producto por SKU universal; si no matchea, reintenta por SKU de variante (parent + variante, precio de variante primero).

## 3. Reglas de negocio

- **RN-PROD-001** (límites): imagen ≤ 2 MiB; tipo validado por **sniff del contenido** (`http.DetectContentType`), nunca por el Content-Type del multipart. Allowlist: png/jpeg/webp.
- **RN-PROD-002** (persistencia): imágenes como BYTEA en `products.product_images` (patrón `documents.sale_documents`: content + sha256 + content_type + size_bytes). Sin assets en disco.
- **RN-PROD-003** (alcance de endpoints): todas las imágenes viven bajo `/products/{id}/images...` heredando los gates `products:read|write` del subrouter por método.
- **RN-PROD-004** (inmutabilidad): los ids de imagen son ULID append-only — el contenido de un id nunca cambia; el caching lo aporta el ETagMiddleware.
- **RN-PROD-005** (borrado físico del producto): la FK `ON DELETE CASCADE` elimina las imágenes con el producto.
- **RN-PROD-006** (audit): el borrado físico de producto ya audita; el upload/delete de imágenes NO genera auditoría propia (asset no crítico).

## 4. Fuera de alcance (v1)

- Imágenes en la MV de búsqueda (`products.mv_product_catalog`) y buscador del carrito — requiere migrar MV + refresh worker; las tablas y catálogo sí muestran imagen.
- Endpoint BE de generación de QR (el FE genera con `qrcode.react`).
- Reordenar galería drag&drop (solo `display_order` por orden de subida).
- Auditoría de upload/delete de imagen.

## 5. Contrato HTTP

| Método | Ruta | Gate | Descripción |
|---|---|---|---|
| POST | `/products/{id}/images` (multipart: `image`, `variant_id?`) | write | Sube una imagen; 201 + metadata |
| GET | `/products/{id}/images` | read | Metadata de la galería (sin bytes) |
| GET | `/products/{id}/images/{imageId}` | read | Bytes con Content-Type |
| DELETE | `/products/{id}/images/{imageId}` | write | Elimina |
| PUT | `/products/{id}/images/{imageId}/primary` | write | Marca principal del scope |
| POST | `/sales/scan` (`barcode: "PRD:<sku>"`) | sales:read | Scan QR → ScanResult estándar |

`ProductEnriched` gana `primary_image_id` (null = sin imagen).
